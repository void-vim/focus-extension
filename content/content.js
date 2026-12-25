'use strict';

// Focus Shield content script.
// Injects a <style> element at document_start with real CSS rules, so matching
// elements are hidden before first paint (no flash) and stay hidden no matter
// when the page adds them. No observer needed: CSS matches dynamically.

const TOGGLES_KEY = 'fsToggles';
const MASTER_KEY = 'fsEnabled';
const CUSTOM_KEY = 'fsCustom';

let styleEl = null;

function normalizeHost(hostname) {
  return hostname.replace(/^www\./, '').toLowerCase();
}

function buildCss(selectors) {
  return selectors.map((s) => `${s} { display: none !important; }`).join('\n');
}

async function refresh() {
  const siteKey = normalizeHost(location.hostname);
  const data = await chrome.storage.sync.get([TOGGLES_KEY, MASTER_KEY, CUSTOM_KEY]);
  const stored = data[TOGGLES_KEY] && typeof data[TOGGLES_KEY] === 'object' ? data[TOGGLES_KEY] : {};
  const siteToggles = stored[siteKey] || {};
  const entry = FS_PRESETS[siteKey];
  const masterEnabled = data[MASTER_KEY] !== false;

  const selectors = [];
  if (masterEnabled && entry && Array.isArray(entry.features)) {
    for (const feature of entry.features) {
      if (siteToggles[feature.id] === true) selectors.push(...feature.selectors);
    }
  }
  const custom = data[CUSTOM_KEY] && typeof data[CUSTOM_KEY] === 'object' ? data[CUSTOM_KEY] : {};
  const customSelectors = Array.isArray(custom[siteKey]) ? custom[siteKey] : [];
  if (masterEnabled) selectors.push(...customSelectors);
  const css = buildCss(selectors);
  if (styleEl.textContent !== css) styleEl.textContent = css;
}

function init() {
  styleEl = document.createElement('style');
  styleEl.id = 'fs-style';
  // documentElement exists at document_start; style applies to everything parsed after.
  document.documentElement.appendChild(styleEl);
  refresh();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    if (changes[TOGGLES_KEY] || changes[MASTER_KEY] || changes[CUSTOM_KEY]) refresh();
  });
}

init();
