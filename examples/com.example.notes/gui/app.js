import { createApi } from './lib/api.js';
import { load, validate } from './lib/view.js';

export function start(trick, root = document) {
  const api = createApi(trick);
  const list = root.querySelector('#notes');
  const status = root.querySelector('#status');
  const form = root.querySelector('#add');

  async function refresh() {
    const s = await load(api);
    root.body.dataset.state = s.status;
    status.textContent = s.status === 'empty' ? 'No notes yet.' : s.message || '';
    list.replaceChildren(
      ...s.items.map((n) => {
        const li = root.createElement('li');
        li.textContent = n.text;
        return li;
      }),
    );
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = form.elements.text;
    const err = validate(input.value);
    if (err) {
      status.textContent = err;
      return;
    }
    await api.addNote(input.value.trim());
    input.value = '';
    await refresh();
  });

  window.addEventListener('message', (e) => {
    if (e.source !== window.parent) return;
    if (e.data?.type === 'mano-trick-data-changed') refresh();
  });
  return refresh();
}
