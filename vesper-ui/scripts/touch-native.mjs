import {element,icon} from './ui.mjs';
import {createTouchEngine} from './touch-engine.mjs';

const shown=(object,game)=>object?.visible!==false&&object?.isVisible!==false&&!object?.isPreview&&(!object?.document?.hidden||game.user.isGM);
export function touchHit(canvas,game,layer,point){
 const objects=layer?.placeables||[],boundary=canvas.app?.renderer?.events?.rootBoundary;
 if(boundary?.hitTest){
  let hit=boundary.hitTest(point.x,point.y);
  while(hit){if(objects.includes(hit))return shown(hit,game)?hit:null;hit=hit.parent;}
  return null;
 }
 const world=canvas.canvasCoordinatesFromClient(point);
 return [...objects].reverse().find(object=>shown(object,game)&&object.bounds?.contains(world.x,world.y))||null;
}
export function targetTouchToken(game,canvas,point,mode){
 if(mode==='off'||game.user.isGM||!canvas.tokens?.active||game.activeTool!=='select')return false;
 const token=touchHit(canvas,game,canvas.tokens,point);
 if(!token||token.isOwner||token.document?.isOwner)return false;
 token.setTarget(!token.isTargeted,{releaseOthers:mode!=='multiple'});return true;
}
function editable(game,canvas,token){
 if(!canvas.ready||!canvas.tokens?.placeables?.includes(token)||!shown(token,game)||!token.document.canUserModify(game.user,'update'))throw new Error('Questo token non è modificabile dal tuo utente.');
 if(game.paused&&!game.user.isGM)throw new Error('Il gioco è in pausa.');
}
export async function rotateTouchToken(game,canvas,token,angle){editable(game,canvas,token);await token.rotate(angle,45);}
export async function eraseTouchTemplate(game,canvas,point){
 if(!canvas.ready||!canvas.templates?.active)throw new Error('Apri gli strumenti area sulla mappa corrente.');
 const object=touchHit(canvas,game,canvas.templates,point);
 if(!object)return false;
 if(object.document.locked||!object.document.canUserModify(game.user,'delete')||(game.paused&&!game.user.isGM))throw new Error('Non puoi rimuovere questa area.');
 await object.document.delete();return true;
}
export async function moveTouchMeasurement(game,canvas){
 const ruler=canvas.controls?.ruler,path=ruler?.path,controlled=canvas.tokens?.controlled||[];
 if(!ruler?.active||path.length<2||controlled.length!==1)throw new Error('Seleziona un solo token e misura un percorso partendo da lui.');
 const token=controlled[0];editable(game,canvas,token);
 const center=token.center,origin=path[0],tolerance=Math.max(1,(canvas.grid?.size||1)/2);
 if(Math.hypot(center.x-origin.x,center.y-origin.y)>tolerance)throw new Error('La misura deve partire dal token selezionato.');
 const doc=token.document,dx=center.x-doc.x,dy=center.y-doc.y;
 const waypoints=path.slice(1).map(waypoint=>{
  const raw={x:waypoint.x-dx,y:waypoint.y-dy},position=doc.getSnappedPosition(raw);
  return {...position,elevation:doc.elevation+(waypoint.elevation-origin.elevation),explicit:true,checkpoint:true,snapped:true};
 });
 // v14 movement API: default native collision, terrain, permissions and movement constraints.
 return doc.move(waypoints,{showRuler:true});
}

