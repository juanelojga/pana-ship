const KEY = 'mock-notes';
const read = () => JSON.parse(localStorage.getItem(KEY) || '[]');
export function Trick({ id } = {}) {
  return {
    id,
    query: async (name) => {
      if (localStorage.mockMode === 'error') throw new Error('Request failed: 500');
      if (name === 'list_notes') return { ok: true, items: read() };
      throw new Error('Request failed: 404');
    },
    sendEvent: async (name, { text }) => {
      const items = read();
      items.push({ id: items.length + 1, text });
      localStorage.setItem(KEY, JSON.stringify(items));
      return { ok: true };
    },
    notify: async () => {},
  };
}
