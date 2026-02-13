const state = {
  token: null,
  selectedFolders: new Map(),
  browserStack: [{ id: 'root', name: 'My Drive' }],
  currentFolders: [],
  scanResult: null,
  reviewSelections: new Set(),
  fileById: new Map(),
  latestRun: null,
  scanStats: {
    imagesScanned: 0,
    duplicateGroups: 0
  },
  guideIndex: 0,
  wizard: {
    driveApiDone: false,
    oauthDone: false,
    authTestPassed: false
  }
};

const el = {
  signInBtn: document.getElementById('signInBtn'),
  signOutBtn: document.getElementById('signOutBtn'),
  authState: document.getElementById('authState'),
  loadRootBtn: document.getElementById('loadRootBtn'),
  backBtn: document.getElementById('backBtn'),
  browserPath: document.getElementById('browserPath'),
  folderBrowser: document.getElementById('folderBrowser'),
  selectedFolders: document.getElementById('selectedFolders'),
  strictness: document.getElementById('strictness'),
  scanBtn: document.getElementById('scanBtn'),
  reviewContainer: document.getElementById('reviewContainer'),
  moveBtn: document.getElementById('moveBtn'),
  undoBtn: document.getElementById('undoBtn'),
  statusLog: document.getElementById('statusLog'),
  reviewSearch: document.getElementById('reviewSearch'),
  selectVisibleBtn: document.getElementById('selectVisibleBtn'),
  clearVisibleBtn: document.getElementById('clearVisibleBtn'),
  expandAllBtn: document.getElementById('expandAllBtn'),
  collapseAllBtn: document.getElementById('collapseAllBtn'),
  progressText: document.getElementById('progressText'),
  progressFill: document.getElementById('progressFill'),
  statFolders: document.getElementById('statFolders'),
  statImages: document.getElementById('statImages'),
  statGroups: document.getElementById('statGroups'),
  statSelected: document.getElementById('statSelected'),
  stepAuth: document.getElementById('stepAuth'),
  stepPick: document.getElementById('stepPick'),
  stepReview: document.getElementById('stepReview'),
  guideStepTitle: document.getElementById('guideStepTitle'),
  guideStepText: document.getElementById('guideStepText'),
  guideBackBtn: document.getElementById('guideBackBtn'),
  guideDoBtn: document.getElementById('guideDoBtn'),
  guideNextBtn: document.getElementById('guideNextBtn'),
  extIdValue: document.getElementById('extIdValue'),
  copyExtIdBtn: document.getElementById('copyExtIdBtn'),
  openDriveApiBtn: document.getElementById('openDriveApiBtn'),
  markDriveApiBtn: document.getElementById('markDriveApiBtn'),
  openCredsBtn: document.getElementById('openCredsBtn'),
  markOauthBtn: document.getElementById('markOauthBtn'),
  testSigninBtn: document.getElementById('testSigninBtn'),
  wizardStatus: document.getElementById('wizardStatus')
};

const GUIDE_STEPS = [
  {
    title: 'Step 1: Sign in to Google Drive',
    text: 'Authorize your account so Photorama can read and move duplicate files.',
    action: async () => signIn()
  },
  {
    title: 'Step 2: Load your folders',
    text: 'Open folder browser so you can pick which folders to scan.',
    action: async () => browseFolder('root', 'My Drive', true)
  },
  {
    title: 'Step 3: Select folders',
    text: 'Click Select next to one or more folders. Subfolders are included automatically.',
    action: async () => log('Select folders in the list below, then click Next.')
  },
  {
    title: 'Step 4: Run scan',
    text: 'Use Balanced mode (recommended), then scan selected folders.',
    action: async () => runScan()
  },
  {
    title: 'Step 5: Review and move',
    text: 'Tick duplicates you want moved, then click Move Selected Duplicates.',
    action: async () => log('Review checkboxes and click Move Selected Duplicates.')
  }
];

init().catch((err) => log(`Init error: ${err.message}`));

async function init() {
  bindEvents();
  await loadWizardState();
  await loadLastRun();
  setAuthState(false);
  renderSelectedFolders();
  updateBrowserPath();
  renderFolderBrowser([]);
  updateStats();
  setProgress(0, 'Idle');
  updateStepState();
  renderGuideStep();
  renderWizard();
}

