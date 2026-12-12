/* Optional local reference check. Local Foundry/Pixi files are read, never bundled or committed. */
const assert=require('node:assert/strict'),fs=require('node:fs');const {chromium}=require('playwright');
const base=process.env.VESPER_TEST_URL||'http://127.0.0.1:3000';
(async()=>{
 const source=fs.readFileSync(process.env.VESPER_FOUNDRY_REFERENCE,'utf8'),pixi=fs.readFileSync(process.env.VESPER_PIXI_REFERENCE,'utf8');
 const start=source.indexOf('class MouseInteractionManager {'),end=source.indexOf('\n/**\n * @import DocumentSheetV2',start);assert.ok(start>0&&end>start);
 const reference=source.slice(start,end)+'\nwindow.ReferenceMIM=MouseInteractionManager;';assert.match(reference,/GRABBED/);
 const browser=await chromium.launch({executablePath:process.env.VESPER_CHROMIUM||undefined,headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${base}/tests/fixture.html?layout=desktop`,{waitUntil:'networkidle'});await page.evaluate(async()=>{await game.settings.set('vesper-ui','enabled',false);document.body.replaceChildren();window.touchModule=await import('/vesper-ui/scripts/touch-engine.mjs');});
  await page.addScriptTag({content:pixi});await page.evaluate(()=>{
   Number.prototype.between=function(a,b){return this>=a&&this<=b;};window.throttle=fn=>fn;window.CONFIG={debug:{mouseInteraction:false}};
   window.app=new PIXI.Application({width:1024,height:768,backgroundColor:0x142120});app.view.id='reference-board';app.stage.eventMode='static';app.stage.hitArea=app.screen;document.body.append(app.view);
   window.canvas={app,stage:app.stage,currentMouseManager:null};window.nativeCalls=[];
   window.subject=new PIXI.Graphics().beginFill(0xc3a963).drawRect(100,100,100,100).endFill();app.stage.addChild(subject);
   window.nativePointerUp=app.renderer.events.onPointerUp;
  });await page.addScriptTag({content:reference});await page.evaluate(()=>{
   const callbacks={};for(const key of ['clickLeft','clickLeft2','clickRight','dragLeftStart','dragLeftMove','dragLeftDrop','dragLeftCancel'])callbacks[key]=event=>{nativeCalls.push({key,pointerType:event.pointerType});if(key==='dragLeftDrop'&&window.retainRoute&&event.ctrlKey)event.preventDefault();return true;};
   window.manager=new ReferenceMIM(subject,app.stage,{clickLeft:()=>!window.denyClick},callbacks,{application:app});manager.activate();
   window.engine=touchModule.createTouchEngine({active:()=>true,surface:()=>app.view,preferences:()=>({gestureMode:'combined'}),view:p=>({scale:1,pivot:{x:0,y:0},anchor:p}),pan:p=>nativeCalls.push({key:'pan',position:p}),cancel:()=>manager.cancel(),holdRoute:()=>Boolean(window.retainRoute),routeActive:()=>Boolean(window.retainRoute&&manager.state>=4)});
  });
  const cdp=await page.context().newCDPSession(page),touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((point,index)=>({id:index+1,...point}))});
  await page.touchscreen.tap(150,150);assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='clickLeft').length),1);assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftDrop').length),0);
  await page.evaluate(()=>{manager.lcTime=0;});await touch('touchStart',[{x:150,y:150}]);for(let i=1;i<=8;i++){await touch('touchMove',[{x:150+i*15,y:150+i*8}]);await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));}await touch('touchEnd',[]);
  assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftStart').length),1);assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftDrop').length),1);
  await touch('touchStart',[{x:150,y:150}]);await page.waitForFunction(()=>nativeCalls.some(c=>c.key==='clickRight'));await touch('touchEnd',[]);
  await page.evaluate(()=>{manager.lcTime=0;});await touch('touchStart',[{x:150,y:150}]);await touch('touchMove',[{x:180,y:170}]);await touch('touchStart',[{x:180,y:170},{x:500,y:500}]);await touch('touchMove',[{x:200,y:200},{x:550,y:550}]);await touch('touchEnd',[]);
  assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftDrop').length),1,'A second finger cancels the real native interaction without a second drop');assert.ok(await page.evaluate(()=>nativeCalls.some(c=>c.key==='pan')));
  await page.evaluate(()=>{window.retainRoute=true;manager.lcTime=0;});await touch('touchStart',[{x:150,y:150}]);await touch('touchMove',[{x:180,y:170}]);await touch('touchEnd',[]);assert.equal(await page.evaluate(()=>manager.state),4);
  await page.evaluate(()=>{const input=document.createElement('input');input.style.cssText='position:fixed;left:500px;top:400px;width:100px;height:44px;z-index:100';document.body.append(input);});let drops=await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftDrop').length);await page.touchscreen.tap(550,420);assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='dragLeftDrop').length),drops,'Touching native UI cancels the retained route instead of dropping a token');await page.evaluate(()=>{window.retainRoute=false;});
  await page.evaluate(()=>{manager.lcTime=0;window.denyClick=true;});let count=await page.evaluate(()=>nativeCalls.filter(c=>c.key==='clickLeft').length);await page.touchscreen.tap(150,150);assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.key==='clickLeft').length),count,'Native permission callbacks remain authoritative');
  assert.equal(await page.evaluate(()=>nativeCalls.filter(c=>c.pointerType).every(c=>c.pointerType==='mouse')),true);assert.equal(await page.evaluate(()=>app.renderer.events.onPointerUp===nativePointerUp),true,'No native listener replacement');assert.deepEqual(errors,[]);
  console.log('PASS local v14 reference: actual MouseInteractionManager + Pixi pointer pipeline, exactly one tap/drag/drop, hold/right-click, multi-touch cancellation, permission rejection and original native listeners. This is not a licensed world/system test.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
