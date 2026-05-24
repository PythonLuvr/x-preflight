import { loadSettings, saveSettings } from '../lib/settings';
import { scoreDraft } from '../lib/bridge';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

async function init() {
  const s = await loadSettings();
  $<HTMLInputElement>('daemonUrl').value = s.daemonUrl;
  $<HTMLInputElement>('bearer').value = s.bearer;
  $<HTMLSelectElement>('model').value = s.model;
  $<HTMLInputElement>('autoOpen').checked = s.autoOpen;
}

function setStatus(text: string, kind: 'ok' | 'err' | '') {
  const el = $('status');
  el.textContent = text;
  el.className = `status ${kind}`;
}

$('save').addEventListener('click', async () => {
  await saveSettings({
    daemonUrl: $<HTMLInputElement>('daemonUrl').value.trim(),
    bearer: $<HTMLInputElement>('bearer').value.trim(),
    model: $<HTMLSelectElement>('model').value as 'flash' | 'pro',
    autoOpen: $<HTMLInputElement>('autoOpen').checked,
  });
  setStatus('Saved.', 'ok');
});

$('test').addEventListener('click', async () => {
  await saveSettings({
    daemonUrl: $<HTMLInputElement>('daemonUrl').value.trim(),
    bearer: $<HTMLInputElement>('bearer').value.trim(),
    model: $<HTMLSelectElement>('model').value as 'flash' | 'pro',
  });
  setStatus('Testing pc-agent...', '');
  const settings = await loadSettings();
  const r = await scoreDraft('This is a test draft for the connection check. It is long enough to score so the pipeline runs end to end.', settings);
  if (r.ok) setStatus(`Connection ok. Scored test draft in ${r.durationMs}ms.`, 'ok');
  else setStatus(r.error.message, 'err');
});

void init();
