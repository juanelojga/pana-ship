// Pure: data in, screen state out. No DOM, no SDK.
export async function load(api) {
  try {
    const items = await api.listNotes();
    return items.length ? { status: 'ready', items } : { status: 'empty', items: [] };
  } catch (e) {
    console.error(e);
    return { status: 'error', items: [], message: "Couldn't load your notes. Try again." };
  }
}

export function validate(text) {
  const t = text.trim();
  if (!t) return 'Write something first.';
  if (t.length > 500) return 'Keep it under 500 characters.';
  return null;
}
