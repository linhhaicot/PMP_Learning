import { h } from './dom.js';

export const barRow = (label, percent, sub) => {
  const w = Math.max(0, Math.min(100, Number(percent) || 0));
  return h('div', { class: 'barrow' },
    h('span', {}, label),
    h('div', { class: 'track' }, h('div', { class: 'fill', style: `width:${w}%` })),
    h('span', {}, sub));
};