function bindEvents() {
  el.signInBtn.addEventListener('click', signIn);
  el.signOutBtn.addEventListener('click', signOut);
  el.loadRootBtn.addEventListener('click', () => browseFolder('root', 'My Drive', true));
  el.backBtn.addEventListener('click', goBackFolder);
  el.scanBtn.addEventListener('click', runScan);
  el.moveBtn.addEventListener('click', moveSelected);
  el.undoBtn.addEventListener('click', undoLastRun);
  el.reviewSearch.addEventListener('input', filterReviewRows);
  el.selectVisibleBtn.addEventListener('click', () => selectVisible(true));
  el.clearVisibleBtn.addEventListener('click', () => selectVisible(false));
  el.expandAllBtn.addEventListener('click', () => toggleAllGroups(true));
  el.collapseAllBtn.addEventListener('click', () => toggleAllGroups(false));
  el.guideBackBtn.addEventListener('click', () => moveGuide(-1));
  el.guideNextBtn.addEventListener('click', () => moveGuide(1));
  el.guideDoBtn.addEventListener('click', doGuideStep);
  el.copyExtIdBtn.addEventListener('click', copyExtensionId);
  el.openDriveApiBtn.addEventListener('click', () =>
    openExternal('https://console.cloud.google.com/apis/library/drive.googleapis.com')
  );
  el.openCredsBtn.addEventListener('click', () =>
    openExternal('https://console.cloud.google.com/apis/credentials')
  );
  el.markDriveApiBtn.addEventListener('click', async () => {
    state.wizard.driveApiDone = true;
    await saveWizardState();
    renderWizard();
  });
  el.markOauthBtn.addEventListener('click', async () => {
    state.wizard.oauthDone = true;
    await saveWizardState();
    renderWizard();
  });
  el.testSigninBtn.addEventListener('click', testWizardSignIn);
}

function log(msg) {
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  el.statusLog.textContent = `${line}\n${el.statusLog.textContent}`;
}

function setProgress(percent, text) {
  el.progressFill.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  el.progressText.textContent = text;
}

function updateStats() {
  el.statFolders.textContent = String(state.selectedFolders.size);
  el.statImages.textContent = String(state.scanStats.imagesScanned);
  el.statGroups.textContent = String(state.scanStats.duplicateGroups);
  el.statSelected.textContent = String(state.reviewSelections.size);
}

function updateStepState() {
  const signedIn = Boolean(state.token);
  const hasFolders = state.selectedFolders.size > 0;
  const hasGroups = Array.isArray(state.scanResult) && state.scanResult.length > 0;

  el.stepAuth.classList.toggle('active', !signedIn);
  el.stepPick.classList.toggle('active', signedIn && !hasGroups);
  el.stepReview.classList.toggle('active', signedIn && hasFolders && hasGroups);
}

function updateMoveState() {
  el.moveBtn.disabled = state.reviewSelections.size === 0;
  updateStats();
}

async function loadWizardState() {
  const saved = await chrome.storage.local.get('photoramaWizardState');
  const existing = saved.photoramaWizardState || {};
  state.wizard = {
    driveApiDone: Boolean(existing.driveApiDone),
    oauthDone: Boolean(existing.oauthDone),
    authTestPassed: Boolean(existing.authTestPassed)
  };
}

async function saveWizardState() {
  await chrome.storage.local.set({ photoramaWizardState: state.wizard });
}

function renderWizard() {
  el.extIdValue.textContent = chrome.runtime.id;
  const checks = [
    state.wizard.driveApiDone ? 'Drive API: done' : 'Drive API: pending',
    state.wizard.oauthDone ? 'OAuth setup: done' : 'OAuth setup: pending',
    state.wizard.authTestPassed ? 'Sign-in test: passed' : 'Sign-in test: pending'
  ];
  el.wizardStatus.textContent = checks.join(' | ');
}

function openExternal(url) {
  window.open(url, '_blank');
}

async function copyExtensionId() {
  try {
    await navigator.clipboard.writeText(chrome.runtime.id);
    log('Extension ID copied.');
  } catch (err) {
    log(`Copy failed: ${err.message}`);
  }
}

async function testWizardSignIn() {
  try {
    await signIn();
    if (!state.token) {
      throw new Error('No token returned.');
    }
    state.wizard.authTestPassed = true;
    await saveWizardState();
    renderWizard();
    log('Setup wizard sign-in test passed.');
  } catch (err) {
    state.wizard.authTestPassed = false;
    await saveWizardState();
    renderWizard();
    log(`Setup wizard sign-in test failed: ${err.message}`);
  }
}

