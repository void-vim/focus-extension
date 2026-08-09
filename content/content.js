'use strict';

// Focus Shield content script.
// Hides elements matching enabled features for the current site by adding .fs-hidden.

const HIDDEN_CLASS = 'fs-hidden';
const TOGGLES_KEY = 'fsToggles';
const MASTER_KEY = 'fsEnabled';

let siteKey = '';
let features = [];
let masterEnabled = true;
let hiddenNodes = new Set();
let observer = null;

function log(level, message) {
  const fn = { DEBUG: 'debug', INFO: 'info', WARN: 'warn', ERROR: 'error' }[level] || 'log';
  console[fn](`[${level}] ${message}`);
}

function normalizeHost(hostname) {
  return hostname.replace(/^www\./, '').toLowerCase();
}

function activeSelectors() {
  const out = [];
  for (const feature of features) {
    if (feature && feature.enabled && Array.isArray(feature.selectors)) {
      out.push(...feature.selectors);
    }
  }
  return out;
}

async function loadConfig() {
  const data = await chrome.storage.sync.get([TOGGLES_KEY, MASTER_KEY]);
  const stored = data[TOGGLES_KEY] && typeof data[TOGGLES_KEY] === 'object' ? data[TOGGLES_KEY] : {};
  const siteToggles = stored[siteKey] || {};
  const entry = FS_PRESETS[siteKey];
  features = (entry && Array.isArray(entry.features) ? entry.features : []).map((f) => ({
    ...f,
    enabled: siteToggles[f.id] === true,
  }));
  masterEnabled = data[MASTER_KEY] !== false;
  log('INFO', `Site=${siteKey} features=${features.length} master=${masterEnabled}`);
}

function hideNode(node) {
  if (hiddenNodes.has(node)) return;
  hiddenNodes.add(node);
  node.classList.add(HIDDEN_CLASS);
}

function revealNode(node) {
  if (hiddenNodes.delete(node)) {
    node.classList.remove(HIDDEN_CLASS);
  }
}

function revealAll() {
  for (const node of [...hiddenNodes]) revealNode(node);
}

function applyToNode(root) {
  if (!masterEnabled) return;
  const selectors = activeSelectors();
  if (selectors.length === 0) return;
  const roots = root instanceof Document ? [] : [root];
  for (const node of roots) {
    try {
      if (selectors.some((s) => node.matches(s))) hideNode(node);
    } catch {
      // invalid selector, skip
    }
  }
  for (const selector of selectors) {
    try {
      root.querySelectorAll(selector).forEach(hideNode);
    } catch {
      // invalid selector, skip
    }
  }
}

function applyAll() {
  revealAll();
  applyToNode(document);
}

function startObserver() {
  if (observer) return;
  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const added of mutation.addedNodes) applyToNode(added);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

async function refresh() {
  await loadConfig();
  if (!masterEnabled) {
    revealAll();
    return;
  }
  applyAll();
  startObserver();
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'sync') return;
  if (changes[TOGGLES_KEY] || changes[MASTER_KEY]) refresh();
});

siteKey = normalizeHost(location.hostname);
refresh();
