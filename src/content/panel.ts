import { DIMENSION_LABELS, finalScore, scoreColor, WEIGHTS } from '../lib/scoring';
import type { BridgeResult } from '../lib/bridge';
import type { Dimension, ScoreResponse } from '../lib/types';

let root: HTMLElement | null = null;
let currentTextarea: HTMLElement | null = null;
let currentDraft = '';
const MIN_DRAFT_CHARS = 20;

const PANEL_ID = 'x-preflight-panel';

export function mountPanel(): void {
  if (document.getElementById(PANEL_ID)) return;
  const host = document.createElement('div');
  host.id = PANEL_ID;
  Object.assign(host.style, {
    position: 'fixed',
    top: '0',
    right: '0',
    width: '380px',
    maxWidth: '95vw',
    height: '100vh',
    zIndex: '2147483647',
    background: 'var(--xpf-bg, #15202b)',
    color: 'var(--xpf-fg, #e7e9ea)',
    boxShadow: '-2px 0 16px rgba(0,0,0,0.4)',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    fontSize: '14px',
    display: 'none',
    flexDirection: 'column',
    overflow: 'hidden',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(host);
  root = host;

  // detect theme. X sets color-scheme on html
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  host.style.setProperty('--xpf-bg', dark ? '#15202b' : '#ffffff');
  host.style.setProperty('--xpf-fg', dark ? '#e7e9ea' : '#0f1419');
  host.style.setProperty('--xpf-muted', dark ? '#71767b' : '#536471');
  host.style.setProperty('--xpf-border', dark ? '#2f3336' : '#eff3f4');
  host.style.setProperty('--xpf-accent', '#1d9bf0');
}

export function openPanelWithDraft(draft: string, textarea: HTMLElement | null): void {
  if (!root) return;
  currentDraft = draft;
  currentTextarea = textarea;
  root.style.display = 'flex';
  if (draft.trim().length < MIN_DRAFT_CHARS) {
    renderEmptyDraft();
    return;
  }
  renderLoading();
  void runScore();
}

function renderEmptyDraft(): void {
  if (!root) return;
  root.innerHTML = `
    ${header()}
    <div style="padding:20px 16px; color:var(--xpf-fg);">
      <div style="font-weight:600; margin-bottom:8px;">No draft to score yet.</div>
      <div style="font-size:13px; color:var(--xpf-muted); line-height:1.5;">
        Click into the X compose box, type your draft (at least ${MIN_DRAFT_CHARS} characters), then click the extension icon again — or use <kbd style="padding:1px 6px; border:1px solid var(--xpf-border); border-radius:4px; font-family:monospace;">Ctrl+Shift+P</kbd>.
      </div>
    </div>`;
  bindCommon();
}

function closePanel(): void {
  if (root) root.style.display = 'none';
}

function header(): string {
  return `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-bottom:1px solid var(--xpf-border);">
      <div style="font-weight:700; font-size:15px;">X Pre-flight</div>
      <button id="xpf-close" aria-label="Close" style="background:transparent; border:0; color:var(--xpf-fg); font-size:20px; cursor:pointer; line-height:1; padding:4px 8px;">&times;</button>
    </div>`;
}

function renderLoading(): void {
  if (!root) return;
  root.innerHTML = `
    ${header()}
    <div style="padding:24px 16px; color:var(--xpf-muted);">
      <div>Scoring your draft via local Gemini...</div>
      <div style="margin-top:12px; font-size:12px;">${escapeHtml(truncate(currentDraft, 200))}</div>
    </div>`;
  bindCommon();
}

function renderError(message: string, kind?: string): void {
  if (!root) return;
  const showOptions = kind === 'no_bearer' || kind === 'unauthorized' || kind === 'daemon_unreachable';
  root.innerHTML = `
    ${header()}
    <div style="padding:16px;">
      <div style="color:#f4212e; font-weight:600; margin-bottom:8px;">Could not score draft.</div>
      <div style="color:var(--xpf-fg); font-size:13px; white-space:pre-wrap;">${escapeHtml(message)}</div>
      ${showOptions ? `<button id="xpf-open-options" style="margin-top:16px; background:var(--xpf-accent); color:white; border:0; border-radius:9999px; padding:8px 16px; font-weight:600; cursor:pointer;">Open extension settings</button>` : ''}
      <button id="xpf-retry" style="margin-top:12px; margin-left:8px; background:transparent; color:var(--xpf-fg); border:1px solid var(--xpf-border); border-radius:9999px; padding:8px 16px; font-weight:600; cursor:pointer;">Retry</button>
    </div>`;
  bindCommon();
  root.querySelector('#xpf-open-options')?.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'preflight:openOptions' });
  });
  root.querySelector('#xpf-retry')?.addEventListener('click', () => {
    renderLoading();
    void runScore();
  });
}

