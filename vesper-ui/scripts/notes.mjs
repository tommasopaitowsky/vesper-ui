const ID = 'vesper-ui';
const flag = (document,key) => document?.getFlag?.(ID,key) ?? document?.flags?.[ID]?.[key];
const values = collection => collection?.contents || [...(collection?.values?.() || [])];
const escape = text => String(text).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
export const notesHTML = text => `<pre>${escape(text)}</pre>`;

export function notesText(page) {
  const saved = flag(page,'noteText');
  const content = page?.text?.content || '';
  if (typeof saved === 'string' && content === notesHTML(saved)) return saved;
  if (typeof document !== 'undefined') {
    const template = document.createElement('template');
    template.innerHTML = content.replace(/<br\s*\/?\s*>/gi,'\n').replace(/<\/(?:p|div)>\s*<(?:p|div)[^>]*>/gi,'\n');
    return template.content.textContent || '';
  }
  return content.replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|#39);/g, entity => ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[entity]));
}

/** Personal world journals use native ownership. Socket messages carry no note text. */
export function createWorldNotes({game,Journal,Folder,storage,onChange=()=>{}}) {
  const base = `${ID}.notes.${game.world.id}.${game.user.id}`;
  const draftKey = `${base}.draft`;
  let text = '', baseline = '', recovery = '', conflict = false, dirty = false;
  let status = 'Caricamento degli appunti…', timer, saving, sending, folderPending;
  const provisioning = new Map();
  const read = key => {try{return storage?.getItem(key)||'';}catch{return '';}};
  const remove = key => {try{storage?.removeItem(key);}catch{/* Browser storage is only a recovery copy. */}};
  const cache = () => {try{if(!storage)return false;storage.setItem(draftKey,JSON.stringify({text,base:baseline}));return true;}catch{return false;}};
  const find = owner => values(game.journal).find(entry => flag(entry,'personalNotesOwner')===owner);
  const pageOf = entry => values(entry?.pages).find(page => flag(page,'personalNotesPage'));
  const emit = () => onChange({text,status,dirty,recovery:Boolean(recovery||conflict),conflict});
  const primary = () => game.users.activeGM || values(game.users).filter(user=>user.isGM&&user.active).sort((a,b)=>a.id.localeCompare(b.id))[0];
  const pageData = () => ({name:'Appunti personali',type:'text',text:{content:notesHTML(''),format:1},flags:{[ID]:{personalNotesPage:true,noteText:''}}});

  async function folder() {
    const existing = values(game.folders).find(item=>flag(item,'personalNotesFolder'));
    if(existing || !game.user.isGM || !Folder) return existing;
    folderPending ||= Folder.create({name:'Appunti personali · Vesper',type:'JournalEntry',flags:{[ID]:{personalNotesFolder:true}}}).finally(()=>{folderPending=undefined;});
    return folderPending;
  }
  async function provision(owner) {
    if(provisioning.has(owner)) return provisioning.get(owner);
    const task = (async()=>{
      const target = game.users.get(owner);
      if(!target) return;
      let entry=find(owner);
      if(!entry) {
        const group=await folder();
        entry=await Journal.create({name:`Appunti · ${target.name}`,folder:group?.id||null,ownership:{default:0,[owner]:3},flags:{[ID]:{personalNotesOwner:owner}},pages:[pageData()]});
      }
      if(!pageOf(entry)) await entry.createEmbeddedDocuments('JournalEntryPage',[pageData()]);
      return entry;
    })();
    provisioning.set(owner,task);
    try{return await task;}finally{provisioning.delete(owner);}
  }
  async function ensure() {
    const existing=find(game.user.id);
    if(pageOf(existing)) return existing;
    if(game.user.isGM || (!primary() && Journal.canUserCreate?.(game.user))) return provision(game.user.id);
    game.socket?.emit(`module.${ID}`,{action:'notes.ensure',userId:game.user.id});
    return existing;
  }
  const schedule = () => {clearTimeout(timer);timer=setTimeout(()=>{flush().catch(()=>{});},450);};

  function refresh() {
    const page=pageOf(find(game.user.id));
    if(!page) {if(dirty){status=cache()?'Bozza locale · salvataggio nel mondo in attesa del GM.':'Salvataggio nel mondo in attesa del GM. Mantieni aperta la pagina e conserva una copia del testo.';emit();}return;}
    const remote=notesText(page);
    if(remote===sending) return;
    if(dirty && remote!==baseline && remote!==text) {conflict=true;status='Appunti aggiornati da un altro dispositivo. Puoi unire le versioni.';clearTimeout(timer);emit();return;}
    if(!dirty) {baseline=remote;text=remote;status='Salvato nel mondo · appunti personali.';emit();}
    else schedule();
  }

  async function write() {
    if(!dirty || conflict) return;
    const entry=await ensure();
    const page=pageOf(entry);
    if(!page) {status=cache()?'Bozza locale · salvataggio nel mondo in attesa del GM.':'Salvataggio nel mondo in attesa del GM. Mantieni aperta la pagina e conserva una copia del testo.';emit();return;}
    const remote=notesText(page);
    if(remote!==baseline && remote!==text) {conflict=true;status='È disponibile una versione più recente nel mondo. Puoi unire le versioni.';emit();return;}
    sending=text;status='Salvataggio nel mondo…';emit();
    try {
      await page.update({'text.content':notesHTML(sending),[`flags.${ID}.noteText`]:sending});
      baseline=sending;dirty=text!==sending;
      if(!dirty){remove(draftKey);if(read(base)===sending)remove(base);status='Salvato nel mondo · appunti personali.';}
      else {cache();status='Salvataggio delle ultime modifiche…';schedule();}
    } finally {sending=undefined;}
    emit();
  }
  function flush() {
    clearTimeout(timer);
    if(saving) return saving;
    saving=write().catch(error=>{const cached=cache();status=`Salvataggio non riuscito: ${error.message || 'connessione non disponibile'}. ${cached?'Bozza conservata nel browser.':'Mantieni aperta questa pagina e conserva una copia del testo.'}`;emit();}).finally(()=>{saving=undefined;});
    return saving;
  }
  function edit(value) {text=String(value);dirty=text!==baseline;cache();status=conflict?'Sono presenti due versioni degli appunti. Puoi unirle.':'Modifiche da salvare nel mondo…';emit();if(!conflict)schedule();}

  async function initialize() {
    const entry=await ensure().catch(()=>undefined);
    baseline=notesText(pageOf(entry));text=baseline;
    let draft;
    try{draft=JSON.parse(read(draftKey)||'null');}catch{/* Ignore malformed browser recovery data. */}
    const legacy=read(base);
    if(draft?.text===baseline)remove(draftKey);
    if(draft && typeof draft.text==='string' && draft.text!==baseline){text=draft.text;dirty=true;conflict=draft.base!==baseline;}
    else if(legacy && !baseline){text=legacy;dirty=true;}
    else if(legacy && legacy!==baseline)recovery=legacy;
    else if(legacy===baseline)remove(base);
    status=conflict?'È presente una bozza locale diversa dagli appunti del mondo. Puoi unirle.':pageOf(entry)?'Salvato nel mondo · appunti personali.':'Appunti in attesa del GM · bozza conservata nel browser.';
    emit();if(dirty&&!conflict)await flush();
  }
  async function recover() {
    const remote=notesText(pageOf(find(game.user.id)));
    const other=conflict?text:recovery;
    baseline=remote;conflict=false;recovery='';
    edit([remote,other&&other!==remote?`— Appunti recuperati —\n${other}`:''].filter(Boolean).join('\n\n'));
    await flush();if(!dirty)remove(base);
  }
  game.socket?.on(`module.${ID}`,message=>{
    if(message?.action==='notes.ensure' && typeof message.userId==='string' && game.user.isGM && primary()?.id===game.user.id)provision(message.userId).catch(error=>console.warn('Vesper | Unable to provision a personal journal.',error));
  });
  return {initialize,edit,flush,refresh,recover,ensure,state:()=>({text,status,dirty,recovery:Boolean(recovery||conflict),conflict}),dispose(){clearTimeout(timer);}};
}
