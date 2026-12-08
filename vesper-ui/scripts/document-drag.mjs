/** Use the native document payload so Foundry and the game system handle the drop. */
export function documentDragData(game, tab, id, packId) {
  if (packId) {
    const pack = game.packs.get(packId);
    if (!pack?.visible || !pack.index?.has(id)) throw new Error('Questo documento non è più accessibile.');
    // dragstart must stay synchronous: the index is already loaded by the panel.
    return { type:pack.documentName, uuid:pack.getUuid(id) };
  }
  const document = { actors:game.actors, items:game.items, journal:game.journal }[tab]?.get(id);
  if (!document?.visible || (!game.user.isGM && !document.testUserPermission(game.user, 'LIMITED'))) {
    throw new Error('Questo documento non è più accessibile.');
  }
  return document.toDragData();
}

export function bindDocumentDrag(node, { data, notify, signal } = {}) {
  if (!data) return;
  node.draggable = true;
  node.classList.add('v-draggable');
  node.title = 'Apri documento · trascina sulla mappa o in una scheda';
  // Avoid the browser's image/URL payload when starting from the portrait.
  node.querySelectorAll('img').forEach(image => { image.draggable = false; });
  node.addEventListener('dragstart', event => {
    try {
      const payload = data();
      if (!payload?.type || !payload.uuid || !event.dataTransfer) throw new Error('Impossibile trascinare questo documento.');
      event.dataTransfer.setData('text/plain', JSON.stringify(payload));
      event.dataTransfer.effectAllowed = 'all';
      node.classList.add('is-dragging');
      event.stopPropagation();
    } catch (error) {
      event.preventDefault();
      notify?.(error.message || 'Impossibile trascinare questo documento.');
    }
  }, { signal });
  node.addEventListener('dragend', () => node.classList.remove('is-dragging'), { signal });
}

export function tokenPortrait(actor) {
  const src = actor.prototypeToken?.texture?.src;
  // Wildcards and videos cannot be displayed as an HTML image.
  return src && !src.includes('*') && !/\.(webm|mp4|m4v|ogg)(?:[?#]|$)/i.test(src) ? src : actor.img;
}
