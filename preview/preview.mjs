import { createHUD, field, setText, setCampaign, avatar, partyRow, sceneRow, messageCard, applyAppearance, setMode, wirePresentation, element, icon, diceFormula, VERSION } from '../vesper-ui/scripts/ui.mjs';
import { createWorkspace } from '../vesper-ui/scripts/panels.mjs';
import { calculateDifficulty } from '../vesper-ui/scripts/difficulty.mjs';
import { difficultyCard } from '../vesper-ui/scripts/difficulty-ui.mjs';
import {createScenePreview} from '../vesper-ui/scripts/scene-preview.mjs';
import {createLevelPicker} from '../vesper-ui/scripts/levels.mjs';
import {parseInitiative} from '../vesper-ui/scripts/manual-initiative.mjs';
import {createTabletLayout} from '../vesper-ui/scripts/tablet.mjs';
import {createTouchPreferences} from '../vesper-ui/scripts/touch-integration.mjs';

const root = createHUD({ preview: true,editableCampaign:true });
document.body.append(root);
if (matchMedia('(max-width: 850px)').matches) {
  root.classList.add('hide-party'); root.querySelector('[data-action=party]').setAttribute('aria-pressed', 'false');
}
const portrait = name => `/vesper-ui/assets/portraits/${name}.svg`;
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(`vesper-preview.${key}`)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(`vesper-preview.${key}`, JSON.stringify(value)); return true; } catch { return false; } };
const appearance = read('appearance', { palette:'gold', scale:1, vignette:.65 });
applyAppearance(root, appearance);
const campaign=read('campaign',{title:'Le cronache di Eldhollow',tagline:'Ogni silenzio custodisce una storia.'});setCampaign(root,campaign.title,campaign.tagline);
root.querySelector('#v-notes').value = read('notes', 'Il simbolo sulla porta: una luna spezzata.\n\nDorian riconosce il sigillo, ma non vuole parlarne.');
setText(root,'notes-state','Anteprima · appunti conservati in questo browser.');
const scenePreview=createScenePreview(root);
const worldsButton=element('button','v-text-button','Esplora D&D, Cthulhu e Cyberpunk');worldsButton.dataset.action='worlds';root.querySelector('[data-settings-panel=session]').append(worldsButton);

const people = [
  { name:'Elara Moonwhisper',subtitle:'Elfa · Ranger delle ombre',image:portrait('elara'),active:true,description:'Custode dei sentieri dimenticati. Segue le tracce di una promessa fatta molti inverni fa.' },
  { name:'Dorian Ashford',subtitle:'Umano · Giuramento degli antichi',image:portrait('dorian'),active:true,description:'Porta uno scudo consumato e un nome che nessuno, a Eldhollow, sembra aver dimenticato.' },
  { name:'Nyx Valemir',subtitle:'Mezzelfa · Tessitrice di incanti',image:portrait('nyx'),active:true,description:'Ascolta le voci tra le pietre. Alcune di quelle voci conoscono il suo vero nome.' }
];

