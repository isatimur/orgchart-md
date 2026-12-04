// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import corporate from './corporate.mjs';
import startup from './startup.mjs';
import charity from './charity.mjs';
import government from './government.mjs';
import dashboard from './dashboard.mjs';

export const THEMES = Object.fromEntries([corporate, startup, charity, government, dashboard].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'corporate';
