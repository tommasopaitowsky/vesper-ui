const fs=require('node:fs');
const path=require('node:path');
const H=require('handlebars').create();
const root=path.resolve(__dirname,'..');
const reference=process.env.VESPER_DND5E_REFERENCE;
const moduleRoot=path.join(root,'vesper-ui/templates/character');
const locale={...JSON.parse(fs.readFileSync(path.join(root,'vesper-ui/lang/it.json')))};
const flatten=(obj,prefix='')=>Object.fromEntries(Object.entries(obj).flatMap(([k,v])=>v&&typeof v==='object'?Object.entries(flatten(v,prefix+k+'.')):[[prefix+k,v]]));
if(reference)Object.assign(locale,flatten(JSON.parse(fs.readFileSync(path.join(reference,'lang/en.json')))));
Object.assign(locale,{'VESPER.CharacterResources':'Risorse','VESPER.CharacterFavoritesEmpty':'Trascina qui le azioni preferite.','VESPER.CharacterOrigin':'Origini','DND5E.Skills':'Abilità','DND5E.ClassSaves':'Tiri salvezza','DND5E.Inspiration':'Ispirazione','DND5E.Initiative':'Iniziativa','DND5E.HitPoints':'Punti ferita','DND5E.ArmorClass':'Classe armatura','DND5E.Speed':'Velocità','DND5E.HitDice':'Dadi vita','DND5E.Favorites':'Preferiti','DND5E.Details':'Personaggio','DND5E.Features':'Capacità','DND5E.Inventory':'Inventario','TYPES.Item.spellPl':'Incantesimi','DND5E.EFFECT.Tab':'Effetti','DND5E.Biography':'Storia','DND5E.ShortRest':'Riposo breve','DND5E.LongRest':'Riposo lungo','DND5E.SpellHeader.Range':'Portata','DND5E.SpellHeader.Target':'Bersaglio','DND5E.SpellHeader.Roll':'Tiro','DND5E.SpellHeader.Formula':'Formula','DND5E.Uses':'Utilizzi','DND5E.SpellHeader.School':'Scuola','DND5E.SpellHeader.Time':'Tempo','DND5E.Attack':'Attacco','DND5E.SpellDC':'CD Incantesimo','DND5E.Prepared':'Preparati','DND5E.HitPointsTempShort':'PF temporanei'});
const text=(key,hash={})=>{let value=locale[key]||key.split('.').reduce((o,k)=>o?.[k],locale)||key; if(typeof value!=='string')value=key;return value.replace(/\{(\w+)\}/g,(_,k)=>hash[k]??'');};
H.registerHelper('localize',(key,o)=>text(key,o.hash));
H.registerHelper('eq',(a,b)=>a===b);H.registerHelper('gt',(a,b)=>a>b);H.registerHelper('not',v=>!v);
H.registerHelper('and',(...v)=>v.slice(0,-1).every(Boolean));H.registerHelper('or',(...v)=>v.slice(0,-1).some(Boolean));
H.registerHelper('concat',(...v)=>v.slice(0,-1).join(''));H.registerHelper('ifThen',(v,a,b)=>v?a:b);
H.registerHelper('disabled',v=>v?'disabled':'');H.registerHelper('checked',v=>v?'checked':'');
H.registerHelper('dnd5e-formatModifier',v=>Number(v)>=0?`+${Number(v)}`:String(v));
H.registerHelper('dnd5e-numberFormat',v=>v);H.registerHelper('dnd5e-tooltip',()=> '');
H.registerHelper('selectOptions',(choices,o)=>new H.SafeString(Object.entries(choices||{}).map(([k,v])=>`<option value="${H.escapeExpression(k)}" ${String(k)===String(o.hash.selected)?'selected':''}>${H.escapeExpression(v[o.hash.labelAttr]||v)}</option>`).join('')));
H.registerHelper('dnd5e-dataset',data=>new H.SafeString(Object.entries(data||{}).map(([key,v])=>`data-${key.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())}="${H.escapeExpression(v)}"`).join(' ')));
// This helper intentionally mirrors D&D 6.1.2's context/block-param semantics.
H.registerHelper('dnd5e-itemContext',function(item,o){return o.fn(item,{data:o.data,blockParams:[o.data.root.itemContext?.[item.id]]});});
H.registerHelper('formField',(field,o)=>new H.SafeString(`<label class="form-group">${H.escapeExpression(field.label||'Bonus')}<input name="${H.escapeExpression(o.hash.name)}" value="${H.escapeExpression(o.hash.value)}" ${o.hash.disabled?'disabled':''}></label>`));
for(const name of fs.readdirSync(moduleRoot).filter(n=>n.endsWith('.hbs')))H.registerPartial('modules/vesper-ui/templates/character/'+name,fs.readFileSync(path.join(moduleRoot,name),'utf8'));
for(const [name,folder]of[['inventory','inventory/columns'],['effects','effects/columns']])for(const column of name==='inventory'?['controls','uses','range','target','roll','school','time','formula','price','quantity','weight','recovery','capacity','renown']:['controls','detail']){
 const key=`systems/dnd5e/templates/${folder}/${column}.hbs`;
 const source=reference?fs.readFileSync(path.join(reference,'templates',folder,column+'.hbs'),'utf8'):`<span class="item-detail" data-column-id="${column}">{{entry.name}}</span>`;
 H.registerPartial(key,source);
}
H.registerPartial('dnd5e.item-summary','<div class="item-summary">{{description}}</div>');
H.registerPartial('dnd5e.effect-summary','<div class="item-summary">{{description}}</div>');
H.registerPartial('dnd5e.effect-change-row','<li>{{key}} {{value}}</li>');
const cols=(...ids)=>ids.map(id=>({id,label:id==='controls'?'':({range:'DND5E.SpellHeader.Range',target:'DND5E.SpellHeader.Target',roll:'DND5E.SpellHeader.Roll',school:'DND5E.SpellHeader.School',time:'DND5E.SpellHeader.Time',formula:'DND5E.SpellHeader.Formula',uses:'DND5E.Uses',quantity:'DND5E.Quantity'}[id]||id),template:`systems/dnd5e/templates/inventory/columns/${id}.hbs`}));
function context(editable=false,owner=true){
 const abilityRows={top:[],bottom:[['str','FOR',12,1],['dex','DES',18,4],['con','COS',14,2],['int','INT',10,0],['wis','SAG',16,3],['cha','CAR',10,0]].map(([key,abbr,value,mod])=>({key,abbr,value,mod,label:abbr,source:{value}}))};
 const spell={id:'bless',uuid:'Actor.elara.Item.bless',name:'Benedizione',img:'/vesper-ui/assets/portraits/elara.svg',canDelete:true,labels:{target:'3 creature',range:'9 m',activation:'Azione',components:{all:[]},formula:'1d4'},system:{quantity:1,method:'prepared',prepared:true}};
 const bow={id:'bow',uuid:'Actor.elara.Item.bow',name:'Arco lungo',img:'/vesper-ui/assets/portraits/dorian.svg',canDelete:true,labels:{range:'45 / 180 m',target:'1 creatura',activation:'Azione',formula:'1d8 + 4'},system:{quantity:1,equipped:true}};
 const base={actor:{name:'Elara Moonwhisper',_source:{name:'Elara Moonwhisper'},isOwner:owner,img:'/vesper-ui/assets/portraits/elara.svg',uuid:'Actor.elara',prototypeToken:{texture:{src:'/vesper-ui/assets/portraits/nyx.svg'}}},editable,owner,locked:!owner,
 system:{conditions:{exhaustion:0},attributes:{inspiration:true,init:{total:7},hp:{value:36,max:44,temp:3},ac:{value:16},prof:3,hd:{value:4,max:5},conditions:{exhaustion:0},encumbrance:{value:18,units:'kg'},spellcasting:'wis'},details:{level:5,xp:{value:6500,max:14000,boonsEarned:0},ideal:'Proteggere la foresta',bond:'La mia famiglia',flaw:'Non abbandono mai una pista',trait:'Ascolto prima di parlare',appearance:'Mantello verde',biography:{value:'Una lunga storia'}},traits:{size:'med'},bastion:{name:'Rifugio del bosco',description:'Tra gli alberi'}},
 vesperShowExperience:true,labels:{class:'Ranger 5',size:'Media'},vesper:{canEdit:owner,portrait:{src:'/vesper-ui/assets/portraits/elara.svg',action:'editImage',path:'img',type:'image'},species:'Elfa',maxHp:44,hpPercent:82,speed:9,units:'m',editLabel:'Modifica'},
 CONFIG:{restTypes:{short:{label:'DND5E.ShortRest',icon:'fas fa-sun'},long:{label:'DND5E.LongRest',icon:'fas fa-moon'}},abilities:Object.fromEntries(abilityRows.bottom.map(a=>[a.key,{abbreviation:a.abbr}])),actorSizes:{med:{label:'Media'}}},config:{spellSchools:{div:{label:'Divinazione'}},currencies:{}},showRests:owner,rollableClass:owner?'rollable':'',
 elements:{inventory:'dnd5e-inventory',effects:'dnd5e-effects'},tabs:Object.fromEntries([['details','DND5E.Details'],['inventory','DND5E.Inventory'],['features','DND5E.Features'],['spells','TYPES.Item.spellPl'],['effects','DND5E.EFFECT.Tab'],['biography','DND5E.Biography'],['specialTraits','DND5E.SpecialTraits'],['bastion','DND5E.Bastion.Label'],['renown','TYPES.Item.renownPl']].map(([id,label])=>[id,{id,label,active:id==='details',cssClass:id==='details'?'active':'',group:'primary'}])),abilityRows,
 skills:[['prc','Percezione','SAG',6],['ste','Furtività','DES',7],['sur','Sopravvivenza','SAG',6],['ani','Addestrare Animali','SAG',3]].map(([key,label,abbreviation,total])=>({key,label,abbreviation,total,prof:{multiplier:1},source:{value:1},passive:10+total})),
 saves:{concentration:{isConcentration:true,label:'Concentrazione',save:{value:2}},dex:{key:'dex',abbr:'DES',label:'Destrezza',source:{proficient:1},proficient:1,save:{value:7}},wis:{key:'wis',abbr:'SAG',label:'Saggezza',source:{proficient:0},proficient:0,save:{value:3}}},tools:[],vesperTraits:[{key:'senses',label:'DND5E.Senses',values:[{label:'Scurovisione',value:18}],config:'senses'}],creatureType:{title:'Umanoide'},species:{id:'elf',uuid:'Actor.elara.Item.elf',name:'Elfa',img:'/vesper-ui/assets/portraits/elara.svg'},
 death:{success:[1,2,3].map(n=>({n,filled:n===1,label:`Successo ${n}`})),failure:[1,2,3].map(n=>({n,filled:false,label:`Fallimento ${n}`}))},favorites:[{id:'Item.bow.Activity.attack',type:'activity',itemId:'bow',activityId:'attack',title:'Arco lungo',img:bow.img,modifier:7,draggable:true}],currency:{gp:25,sp:8},containers:[{id:'pack',uuid:'Actor.elara.Item.pack',name:'Zaino',img:bow.img}],
 classes:[{id:'ranger',uuid:'Actor.elara.Item.ranger',name:'Ranger',img:bow.img,system:{levels:5}}],showClassDrop:editable,
 spellcasting:[{label:'Lancio degli incantesimi da Ranger',ability:{ability:'wis',mod:3},attack:6,save:14,primary:true,preparation:{value:4,max:6}}],
 itemContext:{pack:{capacity:{value:12,maxLabel:'30'}},bow:{subtitle:'Arma a distanza',clickAction:'use',toHit:7,columns:cols('range','roll','formula','quantity','controls'),equip:{applicable:true,cls:'equipped',title:'Equipaggiato'},isExpanded:true,expanded:{description:'Un arco intagliato nel legno.'},activities:[{_id:'attack',uuid:'Actor.elara.Item.bow.Activity.attack',name:'Attacco con arco',img:bow.img,labels:{activation:'Azione',range:'45 m'},toHit:7}]},bless:{subtitle:'Paladino · V, S e M',clickAction:'use',toHit:null,save:{},preparation:{applicable:true,title:'Preparato',icon:'★'},uses:{hasUses:true,value:3,max:4,prop:'system.uses.value'},dataset:{level:'1'},isExpanded:false},ranger:{availableLevels:{0:'5 → 6',1:'5 → 4'}}},
 effects:{temporary:{type:'temporary',label:'DND5E.EFFECT.Category.Temporary',effects:[{id:'aura',uuid:'Actor.elara.ActiveEffect.aura',name:'Aura protettiva',img:bow.img,toggleable:owner,isExpanded:false,disabled:false,source:{name:'Paladino'},showDuration:true,durationParts:['1 minuto']}],columns:[{id:'detail',template:'systems/dnd5e/templates/effects/columns/detail.hbs'},{id:'controls',template:'systems/dnd5e/templates/effects/columns/controls.hbs'}]}},hasConditions:true,conditions:[{id:'poisoned',name:'Avvelenato',disabled:true,img:bow.img}],
 characteristics:[{name:'system.details.alignment',label:'DND5E.Alignment',value:'Neutrale buono',source:'Neutrale buono'}],enriched:{value:'<p>Una viaggiatrice tra boschi e rovine.</p>'},flags:{disabled:!editable,classes:{ranger:'Ranger'},sections:[{label:'Bonus',fields:[{name:'system.bonuses.mwak.attack',value:'1',disabled:!editable,field:{label:'Bonus attacco'}}]}]},defenders:[],facilities:{basic:{chosen:[{id:'sanctuary',uuid:'Actor.elara.Item.sanctuary',name:'Santuario',img:bow.img,subtitle:'Rifugio tranquillo',hirelings:[],defenders:[],creatures:[]}],available:[]},special:{chosen:[],available:[],value:0,max:2}},bastion:{description:'<p>Un rifugio tra gli alberi.</p>'},warnings:[]};
 base.source=structuredClone(base.system);
 base.testItems={spell,bow};
 return base;
}
function part(base,id){const c={...base,tab:base.tabs[id],partId:id};
 if(['inventory','features','spells','renown'].includes(id)){
  const isSpell=id==='spells';c.sections=[{id:isSpell?'level1':'weapons',label:isSpell?'1° livello':'Armi',items:[isSpell?base.testItems.spell:base.testItems.bow],columns:cols('school','time','range','target','roll','uses','formula','controls'),dataset:isSpell?{level:1,method:'prepared'}:{type:'weapon'}}];
  c.listControls={list:id,label:isSpell?'DND5E.SpellsSearch':'DND5E.InventorySearch',filters:[],sorting:[]};c.showCurrency=id==='inventory';
 }
 return H.compile(fs.readFileSync(path.join(moduleRoot,id+'.hbs'),'utf8'))(c);
}
function render(editable=false,owner=true,active='details'){
 const c=context(editable,owner);for(const t of Object.values(c.tabs)){t.active=t.id===active;t.cssClass=t.active?'active':'';}
 const body=Object.keys(c.tabs).map(id=>part(c,id).replace('<section ',`<section data-application-part="${id}" `)).join('');
 return `<form id="vesper-native-fixture" class="application dnd5e2 sheet actor character vertical-tabs vesper-character-sheet tab-${active} ${editable?'editable':'interactable'} ${owner?'':'locked'} theme-dark" style="width:920px;height:930px;position:relative;margin:12px auto;display:flex;flex-direction:column"><header class="window-header" style="height:32px;flex-shrink:0"><h1 class="window-title">Elara</h1></header><section class="window-content" style="flex:1">${part(c,'header')}${part(c,'tabs')}<div class="sheet-body">${part(c,'abilityScores')}<div class="main-content">${part(c,'sidebar')}<div class="tab-body">${body}</div></div></div></section></form>`;
}
module.exports={render,context,part,reference};
