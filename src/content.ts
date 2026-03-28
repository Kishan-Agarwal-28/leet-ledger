// ─── content.ts ──────────────────────────────────────────────────────────────
// Injected into leetcode.com/problems/* pages.
// Reads the current problem, injects a button, communicates with background.ts
// ─────────────────────────────────────────────────────────────────────────────

import type { Message, MessageResponse, Problem, SavedProblem } from '../src/types';

// ─── Styles ───────────────────────────────────────────────────────────────────

const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Geist+Mono:wght@500;600&display=swap');

.ll-btn {
  all: unset;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 10px;
  height: 26px;
  font-family: 'Geist Mono', monospace;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  border-radius: 6px;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  transition: opacity 0.15s ease, transform 0.1s ease, background 0.15s ease;
  margin-left: 8px;
  flex-shrink: 0;
}
.ll-btn:active { transform: scale(0.95); }

.ll-btn[data-state="idle"] {
  background: rgba(255,255,255,0.06);
  color: rgba(255,255,255,0.75);
  border: 1px solid rgba(255,255,255,0.12);
}
.ll-btn[data-state="idle"]:hover {
  background: rgba(255,255,255,0.10);
  color: rgba(255,255,255,0.95);
}
.ll-btn[data-state="loading"] {
  background: rgba(255,255,255,0.04);
  color: rgba(255,255,255,0.35);
  border: 1px solid rgba(255,255,255,0.08);
  pointer-events: none;
}
.ll-btn[data-state="saved"] {
  background: rgba(255,255,255,0.04);
  color: rgba(255,255,255,0.40);
  border: 1px solid rgba(255,255,255,0.08);
  pointer-events: none;
}
.ll-btn[data-state="solved"] {
  background: rgba(74,222,128,0.08);
  color: rgba(74,222,128,0.70);
  border: 1px solid rgba(74,222,128,0.20);
  pointer-events: none;
}
.ll-btn[data-state="error"] {
  background: rgba(239,68,68,0.08);
  color: rgba(239,68,68,0.70);
  border: 1px solid rgba(239,68,68,0.20);
}

@keyframes ll-spin { to { transform: rotate(360deg); } }
.ll-spinner {
  width: 10px; height: 10px;
  border: 1.5px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: ll-spin 0.6s linear infinite;
  flex-shrink: 0;
}

@keyframes ll-toast-in  { from { opacity:0; transform:translateY(8px) translateX(-50%); } to { opacity:1; transform:translateY(0) translateX(-50%); } }
@keyframes ll-toast-out { from { opacity:1; transform:translateY(0) translateX(-50%); }  to { opacity:0; transform:translateY(8px) translateX(-50%); } }