function renderGuideStep() {
  const step = GUIDE_STEPS[state.guideIndex];
  el.guideStepTitle.textContent = step.title;
  el.guideStepText.textContent = step.text;
  el.guideBackBtn.disabled = state.guideIndex === 0;
  el.guideNextBtn.disabled = state.guideIndex === GUIDE_STEPS.length - 1;
}

function moveGuide(direction) {
  state.guideIndex = Math.max(0, Math.min(GUIDE_STEPS.length - 1, state.guideIndex + direction));
  renderGuideStep();
}

async function doGuideStep() {
  const step = GUIDE_STEPS[state.guideIndex];
  try {
    await step.action();
  } catch (err) {
    log(`Guide step failed: ${err.message}`);
  }
}

function setAuthState(signedIn, email = '') {
  el.authState.textContent = signedIn ? `Signed in ${email ? `as ${email}` : ''}` : 'Not signed in.';
  el.scanBtn.disabled = !signedIn;
  updateStepState();
}

function getAuthToken(interactive = false) {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(token);
    });
  });
}

async function signIn() {
  try {
    state.token = await getAuthToken(true);
    const me = await driveApi('/drive/v3/about', {
      params: { fields: 'user(emailAddress,displayName)' }
    });
    setAuthState(true, me.user?.emailAddress || me.user?.displayName || '');
    log('Authenticated with Google Drive.');
  } catch (err) {
    log(`Sign-in failed: ${err.message}`);
  }
}

async function signOut() {
  try {
    const token = state.token || (await getAuthToken(false));
    if (token) {
      chrome.identity.removeCachedAuthToken({ token }, () => {
        if (chrome.runtime.lastError) {
          log(`Token cache cleanup warning: ${chrome.runtime.lastError.message}`);
        }
      });
    }
    state.token = null;
    setAuthState(false);
    log('Signed out.');
  } catch (err) {
    setAuthState(false);
    log(`Sign-out warning: ${err.message}`);
  }
}

async function driveApi(path, options = {}) {
  if (!state.token) {
    state.token = await getAuthToken(false);
  }

  const {
    method = 'GET',
    params = {},
    body,
    headers = {},
    raw = false,
    upload = false,
    retry = true
  } = options;

  const url = new URL(upload ? `https://www.googleapis.com/upload${path}` : `https://www.googleapis.com${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, v);
    }
  });

  const req = {
    method,
    headers: {
      Authorization: `Bearer ${state.token}`,
      ...headers
    }
  };

  if (body !== undefined) {
    req.body = body;
  }

  const res = await fetch(url, req);
  if (res.status === 401 && retry) {
    await new Promise((resolve) => {
      chrome.identity.removeCachedAuthToken({ token: state.token }, resolve);
    });
    state.token = null;
    return driveApi(path, { ...options, retry: false });
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Drive API ${res.status}: ${text.slice(0, 300)}`);
  }

  if (raw) {
    return res;
  }

  return res.json();
}

async function listFolders(parentId) {
  const items = [];
  let pageToken = '';
  const parentClause = parentId === 'root' ? "'root' in parents" : `'${parentId}' in parents`;

  do {
    const result = await driveApi('/drive/v3/files', {
      params: {
        q: `${parentClause} and trashed=false and mimeType='application/vnd.google-apps.folder'`,
        fields: 'nextPageToken,files(id,name,parents)',
        pageSize: '200',
        pageToken,
        orderBy: 'name_natural'
      }
    });
    items.push(...(result.files || []));
    pageToken = result.nextPageToken || '';
  } while (pageToken);

  return items;
}

async function browseFolder(folderId, folderName, reset = false) {
  try {
    if (!state.token) {
      await signIn();
      if (!state.token) {
        return;
      }
    }

    if (reset) {
      state.browserStack = [{ id: 'root', name: 'My Drive' }];
    }

    const top = state.browserStack[state.browserStack.length - 1];
    if (!reset && top.id !== folderId) {
      state.browserStack.push({ id: folderId, name: folderName });
    }

    updateBrowserPath();
    log(`Loading folders under ${folderName}...`);
    const folders = await listFolders(folderId);
    state.currentFolders = folders;
    renderFolderBrowser(folders);
    log(`Loaded ${folders.length} folders.`);
  } catch (err) {
    log(`Folder browse failed: ${err.message}`);
  }
}

function goBackFolder() {
  if (state.browserStack.length <= 1) {
    return;
  }
  state.browserStack.pop();
  const current = state.browserStack[state.browserStack.length - 1];
  browseFolder(current.id, current.name, false).catch((err) => log(err.message));
}

