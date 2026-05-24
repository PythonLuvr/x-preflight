import { scoreDraft } from '../lib/bridge';
import { loadSettings } from '../lib/settings';

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'preflight:score' && typeof msg.draft === 'string') {
    (async () => {
      const settings = await loadSettings();
      const result = await scoreDraft(msg.draft, settings);
      sendResponse(result);
    })();
    return true; // keep channel open for async response
  }
  if (msg?.type === 'preflight:openOptions') {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }
  return false;
});

// Clicking the toolbar icon: if we're on x.com or twitter.com, ask the
// content script to run Pre-flight against the active draft. Otherwise
// open the options page.
chrome.action.onClicked.addListener(async tab => {
  const url = tab.url ?? '';
  const onX = /^https:\/\/(x|twitter)\.com\//.test(url);
  if (!onX || !tab.id) {
    chrome.runtime.openOptionsPage();
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'preflight:trigger' });
  } catch {
    // Content script may not be loaded (e.g. page loaded before extension
    // install). Fall back to opening options so the user gets a clear path.
    chrome.runtime.openOptionsPage();
  }
});
