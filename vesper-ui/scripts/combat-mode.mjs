/** React to a populated current encounter, not to every initiative/turn update. */
export function createCombatModeController({combat,enabled,activate}) {
  const key=()=>{const current=combat();return current&&current.visible!==false&&current.combatants?.contents?.length?current.id:undefined;};
  let encounter=key();
  return {
    async refresh({force=false,allow=enabled(),observe=false}={}){
      const next=key();
      const changed=next&&(force||next!==encounter);
      encounter=next;
      if(changed&&allow&&!observe)await activate();
    }
  };
}