function updateBrowserPath() {
  el.browserPath.textContent = `Current: ${state.browserStack.map((x) => x.name).join(' / ')}`;
}

function renderFolderBrowser(folders) {
  el.folderBrowser.innerHTML = '';
  if (!folders.length) {
    const li = document.createElement('li');
    li.textContent = 'No folders found here.';
    el.folderBrowser.appendChild(li);
    return;
  }

  for (const folder of folders) {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'folder-row';

    const label = document.createElement('span');
    label.textContent = folder.name;

    const selectBtn = document.createElement('button');
    selectBtn.className = 'secondary';
    selectBtn.textContent = state.selectedFolders.has(folder.id) ? 'Selected' : 'Select';
    selectBtn.addEventListener('click', () => {
      state.selectedFolders.set(folder.id, { id: folder.id, name: folder.name });
      renderSelectedFolders();
      renderFolderBrowser(folders);
      updateStepState();
      log(`Selected folder: ${folder.name}`);
    });

    const openBtn = document.createElement('button');
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', () => browseFolder(folder.id, folder.name));

    row.append(label, selectBtn, openBtn);
    li.appendChild(row);
    el.folderBrowser.appendChild(li);
  }
}

function renderSelectedFolders() {
  el.selectedFolders.innerHTML = '';
  const list = [...state.selectedFolders.values()];
  if (!list.length) {
    const li = document.createElement('li');
    li.textContent = 'No folders selected.';
    el.selectedFolders.appendChild(li);
    updateStats();
    updateStepState();
    return;
  }

  for (const folder of list) {
    const li = document.createElement('li');
    const row = document.createElement('div');
    row.className = 'folder-row';

    const label = document.createElement('span');
    label.textContent = folder.name;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'secondary';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      state.selectedFolders.delete(folder.id);
      renderSelectedFolders();
      renderFolderBrowser(state.currentFolders);
      log(`Removed folder: ${folder.name}`);
    });

    row.append(label, removeBtn);
    li.appendChild(row);
    el.selectedFolders.appendChild(li);
  }

  updateStats();
  updateStepState();
}

async function listChildren(folderId, type) {
  const items = [];
  let pageToken = '';
  const isFolderQuery = "mimeType='application/vnd.google-apps.folder'";
  const isImageQuery = "mimeType contains 'image/'";
  const targetQuery = type === 'folder' ? isFolderQuery : isImageQuery;

  do {
    const result = await driveApi('/drive/v3/files', {
      params: {
        q: `'${folderId}' in parents and trashed=false and ${targetQuery}`,
        fields:
          'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,parents,md5Checksum,thumbnailLink,imageMediaMetadata(width,height))',
        pageSize: '200',
        pageToken,
        orderBy: 'name_natural'
      }
    });

    items.push(...(result.files || []));
    pageToken = result.nextPageToken || '';
  } while (pageToken);

  return items;
}

async function collectImagesFromSelectedFolders() {
  const queue = [...state.selectedFolders.values()].map((f) => ({ id: f.id, path: `/${f.name}` }));
  const visitedFolders = new Set();
  const files = [];

  while (queue.length) {
    const current = queue.shift();
    if (visitedFolders.has(current.id)) {
      continue;
    }
    visitedFolders.add(current.id);

    const progress = 10 + Math.min(45, Math.round((visitedFolders.size / (visitedFolders.size + queue.length)) * 45));
    setProgress(progress, `Scanning folder ${current.path}`);

    const [subfolders, images] = await Promise.all([
      listChildren(current.id, 'folder'),
      listChildren(current.id, 'image')
    ]);

    for (const sub of subfolders) {
      queue.push({ id: sub.id, path: `${current.path}/${sub.name}` });
    }

    for (const img of images) {
      const item = {
        ...img,
        size: Number(img.size || 0),
        width: Number(img.imageMediaMetadata?.width || 0),
        height: Number(img.imageMediaMetadata?.height || 0),
        sourcePath: `${current.path}/${img.name}`
      };
      files.push(item);
      state.fileById.set(item.id, item);
    }
  }

  return files;
}

function mapModeThreshold(mode) {
  if (mode === 'strict') return 6;
  if (mode === 'aggressive') return 14;
  return 10;
}

