const dragStates=new WeakMap();

/** The touch engine drags portraits while the text column keeps native scrolling. */
export function adaptDocumentDrag(node,tablet){
  let state=dragStates.get(node);
  if(!state){const handle=node.querySelector('.v-avatar,.v-work-picture');if(!handle)return;state={handle,draggable:node.draggable,handleDraggable:handle.draggable,title:node.title,handleTitle:handle.title};dragStates.set(node,state);}
  node.draggable=tablet?false:state.draggable;
  state.handle.draggable=tablet?true:state.handleDraggable;
  state.handle.classList.toggle('v-touch-drag-handle',tablet);
  state.handle.title=tablet?'Trascina il ritratto sulla mappa o in una scheda':state.handleTitle;
  node.title=tablet?'Apri scheda · scorri sul nome, trascina il ritratto':state.title;
}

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
  if(node.closest('.is-tablet'))adaptDocumentDrag(node,true);
}

export function tokenPortrait(actor) {
  const src = actor.prototypeToken?.texture?.src;
  // Wildcards and videos cannot be displayed as an HTML image.
  return src && !src.includes('*') && !/\.(webm|mp4|m4v|ogg)(?:[?#]|$)/i.test(src) ? src : actor.img;
}