const scenes = [
  { id:'castle',name:'Il silenzio di Eldhollow',chapter:'CAPITOLO I · LE TERRE SILENTI',location:'ALLE PORTE DEL VECCHIO REGNO',caption:'Ci sono luoghi che aspettano di essere ricordati.',image:'/preview/ruins.jpg',position:'50% 12%' },
  { id:'forest',name:'Dove il bosco ricorda',chapter:'CAPITOLO II · SOTTO IL VELO',location:'LA FORESTA DI VELOR',caption:'Ogni sentiero custodisce un segreto.',image:'/preview/forest.jpg',position:'50% 50%' },
  { id:'city',name:'L’ultima notte a Night City',chapter:'DISTRETTO 07 · DOPO MEZZANOTTE',location:'NESSUNO DORME DAVVERO',caption:'Anche i sogni hanno un prezzo.',image:'/preview/city.jpg',position:'50% 50%' }
];
for(const [id,name,image] of [['tower','La torre delle promesse','ruins'],['ashes','Sentieri di cenere','forest'],['shrine','Il santuario dimenticato','ruins'],['gates','Le porte del vecchio regno','forest'],['return','Il ritorno a Eldhollow','ruins']])scenes.push({id,name,chapter:'LE CRONACHE DI ELDHOLLOW',location:'LE TERRE SILENTI',caption:'Una nuova pagina della storia.',image:`/preview/${image}.jpg`,position:'50% 12%'});
let currentScene = scenes[0];
scenes.find(scene=>scene.id==='tower').levels=[{id:'crypt',name:'Le cripte'},{id:'ground',name:'Piano terra'},{id:'spire',name:'La guglia'}];
const levelViews=new Map();
let levelPicker;
let tablet;
let demoPaused=false;
let count = 0;
let audio;
let ambienceOn = false;
let demoCombat;
let demoCombatShown = false;
const time = () => new Intl.DateTimeFormat('it', { hour:'2-digit', minute:'2-digit' }).format(new Date());

function appendMessage(message) {
  const feed = field(root, 'feed');
  feed.append(messageCard(message));
  while (feed.children.length > 40) feed.firstElementChild.remove();
  count = feed.children.length;
  setText(root, 'message-count', String(count).padStart(2, '0'));
  feed.scrollTop = feed.scrollHeight;
}

function character(person) {
  const body = element('div');
  const top = element('div','preview-character-top');
  const image = element('img'); image.src = person.image; image.alt = '';
  const intro = element('div'); intro.append(element('h3','',person.name), element('p','',person.subtitle)); top.append(image,intro); body.append(top);
  body.append(element('p','',person.description));
  if (!person.isGM) {
    const stats = element('div','preview-stats');
    for (const [label,value] of [['Livello','5'],['Punti ferita','38 / 42'],['Ispirazione','◇']]) {
      const stat = element('div');stat.append(element('span','',label),element('strong','',value));stats.append(stat);
    }
    body.append(stats);
  }
  body.append(element('p','preview-note','Scheda dimostrativa. Nel modulo, si apre la scheda originale del sistema di gioco.'));
  controls.detail('Un volto nella storia',body,'LA COMPAGNIA');
}

function renderPeople() {
  field(root,'party-list').replaceChildren(...people.map(person => partyRow({...person,onClick:()=>character(person)})));
  setText(root,'party-count',`(${people.length})`);
  avatar(field(root,'player-avatar'),people[0].image,people[0].name);
  setText(root,'player-name',people[0].name);
  setText(root,'player-detail','ELFA · RANGER DELLE OMBRE · LIVELLO 5');
}

function renderScenes() {
  field(root,'scene-list').replaceChildren(...[...scenes].sort((a,b)=>Number(b===currentScene)-Number(a===currentScene)).map(scene => sceneRow({ ...scene, subtitle:scene===currentScene?'SCENA IN VISTA':'APRI ANTEPRIMA',active:scene===currentScene,onClick:()=>scenePreview.show({name:scene.name,image:scene.image,thumbnail:scene.image,canActivate:true,onView:()=>changeScene(scene),onActivate:()=>{changeScene(scene);controls.notify('Scena mostrata al gruppo nell’anteprima.');}}) })));
  setText(root,'scene-guide',`${scenes.length} scene · in vista prima, poi ordine dell’avventura.`);
}

function changeScene(scene) {
  currentScene = scene;
  const backdrop = document.querySelector('#scene-backdrop');
  backdrop.style.backgroundImage = `url("${scene.image}")`; backdrop.style.backgroundPosition = scene.position;
  setText(root,'scene-title',scene.name);setText(root,'chapter',scene.chapter);setText(root,'location',scene.location);setText(root,'caption',scene.caption);
  renderScenes();
  levelPicker?.refresh();
}

