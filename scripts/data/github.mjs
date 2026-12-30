const API = 'https://api.github.com';
const UA = 'TUj-007-profile-builder';

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d);
}

function calendarWindow() {
  const now = new Date();
  const end = isoDate(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())));
  const dow = new Date(`${end}T00:00:00Z`).getUTCDay();
  const currentWeekStart = addDays(end, -dow);
  const start = addDays(currentWeekStart, -52 * 7);
  return { start, end };
}

async function request(url, options = {}, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'User-Agent': UA,
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const err = new Error(`GitHub request failed (${res.status}) for ${url}: ${text.slice(0, 180)}`);
        err.status = res.status;
        if (res.status >= 500 || res.status === 429) {
          lastError = err;
          if (attempt < attempts) {
            await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
            continue;
          }
        }
        throw err;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt >= attempts || err.status) throw err;
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

async function getJson(url, options) {
  const res = await request(url, {
    ...options,
    headers: { Accept: 'application/vnd.github+json', ...(options?.headers || {}) },
  });
  return res.json();
}

async function fetchPublicUser(login, headers = {}) {
  return getJson(`${API}/users/${encodeURIComponent(login)}`, { headers });
}

async function fetchPublicRepos(login, headers = {}) {
  const repos = [];
  for (let page = 1; page <= 10; page += 1) {
    const batch = await getJson(
      `${API}/users/${encodeURIComponent(login)}/repos?per_page=100&type=owner&sort=pushed&page=${page}`,
      { headers },
    );
    if (!Array.isArray(batch)) throw new Error('Unexpected repositories response from GitHub');
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  // Only the public user endpoint is used; filtering below guarantees forks and private
  // repositories can never enter the snapshot even if a response ever included them.
  return repos
    .filter((r) => r && r.owner?.login?.toLowerCase() === login.toLowerCase() && !r.fork && !r.private)
    .map((r) => ({
      name: r.name,
      stars: Number(r.stargazers_count) || 0,
      language: r.language || null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

async function fetchLanguages(login, repoName, headers = {}) {
  const data = await getJson(
    `${API}/repos/${encodeURIComponent(login)}/${encodeURIComponent(repoName)}/languages`,
    { headers },
  );
  if (!data || typeof data !== 'object') return {};
  const out = {};
  for (const [name, bytes] of Object.entries(data)) {
    if (Number.isFinite(bytes) && bytes > 0) out[name] = bytes;
  }
  return out;
}

function weeklyGrid(start, end, countByDate) {
  const weeks = [];
  let cursor = start;
  while (cursor <= end) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      if (cursor > end) break;
      const date = cursor;
      days.push({
        date,
        count: countByDate.get(date) ?? 0,
        weekday: new Date(`${date}T00:00:00Z`).getUTCDay(),
      });
      cursor = addDays(cursor, 1);
    }
    weeks.push({ days });
  }
  return weeks;
}

async function fetchCalendarViaGraphql(login, start, end, token) {
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    contributionsCollection(from:$from,to:$to){
      contributionCalendar{
        weeks{contributionDays{date contributionCount weekday}}
      }
    }
  }
}`;
  const json = await getJson(`${API}/graphql`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      variables: { login, from: `${start}T00:00:00Z`, to: `${end}T23:59:59Z` },
    }),
  });
  if (Array.isArray(json.errors) && json.errors.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join('; ')}`);
  }
  const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) throw new Error('GitHub GraphQL response did not include a contribution calendar');
  const counts = new Map();
  for (const week of weeks) {
    for (const day of week.contributionDays || []) {
      if (day.date >= start && day.date <= end) counts.set(day.date, Number(day.contributionCount) || 0);
    }
  }
  return counts;
}

async function fetchCalendarViaPublicCalendar(login, start, end) {
  const url = `https://github.com/users/${encodeURIComponent(login)}/contributions?from=${start}&to=${end}`;
  const res = await request(url, { headers: { Accept: 'text/html' } });
  const html = await res.text();
  const counts = new Map();
  const pattern =
    /<td\b[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="([^"]+)"[^>]*>[\s\S]*?<tool-tip\b[^>]*for="\2"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const match of html.matchAll(pattern)) {
    const [, date, , raw] = match;
    const text = raw.replace(/<[^>]+>/g, ' ').trim();
    if (/^no contributions/i.test(text)) {
      counts.set(date, 0);
    } else {
      const number = text.match(/^([\d,]+)\s+contributions?/i);
      if (number) counts.set(date, Number(number[1].replace(/,/g, '')));
    }
  }
  if (counts.size < 300) {
    throw new Error(`Official GitHub contribution calendar returned only ${counts.size} days`);
  }
  return counts;
}