.ll-toast {
  position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
  z-index: 99999;
  display: inline-flex; align-items: center; gap: 8px;
  padding: 9px 14px;
  background: #1a1a1a;
  border: 1px solid #333;
  border-radius: 8px;
  font-family: 'Geist Mono', monospace;
  font-size: 11.5px; font-weight: 500;
  color: #e5e5e5;
  letter-spacing: 0.01em;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  white-space: nowrap;
  animation: ll-toast-in 0.2s ease both;
}
.ll-toast.out { animation: ll-toast-out 0.2s ease both; }
.ll-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
.ll-dot.success { background: #4ade80; }
.ll-dot.error   { background: #f87171; }
`;

// ─── Icons ────────────────────────────────────────────────────────────────────

const ICON = {
  save:  `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  check: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  error: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  saved: `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
};

type BtnState = 'idle' | 'loading' | 'saved' | 'solved' | 'error';

const STATE_LABEL: Record<BtnState, { icon: string; label: string }> = {
  idle:    { icon: ICON.save,  label: 'Save'      },
  loading: { icon: '',         label: 'Saving...' },
  saved:   { icon: ICON.saved, label: 'Saved'     },
  solved:  { icon: ICON.check, label: 'Solved'    },
  error:   { icon: ICON.error, label: 'Retry'     },
};

// ─── Style injection ──────────────────────────────────────────────────────────

function injectStyles(): void {
  if (document.getElementById('ll-styles')) return;
  const el = document.createElement('style');
  el.id = 'll-styles';
  el.textContent = STYLES;
  document.head.appendChild(el);
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function toast(msg: string, type: 'success' | 'error'): void {
  document.getElementById('ll-toast')?.remove();
  const el = document.createElement('div');
  el.id = 'll-toast';
  el.className = 'll-toast';
  el.innerHTML = `<span class="ll-dot ${type}"></span>${msg}`;
  document.body.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    el.addEventListener('animationend', () => el.remove(), { once: true });
  }, 2800);
}

// ─── Problem extraction ───────────────────────────────────────────────────────

function extractProblem(): Problem | null {
  // LeetCode renders the problem number + title in a heading
  // Try several known selectors (they change often)
  const selectors = [
    '[data-cy="question-title"]',
    '.text-title-large',
    'a[href*="/problems/"] span',
  ];

  let rawTitle = '';
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el?.textContent?.trim()) {
      rawTitle = el.textContent.trim();
      break;
    }
  }

  if (!rawTitle) {
    // Fallback: parse document.title → "Two Sum - LeetCode" or "1. Two Sum - LeetCode"
    rawTitle = document.title.split(' - ')[0].trim();
  }

  // Extract number + title if format is "N. Title"
  const numbered = rawTitle.match(/^(\d+)\.\s+(.+)/);
  const number   = numbered ? numbered[1] : '';
  const title    = numbered ? numbered[2] : rawTitle;

  if (!title) return null;

  return { number, title, url: window.location.href };
}

// ─── Button ───────────────────────────────────────────────────────────────────

function setState(btn: HTMLButtonElement, state: BtnState): void {
  btn.dataset.state = state;
  const { icon, label } = STATE_LABEL[state];
  const spinner = state === 'loading' ? '<span class="ll-spinner"></span>' : icon;
  btn.innerHTML = `${spinner}<span>${label}</span>`;
}

async function send<T>(msg: Message): Promise<MessageResponse<T>> {
  return chrome.runtime.sendMessage(msg);
}

async function handleClick(btn: HTMLButtonElement): Promise<void> {
  const { state } = btn.dataset;
  if (state === 'loading' || state === 'saved' || state === 'solved') return;

  const { sheetId } = await chrome.storage.sync.get('sheetId') as { sheetId?: string };
  if (!sheetId) {
    toast('Open the LeetLedger popup to connect your sheet first.', 'error');
    return;
  }

  const problem = extractProblem();
  if (!problem) {
    toast('Could not read problem info from this page.', 'error');
    return;
  }

  setState(btn, 'loading');

  const res = await send<null>({
    action: 'bookmark',
    sheetId,
    problem,
  });

  if (res.success) {
    setState(btn, 'saved');
    toast(`"${problem.title}" saved to your sheet.`, 'success');
  } else {
    setState(btn, 'error');
    toast(res.error ?? 'Failed to save.', 'error');
    // Reset to idle after 3s so they can retry
    setTimeout(() => setState(btn, 'idle'), 3000);
  }
}

function createButton(initialState: BtnState = 'idle'): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.className = 'll-btn';
  setState(btn, initialState);
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    handleClick(btn);
  });
  return btn;
}

// ─── Check if this problem is already saved ───────────────────────────────────

async function getInitialState(): Promise<BtnState> {
  try {
    const { sheetId } = await chrome.storage.sync.get('sheetId') as { sheetId?: string };
    if (!sheetId) return 'idle';

    const problem = extractProblem();
    if (!problem) return 'idle';

    const res = await send<SavedProblem | null>({
      action: 'checkProblem',
      sheetId,
      problemUrl: problem.url,
    });

    if (!res.success || !res.data) return 'idle';

    if (res.data.status === 'Removed') return 'idle';

    return res.data.status === 'Solved' ? 'solved' : 'saved';
  } catch {
    return 'idle';
  }
}
// ─── Injection ────────────────────────────────────────────────────────────────

async function tryInjecting(): Promise<boolean> {
  const targets = document.querySelectorAll<HTMLElement>('div.h-8.w-full.min-w-0.flex-1');
  let injected = false;

  for (const target of targets) {
    if (target.classList.contains('ll-injected')) continue;

    target.classList.add('ll-injected');

    const initialState = await getInitialState();
    target.appendChild(createButton(initialState));
    injected = true;
  }

  return injected;
}
// ─── Init ─────────────────────────────────────────────────────────────────────

function init(): void {
  injectStyles();

  const observer = new MutationObserver(async () => {
    const injected = await tryInjecting();
    if (injected) console.log('[LeetLedger] Button injected');
  });

  observer.observe(document.body, { childList: true, subtree: true });
  tryInjecting();
}

init();