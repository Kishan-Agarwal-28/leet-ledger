// ─── popup.ts ─────────────────────────────────────────────────────────────────
// Manages the two popup views:
//   1. Setup   — enter spreadsheet URL
//   2. Dashboard — view + manage saved problems
// ─────────────────────────────────────────────────────────────────────────────

import { extractSheetId } from './sheets';
import type { Message, MessageResponse, SavedProblem } from './types';

// ─── State ────────────────────────────────────────────────────────────────────

let sheetId  = '';
let sheetUrl = '';

// ─── Message helper ───────────────────────────────────────────────────────────

async function send<T>(msg: Message): Promise<MessageResponse<T>> {
  return chrome.runtime.sendMessage(msg);
}

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const $  = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const viewSetup     = $('view-setup');
const viewDash      = $('view-dashboard');
const inputUrl      = $<HTMLInputElement>('sheet-url');
const errorMsg      = $('error-msg');
const btnContinue   = $<HTMLButtonElement>('btn-continue');
const btnDisconnect = $<HTMLButtonElement>('btn-disconnect');
const sheetLabel    = $('sheet-label');
const problemList   = $('problem-list');
const emptyState    = $('empty-state');
const loadingState  = $('loading-state');
const problemCount  = $('problem-count');

// ─── Views ────────────────────────────────────────────────────────────────────

function showSetup(): void {
  viewSetup.classList.remove('hidden');
  viewDash.classList.add('hidden');
}

async function showDashboard(): Promise<void> {
  viewSetup.classList.add('hidden');
  viewDash.classList.remove('hidden');

  // Truncate URL for display
  const displayUrl = sheetUrl.replace('https://docs.google.com/spreadsheets/d/', '').slice(0, 24) + '…';
  sheetLabel.textContent = displayUrl;

  await loadProblems();
}

// ─── Problem list ─────────────────────────────────────────────────────────────

async function loadProblems(): Promise<void> {
  loadingState.classList.remove('hidden');
  emptyState.classList.add('hidden');
  problemList.innerHTML = '';

  const res = await send<SavedProblem[]>({ action: 'listProblems', sheetId });

  loadingState.classList.add('hidden');

  if (!res.success) {
    emptyState.textContent = `Error: ${res.error ?? 'Could not load problems.'}`;
    emptyState.classList.remove('hidden');
    return;
  }

  const problems = res.data ?? [];
  problemCount.textContent = `${problems.length} problem${problems.length !== 1 ? 's' : ''} tracked`;

  if (problems.length === 0) {
    emptyState.textContent = 'No problems saved yet. Visit LeetCode and hit Save!';
    emptyState.classList.remove('hidden');
    return;
  }

  problems.forEach(p => problemList.appendChild(renderRow(p)));
}

