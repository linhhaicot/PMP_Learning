import { mount } from './dom.js';

export function startRouter(ctx, routes, root) {
  async function render() {
    ctx.cleanups.splice(0).forEach((fn) => fn());
    const [path, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
    const screen = routes[path || 'home'] ?? routes.home;
    mount(root, await screen(ctx, rest.map(decodeURIComponent)));
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  return render();
}

export const go = (path) => { location.hash = '#/' + path; };
