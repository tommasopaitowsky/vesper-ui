const assert=require('node:assert/strict');

(async()=>{
 const {createWorldNotes,notesHTML}=await import('../vesper-ui/scripts/notes.mjs');
 const records=[],folders=[],clients=[],payloads=[];
 const users=[{id:'gm',name:'GM',isGM:true,active:true},{id:'p1',name:'Player One',isGM:false,active:true},{id:'p2',name:'Player Two',isGM:false,active:true}];
 const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)||null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key),clear:()=>map.clear(),map};};
 function client(id,canCreate=false){
  const user=users.find(user=>user.id===id);const storage=memory();
  const game={user,world:{id:'world'},users:{contents:users,activeGM:users[0],get:id=>users.find(user=>user.id===id)},folders:{contents:folders},socket:{on(channel,fn){clients.push({channel,fn});},emit(channel,data){payloads.push(structuredClone(data));for(const listener of clients)if(listener.channel===channel)listener.fn(data);}}};
  function wrap(record){
   const page={id:record.page.id,get text(){return record.page.text;},getFlag(_scope,key){return record.page.flags['vesper-ui'][key];},async update(changes){assert.ok(user.isGM||record.ownership[user.id]===3);record.page.text.content=changes['text.content'];record.page.flags['vesper-ui'].noteText=changes['flags.vesper-ui.noteText'];return page;}};
   return {id:record.id,ownership:record.ownership,flags:record.flags,pages:{contents:[page]},getFlag(_scope,key){return record.flags['vesper-ui'][key];}};
  }
  game.journal={get contents(){return records.filter(record=>user.isGM||record.ownership[user.id]===3).map(wrap);}};
  class Journal{static canUserCreate(){return canCreate;}static async create(data){assert.ok(user.isGM||canCreate);const record={...data,id:`journal-${records.length}`,page:{...data.pages[0],id:`page-${records.length}`}};records.push(record);return wrap(record);}}
  class Folder{static async create(data){const record={...data,id:'notes-folder'};folders.push(record);return record;}}
  const notes=createWorldNotes({game,Journal,Folder,storage});return {notes,storage,game,wrap};
 }
 const gm=client('gm');await gm.notes.initialize();
 const p1=client('p1');p1.storage.setItem('vesper-ui.notes.world.p1','Legacy notes <script>literal</script>\nSecond line');await p1.notes.initialize();
 await new Promise(resolve=>setImmediate(resolve));await p1.notes.flush();
 assert.equal(p1.notes.state().text,'Legacy notes <script>literal</script>\nSecond line');
 assert.equal(p1.notes.state().dirty,false);assert.equal(p1.storage.getItem('vesper-ui.notes.world.p1'),null);
 const owner=records.find(record=>record.flags['vesper-ui'].personalNotesOwner==='p1');assert.deepEqual(owner.ownership,{default:0,p1:3});assert.match(owner.page.text.content,/&lt;script&gt;/);
 assert.ok(payloads.every(message=>Object.keys(message).sort().join(',')==='action,userId'),'No note text crosses the broadcast module socket');
 assert.equal(payloads.some(message=>JSON.stringify(message).includes('Legacy')),false);
 p1.notes.edit('World saved text');await p1.notes.flush();p1.storage.clear();
 const secondDevice=client('p1');await secondDevice.notes.initialize();assert.equal(secondDevice.notes.state().text,'World saved text','A different browser reads the world journal without local storage');
 const p2=client('p2');await p2.notes.initialize();await new Promise(resolve=>setImmediate(resolve));p2.notes.refresh();assert.equal(p2.notes.state().text,'');assert.equal(p2.game.journal.contents.some(entry=>entry.getFlag('vesper-ui','personalNotesOwner')==='p1'),false);
 secondDevice.notes.edit('Device two');await secondDevice.notes.flush();p1.notes.refresh();assert.equal(p1.notes.state().text,'Device two');
 p1.notes.edit('My unsaved draft');secondDevice.notes.edit('Remote update');await secondDevice.notes.flush();p1.notes.refresh();assert.equal(p1.notes.state().conflict,true);
 await p1.notes.flush();assert.equal(owner.page.text.content,notesHTML('Remote update'),'An outdated draft does not overwrite the world');
 await p1.notes.recover();assert.match(owner.page.text.content,/Remote update/);assert.match(owner.page.text.content,/My unsaved draft/);assert.equal(p1.notes.state().dirty,false);
 const legacyDevice=client('p1');legacyDevice.storage.setItem('vesper-ui.notes.world.p1','Older browser notes');await legacyDevice.notes.initialize();assert.equal(legacyDevice.notes.state().recovery,true);assert.notEqual(legacyDevice.notes.state().text,'Older browser notes');
 await legacyDevice.notes.recover();assert.match(owner.page.text.content,/Older browser notes/);assert.equal(records.filter(record=>record.flags['vesper-ui'].personalNotesOwner==='p1').length,1);
 const largeText='Appunti molto lunghi '.repeat(4000);legacyDevice.notes.edit(largeText);await legacyDevice.notes.flush();
 const largeRecovery=client('p1');largeRecovery.storage.setItem('vesper-ui.notes.world.p1','RECUPERO COMPLETO '.repeat(4000));await largeRecovery.notes.initialize();await largeRecovery.notes.recover();assert.ok(owner.page.text.content.length>100000);assert.match(owner.page.text.content,/RECUPERO COMPLETO/,'Recovery must never truncate notes at the old browser limit');
 for(const item of [gm,p1,p2,secondDevice,legacyDevice,largeRecovery])item.notes.dispose();
 console.log('PASS world notes: owner-only world journals, migration without data loss, cross-device reads, socket without private text, per-user permissions, remote updates, conflict protection and recovery');
})().catch(error=>{console.error(error);process.exitCode=1;});
