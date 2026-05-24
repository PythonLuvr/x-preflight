import { mountPanel, openPanelWithDraft } from './panel';

// X uses two compose surfaces:
//   - the modal opened from the global "Post" button
//   - the inline composer on the home timeline
// Both share `data-testid="tweetTextarea_0"` for the editable region, and
// `data-testid="toolBar"` for the action row. The toolbar can render
// inside a portal or shift around with A/B tests, so we never depend on
// finding it. The textarea is the canonical anchor.

const BUTTON_ID = 'x-preflight-btn';

const ICON_SVG = `
<svg viewBox="0 0 20 20" width="20" height="20" fill="none" aria-hidden="true">
  <path d="M5 5 L15 15 M15 5 L5 15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="15.5" cy="4.5" r="2.8" fill="#00ba7c"/>
</svg>`;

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
  // X compose toolbar layout (flex row):
  //   [image][GIF][poll][...] [audience+Post wrapper, margin-left:auto]
  // We want to land at the end of the icon row, just before whichever
  // sibling contains the Post button. Walk up from the Post button until
  // its parent is the toolbar, that direct child is our insertion anchor.
  const postBtn = toolbar.querySelector<HTMLElement>(
    '[data-testid="tweetButton"], [data-testid="tweetButtonInline"]'
  );
  let insertBefore: HTMLElement | null = null;
  if (postBtn) {
    let node: HTMLElement | null = postBtn;
    while (node && node.parentElement !== toolbar) node = node.parentElement;
    insertBefore = node;
  }

  const btn = document.createElement('button');
  btn.id = BUTTON_ID;
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Pre-flight score this draft');
  btn.title = 'Pre-flight (Ctrl+Shift+P)';
  btn.innerHTML = ICON_SVG;
  Object.assign(btn.style, {
    width: '34px',
    height: '34px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0',
    marginInline: '2px',
    borderRadius: '9999px',
    border: '0',
    background: 'transparent',
    color: 'rgb(29, 155, 240)',
    cursor: 'pointer',
    transition: 'background-color 120ms',
  } satisfies Partial<CSSStyleDeclaration>);
  btn.addEventListener('mouseenter', () => {
    btn.style.backgroundColor = 'rgba(29, 155, 240, 0.1)';
  });
  btn.addEventListener('mouseleave', () => {
    btn.style.backgroundColor = 'transparent';
  });
  btn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    triggerPreflight();
  });
  if (insertBefore && insertBefore.parentElement === toolbar) {
    toolbar.insertBefore(btn, insertBefore);
    console.log('[x-preflight] injected icon button before Post wrapper');
  } else {
    toolbar.appendChild(btn);
    console.log('[x-preflight] injected icon button at end of toolbar (no Post sibling found)');
  }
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
