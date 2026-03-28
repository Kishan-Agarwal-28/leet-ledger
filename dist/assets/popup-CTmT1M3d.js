(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),e.crossOrigin===`use-credentials`?t.credentials=`include`:e.crossOrigin===`anonymous`?t.credentials=`omit`:t.credentials=`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();function e(e){let t=e.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);return t?t[1]:null}var t=``,n=``;async function r(e){return chrome.runtime.sendMessage(e)}var i=e=>document.getElementById(e),a=i(`view-setup`),o=i(`view-dashboard`),s=i(`sheet-url`),c=i(`error-msg`),l=i(`btn-continue`),u=i(`btn-disconnect`),d=i(`sheet-label`),f=i(`problem-list`),p=i(`empty-state`),m=i(`loading-state`),h=i(`problem-count`);function g(){a.classList.remove(`hidden`),o.classList.add(`hidden`)}async function _(){a.classList.add(`hidden`),o.classList.remove(`hidden`),d.textContent=n.replace(`https://docs.google.com/spreadsheets/d/`,``).slice(0,24)+`…`,await v()}async function v(){m.classList.remove(`hidden`),p.classList.add(`hidden`),f.innerHTML=``;let e=await r({action:`listProblems`,sheetId:t});if(m.classList.add(`hidden`),!e.success){p.textContent=`Error: ${e.error??`Could not load problems.`}`,p.classList.remove(`hidden`);return}let n=e.data??[];if(h.textContent=`${n.length} problem${n.length===1?``:`s`} tracked`,n.length===0){p.textContent=`No problems saved yet. Visit LeetCode and hit Save!`,p.classList.remove(`hidden`);return}n.forEach(e=>f.appendChild(y(e)))}function y(e){let t=e.status===`Solved`,n=document.createElement(`div`);return n.className=`problem-row group`,n.dataset.url=e.url,n.innerHTML=`
    <div class="flex items-center justify-between gap-2">
      <a
        href="${e.url}"
        target="_blank"
        class="flex items-center gap-1.5 min-w-0 flex-1 hover:opacity-80 transition-opacity ${t?`line-through opacity-40`:``}"
      >
        <span class="text-[10px] text-muted-foreground shrink-0">#${e.number||`?`}</span>
        <span class="text-[11px] font-medium text-foreground truncate">${C(e.title)}</span>
      </a>
      <div class="flex items-center gap-1 shrink-0">
        ${t?``:`
          <button
            data-action="solve"
            class="action-btn solve-btn"
            title="Mark as solved"
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </button>
        `}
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
      <span class="text-[10px] text-muted-foreground">${e.dateAdded}</span>
      <span class="status-badge ${t?`solved`:`unsolved`}">${e.status}</span>
      ${e.dateSolved?`<span class="text-[10px] text-muted-foreground">· solved ${e.dateSolved}</span>`:``}
    </div>
  `,n.querySelector(`[data-action="solve"]`)?.addEventListener(`click`,()=>b(e.url,n)),n.querySelector(`[data-action="remove"]`)?.addEventListener(`click`,()=>x(e.url,n)),n}async function b(e,n){let i=n.querySelector(`[data-action="solve"]`);i&&(i.disabled=!0,i.style.opacity=`0.4`);let a=await r({action:`markSolved`,sheetId:t,problemUrl:e});a.success?await v():(i&&(i.disabled=!1,i.style.opacity=``),S(`Could not update: ${a.error??`Unknown error`}`,`error`))}async function x(e,n){let i=n.querySelector(`[data-action="remove"]`);i&&(i.disabled=!0,i.style.opacity=`0.4`);let a=await r({action:`removeProblem`,sheetId:t,problemUrl:e});a.success?(n.style.transition=`opacity 0.2s ease, transform 0.2s ease`,n.style.opacity=`0`,n.style.transform=`translateX(6px)`,n.addEventListener(`transitionend`,()=>{n.remove();let e=f.querySelectorAll(`.problem-row`).length;h.textContent=`${e} problem${e===1?``:`s`} tracked`,e===0&&(p.textContent=`No problems saved yet. Visit LeetCode and hit Save!`,p.classList.remove(`hidden`))},{once:!0})):(i&&(i.disabled=!1,i.style.opacity=``),S(`Could not remove: ${a.error??`Unknown error`}`,`error`))}function S(e,t){let n=document.getElementById(`status-banner`);n||(n=document.createElement(`div`),n.id=`status-banner`,o.appendChild(n)),n.textContent=e,n.className=`status-banner ${t}`,n.style.opacity=`1`,setTimeout(()=>{n&&(n.style.opacity=`0`)},3e3)}l.addEventListener(`click`,async()=>{let i=s.value.trim();if(!i.startsWith(`https://docs.google.com/spreadsheets/`)){c.classList.remove(`hidden`),s.classList.add(`border-destructive`,`ring-[3px]`,`ring-destructive/10`);return}c.classList.add(`hidden`),s.classList.remove(`border-destructive`,`ring-[3px]`,`ring-destructive/10`);let a=e(i);if(!a){c.textContent=`Could not extract sheet ID from this URL.`,c.classList.remove(`hidden`);return}l.disabled=!0,l.textContent=`Connecting…`;let o=await r({action:`init`,sheetId:a});if(!o.success){l.disabled=!1,l.innerHTML=`Continue <span class="btn-arrow">→</span>`,c.textContent=o.error??`Could not connect to sheet. Check sharing settings.`,c.classList.remove(`hidden`);return}await chrome.storage.sync.set({sheetId:a,sheetUrl:i}),t=a,n=i,l.disabled=!1,l.textContent=`Continue →`,await _()}),s.addEventListener(`input`,()=>{c.classList.add(`hidden`),s.classList.remove(`border-destructive`,`ring-[3px]`,`ring-destructive/10`)}),u.addEventListener(`click`,async()=>{await chrome.storage.sync.remove([`sheetId`,`sheetUrl`]),t=``,n=``,s.value=``,g()});function C(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}async function w(){let e=await chrome.storage.sync.get([`sheetId`,`sheetUrl`]);e.sheetId&&e.sheetUrl?(t=e.sheetId,n=e.sheetUrl,await _()):g()}w();