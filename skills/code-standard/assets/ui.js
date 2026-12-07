// ui.js v4 — house UI helpers (code-standard skill). Framework-free ES module.
// Copied into each project; fix it in skillbook first, then copy again.

/**
 * Observer store: change state with set() (or mutate, then notify()); every subscriber
 * runs once after the current task, so several changes in one click render once.
 */
export function createStore(state) {
  const listeners = new Set();
  let queued = false;
  function notify() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      for (const listener of listeners) listener(state);
    });
  }
  return {
    state,
    notify,
    set(patch) {
      Object.assign(state, patch);
      notify();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Element by id. */
export const $ = (id) => document.getElementById(id);

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Text made safe to put inside HTML (content and attribute values). */
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** "5 min ago", "3 h ago", or a date for anything older than a day. ts in Unix seconds. */
export function ago(ts) {
  if (!ts) return "";
  const s = Date.now() / 1000 - ts;
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
  if (s < 86400) return Math.round(s / 3600) + " h ago";
  const opts = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
  return new Date(ts * 1000).toLocaleString([], opts);
}

const API_TIMEOUT_MS = 15000;

/**
 * JSON request under api/, relative to the page. A body is sent as JSON, which the
 * server's CSRF check expects. A non-2xx answer throws an Error with its error text;
 * no answer within 15 s throws "No answer from the server" (pass opts.signal to override).
 * A redirect (the gate sent it to sign-in) or a 401 means the session is gone: the
 * session-ended overlay takes the page, then it throws.
 */
export async function api(path, opts) {
  const headers = { Accept: "application/json" };
  if (opts?.body) headers["Content-Type"] = "application/json";
  const signal = opts?.signal ?? AbortSignal.timeout(API_TIMEOUT_MS);
  let r;
  try {
    r = await fetch("api/" + path, { headers, ...opts, signal });
  } catch (e) {
    if (e.name === "TimeoutError") throw new Error("No answer from the server", { cause: e });
    throw e;
  }
  if (r.redirected || r.status === 401) {
    sessionEnded();
    throw new Error(SESSION_ENDED);
  }
  const body = await r.json().catch(() => ({ error: r.statusText }));
  if (!r.ok) throw new Error(body.error || r.statusText);
  return body;
}

const SESSION_ENDED = "Session ended";
const SESSION_SECONDS = 10;
let sessionOver = false;

/**
 * Cover the page (blurred) with "Session ended" and reload after a countdown: the
 * gate then sends the browser to sign in (or to its 2FA check) and back. Once only.
 */
export function sessionEnded() {
  if (sessionOver) return;
  sessionOver = true;
  const box = document.createElement("div");
  box.className = "sess";
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-label", SESSION_ENDED);
  const kicker = Object.assign(document.createElement("span"),
    { className: "kicker", textContent: "Security policy" });
  const title = Object.assign(document.createElement("div"),
    { className: "sesstitle", textContent: SESSION_ENDED });
  const text = document.createElement("div");
  text.className = "sub";
  const now = Object.assign(document.createElement("button"),
    { type: "button", className: "btn primary", textContent: "Sign in now" });
  box.append(kicker, title, text, now);
  document.body.append(box);
  now.focus();

  let left = SESSION_SECONDS;
  const show = () => { text.textContent = `Signing in again in ${left} s`; };
  show();
  const tick = setInterval(() => {
    left -= 1;
    show();
    if (left <= 0) location.reload();
  }, 1000);
  now.addEventListener("click", () => {
    clearInterval(tick);
    location.reload();
  });
}

/**
 * Keep --top-h equal to the sticky band's height (ui.css .stick), so the table's
 * column titles stick right under it whatever wraps or shows in the band.
 */
export function stickyTop(band) {
  const set = () => document.documentElement.style.setProperty("--top-h", band.offsetHeight + "px");
  new ResizeObserver(set).observe(band);
  set();
}

/** Whole number from an input within [min, max], else null; shows/hides errEl. */
export function intInRange(input, min, max, errEl) {
  const n = Number(input.value);
  const ok = Number.isInteger(n) && n >= min && n <= max;
  if (errEl) errEl.hidden = ok;
  return ok ? n : null;
}

const SPINNER = '<span class="spinner" aria-hidden="true"></span>';

/**
 * Run `work` with the button disabled, showing a spinner and `text` ("Applying");
 * the button comes back as it was, success or error. Returns what `work` returns.
 */
export async function withBusy(button, text, work) {
  const label = button.textContent;
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.innerHTML = `${SPINNER} ${esc(text)}`;
  try {
    return await work();
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.textContent = label;
  }
}

/** A full-width "loading" row with a spinner, for a table body that is being fetched. */
export const loadingRow = (text, cols) =>
  `<tr><td colspan="${cols}" class="empty" aria-busy="true">${SPINNER} ${esc(text)}</td></tr>`;

/** A full-width message row (loading, empty, error) for a table body. */
export const messageRow = (text, cols, cls = "empty") =>
  `<tr><td colspan="${cols}" class="${cls}">${esc(text)}</td></tr>`;

/** Rows into a table body (built off-screen, inserted once), or one message row when there are none. */
export function fillBody(tbody, items, makeRow, emptyText, cols) {
  if (!items.length) {
    tbody.innerHTML = messageRow(emptyText, cols);
    return;
  }
  const frag = document.createDocumentFragment();
  for (const item of items) frag.append(makeRow(item));
  tbody.replaceChildren(frag);
}

/**
 * Append a <td> holding trusted HTML (escape data first with esc).
 * opts.clip: one line with ellipsis; opts.title: tooltip.
 */
export function cell(tr, html, opts = {}) {
  const td = document.createElement("td");
  td.innerHTML = html;
  if (opts.clip) td.className = "clip";
  if (opts.title) td.title = opts.title;
  tr.appendChild(td);
  return td;
}

/**
 * A switch button (.toggle). It carries data-action; handle clicks once on the
 * container (event delegation) instead of one listener per switch.
 */
export function toggle(action, label, on, changed = false, disabled = false) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = changed ? "toggle changed" : "toggle";
  b.dataset.action = action;
  b.setAttribute("role", "switch");
  b.setAttribute("aria-checked", on);
  b.setAttribute("aria-label", label);
  b.disabled = disabled;
  return b;
}

/** Mark one button of a group pressed (segmented control), by a predicate. */
export function setPressed(selector, isOn) {
  for (const b of document.querySelectorAll(selector)) b.setAttribute("aria-pressed", isOn(b));
}

/** Show #banner (role=status) as an error. */
export function showError(e) {
  const banner = $("banner");
  banner.className = "banner err";
  banner.textContent = e?.message || String(e);
  banner.hidden = false;
}
