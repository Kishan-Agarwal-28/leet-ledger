var e=`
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
`,t={save:`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,check:`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,error:`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,saved:`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`},n={idle:{icon:t.save,label:`Save`},loading:{icon:``,label:`Saving...`},saved:{icon:t.saved,label:`Saved`},solved:{icon:t.check,label:`Solved`},error:{icon:t.error,label:`Retry`}};function r(){if(document.getElementById(`ll-styles`))return;let t=document.createElement(`style`);t.id=`ll-styles`,t.textContent=e,document.head.appendChild(t)}function i(e,t){document.getElementById(`ll-toast`)?.remove();let n=document.createElement(`div`);n.id=`ll-toast`,n.className=`ll-toast`,n.innerHTML=`<span class="ll-dot ${t}"></span>${e}`,document.body.appendChild(n),setTimeout(()=>{n.classList.add(`out`),n.addEventListener(`animationend`,()=>n.remove(),{once:!0})},2800)}function a(){let e=[`[data-cy="question-title"]`,`.text-title-large`,`a[href*="/problems/"] span`],t=``;for(let n of e){let e=document.querySelector(n);if(e?.textContent?.trim()){t=e.textContent.trim();break}}t||=document.title.split(` - `)[0].trim();let n=t.match(/^(\d+)\.\s+(.+)/),r=n?n[1]:``,i=n?n[2]:t;return i?{number:r,title:i,url:window.location.href}:null}function o(e,t){e.dataset.state=t;let{icon:r,label:i}=n[t];e.innerHTML=`${t===`loading`?`<span class="ll-spinner"></span>`:r}<span>${i}</span>`}async function s(e){return chrome.runtime.sendMessage(e)}async function c(e){let{state:t}=e.dataset;if(t===`loading`||t===`saved`||t===`solved`)return;let{sheetId:n}=await chrome.storage.sync.get(`sheetId`);if(!n){i(`Open the LeetLedger popup to connect your sheet first.`,`error`);return}let r=a();if(!r){i(`Could not read problem info from this page.`,`error`);return}o(e,`loading`);let c=await s({action:`bookmark`,sheetId:n,problem:r});c.success?(o(e,`saved`),i(`"${r.title}" saved to your sheet.`,`success`)):(o(e,`error`),i(c.error??`Failed to save.`,`error`),setTimeout(()=>o(e,`idle`),3e3))}function l(e=`idle`){let t=document.createElement(`button`);return t.className=`ll-btn`,o(t,e),t.addEventListener(`click`,e=>{e.preventDefault(),e.stopPropagation(),c(t)}),t}async function u(){try{let{sheetId:e}=await chrome.storage.sync.get(`sheetId`);if(!e)return`idle`;let t=a();if(!t)return`idle`;let n=await s({action:`checkProblem`,sheetId:e,problemUrl:t.url});return!n.success||!n.data||n.data.status===`Removed`?`idle`:n.data.status===`Solved`?`solved`:`saved`}catch{return`idle`}}async function d(){let e=document.querySelectorAll(`div.h-8.w-full.min-w-0.flex-1`),t=!1;for(let n of e){if(n.classList.contains(`ll-injected`))continue;n.classList.add(`ll-injected`);let e=await u();n.appendChild(l(e)),t=!0}return t}function f(){r(),new MutationObserver(async()=>{await d()&&console.log(`[LeetLedger] Button injected`)}).observe(document.body,{childList:!0,subtree:!0}),d()}f();