function updateMode(mode) {
  tablet?.close(false);
  root.classList.remove('show-story-library');
  setMode(root,mode);document.body.classList.toggle('preview-tactical',mode==='tactical');document.querySelector('.preview-map-token').hidden=mode!=='tactical';
  if (mode === 'tactical' && !demoCombatShown) {
    demoCombatShown = true;
    demoCombat = { id:'eldhollow-encounter',started:false,round:0,turn:0,canManage:true,combatants:people.slice(0,3).map((person,index)=>({id:String(index),name:person.name,image:person.image,initiative:null,canRoll:true,canOpen:true})) };
    demoCombat.combatants.push({id:'guardian',name:'Il custode di Eldhollow',image:portrait('gm'),initiative:null,canRoll:true,canOpen:true});
  }
  workspace.refresh();
  demoThreat();
}

function demoThreat(){
  root.querySelector('.v-threat-floating')?.remove();
  if(demoCombat?.started)root.append(difficultyCard(calculateDifficulty([5,5,5],2300),true));
}

function roll(sides, amount = 1, modifier = 0) {
  const formula = diceFormula(sides, amount, modifier).replace(/[+-]/g, ' $& ');
  const results = Array.from({length:amount},() => {
    // Rejection sampling avoids modulo bias, including for percentile dice.
    const limit = Math.floor(4294967296 / sides) * sides;
    const number = new Uint32Array(1);
    do { crypto.getRandomValues(number); } while (number[0] >= limit);
    return number[0] % sides + 1;
  });
  appendMessage({name:people[0].name,time:time(),image:people[0].image,flavor:'Il destino prende parola',total:results.reduce((a,b)=>a+b,modifier),formula});
}

function soundDialog() {
  const body = element('div');
  body.append(element('p','','Un respiro profondo, il vento tra le pietre. Un sottofondo discreto per la tua prossima scena.'));
  const button = element('button','preview-play');
  button.innerHTML = `${icon('audio')}<span>${ambienceOn?'Ferma ambiente':'Avvia ambiente'}</span>`;
  button.setAttribute('aria-pressed',String(ambienceOn));
  button.addEventListener('click',async()=>{
    if (!audio) {
      audio = new AudioContext();
      const master=audio.createGain();master.gain.value=.035;master.connect(audio.destination);
      for (const frequency of [110,164.81,220.3]) { const oscillator=audio.createOscillator();oscillator.type='sine';oscillator.frequency.value=frequency;oscillator.connect(master);oscillator.start(); }
    }
    if(ambienceOn)await audio.suspend();else await audio.resume();
    ambienceOn=!ambienceOn;button.querySelector('span').textContent=ambienceOn?'Ferma ambiente':'Avvia ambiente';button.setAttribute('aria-pressed',String(ambienceOn));
  });
  body.append(button,element('p','preview-note','Ambiente sonoro dimostrativo. In Foundry questo comando apre le tue playlist.'));
  controls.detail('Echi di un luogo lontano',body,'PAESAGGIO SONORO');
}

function systemDialog() {
  const body=element('div');
  body.append(element('p','','La stessa cura, tre atmosfere. Scegli un mondo per esplorare la tavolozza e il dado più adatti.'));
  const options=element('div','preview-system-options');
  for (const [name,palette,die,scene] of [['D&D','gold',20,scenes[0]],['Cthulhu','occult',100,scenes[1]],['Cyberpunk','neon',10,scenes[2]]]) {
    const button=element('button','',name);
    button.addEventListener('click',()=>{
      appearance.palette=palette;applyAppearance(root,appearance);save('appearance',appearance);controls.selectDie(die);changeScene(scene);root.querySelector('.v-detail').close();
      controls.notify(`Atmosfera ${name} · dado d${die}`);
    });options.append(button);
  }
  body.append(options,element('p','preview-note','Anteprima dello stile. Il modulo lascia gestione delle regole e schede al tuo sistema di gioco.'));
  const link=element('a','preview-download',`Scarica Vesper ${VERSION} ↗`);link.href=`/artifacts/vesper-ui-${VERSION}.zip`;link.download=`vesper-ui-${VERSION}.zip`;body.append(link);
  controls.detail('Un’interfaccia, più mondi',body,'VESPER · FOUNDRY VTT 14');
}