function buildExactGroups(files) {
  const byHash = new Map();
  for (const file of files) {
    if (!file.md5Checksum) continue;
    if (!byHash.has(file.md5Checksum)) byHash.set(file.md5Checksum, []);
    byHash.get(file.md5Checksum).push(file);
  }

  const groups = [];
  for (const list of byHash.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => new Date(a.createdTime) - new Date(b.createdTime));
    groups.push({
      reason: 'exact',
      keep: sorted[0],
      duplicates: sorted.slice(1).map((file) => ({ file, confidence: 1 }))
    });
  }
  return groups;
}

async function fetchFileImageBlob(file) {
  const fromThumb = async () => {
    if (!file.thumbnailLink) {
      return null;
    }
    const res = await fetch(file.thumbnailLink, {
      headers: { Authorization: `Bearer ${state.token}` }
    });
    if (!res.ok) {
      return null;
    }
    return res.blob();
  };

  const thumbBlob = await fromThumb();
  if (thumbBlob) {
    return thumbBlob;
  }

  const mediaRes = await driveApi(`/drive/v3/files/${file.id}`, {
    params: { alt: 'media' },
    raw: true
  });
  return mediaRes.blob();
}

async function computeDHash(file) {
  const blob = await fetchFileImageBlob(file);
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(9, 8);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, 9, 8);
  const pixels = ctx.getImageData(0, 0, 9, 8).data;

  let bits = '';
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      const left = (y * 9 + x) * 4;
      const right = (y * 9 + x + 1) * 4;
      const lumaLeft = pixels[left] * 0.299 + pixels[left + 1] * 0.587 + pixels[left + 2] * 0.114;
      const lumaRight =
        pixels[right] * 0.299 + pixels[right + 1] * 0.587 + pixels[right + 2] * 0.114;
      bits += lumaLeft > lumaRight ? '1' : '0';
    }
  }

  bitmap.close();
  return bits;
}

function hammingDistance(a, b) {
  let d = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) d += 1;
  }
  return d;
}

function ratioDiff(a, b) {
  if (!a || !b) return 1;
  const max = Math.max(a, b);
  const min = Math.min(a, b);
  return (max - min) / max;
}

function canCompareVisual(a, b) {
  if (a.mimeType !== b.mimeType) return false;
  if (ratioDiff(a.size || 1, b.size || 1) > 0.8) return false;

  const arA = a.width && a.height ? a.width / a.height : 0;
  const arB = b.width && b.height ? b.width / b.height : 0;
  if (arA && arB && ratioDiff(arA, arB) > 0.25) return false;

  return true;
}

async function buildVisualGroups(files, threshold, alreadyDupIds) {
  const unique = files.filter((f) => !alreadyDupIds.has(f.id));
  const hashMap = new Map();

  for (let i = 0; i < unique.length; i += 1) {
    const file = unique[i];
    try {
      const pct = 55 + Math.round(((i + 1) / Math.max(1, unique.length)) * 30);
      setProgress(pct, `Visual hash ${i + 1}/${unique.length}: ${file.name}`);
      const hash = await computeDHash(file);
      hashMap.set(file.id, hash);
    } catch (err) {
      log(`Visual hash skipped for ${file.name}: ${err.message}`);
    }
  }

  const edges = new Map();
  const addEdge = (a, b, score) => {
    if (!edges.has(a)) edges.set(a, []);
    if (!edges.has(b)) edges.set(b, []);
    edges.get(a).push({ other: b, score });
    edges.get(b).push({ other: a, score });
  };

  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      const a = unique[i];
      const b = unique[j];
      const hashA = hashMap.get(a.id);
      const hashB = hashMap.get(b.id);
      if (!hashA || !hashB) continue;
      if (!canCompareVisual(a, b)) continue;

      const dist = hammingDistance(hashA, hashB);
      if (dist <= threshold) {
        const confidence = 1 - dist / 64;
        addEdge(a.id, b.id, confidence);
      }
    }
  }

  const visited = new Set();
  const groups = [];

  for (const file of unique) {
    if (visited.has(file.id) || !edges.has(file.id)) continue;
    const queue = [file.id];
    const component = [];
    visited.add(file.id);

    while (queue.length) {
      const id = queue.shift();
      component.push(id);
      for (const link of edges.get(id) || []) {
        if (!visited.has(link.other)) {
          visited.add(link.other);
          queue.push(link.other);
        }
      }
    }

    if (component.length < 2) continue;

    const filesInComponent = component
      .map((id) => state.fileById.get(id))
      .filter(Boolean)
      .sort((a, b) => new Date(a.createdTime) - new Date(b.createdTime));

    const keep = filesInComponent[0];
    const duplicates = filesInComponent.slice(1).map((dupe) => {
      const links = edges.get(dupe.id) || [];
      const best = links.reduce((max, l) => Math.max(max, l.score), 0.5);
      return { file: dupe, confidence: best };
    });

    groups.push({ reason: 'visual', keep, duplicates });
  }

  return groups;
}

