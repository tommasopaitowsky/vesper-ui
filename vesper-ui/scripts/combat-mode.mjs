/** React to a populated current encounter, not to every initiative/turn update. */
export function createCombatModeController({combat,enabled,activate}) {
  let encounter;
  return {
    async refresh({force=false,allow=enabled()}={}){
      const current=combat();
      const fighters=current?.combatants?.contents||[];
      const next=current&&current.visible!==false&&fighters.length?current.id:undefined;
      const changed=next&&(force||next!==encounter);
      encounter=next;
      if(changed&&allow)await activate();
    }
  };
}
