'use strict';

const TOGGLES_KEY = 'fsToggles';

function log(level, message) {
  const fn = { DEBUG: 'debug', INFO: 'info', WARN: 'warn', ERROR: 'error' }[level] || 'log';
  console[fn](`[${level}] ${message}`);
}

chrome.runtime.onInstalled.addListener(async () => {
  const data = await chrome.storage.sync.get([TOGGLES_KEY, 'fsSites']);
  if (data[TOGGLES_KEY]) return;
  if (!data.fsSites || typeof data.fsSites !== 'object') return;
  // One-time migration from the old fsSites shape: copy enabled flags only.
  const toggles = {};
  for (const [host, entry] of Object.entries(data.fsSites)) {
    const siteToggles = {};
    for (const feature of Array.isArray(entry.features) ? entry.features : []) {
      if (feature && feature.enabled) siteToggles[feature.id] = true;
    }
    toggles[host] = siteToggles;
  }
  await chrome.storage.sync.set({ [TOGGLES_KEY]: toggles });
  log('INFO', 'Migrated legacy fsSites toggles to fsToggles');
});