function renderRow(p: SavedProblem): HTMLElement {
  const isSolved  = p.status === 'Solved';
  const row       = document.createElement('div');
  row.className   = 'problem-row group';
  row.dataset.url = p.url;

  row.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <a
        href="${p.url}"
        target="_blank"
        class="flex items-center gap-1.5 min-w-0 flex-1 hover:opacity-80 transition-opacity ${isSolved ? 'line-through opacity-40' : ''}"
      >
        <span class="text-[10px] text-muted-foreground shrink-0">#${p.number || '?'}</span>
        <span class="text-[11px] font-medium text-foreground truncate">${escHtml(p.title)}</span>
      </a>
      <div class="flex items-center gap-1 shrink-0">
        ${!isSolved ? `
          <button
            data-action="solve"
            class="action-btn solve-btn"
            title="Mark as solved"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
        ` : ''}
        <button
          data-action="remove"
          class="action-btn remove-btn"
          title="Remove"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    </div>
    <div class="flex items-center gap-2 mt-0.5">
      <span class="text-[10px] text-muted-foreground">${p.dateAdded}</span>
      <span class="status-badge ${isSolved ? 'solved' : 'unsolved'}">${p.status}</span>
      ${p.dateSolved ? `<span class="text-[10px] text-muted-foreground">· solved ${p.dateSolved}</span>` : ''}
    </div>
  `;

  // Action buttons
  row.querySelector<HTMLButtonElement>('[data-action="solve"]')
    ?.addEventListener('click', () => handleSolve(p.url, row));

  row.querySelector<HTMLButtonElement>('[data-action="remove"]')
    ?.addEventListener('click', () => handleRemove(p.url, row));

  return row;
}

async function handleSolve(url: string, row: HTMLElement): Promise<void> {
  const btn = row.querySelector<HTMLButtonElement>('[data-action="solve"]');
  if (btn) { btn.disabled = true; btn.style.opacity = '0.4'; }

  const res = await send({ action: 'markSolved', sheetId, problemUrl: url });

  if (res.success) {
    // Re-render the row as solved without a full reload
    await loadProblems();
  } else {
    if (btn) { btn.disabled = false; btn.style.opacity = ''; }
    showBanner(`Could not update: ${res.error ?? 'Unknown error'}`, 'error');
  }
}

async function handleRemove(url: string, row: HTMLElement): Promise<void> {
  const btn = row.querySelector<HTMLButtonElement>('[data-action="remove"]');
  if (btn) { btn.disabled = true; btn.style.opacity = '0.4'; }

  const res = await send({ action: 'removeProblem', sheetId, problemUrl: url });

  if (res.success) {
    row.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    row.style.opacity    = '0';
    row.style.transform  = 'translateX(6px)';
    row.addEventListener('transitionend', () => {
      row.remove();
      const remaining = problemList.querySelectorAll('.problem-row').length;
      problemCount.textContent = `${remaining} problem${remaining !== 1 ? 's' : ''} tracked`;
      if (remaining === 0) {
        emptyState.textContent = 'No problems saved yet. Visit LeetCode and hit Save!';
        emptyState.classList.remove('hidden');
      }
    }, { once: true });
  } else {
    if (btn) { btn.disabled = false; btn.style.opacity = ''; }
    showBanner(`Could not remove: ${res.error ?? 'Unknown error'}`, 'error');
  }
}

// ─── Status banner (inside popup) ────────────────────────────────────────────

function showBanner(msg: string, type: 'error' | 'success'): void {
  let banner = document.getElementById('status-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'status-banner';
    viewDash.appendChild(banner);
  }
  banner.textContent  = msg;
  banner.className    = `status-banner ${type}`;
  banner.style.opacity = '1';
  setTimeout(() => {
    if (banner) banner.style.opacity = '0';
  }, 3000);
}

// ─── Setup flow ───────────────────────────────────────────────────────────────

btnContinue.addEventListener('click', async () => {
  const raw = inputUrl.value.trim();

  if (!raw.startsWith('https://docs.google.com/spreadsheets/')) {
    errorMsg.classList.remove('hidden');
    inputUrl.classList.add('border-destructive', 'ring-[3px]', 'ring-destructive/10');
    return;
  }

  errorMsg.classList.add('hidden');
  inputUrl.classList.remove('border-destructive', 'ring-[3px]', 'ring-destructive/10');

  const id = extractSheetId(raw);
  if (!id) {
    errorMsg.textContent = 'Could not extract sheet ID from this URL.';
    errorMsg.classList.remove('hidden');
    return;
  }

  btnContinue.disabled   = true;
  btnContinue.textContent = 'Connecting…';

  const res = await send({ action: 'init', sheetId: id });

  if (!res.success) {
    btnContinue.disabled    = false;
    btnContinue.innerHTML   = 'Continue <span class="btn-arrow">→</span>';
    errorMsg.textContent    = res.error ?? 'Could not connect to sheet. Check sharing settings.';
    errorMsg.classList.remove('hidden');
    return;
  }

  await chrome.storage.sync.set({ sheetId: id, sheetUrl: raw });
  sheetId  = id;
  sheetUrl = raw;

  btnContinue.disabled    = false;
  btnContinue.textContent = 'Continue →';

  await showDashboard();
});

// Clear error on type
inputUrl.addEventListener('input', () => {
  errorMsg.classList.add('hidden');
  inputUrl.classList.remove('border-destructive', 'ring-[3px]', 'ring-destructive/10');
});

// ─── Disconnect ───────────────────────────────────────────────────────────────

btnDisconnect.addEventListener('click', async () => {
  await chrome.storage.sync.remove(['sheetId', 'sheetUrl']);
  sheetId  = '';
  sheetUrl = '';
  inputUrl.value = '';
  showSetup();
});

// ─── Utility ──────────────────────────────────────────────────────────────────

function escHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ─── Init ─────────────────────────────────────────────────────────────────────

async function init(): Promise<void> {
  const stored = await chrome.storage.sync.get(['sheetId', 'sheetUrl']) as {
    sheetId?: string; sheetUrl?: string
  };

  if (stored.sheetId && stored.sheetUrl) {
    sheetId  = stored.sheetId;
    sheetUrl = stored.sheetUrl;
    await showDashboard();
  } else {
    showSetup();
  }
}

init();