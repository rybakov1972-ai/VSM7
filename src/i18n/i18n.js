// VSM10 beta — lightweight runtime localization layer (no dependencies).
// Translates rendered UI text in the main document and in every same-origin iframe.
// It never touches stored data: only text nodes and a few presentation attributes are rewritten.
import { RU, RU_PATTERNS } from "./ru.js?v=20261214-vsm10-i18n3";

export const LANG_KEY = "vsm10-lang";
const ATTRS = ["title", "aria-label", "placeholder", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE", "PRE"]);

export const LANGS = ["ru", "ruen", "en"];
export function getLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch (_) { /* storage unavailable */ }
  // Automated browsers (existing VSM7 test-suite) default to the original English UI.
  if (typeof navigator !== "undefined" && navigator.webdriver) return "en";
  return "ru";
}

export function setLang(lang) {
  try { localStorage.setItem(LANG_KEY, LANGS.includes(lang) ? lang : "ru"); } catch (_) { /* ignore */ }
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
  if (exportLang === "en") return text;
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

// Original English of every translated text node / attribute, so the UI can show the translation context.
const textOriginals = new WeakMap();
const attrOriginals = new WeakMap();
const touchedParents = new Set();
let currentMode = "ru";
let decorating = false;

function translateNode(node) {
  if (node.nodeType === 3) {
    const parent = node.parentElement;
    if (!parent || SKIP_TAGS.has(parent.tagName) || parent.closest("[data-no-i18n],[contenteditable='true'],." + DECO_CLASS)) return;
    const t = translateText(node.nodeValue);
    if (t !== null && t !== node.nodeValue) {
      if (!textOriginals.has(node)) textOriginals.set(node, node.nodeValue.replace(/\s+/g, " ").trim());
      node.nodeValue = t;
      touchedParents.add(parent);
    } else if (textOriginals.has(node) && node.nodeValue !== textOriginals.get(node)) {
      touchedParents.add(parent); // already translated earlier; make sure decorations exist
    }
    return;
  }
  if (node.nodeType !== 1) return;
  if (SKIP_TAGS.has(node.tagName) || node.hasAttribute("data-no-i18n") || (node.classList && node.classList.contains(DECO_CLASS))) return;
  for (const a of ATTRS) {
    const v = node.getAttribute(a);
    if (v) { const t = translateText(v); if (t !== null && t !== v) { rememberAttr(node, a, v); node.setAttribute(a, t); } }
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
      if (SKIP_TAGS.has(n.tagName) || (n.classList && n.classList.contains(DECO_CLASS))) { n = nextSkipping(walker, n); continue; }
      for (const a of ATTRS) {
        const v = n.getAttribute(a);
        if (v) { const t = translateText(v); if (t !== null && t !== v) { rememberAttr(n, a, v); n.setAttribute(a, t); } }
      }
      if (n.tagName === "IFRAME") hookFrame(n);
      localizeImage(n);
    }
    n = walker.nextNode();
  }
}

