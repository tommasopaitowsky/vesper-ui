const SYSTEMS = new Map([['dnd5e','dnd5e'],['CoC7','coc7'],['coc7','coc7'],['cyberpunk-red-core','cyberpunk'],['cyberpunk','cyberpunk']]);

export function themeDocumentWindow(app,node,system,enabled=true) {
  if(!(node instanceof HTMLElement))return;
  const document=app.document||app.actor||app.object;
  const actor=document?.documentName==='Actor'||(!document&&Boolean(app.actor));
  const journal=['JournalEntry','JournalEntryPage'].includes(document?.documentName);
  if(!enabled||(!actor&&!journal))return;
  node.classList.add('vesper-document-sheet');
  node.dataset.vesperSheetSystem=SYSTEMS.get(system)||'generic';
  node.dataset.vesperDocument=actor?'actor':'journal';
  if(actor)node.dataset.vesperActorType=document?.type||app.actor?.type||'character';
}

export function clearSheetTheme(node) {
  node.classList.remove('vesper-document-sheet');
  delete node.dataset.vesperSheetSystem;delete node.dataset.vesperDocument;delete node.dataset.vesperActorType;
}
