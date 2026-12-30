export const THEMES = ['light', 'dark'];

export function staticAssetNames(config) {
  return [
    'hero',
    ...config.socials.map((s) => `social-${s.id}`),
    'about',
    'stack',
    ...config.projects.items.map((p) => `project-${p.id}`),
    'footer',
    ...config.buttons.map((b) => `button-${b.id}`),
  ];
}

export const LIVE_ASSET_NAMES = ['stats', 'languages', 'streak', 'trophies', 'contributions'];

export const UI_ICONS = [
  'cpu',
  'brain-circuit',
  'atom',
  'folder-git-2',
  'star',
  'users',
  'lock',
  'arrow-up-right',
  'graduation-cap',
  'landmark',
  'activity',
  'check',
  'trophy',
  'boxes',
  'git-pull-request',
  'flame',
  'mountain',
  'sparkles',
];

export function allAssetNames(config) {
  return [...staticAssetNames(config), ...LIVE_ASSET_NAMES];
}

export function readmeAssetOrder(config) {
  return [
    'hero',
    ...config.socials.map((s) => `social-${s.id}`),
    'about',
    'stack',
    ...config.projects.items.map((p) => `project-${p.id}`),
    ...LIVE_ASSET_NAMES,
    'footer',
    ...config.buttons.map((b) => `button-${b.id}`),
  ];
}

export function assetFile(name, theme) {
  return `assets/${name}-${theme}.svg`;
}
