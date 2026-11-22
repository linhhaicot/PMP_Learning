import { h, mount } from './dom.js';

const safeDecode = (s) => {
  try { return decodeURIComponent(s); } catch { return s; }
};

export function startRouter(ctx, routes, root) {
  let renderToken = 0;
  async function render() {
    const token = ++renderToken;
    ctx.cleanups.splice(0).forEach((fn) => fn());
    const [path, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
    const key = path || 'home';
    const screen = Object.hasOwn(routes, key) ? routes[key] : routes.home;
    let node;
    try {
      node = await screen(ctx, rest.map(safeDecode));
    } catch (e) {
      node = h('div', { class: 'screen' },
        h('p', { class: 'error' }, 'Something went wrong: ' + e.message),
        h('a', { href: '#/' }, 'Home'));
    }
    if (token !== renderToken) return;
    mount(root, node);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  return render();
}

export const go = (path) => { location.hash = '#/' + path; };
