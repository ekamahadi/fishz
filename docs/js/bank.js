// Loads the approved Bahasa passages from the published packs (used by the game and the parent page).
// Relative URLs, so it works under GitHub Pages' /<repo>/ path and in local dev.
export async function loadPassages() {
  const manifest = await (await fetch('content/manifest.json', { cache: 'no-cache' })).json();
  const passages = [];
  for (const p of manifest.packs) {
    const pack = await (await fetch(p.url)).json();
    const items = pack.items.filter(i => i.review?.status === 'approved').map(i => ({ ...i, topicKey: `bahasa_indonesia/${i.topic}` }));
    for (const s of pack.stimuli) {
      const its = items.filter(i => i.stimulus_id === s.id);
      if (its.length) passages.push({ ...s, items: its });
    }
  }
  return passages;
}
