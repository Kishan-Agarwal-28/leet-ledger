import {
  initSheet,
  bookmarkProblem,
  markSolved,
  removeProblem,
  listProblems,
  checkProblem,
} from './sheets';

import type { Message, MessageResponse } from './types';

// ─── Auth ─────────────────────────────────────────────────────────────────────

async function getToken(interactive = true): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(new Error(chrome.runtime.lastError?.message ?? 'Auth failed'));
      } else {
        resolve(token);
      }
    });
  });
}

// ─── Message handler ──────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener(
  (msg: Message, _sender, sendResponse: (r: MessageResponse) => void) => {
    handleMessage(msg)
      .then(data  => sendResponse({ success: true,  data }))
      .catch(err  => sendResponse({ success: false, error: String(err?.message ?? err) }));

    return true; // keeps the message channel open for async response
  },
);

async function handleMessage(msg: Message): Promise<unknown> {
  const token   = await getToken();
  const sheetId = msg.sheetId!;

  switch (msg.action) {
    case 'init':
      await initSheet(token, sheetId);
      return null;

    case 'bookmark':
      await bookmarkProblem(token, sheetId, msg.problem!);
      return null;

    case 'markSolved':
      await markSolved(token, sheetId, msg.problemUrl!);
      return null;

    case 'removeProblem':
      await removeProblem(token, sheetId, msg.problemUrl!);
      return null;

    case 'listProblems':
      return listProblems(token, sheetId);

    case 'checkProblem':
      return checkProblem(token, sheetId, msg.problemUrl!);

    default:
      throw new Error(`Unknown action: ${(msg as Message).action}`);
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

self.addEventListener('install',  () => (self as unknown as ServiceWorkerGlobalScope).skipWaiting());
self.addEventListener('activate', (e: Event) => {
  (e as ExtendableEvent).waitUntil(
    (self as unknown as ServiceWorkerGlobalScope).clients.claim()
  );
});