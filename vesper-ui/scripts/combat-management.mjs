/** Delete only Combat / Combatant documents through the native Foundry API. */
export async function manageCombat(game,action,{combatId,combatantId,confirm}={}) {
  if(!game.user.isGM)throw new Error('Questo comando è riservato al Gamemaster.');
  const combat=game.combat;
  if(!combat||combat.visible===false)throw new Error('L’incontro non è più attivo.');
  if(combatId!==combat.id)throw new Error('L’incontro è cambiato. Riapri il pannello Combattimento.');
  if(action==='remove'){
    if(!combat.combatants.get(combatantId))throw new Error('Questo partecipante è già stato rimosso dall’incontro.');
    return combat.deleteEmbeddedDocuments('Combatant',[combatantId]);
  }
  if(action==='cancel'){
    if(await confirm()!==true)return;
    if(!game.user.isGM)throw new Error('Questo comando è riservato al Gamemaster.');
    if(game.combat?.id!==combatId)throw new Error('L’incontro è cambiato. Nessun incontro è stato cancellato.');
    return combat.delete();
  }
  throw new Error('Comando di gestione dell’incontro non disponibile.');
}
