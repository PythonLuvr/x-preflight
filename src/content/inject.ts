import { mountPanel, openPanelWithDraft } from './panel';

// X uses two compose surfaces:
//   - the modal opened from the global "Post" button
//   - the inline composer on the home timeline
// Both share `data-testid="tweetTextarea_0"` for the editable region, and
// `data-testid="toolBar"` for the action row. The toolbar can render
// inside a portal or shift around with A/B tests, so we never depend on
// finding it. The textarea is the canonical anchor.

const BUTTON_ID = 'x-preflight-btn';
const BUTTON_LABEL = 'Pre-flight';

let panelMounted = false;

function ensurePanel() {
  if (!panelMounted) {
    mountPanel();
    panelMounted = true;
  }
}

function findActiveTextarea(): HTMLElement | null {
  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-testid^="tweetTextarea_"]'));
  if (all.length === 0) return null;
  // prefer the textarea that is visible AND focused, then visible, then first.
  const focused = all.find(el => el === document.activeElement);
  if (focused) return focused;
  const visible = all.find(el => el.getBoundingClientRect().height > 0);
  return visible ?? all[0];
}

function readDraft(textarea: HTMLElement): string {
  return (textarea.innerText ?? '').trim();
}

function triggerPreflight() {
  const textarea = findActiveTextarea();
  if (!textarea) {
    console.warn('[x-preflight] no compose textarea found on page');
    ensurePanel();
    // Open panel with a clear message so user knows what to do
    openPanelWithDraft('', document.body);
    return;
  }
  ensurePanel();
  openPanelWithDraft(readDraft(textarea), textarea);
}

// === In-page pill button (best-effort fallback / discovery) ===

function findToolbars(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-testid="toolBar"]'));
}

function injectButton(toolbar: HTMLElement) {
  if (toolbar.querySelector(`#${BUTTON_ID}`)) return;
  const btn = document.createElement('button');
  btn.id = BUTTON_ID;
  btn.type = 'button';
  btn.textContent = BUTTON_LABEL;
  btn.setAttribute('aria-label', 'Pre-flight score this draft');
  Object.assign(btn.style, {
    marginLeft: '8px',
    padding: '6px 12px',
    borderRadius: '9999px',
    border: '1px solid currentColor',
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    opacity: '0.9',
  } satisfies Partial<CSSStyleDeclaration>);
  btn.addEventListener('mouseenter', () => (btn.style.opacity = '1'));
  btn.addEventListener('mouseleave', () => (btn.style.opacity = '0.9'));
  btn.addEventListener('click', triggerPreflight);
  toolbar.appendChild(btn);
  console.log('[x-preflight] injected pill button into toolbar');
}

const observer = new MutationObserver(() => {
  for (const tb of findToolbars()) injectButton(tb);
});
observer.observe(document.body, { childList: true, subtree: true });
for (const tb of findToolbars()) injectButton(tb);

// === Listen for the toolbar-icon trigger from the service worker ===

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'preflight:trigger') {
    triggerPreflight();
    sendResponse({ ok: true });
    return false;
  }
  return false;
});

// === Keyboard shortcut: Ctrl+Shift+P (or Cmd+Shift+P on Mac) ===

document.addEventListener('keydown', e => {
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
    const ta = findActiveTextarea();
    if (ta) {
      e.preventDefault();
      triggerPreflight();
    }
  }
});

console.log('[x-preflight] content script loaded');
