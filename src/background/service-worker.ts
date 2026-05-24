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

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});