const controls=wirePresentation(root,{
  mode:updateMode,
  escape:()=>tablet?.close(false),
  appearance(key,value){appearance[({customBackground:'background',customAccent:'accent'})[key]||key]=value;save('appearance',appearance);},
  notes(text){setText(root,'notes-state',save('notes',text)?'Salvato su questo dispositivo.':'Salvataggio non disponibile in questo browser.');},
  campaign(value){Object.assign(campaign,value);save('campaign',campaign);setCampaign(root,campaign.title,campaign.tagline);},
  roll,
  message(text){
    if(text.startsWith('/')) {
      const match=text.match(/^\/(?:r|roll)\s+(?:(\d+))?d(100|20|12|10|8|6|4)(?:\s*([+-])\s*(\d+))?$/i);
      if(!match)throw new Error('Nell’anteprima prova /r 1d20+3. I comandi completi sono disponibili in Foundry.');
      const [,quantity,sides,sign,modifier]=match;const amount=Number(quantity||1);
      roll(Number(sides),amount,Number(modifier||0)*(sign==='-'?-1:1));return;
    }
    appendMessage({name:people[0].name,time:time(),text,image:people[0].image});
  },
  action(action){
    if(action==='character')character(people[0]);
    if(action==='scenes'){root.classList.remove('hide-party');root.querySelector('[data-action=party]').setAttribute('aria-pressed','true');root.querySelector('.v-scene-library').scrollIntoView({block:'nearest'});}
    if(action==='audio')soundDialog();
    if(action==='lore'){if(root.classList.contains('is-tactical'))workspace.select('journal');else workspace.openStory();}
    if(action==='native')workspace.toggle();
    if(action==='worlds')systemDialog();
    if(action==='save-notes')setText(root,'notes-state','Anteprima · salvato nel browser. In Foundry viene salvato nel mondo.');
  }
});

