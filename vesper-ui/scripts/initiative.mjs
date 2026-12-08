const contexts = new WeakMap();
const wrapped = new WeakSet();

export function markInitiative(roll, subject) {
  if(roll && typeof roll==='object' && subject?.name)contexts.set(roll,{name:subject.name,kind:'Iniziativa'});
  return roll;
}

/** Context stays in memory; no private actor data is added to serialized rolls. */
export function installInitiativeContext({Combatant,Actor}={}) {
  for(const Class of [Actor,Combatant]) {
    const prototype=Class?.prototype;
    const original=prototype?.getInitiativeRoll;
    if(typeof original!=='function'||wrapped.has(prototype))continue;
    wrapped.add(prototype);
    prototype.getInitiativeRoll=function(...args){
      const roll=original.apply(this,args);
      if(roll?.then)return roll.then(result=>markInitiative(result,this));
      return markInitiative(roll,this);
    };
  }
}

export function labelInitiativeResolver(app,node) {
  const roll=app?.roll;
  let context=roll&&(contexts.get(roll)||contexts.get(roll.data));
  // dnd5e also exposes the roll subject in its configuration dialogs.
  if(!context && roll?.data?.roll?.type==='initiative') {
    const actor=roll.data.actor;
    const name=actor?.name||roll.data.name;
    if(name)context={name,kind:'Iniziativa'};
  }
  if(!context && app?.subject?.documentName==='Actor' && /initiative/i.test(app.constructor.name))context={name:app.subject.name,kind:'Iniziativa'};
  if(!context||!(node instanceof HTMLElement))return;
  const title=node.querySelector('.window-title');
  if(title){node.dataset.vesperOriginalTitle??=title.textContent;title.textContent=`${context.kind} · ${context.name}`;}
  const content=node.querySelector('.window-content')||node;
  let label=content.querySelector('.v-initiative-subject');
  if(!label){label=document.createElement('p');label.className='v-initiative-subject';content.prepend(label);}
  label.textContent=`${context.kind} di ${context.name}`;
  node.dataset.vesperInitiative='true';
}
