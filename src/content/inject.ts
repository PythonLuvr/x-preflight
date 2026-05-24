import { mountPanel, openPanelWithDraft } from './panel';

// X uses two compose surfaces:
//   - the modal opened from the global "Post" button
//   - the inline composer on the home timeline
// Both share data-testid hooks. The textbox is data-testid="tweetTextarea_0",
// the toolbar (where we add the Pre-flight button) is data-testid="toolBar".

const BUTTON_ID = 'x-preflight-btn';
const BUTTON_LABEL = 'Pre-flight';

let panelMounted = false;

function findToolbars(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[data-testid="toolBar"]'));
}

function findDraftTextarea(toolbar: HTMLElement): HTMLElement | null {
  // Walk up to the closest composer container, then find the textbox inside.
  let node: HTMLElement | null = toolbar;
  for (let i = 0; i < 8 && node; i++) {
    const tb = node.querySelector<HTMLElement>('[data-testid^="tweetTextarea_"]');
    if (tb) return tb;
    node = node.parentElement;
  }
  return null;
}

function readDraft(textarea: HTMLElement): string {
  // X uses contenteditable Draft.js. innerText preserves the visible text.
  return (textarea.innerText ?? '').trim();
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
  btn.addEventListener('click', () => {
    const textarea = findDraftTextarea(toolbar);
    if (!textarea) {
      console.warn('[x-preflight] could not find draft textarea for toolbar', toolbar);
      return;
    }
    const draft = readDraft(textarea);
    if (!panelMounted) {
      mountPanel();
      panelMounted = true;
    }
    openPanelWithDraft(draft, textarea);
  });
  toolbar.appendChild(btn);
}

const observer = new MutationObserver(() => {
  for (const tb of findToolbars()) injectButton(tb);
});

observer.observe(document.body, { childList: true, subtree: true });

// Initial pass in case the toolbar is already present.
for (const tb of findToolbars()) injectButton(tb);

console.log('[x-preflight] content script loaded');
