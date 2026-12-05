// Loads the approved passages of one subject from the published packs: Bahasa passages (bottles) or IPAS cards.
// Relative URLs, so it works under GitHub Pages' /<repo>/ path and in local dev.
export async function loadPassages(subject = 'bahasa_indonesia') {
  const manifest = await (await fetch('content/manifest.json', { cache: 'no-cache' })).json();
  const passages = [];
  for (const p of manifest.packs.filter(x => (x.subject ?? 'bahasa_indonesia') === subject)) {
    const pack = await (await fetch(p.url)).json();
    const items = pack.items.filter(i => i.review?.status === 'approved').map(i => ({ ...i, topicKey: `${subject}/${i.topic}` }));
    for (const s of pack.stimuli) {
      const its = items.filter(i => i.stimulus_id === s.id);
      if (its.length) passages.push({ ...s, items: its });
    }
  }
  return passages;
}