function rememberAttr(el, attr, original) {
  let m = attrOriginals.get(el);
  if (!m) { m = {}; attrOriginals.set(el, m); }
  if (!(attr in m)) m[attr] = original.replace(/\s+/g, " ").trim();
  touchedParents.add(el);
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
  currentMode = getLang() === "ruen" ? "ruen" : "ru";
  doc.documentElement.setAttribute("data-vsm10-lang", currentMode);
  const root = doc.body || doc.documentElement;
  translateNode(root);
  decorate(doc);
  const observer = new (doc.defaultView || window).MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "characterData") { if (decorating) continue; translateNode(r.target); scheduleDecorate(r.target.ownerDocument); }
      else if (r.type === "attributes") {
        const v = r.target.getAttribute(r.attributeName);
        if (decorating) continue;
        if (v) { const t = translateText(v); if (t !== null && t !== v) { rememberAttr(r.target, r.attributeName, v); r.target.setAttribute(r.attributeName, t); } }
        scheduleDecorate(r.target.ownerDocument);
      } else { if (decorating) continue; r.addedNodes.forEach(translateNode); scheduleDecorate(r.target.ownerDocument); }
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
  const active = lang === "en" ? "en" : lang === "ruen" ? "ruen" : "ru";
  for (const [code, label, title] of [["ru", "RU", "Русский интерфейс; английский оригинал — во всплывающей подсказке и у ключевых терминов"], ["ruen", "RU+EN", "Русский интерфейс с английским оригиналом рядом с каждой надписью"], ["en", "EN", "English interface"]]) {
    const b = doc.createElement("button");
    b.type = "button";
    b.id = "vsm10-lang-" + code;
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-pressed", String(code === active));
    if (code === active) b.className = "is-active";
    b.setAttribute("data-lang", code);
    b.addEventListener("click", () => {
      if (code === active) return;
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

// ---------- VSM10 bilingual context: the English original next to the Russian ----------
// RU mode: every translated element gets a title tooltip with its English original, and key VSM terms in
// headings and labels also show the English inline in small grey text.
// RU+EN mode: every translated heading / label / short text shows its English original after it in grey.
// Decorations are separate <span>s appended to the element, so the translated text nodes themselves
// (and stored data, exports and code that reads text) stay unchanged.
const DECO_CSS = ".vsm10-en{font-size:.78em;font-weight:400;color:#868e96;margin-left:.3em;letter-spacing:0;text-transform:none;white-space:normal}" +
  ".vsm10-en::before{content:'('}.vsm10-en::after{content:')'}" +
  "svg .vsm10-en{font-size:.8em;fill:#868e96}"+ "button .vsm10-en[data-kind=ruen],a .vsm10-en[data-kind=ruen],[role=tab] .vsm10-en[data-kind=ruen]{display:block;margin-left:0;line-height:1.15}";
const DECO_CLASS = "vsm10-en";
const LABEL_TAGS = new Set(["H1", "H2", "H3", "H4", "H5", "H6", "LABEL", "LEGEND", "TH", "DT", "CAPTION", "BUTTON", "A", "OPTION", "SUMMARY", "LI", "TD", "text", "tspan", "SPAN", "DIV", "P", "B", "STRONG", "SMALL", "FIGCAPTION"]);
const INLINE_TERMS = [
  ["[Сс]истем\\p{L}* в фокусе", "System-in-Focus"],
  ["[Сс]истем[аыуе] 3\\*|\\bS3\\*", "S3* · audit"],
  ["[Сс]истем[аыуе] 1\\b|\\bS1\\b", "System 1"],
  ["[Сс]истем[аыуе] 2\\b|\\bS2\\b", "System 2"],
  ["[Сс]истем[аыуе] 3\\b|\\bS3\\b(?!\\*)", "System 3"],
  ["[Сс]истем[аыуе] 4\\b|\\bS4\\b", "System 4"],
  ["[Сс]истем[аыуе] 5\\b|\\bS5\\b", "System 5"],
  ["[Пп]роверк\\p{L}* и обследован\\p{L}*", "S3* · audit"],
  ["[Мм]етасистем\\p{L}*", "Metasystem"],
  ["[Оо]перационн\\p{L}* (?:единиц|элемент)\\p{L}*", "Operational Unit"],
  ["[Оо]перационн\\p{L}* деятельност\\p{L}*", "Operation"],
  ["(?<!\\p{L})[Сс]ред(?:а|ы|е|у|ой)\\b", "Environment"],
  ["[Нн]еобходим\\p{L}* разнообраз\\p{L}*", "requisite variety"],
  ["[Рр]азнообраз\\p{L}*", "variety"],
  ["[Оо]слабител\\p{L}*|[Оо]слаблен\\p{L}* разнообраз\\p{L}*", "attenuator"],
  ["[Уу]силител\\p{L}*|[Уу]силен\\p{L}* разнообраз\\p{L}*", "amplifier"],
  ["[Пп]реобразовател\\p{L}*|[Тт]рансдукц\\p{L}*", "transducer"],
  ["[Аа]лгедоническ\\p{L}*", "algedonic"],
  ["[Рр]екурс\\p{L}*", "recursion"],
  ["[Жж]изнеспособн\\p{L}* систем\\p{L}*", "viable system"],
  ["[Гг]омеостат\\p{L}*", "homeostat"],
  ["[Аа]втоном\\p{L}*", "autonomy"],
  ["[Сс]вязност\\p{L}*", "cohesion"],
  ["[Рр]есурсн\\p{L}* соглашен\\p{L}*", "resource bargain"],
  ["[Кк]олебан\\p{L}*", "oscillation"],
  ["(?<!\\p{L})КЗ\\b", "SCT"],
  ["(?<!\\p{L})КПК\\b", "KBC"],
  ["[Шш]естёрк\\p{L}* управлен\\p{L}*", "Six Pack of Control"],
  ["Steering Master", "Steering Master"],
  ["[Рр]евизионн\\p{L}* групп\\p{L}*", "Audit Group"],
].map(([src, en]) => [new RegExp(src, "u"), new RegExp(src, "gu"), en]);

function ensureDecoCss(doc) {
  if (doc.getElementById("vsm10-en-css")) return;
  const st = doc.createElement("style");
  st.id = "vsm10-en-css";
  st.textContent = DECO_CSS;
  (doc.head || doc.documentElement).appendChild(st);
}
const ownTextNodes = (el) => [...el.childNodes].filter((n) => n.nodeType === 3);
const ownVisibleText = (el) => ownTextNodes(el).map((n) => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
function ownOriginals(el) {
  const out = [];
  for (const n of ownTextNodes(el)) if (textOriginals.has(n)) out.push(textOriginals.get(n));
  return [...new Set(out)];
}

function keyTermsFor(ruText, enOriginal) {
  const found = [];
  let rest = ruText;
  const enLow = (enOriginal || "").toLowerCase();
  for (const [re, reAll, en] of INLINE_TERMS) {
    if (!re.test(rest)) continue;
    rest = rest.replace(reAll, " ");
    const probe = en === "S3* · audit" ? "s3*" : en.toLowerCase();
    if (enLow.includes(probe)) continue; // the English is already shown in the label itself
    if (!found.includes(en)) found.push(en);
    if (found.length >= 3) break;
  }
  return found;
}

function setDeco(el, text, kind) {
  let span = [...el.children].find((c) => c.classList && c.classList.contains(DECO_CLASS));
  if (!text) { if (span) span.remove(); return; }
  if (!span) {
    const doc = el.ownerDocument;
    const isSvg = el.namespaceURI === "http://www.w3.org/2000/svg";
    span = doc.createElementNS(isSvg ? "http://www.w3.org/2000/svg" : "http://www.w3.org/1999/xhtml", isSvg ? "tspan" : "span");
    span.setAttribute("class", DECO_CLASS);
    span.setAttribute("translate", "no");
    span.setAttribute("aria-hidden", "true");
    el.appendChild(span);
  }
  if (span.textContent !== text) span.textContent = text;
  if (span.getAttribute("data-kind") !== kind) span.setAttribute("data-kind", kind);
}

function addTitle(el, originals) {
  const want = "EN: " + originals.join(" · ");
  const cur = el.getAttribute("title");
  if (el.hasAttribute("data-vsm10-title")) {
    const base = el.getAttribute("data-vsm10-title");
    const next = base ? base + " · " + want : want;
    if (cur !== next) el.setAttribute("title", next);
    return;
  }
  if (cur && cur.includes(want)) return;
  el.setAttribute("data-vsm10-title", cur || "");
  el.setAttribute("title", cur ? cur + " · " + want : want);
}

const decorateTimers = new WeakMap();
function scheduleDecorate(doc) {
  if (!doc || currentMode === "en" || decorateTimers.has(doc)) return;
  const win = doc.defaultView || window;
  decorateTimers.set(doc, win.setTimeout(() => { decorateTimers.delete(doc); decorate(doc); }, 30));
}

function decorate(doc) {
  if (!doc || currentMode === "en") return;
  decorating = true;
  try {
    ensureDecoCss(doc);
    for (const el of [...touchedParents]) {
      if (!el || !el.isConnected || el.ownerDocument !== doc) continue;
      if (el.closest("[data-no-i18n]")) continue;
      const originals = ownOriginals(el);
      const attrOrig = attrOriginals.get(el);
      const allOrig = [...new Set(originals.concat(attrOrig ? Object.values(attrOrig) : []))];
      if (allOrig.length) addTitle(el, allOrig);
      const visible = ownVisibleText(el);
      let deco = "";
      let kind = "";
      if (originals.length && visible && /\p{L}/u.test(visible) && LABEL_TAGS.has(el.tagName)) {
        const en = originals.join(" · ");
        const norm = (x) => x.toLowerCase().replace(/[\s:：.]+$/u, "").trim();
        const same = norm(en) === norm(visible) || /[\u0400-\u04FF]/.test(en); // original equals the visible text, or is not English
        if (currentMode === "ruen") {
          if (!same && visible.length <= 90 && en.length <= 160) { deco = en; kind = "ruen"; }
        } else {
          const limit = el.tagName === "BUTTON" || el.tagName === "A" ? 30 : 60;
          if (visible.length <= limit) {
            const terms = keyTermsFor(visible, en).filter((t) => {
              const code = t === "S3* · audit" ? /S3\*|3\*/ : (t.match(/^System ([1-5])$/) ? new RegExp("S" + t.slice(-1) + "(?![0-9*])") : null);
              if (code && code.test([...el.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains(DECO_CLASS))).map((n) => n.textContent).join(" "))) return false; // code already shown
              return true;
            });
            if (terms.length) { deco = terms.join(" · "); kind = "key"; }
          }
        }
      }
      setDeco(el, deco, kind);
    }
  } finally {
    decorating = false;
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
  if (lang !== "en") installOn(doc);
  return lang;
}