function renderResult(result: ScoreResponse, durationMs: number): void {
  if (!root) return;
  const total = finalScore(result.scores);
  const color = scoreColor(total);
  const colorHex = color === 'green' ? '#00ba7c' : color === 'yellow' ? '#ffd400' : '#f4212e';

  const dims = (Object.keys(WEIGHTS) as Dimension[]).map(dim => {
    const v = Math.max(0, Math.min(10, result.scores[dim] ?? 0));
    const isPenalty = WEIGHTS[dim] < 0;
    const barColor = isPenalty ? '#f4212e' : 'var(--xpf-accent)';
    const pct = Math.round((v / 10) * 100);
    return `
      <div style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:3px;">
          <span>${escapeHtml(DIMENSION_LABELS[dim])}</span>
          <span style="color:var(--xpf-muted);">${v}/10</span>
        </div>
        <div style="height:6px; background:var(--xpf-border); border-radius:3px; overflow:hidden;">
          <div style="height:100%; width:${pct}%; background:${barColor};"></div>
        </div>
        <div style="font-size:11px; color:var(--xpf-muted); margin-top:3px;">${escapeHtml(result.rationale[dim] ?? '')}</div>
      </div>`;
  }).join('');

  const suggestions = result.suggestions.filter(s => s.rewrite.trim()).map((s, i) => `
    <div style="border:1px solid var(--xpf-border); border-radius:8px; padding:10px; margin-bottom:10px;">
      <div style="white-space:pre-wrap; font-size:13px; line-height:1.4;">${escapeHtml(s.rewrite)}</div>
      <div style="font-size:11px; color:var(--xpf-muted); margin-top:6px;">${escapeHtml(s.reason)}</div>
      <button data-suggestion-index="${i}" class="xpf-use" style="margin-top:8px; background:var(--xpf-accent); color:white; border:0; border-radius:9999px; padding:6px 14px; font-weight:600; cursor:pointer; font-size:12px;">Use this</button>
    </div>`).join('');

  root.innerHTML = `
    ${header()}
    <div style="overflow-y:auto; flex:1;">
      <div style="padding:20px 16px 12px; text-align:center; border-bottom:1px solid var(--xpf-border);">
        <div style="font-size:56px; font-weight:800; color:${colorHex}; line-height:1;">${total}</div>
        <div style="font-size:12px; color:var(--xpf-muted); margin-top:4px;">out of 100 &middot; ${durationMs}ms</div>
      </div>
      <div style="padding:14px 16px;">
        <div style="font-weight:700; font-size:13px; margin-bottom:10px;">Breakdown</div>
        ${dims}
      </div>
      <div style="padding:6px 16px 16px;">
        <div style="font-weight:700; font-size:13px; margin-bottom:10px;">Suggestions</div>
        ${suggestions || '<div style="color:var(--xpf-muted); font-size:12px;">No rewrites suggested.</div>'}
        <button id="xpf-rescore" style="margin-top:8px; background:transparent; color:var(--xpf-fg); border:1px solid var(--xpf-border); border-radius:9999px; padding:8px 16px; font-weight:600; cursor:pointer; width:100%;">Re-score edited draft</button>
      </div>
    </div>`;

  bindCommon();
  root.querySelectorAll<HTMLButtonElement>('.xpf-use').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.suggestionIndex);
      const rewrite = result.suggestions[idx]?.rewrite;
      if (rewrite && currentTextarea) replaceDraftText(currentTextarea, rewrite);
    });
  });
  root.querySelector('#xpf-rescore')?.addEventListener('click', () => {
    if (!currentTextarea) return;
    currentDraft = (currentTextarea.innerText ?? '').trim();
    renderLoading();
    void runScore();
  });
}

function bindCommon(): void {
  root?.querySelector('#xpf-close')?.addEventListener('click', closePanel);
}

async function runScore(): Promise<void> {
  if (currentTextarea) currentDraft = (currentTextarea.innerText ?? '').trim();
  const result = await chrome.runtime.sendMessage<unknown, BridgeResult>({
    type: 'preflight:score',
    draft: currentDraft,
  });
  if (result.ok) renderResult(result.result, result.durationMs);
  else renderError(result.error.message, result.error.kind);
}

function replaceDraftText(textarea: HTMLElement, text: string): void {
  // X compose box is a Draft.js contenteditable. The robust way to inject text
  // while triggering React's onChange is to focus, select all, and use the
  // beforeinput / execCommand path.
  textarea.focus();
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(textarea);
  sel.removeAllRanges();
  sel.addRange(range);
  // execCommand insertText still fires Draft.js input handlers reliably as of 2025-2026.
  document.execCommand('insertText', false, text);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + '...' : s;
}
