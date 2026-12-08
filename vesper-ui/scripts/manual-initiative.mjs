/** A blank field clears initiative; accept decimal points and the Italian comma. */
export function parseInitiative(value){
  if(value===null)return null;
  if(typeof value==='number'){
    if(Number.isFinite(value))return value;
    throw new Error('Inserisci un numero finito per l’iniziativa.');
  }
  const text=String(value).trim();
  if(!text)return null;
  if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(text))throw new Error('Inserisci un numero valido per l’iniziativa.');
  const number=Number(text.replace(',','.'));
  if(!Number.isFinite(number))throw new Error('Inserisci un numero finito per l’iniziativa.');
  return number;
}

/** Native v14 initiative updates keep system sorting and the current combatant. */
export async function setManualInitiative(game,{combatId,combatantId,value,expected}){
  if(!game.user.isGM)throw new Error('Solo il GM può modificare manualmente le iniziative.');
  const combat=game.combat;
  if(!combat||combat.visible===false||combat.id!==combatId)throw new Error('L’incontro è cambiato. Riapri il pannello Combattimento.');
  const fighter=combat.combatants.get(combatantId);
  if(!fighter||fighter.visible===false)throw new Error('Questo partecipante non è più disponibile.');
  if((fighter.initiative??null)!==expected)throw new Error('L’iniziativa è cambiata. Premi Escape e riprova dal valore aggiornato.');
  return combat.setInitiative(combatantId,parseInitiative(value));
}