function confidenceClass(value) {
  if (value >= 0.85) return 'high';
  if (value >= 0.7) return 'mid';
  return 'low';
}

function renderReview(groups) {
  state.reviewSelections.clear();
  el.reviewContainer.innerHTML = '';

  if (!groups.length) {
    el.reviewContainer.textContent = 'No duplicates found for the selected folders.';
    updateMoveState();
    return;
  }

  let idx = 1;
  for (const group of groups) {
    const details = document.createElement('details');
    details.className = 'group-card';
    details.open = true;

    const summary = document.createElement('summary');
    summary.className = 'group-summary';
    summary.innerHTML = `
      Group ${idx}
      <span class="tag ${group.reason}">${group.reason}</span>
      keep: ${escapeHtml(group.keep.name)}
      <span class="meta">(${escapeHtml(group.keep.sourcePath)})</span>
    `;
    details.appendChild(summary);

    const content = document.createElement('div');
    content.className = 'group-content';

    const actions = document.createElement('div');
    actions.className = 'row gap review-tools';

    const selectGroupBtn = document.createElement('button');
    selectGroupBtn.className = 'secondary';
    selectGroupBtn.textContent = 'Select Group';
    selectGroupBtn.addEventListener('click', () => {
      for (const cb of content.querySelectorAll('input[type="checkbox"]')) {
        if (!cb.checked && cb.closest('tr')?.style.display !== 'none') {
          cb.checked = true;
          state.reviewSelections.add(cb.dataset.fileId);
        }
      }
      updateMoveState();
    });

    const clearGroupBtn = document.createElement('button');
    clearGroupBtn.className = 'secondary';
    clearGroupBtn.textContent = 'Clear Group';
    clearGroupBtn.addEventListener('click', () => {
      for (const cb of content.querySelectorAll('input[type="checkbox"]')) {
        cb.checked = false;
        state.reviewSelections.delete(cb.dataset.fileId);
      }
      updateMoveState();
    });

    actions.append(selectGroupBtn, clearGroupBtn);
    content.appendChild(actions);

    const table = document.createElement('table');
    table.className = 'review-table';
    table.innerHTML =
      '<thead><tr><th>Select</th><th>File</th><th>Source Path</th><th>Confidence</th></tr></thead>';

    const tbody = document.createElement('tbody');
    for (const dupe of group.duplicates) {
      const tr = document.createElement('tr');
      tr.dataset.search = `${dupe.file.name} ${dupe.file.sourcePath}`.toLowerCase();

      const checkTd = document.createElement('td');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.dataset.fileId = dupe.file.id;
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) state.reviewSelections.add(dupe.file.id);
        else state.reviewSelections.delete(dupe.file.id);
        updateMoveState();
      });
      checkTd.appendChild(checkbox);

      const fileTd = document.createElement('td');
      fileTd.innerHTML = `${escapeHtml(dupe.file.name)}<div class="meta">ID: ${dupe.file.id}</div>`;

      const pathTd = document.createElement('td');
      pathTd.textContent = dupe.file.sourcePath;

      const confidenceTd = document.createElement('td');
      confidenceTd.innerHTML = `<span class="conf ${confidenceClass(dupe.confidence)}">${Math.round(
        dupe.confidence * 100
      )}%</span>`;

      tr.append(checkTd, fileTd, pathTd, confidenceTd);
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    content.appendChild(table);
    details.appendChild(content);
    el.reviewContainer.appendChild(details);
    idx += 1;
  }

  filterReviewRows();
  updateMoveState();
}

function filterReviewRows() {
  const q = (el.reviewSearch.value || '').trim().toLowerCase();
  for (const group of el.reviewContainer.querySelectorAll('.group-card')) {
    let visibleCount = 0;
    for (const row of group.querySelectorAll('tbody tr')) {
      const show = !q || row.dataset.search.includes(q);
      row.style.display = show ? '' : 'none';
      if (show) visibleCount += 1;
    }
    group.style.display = visibleCount > 0 ? '' : 'none';
  }
}

