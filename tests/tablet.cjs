const assert=require('node:assert/strict');
(async()=>{
 const {tabletProfile}=await import('../vesper-ui/scripts/tablet.mjs');
 const {touchState,setTouchPreference,templateTouchTools,activateTemplateTouchTool}=await import('../vesper-ui/scripts/touch-integration.mjs');
 const device={width:1366,height:1024,coarse:true,touchPoints:5};
 assert.equal(tabletProfile('auto',device),true);
 assert.equal(tabletProfile('desktop',device),false);
 assert.equal(tabletProfile('tablet',{width:1920,height:1080,coarse:false,touchPoints:0}),true);
 for(const change of [{coarse:false},{touchPoints:0},{width:2560,height:1440}])assert.equal(tabletProfile('auto',{...device,...change}),false);
 const registry=new Map(),values=new Map(),writes=[];
 const game={modules:new Map(),settings:{settings:registry,get:(_id,key)=>values.get(key),set:async(id,key,value)=>{writes.push({id,key,value});values.set(key,value);return value;}}};
 assert.equal(touchState(game).backend,'native');assert.deepEqual(touchState(game).fields,[]);
 game.modules.set('touch-vtt',{active:true,version:'2.3.13',compatibility:{verified:'13.351'}});
 assert.equal(touchState(game).active,true);assert.equal(touchState(game).fields.length,0,'Unknown versions do not invent settings');
 for(const [key,value,choices] of [['gestureMode','combined',{combined:'Combined',split:'Split',off:'Off'}],['easyTarget','single',{single:'Single',off:'Off'}],['core',true]]){
  registry.set(`touch-vtt.${key}`,{scope:'client',choices});values.set(key,value);
  registry.set(`touch-vtt.${key}_override`,{scope:'world'});values.set(`${key}_override`,'override_off');
 }
 assert.equal(touchState(game).enabled,true);assert.equal(touchState(game).verified,'13.351');
 assert.deepEqual(Object.keys(touchState(game).fields[1].choices),['off','single']);
 await setTouchPreference(game,'gestureMode','split');assert.deepEqual(writes,[{id:'touch-vtt',key:'gestureMode',value:'split'}]);
 values.set('gestureMode_override','off');assert.equal(touchState(game).fields[0].locked,true);assert.equal(touchState(game).fields[0].value,'off');
 for(const [key,value]of [['gestureMode','combined'],['gestureMode_override','override_off'],['easyTarget','multiple'],['missing','on'],['core','on']])await assert.rejects(()=>setTouchPreference(game,key,value));
 assert.equal(writes.length,1,'Overrides and unknown values never write');
 values.set('core_override','off');assert.equal(touchState(game).enabled,false);values.set('core',false);values.set('core_override','on');assert.equal(touchState(game).enabled,true);
 values.set('core_override','override_off');assert.equal(touchState(game).enabled,false);
 registry.get('touch-vtt.easyTarget').scope='world';assert.equal(touchState(game).fields.length,1,'Only registered client fields are exposed');
 game.modules.get('touch-vtt').active=false;assert.equal(touchState(game).enabled,false);await assert.rejects(()=>setTouchPreference(game,'easyTarget','off'));
 const tools={controls:{templates:{name:'templates',visible:true,tools:{circle:{name:'circle',title:'Circle'},erase:{name:'erase',title:'Erase'},secret:{name:'secret',visible:false},clear:{name:'clear',button:true},toggle:{name:'toggle',toggle:true}}}},control:{name:'templates'},tool:{name:'circle'},activate:async data=>writes.push(data)};
 assert.deepEqual(templateTouchTools(tools).map(tool=>tool.tool),['circle','erase']);
 const event={type:'click'};await activateTemplateTouchTool(tools,'erase',event);assert.deepEqual(writes.at(-1),{control:'templates',tool:'erase',event});
 tools.controls.templates.tools.erase.visible=false;await assert.rejects(()=>activateTemplateTouchTool(tools,'erase'));
 tools.controls.templates.visible=false;assert.deepEqual(templateTouchTools(tools),[]);
 console.log('PASS Tablet profile and TouchVTT bridge: auto/forced modes, native registered client settings, valid choices, GM overrides/core disabled, absent module, native template tools and permission recheck.');
})().catch(error=>{console.error(error);process.exitCode=1;});
