// VSM10 beta — lightweight runtime localization layer (no dependencies).
// Translates rendered UI text in the main document and in every same-origin iframe.
// It never touches stored data: only text nodes and a few presentation attributes are rewritten.
import { RU, RU_PATTERNS } from "./ru.js?v=20261214-vsm10-i18n2";

export const LANG_KEY = "vsm10-lang";
const ATTRS = ["title", "aria-label", "placeholder", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);

export function getLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "ru" || saved === "en") return saved;
  } catch (_) { /* storage unavailable */ }
  // Automated browsers (existing VSM7 test-suite) default to the original English UI.
  if (typeof navigator !== "undefined" && navigator.webdriver) return "en";
  return "ru";
}

export function setLang(lang) {
  try { localStorage.setItem(LANG_KEY, lang === "en" ? "en" : "ru"); } catch (_) { /* ignore */ }
}

const compiledPatterns = RU_PATTERNS.map(([source, replacement]) => [new RegExp("^" + source + "$"), replacement]);

export function translateText(text, dict = RU, patterns = compiledPatterns) {
  if (typeof text !== "string") return null;
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized || !/[A-Za-z]/.test(normalized)) return null;
  let out = Object.prototype.hasOwnProperty.call(dict, normalized) ? dict[normalized] : null;
  if (out === null) {
    for (const [re, replacement] of patterns) {
      if (re.test(normalized)) {
        out = normalized.replace(re, (...groups) => {
          const g = groups.slice(1, -2);
          return replacement.replace(/\$(\d)/g, (_, i) => {
            const v = g[Number(i) - 1] ?? "";
            const t = Object.prototype.hasOwnProperty.call(dict, v) ? dict[v] : v;
            return t;
          });
        });
        break;
      }
    }
  }
  if (out === null) return null;
  const lead = text.match(/^\s*/)[0];
  const trail = text.match(/\s*$/)[0];
  return lead + out + trail;
}

// Exports (Word/Excel): translate fixed headings and column titles only; user data and file names stay as they are.
// Active only in a browser page that is in Russian mode, so unit tests and the English mode are unaffected.
let exportLang = null;
export function translateForExport(text) {
  if (typeof text !== "string" || typeof document === "undefined") return text;
  if (exportLang === null) exportLang = getLang();
  if (exportLang !== "ru") return text;
  const t = translateText(text);
  return t === null ? text : t;
}

// Raster images with English text have a Russian twin next to them (see docs/ru-glossary.md).
const IMAGE_SWAP = [["step1-recursion-segmentation.jpg", "step1-recursion-segmentation.ru.svg"]];
function localizeImage(el) {
  if (el.tagName !== "IMG") return;
  const src = el.getAttribute("src") || "";
  for (const [from, to] of IMAGE_SWAP) {
    if (src.includes(from) && !src.includes(to)) { el.setAttribute("src", src.replace(from, to)); break; }
  }
}

function translateNode(node) {
  if (node.nodeType === 3) {
    const parent = node.parentElement;
    if (!parent || SKIP_TAGS.has(parent.tagName) || parent.closest("[data-no-i18n],[contenteditable='true']")) return;
    const t = translateText(node.nodeValue);
    if (t !== null && t !== node.nodeValue) node.nodeValue = t;
    return;
  }
  if (node.nodeType !== 1) return;
  if (SKIP_TAGS.has(node.tagName) || node.hasAttribute("data-no-i18n")) return;
  for (const a of ATTRS) {
    const v = node.getAttribute(a);
    if (v) { const t = translateText(v); if (t !== null && t !== v) node.setAttribute(a, t); }
  }
  if (node.tagName === "INPUT" && (node.type === "button" || node.type === "submit") && node.value) {
    const t = translateText(node.value); if (t !== null) node.value = t;
  }
  if (node.tagName === "IFRAME") hookFrame(node);
  localizeImage(node);
  const walker = node.ownerDocument.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = walker.nextNode();
  while (n) {
    if (n.nodeType === 3) translateNode(n);
    else {
      if (SKIP_TAGS.has(n.tagName)) { n = nextSkipping(walker, n); continue; }
      for (const a of ATTRS) {
        const v = n.getAttribute(a);
        if (v) { const t = translateText(v); if (t !== null && t !== v) n.setAttribute(a, t); }
      }
      if (n.tagName === "IFRAME") hookFrame(n);
      localizeImage(n);
    }
    n = walker.nextNode();
  }
}

function nextSkipping(walker, el) {
  let n = walker.nextNode();
  while (n && el.contains(n)) n = walker.nextNode();
  return n;
}

const hooked = new WeakSet();
function hookFrame(frame) {
  const tryInstall = () => {
    try {
      const doc = frame.contentDocument;
      if (doc && doc.body) installOn(doc);
    } catch (_) { /* cross-origin: ignore */ }
  };
  if (!hooked.has(frame)) {
    hooked.add(frame);
    frame.addEventListener("load", tryInstall);
  }
  tryInstall();
}

const installedDocs = new WeakSet();
export function installOn(doc) {
  if (!doc || installedDocs.has(doc)) return;
  installedDocs.add(doc);
  doc.documentElement.lang = "ru";
  doc.documentElement.setAttribute("data-vsm10-lang", "ru");
  const root = doc.body || doc.documentElement;
  translateNode(root);
  const observer = new (doc.defaultView || window).MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") translateNode(r.target);
      else if (r.type === "attributes") {
        const v = r.target.getAttribute(r.attributeName);
        if (v) { const t = translateText(v); if (t !== null && t !== v) r.target.setAttribute(r.attributeName, t); }
      } else r.addedNodes.forEach(translateNode);
    }
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