const demoEntries = {
  actors:people.slice(0,3).map((person,index)=>({id:String(index),name:person.name,image:person.image,subtitle:person.subtitle,folderId:'demo-party'})),
  journal:[{id:'seal',name:'Il sigillo della luna spezzata',subtitle:'Indizio',folderId:'demo-eldhollow'},{id:'map',name:'Le terre silenti',subtitle:'Luogo',folderId:'demo-locations'}],
  items:[{id:'bow',name:'Arco dei sentieri perduti',subtitle:'Arma',folderId:'demo-weapons'},{id:'amulet',name:'Amuleto della prima luce',subtitle:'Oggetto meraviglioso',folderId:'demo-artifacts'}],
  packs:[{id:'creatures',name:'Creature del vecchio regno',subtitle:'Personaggi',kind:'pack',folderId:'demo-library'},{id:'relics',name:'Reliquie e artefatti',subtitle:'Oggetti',kind:'pack',folderId:'demo-library'}]
};
const demoFolders = {
  actors:[{id:'demo-party',name:'La compagnia',expanded:true}],
  journal:[{id:'demo-clues',name:'Indizi'},{id:'demo-eldhollow',name:'Eldhollow',parentId:'demo-clues'},{id:'demo-world',name:'Il mondo'},{id:'demo-locations',name:'Luoghi',parentId:'demo-world'}],
  items:[{id:'demo-gear',name:'Equipaggiamento',expanded:true},{id:'demo-weapons',name:'Armi',parentId:'demo-gear',expanded:true},{id:'demo-artifacts',name:'Oggetti meravigliosi',parentId:'demo-gear',expanded:true}],
  packs:[{id:'demo-library',name:'La biblioteca',expanded:true}]
};
const workspace = createWorkspace(root, {
  folderStateKey:'vesper-preview.folders',
  list:async(tab,pack) => pack ? { entries:[{id:'entry',name:pack==='creatures'?'Il custode di Eldhollow':'La chiave d’argento',subtitle:pack==='creatures'?'Creatura':'Reliquia',folderId:'demo-pack-folder'}],folders:[{id:'demo-pack-folder',name:pack==='creatures'?'Guardiani':'Artefatti',expanded:true}] } : {entries:demoEntries[tab] || [],folders:demoFolders[tab] || []},
  open:async(tab,id,pack) => {
    if(tab==='actors'){character(people[Number(id)]);return;}
    const entry=pack?{name:pack==='creatures'?'Il custode di Eldhollow':'La chiave d’argento'}:demoEntries[tab].find(item=>item.id===id);
    controls.detail(entry.name,tab==='journal'?'Una luna spezzata incisa nella pietra. Sotto il sigillo, una frase quasi cancellata: «La luce ricorda chi siamo stati».':'Un oggetto antico, un frammento di storia ancora da raccontare.',pack?'DAL COMPENDIO':tab==='journal'?'IL DIARIO DEL MONDO':'OGGETTI');
  },
  combat:()=>demoCombat?{...demoCombat,difficulty:calculateDifficulty([5,5,5],2300),currentName:demoCombat.started?demoCombat.combatants[demoCombat.turn]?.name:undefined,combatants:demoCombat.combatants.map((fighter,index)=>({...fighter,current:demoCombat.started&&index===demoCombat.turn}))}:null,
  async setInitiative(combatId,id,value,expected){
    if(demoCombat?.id!==combatId)throw new Error('L’incontro è cambiato.');
    const fighters=demoCombat.combatants,fighter=fighters.find(fighter=>fighter.id===id);
    if(!fighter||(fighter.initiative??null)!==expected)throw new Error('L’iniziativa è cambiata. Premi Escape e riprova.');
    const current=fighters[demoCombat.turn]?.id;fighter.initiative=parseInitiative(value);
    fighters.sort((a,b)=>(b.initiative??-Infinity)-(a.initiative??-Infinity));demoCombat.turn=Math.max(0,fighters.findIndex(fighter=>fighter.id===current));
  },
  async combatAction(action,id,combatId){
    if(!demoCombat)return;
    if((action==='remove'||action==='cancel')&&combatId!==demoCombat.id)throw new Error('L’incontro è cambiato.');
    const fighters=demoCombat.combatants;
    if(action==='sheet'){if(id==='guardian')controls.detail('Il custode di Eldhollow','Un antico guardiano veglia sulle porte del regno.','AVVERSARIO');else character(people[Number(id)]);return;}
    if(action==='initiative'||action==='roll-all'){
      for(const fighter of fighters)if(action==='initiative'?fighter.id===id:fighter.initiative===null)fighter.initiative=Math.floor(Math.random()*20)+1;
      const current=fighters[demoCombat.turn]?.id;fighters.sort((a,b)=>(b.initiative??-Infinity)-(a.initiative??-Infinity));demoCombat.turn=Math.max(0,fighters.findIndex(f=>f.id===current));
    }
    if(action==='start'){demoCombat.started=true;demoCombat.round=1;demoCombat.turn=0;}
    if(action==='next'){demoCombat.turn++;if(demoCombat.turn>=fighters.length){demoCombat.turn=0;demoCombat.round++;}}
    if(action==='previous'){if(demoCombat.turn>0)demoCombat.turn--;else if(demoCombat.round>1){demoCombat.turn=fighters.length-1;demoCombat.round--;}}
    if(action==='remove'){
      const current=fighters[demoCombat.turn]?.id;const index=fighters.findIndex(fighter=>fighter.id===id);
      if(index<0)throw new Error('Partecipante già rimosso.');fighters.splice(index,1);
      const position=fighters.findIndex(fighter=>fighter.id===current);demoCombat.turn=Math.max(0,position<0?Math.min(index,fighters.length-1):position);
    }
    if(action==='cancel'&&await confirmDemoCombatDeletion())demoCombat=null;
    if(action==='end')demoCombat=null;
    demoThreat();
  },
  notify:controls.notify,native:()=>systemDialog()
});

