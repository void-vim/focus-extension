'use strict';

// Focus Shield popup logic.
// Read-only presets: the only user actions are hide/show toggles and site selection.
// The site of the active tab is detected automatically and selected.

const TOGGLES_KEY = 'fsToggles';
const MASTER_KEY = 'fsEnabled';
const CUSTOM_KEY = 'fsCustom';

let toggles = {};
let custom = {};
let currentSite = '';

function normalizeHost(hostname) {
  return hostname.replace(/^www\./, '').toLowerCase();
}

async function getActiveTabHost() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab || !tab.url) return '';
  try {
    return normalizeHost(new URL(tab.url).hostname);
  } catch {
    return '';
  }
}

async function renderSiteSelect() {
  const select = document.getElementById('siteSelect');
  select.textContent = '';
  const hosts = Object.keys(FS_PRESETS);
  const isDetected = currentSite && !hosts.includes(currentSite);
  for (const host of hosts) {
    const opt = document.createElement('option');
    opt.value = host;
    opt.textContent = host;
    select.append(opt);
  }
  if (isDetected) {
    const opt = document.createElement('option');
    opt.value = currentSite;
    opt.textContent = `${currentSite} (no presets)`;
    select.append(opt);
  }
  select.value = currentSite;
}

function renderFeatures() {
  const list = document.getElementById('featureList');
  list.textContent = '';
  const entry = FS_PRESETS[currentSite];
  const features = entry && Array.isArray(entry.features) ? entry.features : [];
  const siteToggles = toggles[currentSite] || {};
  for (const feature of features) {
    const li = document.createElement('li');

    const span = document.createElement('span');
    span.className = 'feature-label';
    span.textContent = feature.label;
    span.title = (feature.selectors || []).join(', ');

    const toggle = document.createElement('label');
    toggle.className = 'switch';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = siteToggles[feature.id] === true;
    cb.addEventListener('change', async () => {
      const next = { ...siteToggles, [feature.id]: cb.checked };
      toggles = { ...toggles, [currentSite]: next };
      await chrome.storage.sync.set({ [TOGGLES_KEY]: toggles });
    });
    const slider = document.createElement('span');
    slider.className = 'slider';
    toggle.append(cb, slider);

    li.append(span, toggle);
    list.append(li);
  }
  const empty = document.getElementById('empty');
  empty.textContent = entry ? 'No features for this site.' : `No presets for ${currentSite}.`;
  empty.classList.toggle('hidden', features.length > 0);
}

function renderCustom() {
  const list = document.getElementById('customList');
  list.textContent = '';
  const selectors = Array.isArray(custom[currentSite]) ? custom[currentSite] : [];
  for (const sel of selectors) {
    const li = document.createElement('li');
    const span = document.createElement('span');
    span.className = 'feature-label';
    span.textContent = sel;
    const btn = document.createElement('button');
    btn.textContent = '×';
    btn.addEventListener('click', async () => {
      const next = selectors.filter((s) => s !== sel);
      custom = { ...custom, [currentSite]: next };
      await chrome.storage.sync.set({ [CUSTOM_KEY]: custom });
      renderCustom();
    });
    li.append(span, btn);
    list.append(li);
  }
}

async function applyAutoDetect() {
  const host = await getActiveTabHost();
  if (!host) return;
  currentSite = host;
  renderSiteSelect();
  renderFeatures();
  renderCustom();
}

async function init() {
  const data = await chrome.storage.sync.get([TOGGLES_KEY, MASTER_KEY]);
  toggles = data[TOGGLES_KEY] && typeof data[TOGGLES_KEY] === 'object' ? data[TOGGLES_KEY] : {};
  custom = data[CUSTOM_KEY] && typeof data[CUSTOM_KEY] === 'object' ? data[CUSTOM_KEY] : {};
  document.getElementById('master').checked = data[MASTER_KEY] !== false;

  const host = await getActiveTabHost();
  currentSite = host || Object.keys(FS_PRESETS)[0] || '';

  renderSiteSelect();
  renderFeatures();
  renderCustom();

  document.getElementById('master').addEventListener('change', async () => {
    const checked = document.getElementById('master').checked;
    await chrome.storage.sync.set({ [MASTER_KEY]: checked });
  });

  document.getElementById('siteSelect').addEventListener('change', () => {
    currentSite = document.getElementById('siteSelect').value;
    renderFeatures();
    renderCustom();
  });

  document.getElementById('customAdd').addEventListener('click', async () => {
    const input = document.getElementById('customInput');
    const val = input.value.trim();
    if (!val) return;
    const list = Array.isArray(custom[currentSite]) ? [...custom[currentSite]] : [];
    if (!list.includes(val)) list.push(val);
    custom = { ...custom, [currentSite]: list };
    await chrome.storage.sync.set({ [CUSTOM_KEY]: custom });
    input.value = '';
    renderCustom();
  });

  chrome.tabs.onActivated.addListener(() => applyAutoDetect());
  chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
    if (changeInfo.url) applyAutoDetect();
  });
}

init();