const TOGGLE_CSS = `
#vsm10-lang{display:inline-flex;flex:none;align-items:center;gap:8px;margin-right:4px}
#vsm10-lang .vsm10-lang-pill{display:inline-flex;border:2px solid #d9480f;border-radius:999px;overflow:hidden;background:#fff4e6;box-shadow:0 0 0 3px rgba(217,72,15,.15)}
#vsm10-lang .vsm10-lang-pill button{appearance:none;border:0;margin:0;background:transparent;min-width:40px;cursor:pointer;padding:6px 12px;font:700 13px/1.2 system-ui,sans-serif;letter-spacing:.04em;color:#d9480f}
#vsm10-lang .vsm10-lang-pill button.is-active{background:#d9480f;color:#fff}
#vsm10-lang .vsm10-lang-pill button:focus-visible{outline:2px solid #1c7ed6;outline-offset:-2px}
#vsm10-lang a.vsm10-lang-more{font:500 12px/1.2 system-ui,sans-serif;color:inherit;opacity:.8;text-decoration:none;border-bottom:1px dashed currentColor;white-space:nowrap}
#vsm10-lang a.vsm10-lang-more:hover{opacity:1}
@media (max-width:640px){#vsm10-lang a.vsm10-lang-more .vsm10-lang-more-text{display:none}}
`;

export function googleTranslateUrl(href, target = "en") {
  return "https://translate.google.com/translate?sl=auto&tl=" + encodeURIComponent(target) + "&u=" + encodeURIComponent(href);
}

function injectToggle(doc, lang) {
  const bar = doc.querySelector(".topbar-actions") || doc.querySelector("header.topbar");
  if (!bar || doc.getElementById("vsm10-lang")) return;
  if (!doc.getElementById("vsm10-lang-css")) {
    const st = doc.createElement("style");
    st.id = "vsm10-lang-css";
    st.textContent = TOGGLE_CSS;
    doc.head.appendChild(st);
  }
  const wrap = doc.createElement("div");
  wrap.id = "vsm10-lang";
  wrap.setAttribute("data-no-i18n", "");
  wrap.setAttribute("translate", "no");
  const pill = doc.createElement("div");
  pill.className = "vsm10-lang-pill";
  pill.setAttribute("role", "group");
  pill.setAttribute("aria-label", "Язык интерфейса / Interface language");
  for (const [code, label, title] of [["ru", "RU", "Русский интерфейс"], ["en", "EN", "English interface"]]) {
    const b = doc.createElement("button");
    b.type = "button";
    b.id = "vsm10-lang-" + code;
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-pressed", String(code === lang));
    if (code === lang) b.className = "is-active";
    b.addEventListener("click", () => {
      if (code === lang) return;
      setLang(code);
      doc.defaultView.location.reload();
    });
    pill.appendChild(b);
  }
  const more = doc.createElement("a");
  more.className = "vsm10-lang-more";
  more.id = "vsm10-lang-more";
  more.target = "_blank";
  more.rel = "noopener";
  more.href = googleTranslateUrl(doc.defaultView.location.href);
  more.addEventListener("mouseenter", () => { more.href = googleTranslateUrl(doc.defaultView.location.href); });
  more.addEventListener("focus", () => { more.href = googleTranslateUrl(doc.defaultView.location.href); });
  more.title = "Открыть эту страницу через Google Переводчик (выберите язык там). Можно также включить встроенный переводчик браузера: правый клик → «Перевести». / Open this page via Google Translate, or use your browser's built-in translate.";
  more.innerHTML = '🌐 <span class="vsm10-lang-more-text">Другие языки / Other languages</span>';
  wrap.appendChild(pill);
  wrap.appendChild(more);
  bar.insertBefore(wrap, bar.firstChild);
}

// Terms of the model (S1–S5, R0/R±n, SCT-ids, VSM, RASIC…) must stay intact when the page
// is machine-translated by the browser or Google Translate.
const NO_TRANSLATE_RE = /^(S[1-5]\*?|S3\*|R0|R[+\-−]\d|SCT-\d+|SCT|SCTs|VSM\d*( beta)?|RASIC|E2E|KBC|KPIs?|[1-9][a-z])$/;
function markNoTranslate(root) {
  if (!root || !root.ownerDocument && root.nodeType !== 9) return;
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n = walker.nextNode();
  while (n) {
    const el = n.parentElement;
    if (el && !el.hasAttribute("translate") && NO_TRANSLATE_RE.test(n.nodeValue.trim())) el.setAttribute("translate", "no");
    n = walker.nextNode();
  }
}

export function bootI18n(doc = document) {
  const lang = getLang();
  let scheduled = false;
  const keep = () => {
    injectToggle(doc, lang);
    if (scheduled) return;
    scheduled = true;
    (doc.defaultView.requestAnimationFrame || setTimeout)(() => { scheduled = false; markNoTranslate(doc.body); });
  };
  new MutationObserver(keep).observe(doc.documentElement, { childList: true, subtree: true });
  keep();
  if (lang === "ru") installOn(doc);
  return lang;
}