function selectVisible(checked) {
  for (const row of el.reviewContainer.querySelectorAll('tbody tr')) {
    if (row.style.display === 'none') continue;
    const cb = row.querySelector('input[type="checkbox"]');
    if (!cb) continue;
    cb.checked = checked;
    if (checked) state.reviewSelections.add(cb.dataset.fileId);
    else state.reviewSelections.delete(cb.dataset.fileId);
  }
  updateMoveState();
}

function toggleAllGroups(expand) {
  for (const group of el.reviewContainer.querySelectorAll('.group-card')) {
    group.open = expand;
  }
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function runScan() {
  if (!state.selectedFolders.size) {
    log('Select at least one folder first.');
    return;
  }

  try {
    setProgress(2, 'Starting scan...');
    state.scanResult = null;
    state.reviewSelections.clear();
    state.fileById.clear();
    state.scanStats.imagesScanned = 0;
    state.scanStats.duplicateGroups = 0;
    updateMoveState();
    updateStats();
    el.reviewContainer.textContent = 'Scanning...';

    const files = await collectImagesFromSelectedFolders();
    state.scanStats.imagesScanned = files.length;
    updateStats();
    log(`Scanned ${files.length} image files.`);

    if (!files.length) {
      setProgress(100, 'Scan finished: no images found.');
      el.reviewContainer.textContent = 'No image files found in selected folders.';
      return;
    }

    setProgress(52, 'Building exact duplicate groups...');
    const exactGroups = buildExactGroups(files);
    const exactDupes = new Set();
    for (const group of exactGroups) {
      for (const dupe of group.duplicates) {
        exactDupes.add(dupe.file.id);
      }
      exactDupes.add(group.keep.id);
    }

    const threshold = mapModeThreshold(el.strictness.value);
    const visualGroups = await buildVisualGroups(files, threshold, exactDupes);

    const groups = [...exactGroups, ...visualGroups];
    state.scanResult = groups;
    state.scanStats.duplicateGroups = groups.length;
    updateStats();
    updateStepState();
    setProgress(100, `Scan finished: ${groups.length} duplicate groups found.`);

    log(`Found ${groups.length} duplicate groups.`);
    renderReview(groups);
  } catch (err) {
    log(`Scan failed: ${err.message}`);
    setProgress(0, 'Scan failed.');
    el.reviewContainer.textContent = 'Scan failed. See status log.';
  }
}

async function ensureFolder(name, parentId = 'root') {
  const result = await driveApi('/drive/v3/files', {
    params: {
      q: `'${parentId}' in parents and trashed=false and mimeType='application/vnd.google-apps.folder' and name='${name.replaceAll("'", "\\'")}'`,
      fields: 'files(id,name)',
      pageSize: '5'
    }
  });

  const existing = result.files?.[0];
  if (existing) return existing.id;

  const created = await driveApi('/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId]
    })
  });

  return created.id;
}

