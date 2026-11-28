import { h } from './dom.js';

export const canSpeak = () =>
  typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.SpeechSynthesisUtterance !== 'undefined';

// Reads text aloud with the device's English voice. Only called from a user tap.
export function speak(text) {
  if (!canSpeak()) return;
  try {
    const utterance = new globalThis.SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    globalThis.speechSynthesis.cancel();
    globalThis.speechSynthesis.speak(utterance);
  } catch { /* speech is unavailable; nothing to do */ }
}

// The speaker button, or null when the browser cannot speak.
export function speakerButton(text) {
  if (!canSpeak()) return null;
  return h('button', {
    class: 'speaker', type: 'button', 'aria-label': 'Pronounce',
    onClick: (e) => { e.stopPropagation(); speak(text); },
  }, '🔊');
}
