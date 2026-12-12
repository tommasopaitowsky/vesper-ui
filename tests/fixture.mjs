/* Test double for the v14 API. This is not a Foundry runtime or system test. */
const listeners = new Map();
const registrations = new Map();
const settings = new Map();
const settingConfigs=new Map();
const params = new URLSearchParams(location.search);
const isGM = params.has('gm');
globalThis.calls = { sheets:[], commands:[], rolls:[], tabs:[], rendered:[], rawReads:0, notifications:[], indexes:[], combatActions:[], flags:[], journalWrites:[], sockets:[],nativeRolls:0 };
globalThis.Hooks = {
  once(name,callback){const list=listeners.get(name)||[];list.push({callback,once:true});listeners.set(name,list);},
  on(name,callback){const list=listeners.get(name)||[];list.push({callback});listeners.set(name,list);},
  async call(name,...args){const list=[...(listeners.get(name)||[])];listeners.set(name,list.filter(l=>!l.once));for(const l of list)await l.callback(...args);}
};
class ApplicationV2 {
  render(options){calls.sheets.push(options);if(this.document)this.show();}
  show(){
    this.element?.remove();const node=document.createElement('section');node.className='application sheet actor';node.dataset.documentId=this.document.id;
    node.innerHTML='<header class="window-header"><h2 class="window-title"></h2><button class="close-sheet" aria-label="Chiudi scheda">×</button></header><form class="window-content"><div class="sheet-header"><h1></h1><input name="name"></div><nav class="sheet-tabs tabs"><button type="button" class="item active">Caratteristiche</button><button type="button" class="item">Inventario</button></nav><section class="sheet-body main-content"><div class="ability-score">16</div><label>Punti ferita<input name="hp" type="number" value="24"></label><section class="items-header section-header">Azioni</section><button type="button" class="rollable" data-action="roll">Tira attacco</button></section></form>';
    node.querySelector('.window-title').textContent=this.document.name;node.querySelector('h1').textContent=this.document.name;node.querySelector('input').value=this.document.name;
    node.querySelector('.close-sheet').onclick=()=>node.remove();node.querySelector('[data-action=roll]').onclick=()=>calls.nativeRolls++;
    document.body.append(node);this.element=node;ui.windows[this.document.id]=this;Hooks.call('renderApplicationV2',this,node);
  }
}
function actor(id,name,allowed=true){const value={id,name,documentName:'Actor',get uuid(){return `${this.documentName}.${this.id}`;},toDragData(){return {type:this.documentName,uuid:this.uuid};},get visible(){return allowed||isGM;},img:'/vesper-ui/assets/portraits/elara.svg',testUserPermission(user,permission){return user.isGM || (permission==='OWNER'?(this.ownership?.[user.id]??this.ownership?.default??0)>=3:allowed);},sheet:new ApplicationV2()};value.sheet.document=value;return value;}
const hero=actor('hero','Visible Hero');
const secretActor=actor('hidden','SECRET_ACTOR_NAME',false);
const user={id:params.get('user')||'player-1',name:'Player One',isGM,active:true,character:hero};
const collection=items=>({contents:items,get:id=>items.find(x=>x.id===id)});
function scene(id,name,{active=false,navigation=true,allowed=true}={}){return {
 id,name,active,navigation,sort:0,testUserPermission:()=>allowed,
 async view(options={}){
  if(options.level){
   if(globalThis.failNextLevelView){globalThis.failNextLevelView=false;throw new Error('Livello non disponibile');}
   const level=[...this.availableLevels].find(level=>level.id===options.level);
   if(!level)throw new Error('Unknown level');
   calls.levelViews||=[];calls.levelViews.push({scene:id,...options});canvas.level=level;
  }else canvas.level=this.availableLevels?.values().next().value||null;
  calls.sceneView=id;canvas.scene=this;await Hooks.call('canvasReady');
 },
 async activate(options={}){
  if(globalThis.failNextSceneCommand){globalThis.failNextSceneCommand=false;throw new Error('Comando scena non riuscito');}
  calls.sceneActivate=id;calls.sceneActivateOptions=options;
  for(const entry of game.scenes.contents)entry.active=entry.id===id;
  canvas.scene=this;canvas.level=options.viewOptions?.level?[...this.availableLevels].find(level=>level.id===options.viewOptions.level):this.availableLevels?.values().next().value||null;
  await Hooks.call('updateScene',this);await Hooks.call('canvasReady');return this;
 },
 pullUsers(users,options={}){
  if(globalThis.failNextSceneCommand){globalThis.failNextSceneCommand=false;throw new Error('Comando scena non riuscito');}
  calls.scenePulls||=[];calls.scenePulls.push({scene:id,users:users.contents.map(user=>user.id),options});
 }
};}
const visibleScene=scene('public','Public Forest',{active:true});
function message(id,{visible=true,readable=true,text='Public text',alias='Visible Hero',rolls=[],whisper=[],blind=false,actorId='hero'}={}) {
  return {id,visible,isContentVisible:readable,speaker:{alias,actor:actorId},author:{name:'Player'},timestamp:1730000000000,rolls,whisper,blind,
    get content(){calls.rawReads++;throw new Error('Raw content must not be read');},
    async renderHTML(){calls.rendered.push(id);const html=document.createElement('article');const content=document.createElement('div');content.className='message-content';content.textContent=text;const secret=document.createElement('section');secret.className='secret';secret.textContent='UNREVEALED_GM_SECRET';content.append(secret);html.append(content);return html;}
  };
}
const messages=[
  message('public'),
  message('gm-only',{visible:false,text:'GM_ONLY_MESSAGE',alias:'GM_ONLY_ALIAS'}),
  message('blind',{readable:false,text:'BLIND_SECRET',rolls:[{total:998877,formula:'SECRET_FORMULA'}],whisper:['gm'],blind:true}),
  message('other-whisper',{visible:false,text:'OTHER_PLAYER_WHISPER',whisper:['other']}),
  message('injection',{alias:'<img src=x onerror="window.pwned=1">',text:'Literal text <script>window.pwned=1</script>'})
];
globalThis.game={
  ready:false,world:{id:'fixture-world',title:'Fixture campaign'},user,
  system:{id:params.get('system')||'dnd5e'},i18n:{lang:'it'},
  users:collection([user,{id:'other',name:'Masked Player',active:true,isGM:false,character:secretActor},{id:'gm',name:'Game Master',active:true,isGM:true}]),
  actors:collection([hero,secretActor]),
  scenes:collection([visibleScene,scene('next','Next Scene'),scene('secret','SECRET_SCENE_NAME',{allowed:false}),scene('off-nav','OFF_NAV_SCENE_NAME',{navigation:false})]),
  messages:collection(messages),
  settings:{
    settings:settingConfigs,
    register(namespace,key,config){
      registrations.set(key,config);settingConfigs.set(`${namespace}.${key}`,config);let value=config.default;
      if(key==='layout'&&['auto','desktop','tablet'].includes(params.get('layout')))value=params.get('layout');
      if(params.has('persist-settings')&&['mode','palette','customBackground','customAccent','layout'].includes(key)){try{value=JSON.parse(localStorage.getItem(`fixture.setting.${key}`))??value;}catch{}}
      settings.set(key,value);
    },
    get(namespace,key){return namespace==='core'?'gmroll':settings.get(key);},
    async set(namespace,key,value){
      // Exercise callbacks while a settings getter can still return the old value.
      const beforeCache=params.has('settings-before-cache')&&['campaignTitle','campaignTagline','autoTactical','palette','customBackground','customAccent','layout'].includes(key);
      const changed=settings.get(key)!==value;
      if(beforeCache&&changed)await registrations.get(key)?.onChange?.(value);
      settings.set(key,value);
      if(params.has('persist-settings')&&['mode','palette','customBackground','customAccent','layout'].includes(key))localStorage.setItem(`fixture.setting.${key}`,JSON.stringify(value));
      if(!beforeCache&&changed)await registrations.get(key)?.onChange?.(value);
      if(namespace==='touch-vtt'&&changed)await Hooks.call('updateSetting',{key:`${namespace}.${key}`});
      return value;
    }
  },
  keybindings:{register(namespace,key,config){globalThis.toggleVesper=config.onDown;}},
  modules:new Map([['vesper-ui',{}]])
};
game.paused=false;
game.togglePause=async(paused,options)=>{if(!game.user.isGM)throw new Error('GM only');game.paused=paused;calls.pauses||=[];calls.pauses.push({paused,options});await Hooks.call('pauseGame',paused);};
if(params.has('touch')){
 game.modules.set('touch-vtt',{active:true,version:'2.3.13',compatibility:{verified:'13.351'}});
 for(const [key,value,choices] of [['gestureMode','combined',{combined:'Combined',split:'Split',off:'Off'}],['easyTarget','single',{single:'Single',multiple:'Multiple',off:'Off'}],['directionalArrows','on',{on:'On',off:'Off'}],['measurementHud','right',{right:'Right',left:'Left',off:'Off'}],['core',true,undefined]]){
  game.settings.register('touch-vtt',key,{scope:'client',default:value,choices});game.settings.register('touch-vtt',`${key}_override`,{scope:'world',default:'override_off'});
 }
 const left=document.createElement('div');left.id='ui-left';document.body.append(left);
 function nativeTouchBar(){const bar=document.createElement('div');bar.id='touch-vtt-controls';
  if(game.user.isGM){const pause=document.createElement('button');pause.textContent='Touch pause';pause.onclick=()=>game.togglePause(!game.paused,{broadcast:true});bar.append(pause);}
  left.append(bar);return bar;
 }
 globalThis.replaceTouchBar=()=>{document.getElementById('touch-vtt-controls')?.remove();return nativeTouchBar();};nativeTouchBar();
 const hud=document.createElement('div');hud.id='touch-measurement-hud';hud.className='app';hud.hidden=true;hud.style.cssText='position:fixed;left:100px;top:250px;z-index:101';hud.innerHTML='<button class="control-icon waypoint">Tappa</button><button class="control-icon move">Muovi</button>';
 hud.querySelectorAll('button').forEach(button=>button.onclick=()=>{calls.touchActions||=[];calls.touchActions.push(button.classList.contains('waypoint')?'waypoint':'move');});document.body.append(hud);
}
globalThis.canvas={scene:visibleScene,ready:true,level:null};
if(params.has('levels')){
 const levels=[{id:'crypt',name:'Cripta',sort:0},{id:'ground',name:'Piano terra',sort:1000},{id:'tower',name:'Torre',sort:2000}];
 visibleScene.levels=collection(levels);visibleScene.availableLevels=new Set(levels);canvas.level=levels[1];
}
game.users.activeGM=isGM&&!params.has('secondary')?user:game.users.get('gm');
game.journal=collection([actor('note','Accessible Journal'),actor('hidden-note','SECRET_JOURNAL_NAME',false)]);for(const doc of game.journal.contents)doc.documentName='JournalEntry';
game.items=collection([actor('item','Accessible Item'),actor('hidden-item','SECRET_ITEM_NAME',false)]);for(const doc of game.items.contents)doc.documentName='Item';
const pack=(id,visible)=>({id,collection:id,title:visible?'Accessible Pack':'SECRET_PACK_NAME',documentName:'Actor',metadata:{label:id},visible:visible||isGM,index:new Map(),getUuid(entryId){return `Compendium.${this.collection}.${this.documentName}.${entryId}`;},async getIndex(){calls.indexes.push(id);this.index=new Map([['entry',{_id:'entry',name:'Indexed Hero'}]]);return this.index;},async getDocument(){calls.packDocuments||=[];calls.packDocuments.push(id);return actor('indexed-hero','Indexed Hero');}});
game.packs=collection([pack('public-pack',true),pack('hidden-pack',false)]);
if(params.has('folders')) {
  const folder=(id,name,type,parent=null,options={})=>({id,name,type,folder:parent,sort:0,sorting:'a',expanded:false,...options});
  const actorRoot=folder('actors-root','Actor Root','Actor',null,{sorting:'m',color:'#82bca5'});
  const heroes=folder('heroes','Heroes','Actor','actors-root',{sorting:'m',sort:10});
  const others=folder('others','Guild / Guards','Actor',actorRoot,{sort:20});
  const hidden=folder('secret-actor-folder','SECRET_FOLDER_NAME','Actor');
  const empty=folder('empty-actor-folder','Empty Folder','Actor');
  const archive=folder('large-folder','Archivio','Actor',actorRoot,{sort:30});
  const itemRoot=folder('items-root','Equipment','Item');
  const weapons=folder('weapons','Weapons','Item',itemRoot);
  const journalRoot=folder('journals-root','Notes','JournalEntry');
  const packRoot=folder('packs-root','Manuals','Compendium');
  const packChild=folder('pack-child','Worlds','Compendium','packs-root');
  const hiddenPackFolder=folder('hidden-pack-folder','SECRET_PACK_FOLDER','Compendium');
  game.folders=collection([actorRoot,heroes,others,hidden,empty,archive,itemRoot,weapons,journalRoot,packRoot,packChild,hiddenPackFolder]);
  hero.folder=heroes;hero.sort=10;secretActor.folder=hidden;
  const alpha=actor('alpha','Alpha Companion');alpha.folder=heroes;alpha.sort=20;
  const rootActor=actor('root-actor','Unfiled Hero');
  const guard=actor('guard','Visible Guard');guard.folder=others;
  game.actors.contents.push(alpha,rootActor,guard);
  for(let i=1;i<=105;i++){const extra=actor(`archive-${i}`,`Archived Hero ${String(i).padStart(3,'0')}`);extra.folder=archive;game.actors.contents.push(extra);}
  game.actors.sortingMode='m';
  game.items.get('item').folder=weapons;game.journal.get('note').folder=journalRoot;
  game.packs.get('public-pack').folder=packChild;game.packs.get('hidden-pack').folder=hiddenPackFolder;
  const internal=folder('pack-internal','Internal Folders','Actor');
  const nested=folder('pack-nested','Nested Characters','Actor','pack-internal');
  const internalEmpty=folder('pack-empty','Empty Internal Folder','Actor');
  game.packs.get('public-pack').folders=new Map([['pack-internal',internal],['pack-nested',nested],['pack-empty',internalEmpty]]);
  game.packs.get('public-pack').getIndex=async function(options){calls.indexes.push(['public-pack',options.fields]);this.index=new Map([['entry',{_id:'entry',name:'Indexed Hero',folder:'pack-nested',sort:10}],['root-entry',{_id:'root-entry',name:'Unfiled Index'}]]);return this.index;};
}
if(params.has('combat')) {
  const fighter=(id,name,{hidden=false,owned=false,actorDocument=hero}={})=>({id,name,hidden,get visible(){return isGM||!hidden;},actor:actorDocument,initiative:id==='hero-fighter'?18:12,testUserPermission:(_user,permission)=>isGM||(permission==='OWNER'?owned:!hidden),img:actorDocument.img,isDefeated:false});
  const fighters=[fighter('hero-fighter','Visible Hero',{owned:true}),fighter('foe','Visible Foe'),fighter('secret-fighter','SECRET_COMBATANT_NAME',{hidden:true,actorDocument:secretActor})];
  game.combat={id:'encounter',visible:true,started:params.get('combat')!=='prepare',round:2,turn:0,turns:fighters,combatants:collection(fighters),get combatant(){return this.turns[this.turn];},
    flags:{},getFlag(namespace,key){return this.flags[namespace]?.[key];},async setFlag(namespace,key,data){this.flags[namespace]||={};this.flags[namespace][key]=data;calls.flags.push(structuredClone(data));await Hooks.call('updateCombat');return this;},
    async startCombat(){calls.combatActions.push('start');this.started=true;this.round=1;this.turn=0;await Hooks.call('updateCombat');},
    async nextTurn(){calls.combatActions.push('next');this.turn=(this.turn+1)%fighters.length;await Hooks.call('updateCombat');},
    async previousTurn(){calls.combatActions.push('previous');this.turn=(this.turn-1+fighters.length)%fighters.length;await Hooks.call('updateCombat');},
    async rollAll(){calls.combatActions.push('roll-all');await Hooks.call('updateCombat');},
    async rollInitiative(ids){calls.combatActions.push(['initiative',...ids]);await Hooks.call('updateCombat');},
    async setInitiative(id,value){
      if(globalThis.failNextInitiativeSave){globalThis.failNextInitiativeSave=false;throw new Error('Salvataggio iniziativa non riuscito');}
      if(globalThis.pauseInitiativeSave)await new Promise(resolve=>{globalThis.resumeInitiativeSave=resolve;});
      const fighter=this.combatants.get(id);if(!fighter)throw new Error('Combatant not found');
      const current=this.combatant?.id;fighter.initiative=value;
      fighters.sort((a,b)=>(b.initiative??-Infinity)-(a.initiative??-Infinity)||a.name.localeCompare(b.name));
      this.turn=Math.max(0,fighters.findIndex(fighter=>fighter.id===current));
      calls.initiativeEdits||=[];calls.initiativeEdits.push({id,value});
      await Hooks.call('updateCombatant',fighter);await Hooks.call('updateCombat',this);
    },
    async deleteEmbeddedDocuments(type,ids){
      if(type!=='Combatant')throw new Error('Unexpected document type');
      if(globalThis.failNextCombatEdit){globalThis.failNextCombatEdit=false;throw new Error('Rimozione non riuscita');}
      const current=this.combatant?.id;const index=this.turn;
      const removed=fighters.filter(fighter=>ids.includes(fighter.id));
      for(let i=fighters.length-1;i>=0;i--)if(ids.includes(fighters[i].id))fighters.splice(i,1);
      const retained=fighters.findIndex(fighter=>fighter.id===current);this.turn=Math.max(0,retained<0?Math.min(index,fighters.length-1):retained);
      calls.combatActions.push(['remove',...ids]);for(const fighter of removed)await Hooks.call('deleteCombatant',fighter);return removed;
    },
    async delete(){
      if(globalThis.failNextCombatEdit){globalThis.failNextCombatEdit=false;throw new Error('Cancellazione non riuscita');}
      calls.combatActions.push('cancel');game.combat=null;await Hooks.call('deleteCombat',this);return this;
    },
    async endCombat(){calls.combatActions.push('end');game.combat=null;await Hooks.call('deleteCombat');}
  };
  if(params.has('difficulty')){
    hero.type='character';hero.system={details:{level:5}};
    const enemy=actor('enemy','Visible Foe');enemy.type='npc';enemy.system={details:{xp:{value:550}}};
    secretActor.type='npc';secretActor.system={details:{xp:{value:550}}};
    fighters[0].token={disposition:1};fighters[1].actor=enemy;fighters[1].token={disposition:-1};fighters[2].token={disposition:-1};
    if(!isGM){Object.defineProperty(secretActor.system.details,'xp',{get(){throw new Error('Players must not read hidden XP');}});game.combat.flags['vesper-ui']={difficulty:{rules:'dnd2024-v1',enabled:true,tier:'hard'}};}
  }
}
const tab=name=>({activate(){calls.tabs.push(name);},async renderPopout(){calls.tabs.push(name);const node=document.createElement('section');node.className='application';node.innerHTML='<header class="window-header"><h2 class="window-title"></h2></header><div class="window-content"></div>';node.querySelector('h2').textContent=name;node.querySelector('.window-content').textContent=`Standalone ${name}`;document.body.append(node);await Hooks.call('renderApplicationV2',{},node);return {element:node,bringToFront(){}};}});
globalThis.ui={
  windows:{},sidebar:{expand(){calls.expanded=true;}},chat:{...tab('chat'),element:document.getElementById('sidebar'),async processMessage(text){calls.commands.push(text);return {};}},playlists:tab('playlists'),scenes:tab('scenes'),journal:tab('journal'),actors:tab('actors'),items:tab('items'),compendium:tab('compendium'),combat:tab('combat'),
  notifications:{error(text){calls.notifications.push(text);}}
};
// A live native ChatLog test double: listeners and the element itself must survive docking.
const chatSlot=document.createElement('div');chatSlot.id='native-chat-slot';document.getElementById('sidebar-content').append(chatSlot);
if(params.has('native-inactive')){const style=document.createElement('style');style.textContent='.sidebar-tab:not(.active){display:none;visibility:hidden;pointer-events:none}';document.head.append(style);}
ui.chat.render=async function(){
 this.element?.id==='chat'&&this.element.remove();
 const node=document.createElement('section');node.id='chat';node.className='chat-sidebar sidebar-tab';
 node.innerHTML='<ol class="chat-log" id="chat-log"></ol><form class="chat-form"><label for="native-chat-message">Chat Foundry</label><textarea id="native-chat-message" name="message"></textarea><select aria-label="Modalità di tiro nativa"><option>Tiro pubblico</option><option>Tiro al GM</option></select><button type="submit">Invia nella chat nativa</button></form>';
 const log=node.querySelector('.chat-log');
 const add=(id,html)=>{const card=document.createElement('li');card.className='chat-message message';card.dataset.messageId=id;card.innerHTML=html;log.append(card);};
 add('attack','<header class="message-header">Visible Hero · Attacco con spada</header><div class="message-content"><p>Attacco: 1d20 + 5</p><div class="dice-total">19</div><button type="button" data-native-action="damage">Tira danni 1d8 + 3</button><button type="button" data-native-action="critical">Danni critici</button><details class="dice-tooltip"><summary>Dettagli di tutti i dadi</summary><p>d20: 14 + 5 · d4: 2</p></details></div>');
 add('spell','<header class="message-header">Incantesimo · Mani brucianti</header><div class="message-content"><p>TS Destrezza CD 14 · danni 3d6</p><button type="button" data-native-action="save">Tiro salvezza</button><button type="button" data-native-action="template">Posiziona area</button><button type="button" data-action="settings" data-native-action="spell">Dettagli incantesimo</button><a href="#spell" class="content-link" data-native-action="link">Apri incantesimo</a></div>');
 if(params.has('full-chat'))for(let i=0;i<45;i++)add(`old-${i}`,`<div class="message-content">Messaggio storico ${i}</div>`);
 if(isGM)add('gm-only','<div class="message-content">NATIVE_GM_SECRET</div>');
 add('blind','<div class="message-content">Tiro riservato</div>');
 node.addEventListener('click',event=>{const target=event.target.closest('[data-native-action]');if(!target)return;event.preventDefault();calls.nativeChatActions||=[];calls.nativeChatActions.push(target.dataset.nativeAction);});
 node.querySelector('form').addEventListener('submit',async event=>{event.preventDefault();await ui.chat.processMessage(node.querySelector('textarea').value);});
 this.element=node;chatSlot.append(node);await Hooks.call('renderApplicationV2',this,node);await Hooks.call('renderChatLog',this,node);return this;
};
await ui.chat.render();
const tool=(name,title,options={})=>({name,title,icon:'fa-solid fa-crosshairs',visible:true,...options});
ui.controls={
 element:document.getElementById('controls'),
 controls:{
  tokens:{name:'tokens',visible:true,tools:{select:tool('select','Seleziona token'),target:tool('target','Bersagli'),ruler:tool('ruler','Misura distanze'),unconstrainedMovement:tool('unconstrainedMovement','Movimento GM',{toggle:true})}},
  templates:{name:'templates',visible:true,tools:{select:tool('select','Seleziona area'),circle:tool('circle','Cerchio'),cone:tool('cone','Cono',{visible:isGM}),rect:tool('rect','Rettangolo'),ray:tool('ray','Raggio'),clear:tool('clear','Cancella tutte le aree',{button:true})}},
  drawings:{name:'drawings',visible:isGM,tools:{select:tool('select','Seleziona disegno'),ellipse:tool('ellipse','Ellisse'),rect:tool('rect','Disegna rettangolo'),polygon:tool('polygon','Poligono'),freehand:tool('freehand','Mano libera'),clear:tool('clear','Cancella tutti i disegni',{button:true})}},
  walls:{name:'walls',visible:isGM,tools:{select:tool('select','Muri del GM')}},lighting:{name:'lighting',visible:isGM,tools:{select:tool('select','Luci del GM')}}
 },
 get control(){return this.controls[this.activeControl||'tokens'];},
 get tool(){return this.control.tools[this.activeTool||'select'];},
 async activate({control,tool,event}){
  if(globalThis.failNextTool){globalThis.failNextTool=false;throw new Error('Strumento temporaneamente non disponibile');}
  calls.nativeTools||=[];calls.nativeTools.push({control,tool,event:Boolean(event)});this.activeControl=control;this.activeTool=tool;
  await Hooks.call('renderSceneControls',this,this.element);await Hooks.call('renderApplicationV2',this,this.element);
 }
};
class DialogV2 {
 static async confirm(config){
  calls.confirmations||=[];calls.confirmations.push(config);
  const node=document.createElement('dialog');node.className='application fixture-confirm';node.setAttribute('aria-label',config.window.title);
  node.innerHTML='<header class="window-header"><h2 class="window-title"></h2></header><section class="window-content"></section>';
  node.querySelector('.window-title').textContent=config.window.title;const content=node.querySelector('.window-content');content.innerHTML=config.content;
  for(const [key,value]of [['no',false],['yes',true]]){
   const button=document.createElement('button');button.type='button';button.textContent=config[key].label;button.autofocus=config[key].default===true;button.onclick=()=>node.close(String(value));content.append(button);
  }
  document.body.append(node);await Hooks.call('renderApplicationV2',{},node);
  return new Promise(resolve=>{node.addEventListener('close',()=>{const result=node.returnValue==='true';node.remove();resolve(result);},{once:true});node.showModal();});
 }
}
game.logOut=async function(){
 if(globalThis.failNextSessionAction){globalThis.failNextSessionAction=false;throw new Error('Uscita non riuscita');}
 calls.sessionActions||=[];calls.sessionActions.push('logout');calls.notesSavedAtLogout=calls.journalWrites.length;
};
game.shutDown=async function(){
 if(!game.user.isGM&&!game.data?.isAdmin)throw new Error('Only a Gamemaster or server Administrator may shut down the world');
 if(game.users.contents.some(user=>user.active&&user.id!==game.user.id)){
  if(!await DialogV2.confirm({window:{title:'Native return to setup'},content:'Termina il mondo attivo per tutti i giocatori.',no:{label:'Resta nel mondo',default:true},yes:{label:'Torna al setup'}}))return;
 }
 calls.sessionActions||=[];calls.sessionActions.push('setup');
};
// Match the actual v14 menu: invitations are in Settings, and world.onClick needs a MainMenu receiver.
ui.menu={items:{logout:{label:'MENU.Logout',enabled:true,onClick:()=>game.logOut()},world:{label:'GAME.ReturnSetup',enabled:()=>game.user.isGM,onClick:function(){this.close();return game.shutDown();}}}};
class InvitationLinks {
 async render(options){
  calls.sessionActions||=[];calls.sessionActions.push('invite');calls.invitationOptions=options;
  const node=document.createElement('section');node.className='application fixture-invitations';
  node.innerHTML='<header class="window-header"><h2 class="window-title">Native invitation links</h2><button aria-label="Chiudi inviti">×</button></header><div class="window-content"><label>Locale<input readonly value="http://192.168.10.5:30000"></label><label>Internet IPv4<input readonly value="https://native-foundry.example/join"></label><label>Internet IPv6<input readonly value="https://[2001:db8::1]:30000"></label><button data-native-copy>Copia</button><button data-native-refresh>Ricontrolla connessione</button></div>';
  node.querySelector('[aria-label="Chiudi inviti"]').onclick=()=>node.remove();
  node.querySelector('[data-native-copy]').onclick=()=>{calls.copiedNativeLink=true;};
  node.querySelector('[data-native-refresh]').onclick=()=>{calls.recheckedNativeLink=true;};
  document.body.append(node);await Hooks.call('renderApplicationV2',{},node);return this;
 }
}
globalThis.foundry={applications:{api:{ApplicationV2,DialogV2},sidebar:{apps:{InvitationLinks}}},dice:{Roll:class {constructor(formula){this.formula=formula;}async evaluate(){if(globalThis.failNextRoll){globalThis.failNextRoll=false;throw new Error('Tiro non riuscito');}return this;}async toMessage(data,options){calls.rolls.push({formula:this.formula,data,options});}}}};
let noteDatabase;try{noteDatabase=JSON.parse(localStorage.getItem('fixture.server.notes')||'{}');}catch{noteDatabase={};}
const persistNotes=()=>localStorage.setItem('fixture.server.notes',JSON.stringify(noteDatabase));
function personalEntry(owner){
 const record=noteDatabase[owner];const page={id:`page-${owner}`,get text(){return record.page.text;},getFlag(_namespace,key){return record.page.flags['vesper-ui'][key];},async update(changes){if(!isGM&&owner!==user.id)throw new Error('Forbidden');if(changes['text.content']!==undefined)record.page.text.content=changes['text.content'];if(changes['flags.vesper-ui.noteText']!==undefined)record.page.flags['vesper-ui'].noteText=changes['flags.vesper-ui.noteText'];persistNotes();calls.journalWrites.push(owner);await Hooks.call('updateJournalEntryPage',page);return page;}};
 const entry={id:`personal-${owner}`,name:record.name,documentName:'JournalEntry',visible:true,ownership:{default:0,[owner]:3},flags:{'vesper-ui':{personalNotesOwner:owner}},pages:collection([page]),getFlag(_namespace,key){return this.flags['vesper-ui'][key];},testUserPermission:()=>isGM||owner===user.id,sheet:new ApplicationV2(),async createEmbeddedDocuments(){return [page];}};entry.sheet.document=entry;return entry;
}
for(const owner of Object.keys(noteDatabase))if(isGM||owner===user.id)game.journal.contents.push(personalEntry(owner));
class Journal {
 static canUserCreate(){return true;}
 static async create(data){const owner=data.flags['vesper-ui'].personalNotesOwner;noteDatabase[owner]={name:data.name,page:data.pages[0]};persistNotes();const entry=personalEntry(owner);game.journal.contents.push(entry);await Hooks.call('createJournalEntry',entry);return entry;}
}
class Folder {
 static async create(data){game.folders||=collection([]);const doc={...data,id:'personal-notes-folder'};game.folders.contents.push(doc);return doc;}
}
game.socket={on(){},emit(channel,payload){calls.sockets.push({channel,payload});}};
class InitiativeActor {constructor(name){this.name=name;}getInitiativeRoll(){return {formula:'1d20+2',data:{},options:{}};}}
class InitiativeCombatant extends InitiativeActor {}
globalThis.CONFIG={ChatMessage:{documentClass:{getSpeaker:()=>({actor:'hero'})}},JournalEntry:{documentClass:Journal},Folder:{documentClass:Folder},Actor:{documentClass:InitiativeActor},Combatant:{documentClass:InitiativeCombatant}};
if(params.has('many-scenes'))for(let index=0;index<10;index++)game.scenes.contents.push(scene(`map-${index}`,`Adventure map ${index}`,{navigation:true}));
if(params.has('native-touch'))await import('./touch-fixture.mjs');
await import('/vesper-ui/scripts/foundry.mjs');
await Hooks.call('init');game.ready=true;await Hooks.call('ready');globalThis.fixtureReady=true;