function formatRunFolderName() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(
    d.getMinutes()
  )}-${p(d.getSeconds())}`;
}

async function moveFileToFolder(fileId, currentParents, targetFolderId) {
  const removeParents = (currentParents || []).join(',');
  const params = {
    addParents: targetFolderId,
    fields: 'id,parents'
  };
  if (removeParents) {
    params.removeParents = removeParents;
  }

  const result = await driveApi(`/drive/v3/files/${fileId}`, {
    method: 'PATCH',
    params,
    headers: { 'Content-Type': 'application/json' },
    body: '{}'
  });

  return result.parents || [targetFolderId];
}

async function uploadCsvToFolder(folderId, filename, csvContent) {
  const boundary = `photorama_${Date.now()}`;
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;

  const metadata = {
    name: filename,
    mimeType: 'text/csv',
    parents: [folderId]
  };

  const body =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: text/csv\r\n\r\n' +
    csvContent +
    closeDelim;

  return driveApi('/drive/v3/files', {
    upload: true,
    method: 'POST',
    params: { uploadType: 'multipart' },
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body
  });
}

function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const v = String(cell ?? '');
          const escaped = v.replaceAll('"', '""');
          return `"${escaped}"`;
        })
        .join(',')
    )
    .join('\n');
}

async function moveSelected() {
  if (!state.scanResult || !state.reviewSelections.size) {
    log('No selected duplicates to move.');
    return;
  }

  try {
    setProgress(10, 'Preparing move...');
    const selectedIds = new Set(state.reviewSelections);
    const selectedRows = [];

    for (const group of state.scanResult) {
      for (const dupe of group.duplicates) {
        if (selectedIds.has(dupe.file.id)) {
          selectedRows.push({
            reason: group.reason,
            keep: group.keep,
            dupe,
            movedAt: new Date().toISOString()
          });
        }
      }
    }

    if (!selectedRows.length) {
      log('No valid selected rows were found.');
      setProgress(0, 'Idle');
      return;
    }

    log('Preparing destination folders...');
    const rootFolderId = await ensureFolder('Photorama Duplicates', 'root');
    const runFolderName = formatRunFolderName();
    const runFolderId = await ensureFolder(runFolderName, rootFolderId);

    const moveLogs = [];
    const csvRows = [
      [
        'timestamp',
        'similarity_type',
        'confidence',
        'moved_file_id',
        'moved_file_name',
        'kept_file_id',
        'kept_file_name',
        'source_path',
        'old_parent_ids',
        'run_folder_id'
      ]
    ];

    for (let i = 0; i < selectedRows.length; i += 1) {
      const row = selectedRows[i];
      const file = row.dupe.file;
      const oldParents = file.parents || [];
      const pct = 20 + Math.round(((i + 1) / selectedRows.length) * 70);
      setProgress(pct, `Moving ${i + 1}/${selectedRows.length}: ${file.name}`);
      const newParents = await moveFileToFolder(file.id, oldParents, runFolderId);

      moveLogs.push({
        fileId: file.id,
        fileName: file.name,
        oldParents,
        newParents,
        sourcePath: file.sourcePath
      });

      csvRows.push([
        row.movedAt,
        row.reason,
        Math.round(row.dupe.confidence * 100) / 100,
        file.id,
        file.name,
        row.keep.id,
        row.keep.name,
        file.sourcePath,
        oldParents.join('|'),
        runFolderId
      ]);
    }

    const csvText = toCsv(csvRows);
    await uploadCsvToFolder(runFolderId, 'dedupe-report.csv', csvText);

    state.latestRun = {
      runFolderId,
      runFolderName,
      movedAt: new Date().toISOString(),
      moveLogs
    };
    await chrome.storage.local.set({ photoramaLastRun: state.latestRun });

    log(
      `Moved ${moveLogs.length} files to Photorama Duplicates/${runFolderName} and wrote dedupe-report.csv.`
    );

    state.reviewSelections.clear();
    for (const checkbox of el.reviewContainer.querySelectorAll('input[type="checkbox"]')) {
      checkbox.checked = false;
    }
    updateMoveState();
    setProgress(100, `Move complete: ${moveLogs.length} files moved.`);
  } catch (err) {
    log(`Move failed: ${err.message}`);
    setProgress(0, 'Move failed.');
  }
}

async function loadLastRun() {
  const saved = await chrome.storage.local.get('photoramaLastRun');
  state.latestRun = saved.photoramaLastRun || null;
  if (state.latestRun) {
    log(`Last run available: ${state.latestRun.runFolderName}`);
  } else {
    log('No previous run found for undo.');
  }
}

async function undoLastRun() {
  try {
    if (!state.latestRun?.moveLogs?.length) {
      log('No run history available to undo.');
      return;
    }

    setProgress(5, `Undoing ${state.latestRun.runFolderName}...`);
    let undone = 0;

    for (let i = 0; i < state.latestRun.moveLogs.length; i += 1) {
      const m = state.latestRun.moveLogs[i];
      try {
        const params = {
          removeParents: state.latestRun.runFolderId,
          fields: 'id,parents'
        };
        if (m.oldParents?.length) {
          params.addParents = m.oldParents.join(',');
        }

        await driveApi(`/drive/v3/files/${m.fileId}`, {
          method: 'PATCH',
          params,
          headers: { 'Content-Type': 'application/json' },
          body: '{}'
        });
        undone += 1;
      } catch (err) {
        log(`Undo skipped ${m.fileName}: ${err.message}`);
      }

      const pct = 10 + Math.round(((i + 1) / state.latestRun.moveLogs.length) * 90);
      setProgress(pct, `Undoing ${i + 1}/${state.latestRun.moveLogs.length}`);
    }

    log(`Undo completed. Restored ${undone}/${state.latestRun.moveLogs.length} files.`);
    state.latestRun = null;
    await chrome.storage.local.remove('photoramaLastRun');
    setProgress(100, 'Undo complete.');
  } catch (err) {
    log(`Undo failed: ${err.message}`);
    setProgress(0, 'Undo failed.');
  }
}
