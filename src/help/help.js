// VSM10 beta — floating "?" help: pulsing button on every screen + popover with a Walker summary, a mini-tutorial,
// an example and a client-side search box. No network, no LLM. Preferences live in localStorage.
import { parseAppHash } from "../presentation/shared/appRouting.js?v=20260729-steering-master-nav-audit";
import { getLang } from "../i18n/i18n.js?v=20261214-vsm10-i18n3";
import { cardIdForRoute, SEARCH_INDEX, CARD_BY_ID, GLOSSARY } from "./helpData.js?v=20261214-vsm10-help3";
import { search } from "./helpSearch.js?v=20261214-vsm10-help3";
import { UI, renderCard, renderTerm, renderResults, renderVideo, cardFor } from "./helpView.js?v=20261214-vsm10-help3";

const HIDE_KEY = "vsm10-help-hidden";
const NOPULSE_KEY = "vsm10-help-nopulse";

const CSS = `
#vsm10-help{position:fixed;right:22px;bottom:22px;z-index:2147483000;font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#20242c}
#vsm10-help *{box-sizing:border-box}
#vsm10-help-btn{appearance:none;border:0;cursor:pointer;width:52px;height:52px;border-radius:50%;font:800 26px/1 system-ui,sans-serif;color:#fff;
 background:radial-gradient(circle at 30% 25%,#5aa2ff,#1263f6 62%,#0b3ea8);box-shadow:0 0 0 3px #fff,0 6px 20px rgba(18,99,246,.55),0 0 22px rgba(90,162,255,.8)}
#vsm10-help.is-pulse #vsm10-help-btn{animation:vsm10-pulse 2.2s ease-out infinite}
#vsm10-help-btn:hover{filter:brightness(1.1)}
#vsm10-help-btn:focus-visible,#vsm10-help button:focus-visible,#vsm10-help input:focus-visible,#vsm10-help a:focus-visible{outline:3px solid #ff9f1a;outline-offset:2px}
@keyframes vsm10-pulse{0%{box-shadow:0 0 0 3px #fff,0 0 0 0 rgba(18,99,246,.65),0 0 22px rgba(90,162,255,.8)}70%{box-shadow:0 0 0 3px #fff,0 0 0 20px rgba(18,99,246,0),0 0 22px rgba(90,162,255,.8)}100%{box-shadow:0 0 0 3px #fff,0 0 0 0 rgba(18,99,246,0),0 0 22px rgba(90,162,255,.8)}}
@media (prefers-reduced-motion:reduce){#vsm10-help.is-pulse #vsm10-help-btn{animation:none}}
#vsm10-help-pop{position:absolute;right:0;bottom:66px;width:min(430px,calc(100vw - 28px));max-height:min(74vh,680px);display:flex;flex-direction:column;background:#fff;border:1px solid #cbd5e3;border-radius:16px;box-shadow:0 18px 50px rgba(20,40,80,.28)}
#vsm10-help-pop[hidden]{display:none}
.vsm10-help-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:1px solid #e3e9f1;font-weight:700;color:#0b4dcc}
.vsm10-help-head button{appearance:none;border:0;background:#eef3fb;border-radius:8px;width:30px;height:30px;font-size:18px;cursor:pointer;color:#20242c}
.vsm10-help-body{overflow:auto;padding:12px 16px;flex:1 1 auto}
.vsm10-help-body h2{margin:0 0 8px;font-size:18px;line-height:1.25;outline:none}
.vsm10-help-body h3{margin:14px 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#606b7c}
.vsm10-help-body p{margin:0 0 6px}.vsm10-help-body ol,.vsm10-help-body ul{margin:0 0 6px;padding-left:20px}
.vsm10-help-example{background:#eaf6ef;border-left:3px solid #16835a;padding:6px 10px;border-radius:6px}
.vsm10-help-source{margin-top:10px;padding:8px 10px;background:#f7f9fc;border-radius:8px;font-size:12.5px;color:#475166}
.vsm10-help-source h3{margin-top:0}.vsm10-help-alt{color:#606b7c;margin-top:-4px}.vsm10-help-en{font-size:.72em;font-weight:400;color:#868e96;margin-left:.3em}
.vsm10-help-ask{padding:10px 16px;border-top:1px solid #e3e9f1;background:#fafcff}
.vsm10-help-ask input{width:100%;padding:9px 12px;border:1.5px solid #9fb4d6;border-radius:10px;font:inherit;background:#fff;color:#20242c}
.vsm10-help-results{list-style:none;padding:0!important}.vsm10-help-results li{margin:4px 0}
.vsm10-help-result{appearance:none;width:100%;text-align:left;border:1px solid #cbd5e3;background:#fff;border-radius:8px;padding:7px 10px;cursor:pointer;font:inherit;color:#20242c}
.vsm10-help-result:hover{background:#e8f1ff}.vsm10-help-kind{display:inline-block;font-size:11px;font-weight:700;color:#0b4dcc;background:#e8f1ff;border-radius:6px;padding:0 6px;margin-right:6px}
.vsm10-help-back{appearance:none;border:0;background:none;color:#0b4dcc;cursor:pointer;padding:0 0 8px;font:inherit;text-decoration:underline}
.vsm10-help-foot{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:8px 16px;border-top:1px solid #e3e9f1;font-size:12px;color:#606b7c}
.vsm10-help-foot label{display:inline-flex;gap:6px;align-items:center;cursor:pointer;white-space:nowrap}
#vsm10-help .vsm10-help-foot input[type=checkbox]{appearance:auto!important;width:15px!important;height:15px!important;min-width:0!important;margin:0!important;padding:0!important;flex:none;accent-color:#1263f6;box-shadow:none!important;background:none!important}
.vsm10-help-foot button{appearance:none;border:0;background:none;color:#0b4dcc;text-decoration:underline;cursor:pointer;font:inherit;padding:0}
.vsm10-help-video a{color:#0b4dcc;font-size:12.5px}
#vsm10-help-show{appearance:none;border:1px solid #cbd5e3;background:#fff;color:#0b4dcc;border-radius:999px;padding:4px 12px;font:600 12px/1.4 system-ui,sans-serif;cursor:pointer;opacity:.85}
@media (max-width:560px){#vsm10-help{right:12px;bottom:12px}#vsm10-help-pop{position:fixed;left:8px;right:8px;bottom:76px;width:auto}}
`;

function lsGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
function lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (_) { /* ignore */ } }

export function currentCardId() {
  try { return cardIdForRoute(parseAppHash(window.location.hash)); } catch (_) { return "generic"; }
}

export function bootHelp(doc = document) {
  if (doc.getElementById("vsm10-help")) return;
  const lang = getLang() === "en" ? "en" : "ru";
  const t = UI[lang];
  const style = doc.createElement("style");
  style.id = "vsm10-help-css";
  style.textContent = CSS;
  doc.head.appendChild(style);

  const root = doc.createElement("div");
  root.id = "vsm10-help";
  root.setAttribute("data-no-i18n", "");
  root.setAttribute("lang", lang);
  doc.body.appendChild(root);

  let open = false;
  let view = { kind: "route" };   // route | card:id | term:id | results
  let lastQuery = "";

  function html() {
    const hidden = lsGet(HIDE_KEY) === "1";
    if (hidden) return '<button type="button" id="vsm10-help-show">' + t.show + "</button>";
    return (
      '<button type="button" id="vsm10-help-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="vsm10-help-pop" aria-label="' + t.button + '" title="' + t.button + ' (?)">?</button>' +
      '<div id="vsm10-help-pop" role="dialog" aria-modal="false" aria-labelledby="vsm10-help-title" hidden>' +
        '<div class="vsm10-help-head"><span>' + t.title + '</span><button type="button" id="vsm10-help-close" aria-label="' + t.close + '">×</button></div>' +
        '<div class="vsm10-help-body" id="vsm10-help-content" tabindex="0"></div>' +
        '<form class="vsm10-help-ask" role="search" id="vsm10-help-form"><label class="vsm10-sr" for="vsm10-help-q" style="position:absolute;left:-9999px">' + t.askLabel + '</label>' +
          '<input id="vsm10-help-q" type="search" autocomplete="off" placeholder="' + t.ask + '" aria-label="' + t.askLabel + '"></form>' +
        '<div class="vsm10-help-foot"><label><input type="checkbox" id="vsm10-help-pulse"> ' + t.pulse + '</label><button type="button" id="vsm10-help-hide">' + t.hide + '</button><span>' + t.hint + '</span></div>' +
      "</div>"
    );
  }

  function paint() {
    const el = root.querySelector("#vsm10-help-content");
    if (!el) return;
    let body = "";
    if (view.kind === "results") {
      body = '<button type="button" class="vsm10-help-back" id="vsm10-help-back">' + t.back + "</button>" + renderResults(search(SEARCH_INDEX, lastQuery), lang, lastQuery);
    } else if (view.kind === "term") {
      const term = GLOSSARY.find((g) => g.id === view.id);
      body = '<button type="button" class="vsm10-help-back" id="vsm10-help-back">' + t.back + "</button>" + (term ? renderTerm(term, lang) : "");
    } else {
      const id = view.kind === "card" ? view.id : currentCardId();
      body = (view.kind === "card" ? '<button type="button" class="vsm10-help-back" id="vsm10-help-back">' + t.back + "</button>" : "") + renderCard(cardFor(id), lang);
    }
    el.innerHTML = body + renderVideo(lang) + '<p class="vsm10-help-source" style="margin-top:8px">' + t.licence + "</p>";
    el.scrollTop = 0;
  }

  function setOpen(next, focusTitle = true) {
    open = next;
    const btn = root.querySelector("#vsm10-help-btn");
    const pop = root.querySelector("#vsm10-help-pop");
    if (!btn || !pop) return;
    btn.setAttribute("aria-expanded", String(open));
    pop.hidden = !open;
    if (open) {
      paint();
      if (focusTitle) { const h = pop.querySelector("#vsm10-help-title"); (h || pop.querySelector("#vsm10-help-q")).focus({ preventScroll: true }); }
    }
  }

  function render() {
    root.innerHTML = html();
    root.classList.toggle("is-pulse", lsGet(NOPULSE_KEY) !== "1");
    const show = root.querySelector("#vsm10-help-show");
    if (show) show.addEventListener("click", () => { lsSet(HIDE_KEY, null); render(); });
    const btn = root.querySelector("#vsm10-help-btn");
    if (!btn) return;
    btn.addEventListener("click", () => { view = { kind: "route" }; setOpen(!open); });
    root.querySelector("#vsm10-help-close").addEventListener("click", () => { setOpen(false); btn.focus(); });
    root.querySelector("#vsm10-help-hide").addEventListener("click", () => { lsSet(HIDE_KEY, "1"); open = false; render(); const s = root.querySelector("#vsm10-help-show"); if (s) s.focus(); });
    const pulse = root.querySelector("#vsm10-help-pulse");
    pulse.checked = lsGet(NOPULSE_KEY) !== "1";
    pulse.addEventListener("change", () => { lsSet(NOPULSE_KEY, pulse.checked ? null : "1"); root.classList.toggle("is-pulse", pulse.checked); });
    const form = root.querySelector("#vsm10-help-form");
    const input = root.querySelector("#vsm10-help-q");
    let timer = 0;
    const run = () => {
      lastQuery = input.value.trim();
      view = lastQuery ? { kind: "results" } : { kind: "route" };
      paint();
    };
    input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 120); });
    form.addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(timer); run(); });
    root.querySelector("#vsm10-help-content").addEventListener("click", (e) => {
      const r = e.target.closest(".vsm10-help-result");
      if (r) { view = r.dataset.kind === "card" ? { kind: "card", id: r.dataset.id } : { kind: "term", id: r.dataset.id }; paint(); const h = root.querySelector("#vsm10-help-title"); if (h) h.focus({ preventScroll: true }); return; }
      if (e.target.closest("#vsm10-help-back")) { view = { kind: "route" }; input.value = ""; paint(); }
    });
    if (open) setOpen(true, false);
  }

  doc.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (e.target && e.target.isContentEditable);
    if (e.key === "Escape" && open) { setOpen(false); const b = root.querySelector("#vsm10-help-btn"); if (b) b.focus(); return; }
    if (e.key === "?" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (lsGet(HIDE_KEY) === "1") { lsSet(HIDE_KEY, null); render(); }
      view = { kind: "route" }; setOpen(true); e.preventDefault();
    }
  });
  window.addEventListener("hashchange", () => { if (open && view.kind !== "results") { view = { kind: "route" }; paint(); } });
  render();
}