function confirmDemoCombatDeletion(){
  return new Promise(resolve=>{
    const dialog=element('dialog','v-dialog v-combat-confirm');
    const heading=element('h2','','Cancella incontro');
    const message=element('p','v-dialog-intro','Cancellare l’incontro dimostrativo? Personaggi e token rimangono al loro posto.');
    const actions=element('div','v-scene-preview-actions');
    const keep=element('button','v-combat-command','Mantieni incontro');keep.type='button';keep.autofocus=true;
    const remove=element('button','v-combat-command v-combat-cancel','Cancella incontro');remove.type='button';
    keep.onclick=()=>dialog.close('keep');remove.onclick=()=>dialog.close('delete');
    actions.append(keep,remove);dialog.append(heading,message,actions);root.append(dialog);
    dialog.addEventListener('close',()=>{resolve(dialog.returnValue==='delete');dialog.remove();},{once:true});dialog.showModal();
  });
}

levelPicker=createLevelPicker(root,{
  snapshot:()=>currentScene.levels?{sceneId:currentScene.id,selected:levelViews.get(currentScene.id)||'ground',levels:currentScene.levels}:null,
  async view(sceneId,id){
    if(currentScene.id!==sceneId||!currentScene.levels?.some(level=>level.id===id))throw new Error('Scegli un livello della scena corrente.');
    levelViews.set(sceneId,id);controls.notify('Anteprima del selettore · in Foundry apre il livello della mappa.');
  },notify:controls.notify
});
const touchPreferences=createTouchPreferences(root,{snapshot:()=>({backend:'preview',active:false,enabled:false,fields:[]}),notify:controls.notify});
tablet=createTabletLayout(root,{
 profile:read('layout','auto'),saveProfile:value=>save('layout',value),
 library:async tab=>{updateMode('tactical');await workspace.select(tab);},lore:()=>root.classList.contains('is-tactical')?workspace.select('journal'):workspace.openStory(),closeStory:()=>workspace.closeStory(),
 combat:()=>demoCombat?{...demoCombat,currentName:demoCombat.started?demoCombat.combatants[demoCombat.turn]?.name:undefined}:null,
 isGM:()=>true,paused:()=>demoPaused,pause:()=>{demoPaused=!demoPaused;},notify:controls.notify
});
renderPeople();changeScene(scenes[0]);
[
  {name:'Il narratore',time:'21:04',text:'La nebbia si apre. Oltre il ponte, Eldhollow emerge dal silenzio. Alle finestre non c’è una sola luce.',image:portrait('gm')},
  {name:'Dorian Ashford',time:'21:05',text:'«Conosco questo posto. Ma l’ultima volta… c’era qualcuno ad aspettarci.»',image:portrait('dorian')},
  {name:'Elara Moonwhisper',time:'21:06',flavor:'Percezione',total:18,formula:'1d20 + 4',image:portrait('elara')},
  {name:'Il narratore',time:'21:07',text:'Sulla porta riconosci un segno: una luna spezzata. Il sigillo è ancora caldo.',private:true,image:portrait('gm')}
].forEach(appendMessage);
requestAnimationFrame(()=>{field(root,'feed').scrollTop=0;});

// The preview is self-contained: all visual assets and fonts are served locally.
window.addEventListener('pagehide',()=>{audio?.close();tablet.dispose();touchPreferences.dispose();workspace.dispose();scenePreview.dispose();levelPicker.dispose();controls.dispose();});