export function createNativeTouch(root,{game,canvas:readCanvas,preferences,profile,windowApp,activate,notify,closePanels}){
 const abort=new AbortController(),{signal}=abort;
 let ownRoute=false,pathMode=false,eraser=false,lastPoint,frame,signature,disposed=false;
 const controls=element('section','v-touch-actions');controls.append(element('h3','','Gesti Vesper'));
 const path=element('button','v-combat-command','Percorso con tappe'),erase=element('button','v-combat-command','Rimuovi un’area');
 path.type=erase.type='button';controls.append(path,erase);root.querySelector('.v-tablet-touch-host').append(controls);
 const hud=element('aside','v-touch-native-hud');hud.setAttribute('aria-label','Misura al tocco');const title=element('p');hud.append(title);
 const commands={};for(const [id,label,glyph]of [['add','Aggiungi tappa','plus'],['undo','Togli ultima tappa','arrow'],['move','Muovi lungo il percorso','cursor'],['cancel','Annulla percorso','close']]){
  const button=element('button');button.type='button';button.title=label;button.setAttribute('aria-label',label);button.innerHTML=icon(glyph);hud.append(button);commands[id]=button;
 }
 root.append(hud);
 const canvas=()=>readCanvas();
 const active=()=>Boolean(profile()&&preferences().backend==='native'&&preferences().enabled);
 function cancelNative(){
  const c=canvas(),token=c?.tokens?._draggedToken;
  if(token?._triggerDragLeftCancel)token._triggerDragLeftCancel();
  const manager=c?.currentMouseManager;if(manager){manager.interactionData.cancelled=true;manager.cancel();}
  if(ownRoute)c?.controls?.ruler?.reset();ownRoute=false;schedule();
 }
 function route(){
  if(!ownRoute||!canvas()?.ready)return null;
  const c=canvas(),token=c.tokens?._draggedToken,ruler=c.controls?.ruler;
  if(token?.ruler)return {kind:'token',token,name:token.name};
  if(ruler?.active)return {kind:'ruler',ruler,name:`${Math.max(1,ruler.path.length-1)} tratti`};
  return null;
 }
 const engine=createTouchEngine({
  active,surface:()=>canvas()?.ready?(canvas().app?.canvas||canvas().app?.view):undefined,
  preferences:()=>Object.fromEntries(preferences().fields.map(field=>[field.key,field.value])),
  view:point=>{const c=canvas();return {scale:c.stage.scale.x,pivot:{x:c.stage.pivot.x,y:c.stage.pivot.y},anchor:c.canvasCoordinatesFromClient(point)};},
  pan:position=>canvas().pan(position),cancel:cancelNative,canvasTouched:closePanels,
  routeActive:()=>Boolean(route()),
  holdRoute:()=>{
   const state=preferences(),c=canvas(),measure=state.fields.find(field=>field.key==='measurementHud')?.value;
   if(measure==='off')return false;
   const retain=Boolean((pathMode&&c.tokens?._draggedToken?.ruler)||(game.activeTool==='ruler'&&c.controls?.ruler?.active));
   if(retain)ownRoute=true;return retain;
  },
  tap:point=>{if(eraser&&canvas().templates?.active){eraseTouchTemplate(game,canvas(),point).catch(error=>notify(error.message));return true;}eraser=false;return targetTouchToken(game,canvas(),point,preferences().fields.find(field=>field.key==='easyTarget')?.value||'off');},
  positionWindow:(node,position)=>{
   const vv=window.visualViewport,w=vv?.width||innerWidth,h=vv?.height||innerHeight,rect=node.getBoundingClientRect();
   const width=Math.min(w-16,Math.max(160,position.width??rect.width)),height=Math.min(h-16,Math.max(100,position.height??rect.height));
   const result={width,height,left:Math.max((vv?.offsetLeft||0)+8,Math.min(position.left??rect.left,(vv?.offsetLeft||0)+w-width-8)),top:Math.max((vv?.offsetTop||0)+8,Math.min(position.top??rect.top,(vv?.offsetTop||0)+h-height-8))};
   const app=windowApp(node);if(app?.setPosition)app.setPosition(result);else for(const [key,value]of Object.entries(result))node.style[key]=`${value}px`;
  },
  changed:point=>{if(point)lastPoint=point;schedule();},notify
 });
 path.addEventListener('click',async()=>{try{cancelNative();pathMode=!pathMode;eraser=false;if(pathMode)await activate('tokens','select');refresh();closePanels();}catch(error){pathMode=false;notify(error.message);}},{signal});
 erase.addEventListener('click',async()=>{try{cancelNative();eraser=!eraser;pathMode=false;if(eraser)await activate('templates','select');refresh();closePanels();}catch(error){eraser=false;notify(error.message);}},{signal});
 for(const [id,button]of Object.entries(commands))button.addEventListener('click',async()=>{
  const current=route();if(!current||!active())return;
  for(const button of Object.values(commands))button.disabled=true;
  try{
   const owner=current.kind==='token'?current.token:current.ruler;
   if(id==='add'&&lastPoint)owner._addDragWaypoint(canvas().canvasCoordinatesFromClient(lastPoint),{snap:true});
   if(id==='undo')owner._removeDragWaypoint();
   if(id==='cancel')cancelNative();
   if(id==='move'){
    if(current.kind==='token'){editable(game,canvas(),current.token);current.token._triggerDragLeftDrop();}
    else {await moveTouchMeasurement(game,canvas());cancelNative();}
   }
  }catch(error){notify(error.message);}finally{refresh();}
 },{signal});
 function decorateTokenHUD(app,node){
  node?.querySelector('.v-touch-rotation')?.remove();
  if(!active()||preferences().fields.find(field=>field.key==='directionalArrows')?.value==='off')return;
  const token=app.object||app.document?.object;if(!token?.document?.canUserModify(game.user,'update'))return;
  const rotation=element('nav','v-touch-rotation');rotation.setAttribute('aria-label','Rotazione token');
  for(const [label,angle]of [['Nord',180],['Nord est',225],['Est',270],['Sud est',315],['Sud',0],['Sud ovest',45],['Ovest',90],['Nord ovest',135]]){
   const button=element('button');button.type='button';button.className='control-icon';button.title=label;button.setAttribute('aria-label',`Ruota verso ${label}`);button.innerHTML=icon('arrow');button.style.setProperty('--v-direction',`${angle+90}deg`);
   button.addEventListener('click',async event=>{event.preventDefault();event.stopPropagation();try{await rotateTouchToken(game,canvas(),token,angle);}catch(error){notify(error.message);}},{signal});rotation.append(button);
  }
  node.append(rotation);
 }
 function refresh(){
  if(disposed)return;
  engine.refresh();const enabled=active();controls.hidden=!enabled;document.body.classList.toggle('vesper-touch-native',enabled);
  if((!enabled||!canvas()?.ready)&&ownRoute)cancelNative();
  if(!enabled){pathMode=false;eraser=false;}
  const current=enabled?route():null,state=preferences(),side=state.fields.find(field=>field.key==='measurementHud')?.value||'right';
  hud.hidden=!current||side==='off'||Boolean(root.dataset.tabletPanel);hud.dataset.side=side;
  const text=current?`Percorso · ${current.name}`:'';if(title.textContent!==text)title.textContent=text;
  path.setAttribute('aria-pressed',String(pathMode));erase.setAttribute('aria-pressed',String(eraser));
  erase.hidden=!canvas()?.ready||!canvas()?.templates;
  for(const button of Object.values(commands))button.disabled=!current;
  commands.move.disabled=!current||(current.kind==='ruler'&&(canvas()?.tokens?.controlled?.length!==1));
  const key=`${enabled}:${state.fields.find(field=>field.key==='directionalArrows')?.value}`;
  if(key!==signature){signature=key;const node=document.querySelector('#token-hud');if(node)decorateTokenHUD(canvas()?.tokens?.hud||{},node);}
  if(!enabled)document.querySelectorAll('.v-touch-rotation').forEach(node=>node.remove());
 }
 function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(()=>{frame=undefined;refresh();});}
 refresh();return {refresh,decorateTokenHUD,cancel:cancelNative,dispose(){disposed=true;abort.abort();if(frame)cancelAnimationFrame(frame);engine.dispose();if(ownRoute)cancelNative();controls.remove();hud.remove();document.querySelectorAll('.v-touch-rotation').forEach(node=>node.remove());document.body.classList.remove('vesper-touch-native');}};
}