function streaks(days, end) {
  let current = 0;
  let i = days.length - 1;
  // The current day is still open: if it has no contributions yet, start from yesterday.
  if (i >= 0 && days[i].date === end && days[i].count === 0) i -= 1;
  if (i >= 0) {
    const expectedLast = days[i].date === end ? end : addDays(end, -1);
    if (days[i].date === expectedLast) {
      while (i >= 0 && days[i].count > 0) {
        current += 1;
        i -= 1;
      }
    }
  }

  let longest = 0;
  let running = 0;
  for (const day of days) {
    if (day.count > 0) {
      running += 1;
      longest = Math.max(longest, running);
    } else {
      running = 0;
    }
  }
  return { current, longest };
}

export function computeSnapshot({ login, user, repos, languagesByRepo, weeks, calendar, source }) {
  const days = weeks.flatMap((w) => w.days);
  const totalBytes = Object.values(languagesByRepo).reduce(
    (sum, map) => sum + Object.values(map).reduce((a, b) => a + b, 0),
    0,
  );
  const languageTotals = new Map();
  for (const map of Object.values(languagesByRepo)) {
    for (const [name, bytes] of Object.entries(map)) {
      languageTotals.set(name, (languageTotals.get(name) || 0) + bytes);
    }
  }
  const sorted = [...languageTotals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'));
  const top = sorted.slice(0, 7);
  const rest = sorted.slice(7);
  const otherBytes = rest.reduce((sum, [, bytes]) => sum + bytes, 0);
  const items = top.map(([name, bytes]) => ({
    name,
    bytes,
    percent: totalBytes > 0 ? (bytes / totalBytes) * 100 : 0,
  }));
  const other = otherBytes > 0 ? { bytes: otherBytes, percent: totalBytes > 0 ? (otherBytes / totalBytes) * 100 : 0 } : null;

  const contributions12mo = days.reduce((sum, d) => sum + d.count, 0);
  const activeDays = days.filter((d) => d.count > 0).length;
  const { current, longest } = streaks(days, calendar.end);
  const ownedPublicRepos = repos.length;
  const stars = repos.reduce((sum, r) => sum + r.stars, 0);

  return {
    login,
    name: user.name || login,
    source,
    calendar: { ...calendar, weeks },
    metrics: {
      ownedPublicRepos,
      stars,
      followers: Number(user.followers) || 0,
      contributions12mo,
      activeDays,
      currentStreak: current,
      longestStreak: longest,
    },
    languages: {
      totalBytes,
      items,
      other,
    },
    repositories: repos,
  };
}

export async function fetchPublicProfile(login, options = {}) {
  const token = options.token || null;
  // In Actions, GITHUB_TOKEN raises the REST rate limit. It is only ever sent to
  // official GitHub endpoints, and only public repository data is requested.
  const restHeaders = token ? { Authorization: `Bearer ${token}` } : {};
  const { start, end } = calendarWindow();
  const [user, repos] = await Promise.all([
    fetchPublicUser(login, restHeaders),
    fetchPublicRepos(login, restHeaders),
  ]);
  const languageEntries = await Promise.all(
    repos.map(async (repo) => [repo.name, await fetchLanguages(login, repo.name, restHeaders)]),
  );
  const languagesByRepo = Object.fromEntries(languageEntries);

  let counts;
  let source = 'github-graphql';
  let calendarWarning = null;
  if (token) {
    try {
      counts = await fetchCalendarViaGraphql(login, start, end, token);
    } catch (err) {
      calendarWarning = `GraphQL calendar failed, using GitHub's public contribution calendar instead: ${err.message}`;
    }
  }
  if (!counts) {
    counts = await fetchCalendarViaPublicCalendar(login, start, end);
    source = 'github-public-calendar';
  }
  const weeks = weeklyGrid(start, end, counts);
  return {
    snapshot: computeSnapshot({
      login,
      user,
      repos,
      languagesByRepo,
      weeks,
      calendar: { start, end },
      source,
    }),
    warning: calendarWarning,
  };
}

export { addDays, calendarWindow, isoDate, streaks, weeklyGrid };
