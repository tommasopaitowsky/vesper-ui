/* Original Vesper input adapter. No TouchVTT or Foundry implementation is bundled. */
const point=event=>({x:event.clientX,y:event.clientY});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Reserve capture order when Foundry loads modules, before Pixi installs its window pointerup listener.
// Unmounted controllers leave this router inert; native listeners and prototypes are never replaced.
const routes=new Set();
if(typeof window!=='undefined')for(const name of ['pointerdown','pointermove','pointerup','pointercancel','pointerover','pointerout','pointerleave','touchstart','touchmove','touchend','touchcancel']){
 window.addEventListener(name,event=>{for(const route of routes)route(name,event);},{capture:true,passive:false});
}
export function gestureFrame(points){
 const center=points.reduce((sum,p)=>({x:sum.x+p.x/points.length,y:sum.y+p.y/points.length}),{x:0,y:0});
 return {center,distance:points.length===2?distance(points[0],points[1]):0};
}
export function gestureView(start,current,{scale,pivot,anchor},mode='combined'){
 const zoom=start.distance&&current.distance?current.distance/start.distance:1;
 const nextScale=Math.max(.01,Math.min(100,scale*zoom)),ratio=nextScale/scale;
 const pan=mode==='combined'||current.distance===0;
 const center=pan?current.center:start.center;
 // Keep the original world anchor beneath the pinch center; native pan constrains the result.
 return {scale:nextScale,x:anchor.x+(pivot.x-anchor.x)/ratio-(center.x-start.center.x)/nextScale,y:anchor.y+(pivot.y-anchor.y)/ratio-(center.y-start.center.y)/nextScale};
}

/** Translate a single touch to native mouse pointers; multi-touch never reaches native drag handlers. */
export function createTouchEngine(adapter){
 const abort=new AbortController(),{signal}=abort,contacts=new Map();
 let session,hold,gesture,blocked=false,view,viewStyle,suppressClick;
 const usable=()=>Boolean(adapter.active());
 const stop=event=>{event.preventDefault();event.stopImmediatePropagation();};
 const clearHold=()=>{clearTimeout(hold);hold=undefined;};
 function dispatch(type,p,{button=0,buttons=0,...extra}={}){
  if(!view?.isConnected)return;
  view.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,composed:true,view:window,pointerType:'mouse',pointerId:1,isPrimary:true,clientX:p.x,clientY:p.y,button,buttons,...extra}));
 }
 function hover(p){dispatch('pointermove',p,{button:-1});}
 function dragEvent(type,target,p){
  const event=new DragEvent(type,{bubbles:true,cancelable:true,clientX:p.x,clientY:p.y,dataTransfer:session.transfer});target?.dispatchEvent(event);return event;
 }
 function dragTarget(p){return document.elementFromPoint(p.x,p.y);}
 function endDocument(p,drop){
  if(!session?.transfer)return;
  const target=dragTarget(p);
  if(drop&&target){const over=dragEvent('dragover',target,p);if(over.defaultPrevented)dragEvent('drop',target,p);}
  dragEvent('dragend',session.handle,p);session.ghost?.remove();
 }
 function cancel(){
  clearHold();
  if(session?.kind==='canvas'||adapter.routeActive?.())adapter.cancel();
  if(session?.kind==='document')endDocument(session.last,false);
  session=gesture=undefined;contacts.clear();blocked=false;
 }
 function refresh(){
  const next=usable()?adapter.surface():undefined;
  if(next!==view){cancel();if(view)view.style.touchAction=viewStyle;view=next;viewStyle=view?.style.touchAction;if(view)view.style.touchAction='none';}
 }
 function beginGesture(){
  clearHold();if(session?.kind==='canvas')adapter.cancel();else if(session?.kind==='document')endDocument(session.last,false);
  session={kind:'gesture'};blocked=true;
  const values=[...contacts.values()],frame=gestureFrame(values),snapshot=adapter.view(frame.center);
  gesture={frame,snapshot,count:values.length};
 }
 function moveGesture(){
  const mode=adapter.preferences().gestureMode;if(mode==='off'||contacts.size<2)return;
  if(!gesture||gesture.count!==contacts.size){beginGesture();return;}
  const frame=gestureFrame([...contacts.values()]);
  adapter.pan(gestureView(gesture.frame,frame,gesture.snapshot,mode));
 }
 function nativeWindow(target){
  const node=target.closest('.application,.app');if(!node||!node.querySelector('.window-header'))return;
  if(target.closest('button,input,textarea,select,a,[contenteditable=true]'))return;
  const resize=target.closest('.window-resize-handle,.window-resizable-handle');
  if(resize||target.closest('.window-header'))return {node,resize:Boolean(resize)};
 }
 function scrollParent(target){
  for(let node=target;node&&node!==document.body;node=node.parentElement){const css=getComputedStyle(node);if(/auto|scroll/.test(css.overflowY)&&node.scrollHeight>node.clientHeight+5)return node;}
 }
 function down(event){
  if(event.isTrusted&&event.pointerType==='mouse')suppressClick=undefined;
  if(!['touch','pen'].includes(event.pointerType)||!usable())return;
  if(!contacts.size)suppressClick=undefined;
  refresh();const p=point(event),surface=event.target===view;
  if(contacts.size){
   if(surface&&['canvas','gesture'].includes(session?.kind)){stop(event);contacts.set(event.pointerId,p);beginGesture();}
   else if(event.target.closest('.application,.app')&&['document','context','window'].includes(session?.kind)&&(session.target||session.handle||session.node)?.closest('.application,.app')?.contains(event.target)){
    const scroller=scrollParent(session.target||session.handle||session.node);if(!scroller)return;
    const previous=[...contacts];cancel();stop(event);for(const [id,p]of previous)contacts.set(id,p);contacts.set(event.pointerId,p);
    session={kind:'scroll',scroller,start:gestureFrame([...contacts.values()]).center,top:scroller.scrollTop};blocked=true;
   }
   else if(session?.kind!=='context'){const previous=[...contacts];cancel();stop(event);for(const [id,p]of previous)contacts.set(id,p);contacts.set(event.pointerId,p);session={kind:'gesture',cancelled:true};blocked=true;}
   return;
  }
  if(blocked)return;
  const command=event.target.closest('.v-draggable,[draggable=true]')?null:event.target.closest('.vesper-root button,.application button,.app button'),handle=event.target.closest('input,textarea,select,button:not([draggable=true]),a')?event.target.closest('.v-touch-drag-handle'):event.target.closest('.v-touch-drag-handle,.application [draggable=true],.app [draggable=true]'),windowMove=nativeWindow(event.target);
  // A native UI release must never commit a canvas preview retained by Ctrl-release.
  if(!surface&&(!command||!command.closest('.vesper-root'))&&adapter.routeActive?.())adapter.cancel();
  if(command){
   stop(event);contacts.set(event.pointerId,p);session={kind:'command',target:command,origin:p,last:p};
   hold=setTimeout(()=>{if(session?.kind!=='command'||command.disabled)return;session.held=true;suppressClick={target:command,point:p,until:Date.now()+700};command.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:p.x,clientY:p.y}));},550);return;
  }
  if(surface){
   stop(event);if(document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))document.activeElement.blur();adapter.canvasTouched?.();contacts.set(event.pointerId,p);session={kind:'canvas',origin:p,last:p,dragging:false,following:adapter.routeActive?.()};hover(p);
   if(!session.following)hold=setTimeout(()=>{if(!session||session.kind!=='canvas')return;session.held=true;hover(p);dispatch('pointerdown',p,{button:2,buttons:2});dispatch('pointerup',p,{button:2});adapter.changed?.();},550);
  }else if(handle){
   stop(event);contacts.set(event.pointerId,p);session={kind:'document',handle,origin:p,last:p};
  }else if(event.target.closest('.v-draggable')){
   contacts.set(event.pointerId,p);session={kind:'row',target:event.target.closest('.v-draggable'),origin:p,last:p};
  }else if(windowMove){
   stop(event);contacts.set(event.pointerId,p);session={kind:'window',...windowMove,origin:p,last:p,rect:windowMove.node.getBoundingClientRect()};
  }else if(event.target.closest('.directory-item,.chat-message,.message,.item[data-item-id]')){
   contacts.set(event.pointerId,p);session={kind:'context',target:event.target,origin:p,last:p};
   hold=setTimeout(()=>{if(session?.kind!=='context')return;session.held=true;suppressClick={target:session.target,point:p,until:Date.now()+700};session.target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2,clientX:p.x,clientY:p.y}));},550);
  }
 }
 function move(event){
  if(!['touch','pen'].includes(event.pointerType))return;
  if(!contacts.has(event.pointerId))return;
  if(!usable()){cancel();return;}
  const p=point(event);contacts.set(event.pointerId,p);
  if(session?.kind==='scroll'){stop(event);if(contacts.size>1)session.scroller.scrollTop=session.top+session.start.y-gestureFrame([...contacts.values()]).center.y;return;}
  if(session?.kind==='gesture'){stop(event);if(contacts.size>1&&!session.cancelled)moveGesture();return;}
  if(!session)return;
  session.last=p;const travelled=distance(p,session.origin);
  if(travelled>8)clearHold();
  if(session.kind==='row'){if(travelled>8)session.moved=true;return;}
  if(session.kind==='context'){if(session.held)stop(event);return;}
  stop(event);
  if(session.kind==='window'){
   const {rect,origin,node,resize}=session,dx=p.x-origin.x,dy=p.y-origin.y;
   adapter.positionWindow(node,resize?{width:rect.width+dx,height:rect.height+dy}:{left:rect.left+dx,top:rect.top+dy});return;
  }
  if(session.kind==='document'){
   if(!session.transfer&&travelled>10){
    session.transfer=new DataTransfer();const event=dragEvent('dragstart',session.handle,session.origin);
    if(event.defaultPrevented||!session.transfer.types.length){cancel();return;}
    const ghost=document.createElement('div');ghost.className='v-touch-drag-ghost';ghost.textContent=session.handle.closest('.v-draggable')?.querySelector('strong')?.textContent||'Documento';document.body.append(ghost);session.ghost=ghost;
   }
   if(session.transfer){session.ghost.style.transform=`translate(${p.x+16}px,${p.y+16}px)`;const target=dragTarget(p);if(target!==session.over){dragEvent('dragleave',session.over,p);dragEvent('dragenter',target,p);session.over=target;}dragEvent('dragover',target,p);}
   return;
  }
  if(session.kind!=='canvas'||session.held)return;
  if(session.following){hover(p);adapter.changed?.(p);return;}
  if(!session.dragging&&travelled>10){hover(session.origin);dispatch('pointerdown',session.origin,{buttons:1});session.dragging=true;}
  if(session.dragging){dispatch('pointermove',p,{button:-1,buttons:1});adapter.changed?.(p);}
 }
 function up(event){
  if(!['touch','pen'].includes(event.pointerType))return;
  if(!contacts.has(event.pointerId))return;
  const p=point(event);clearHold();
  if(session?.kind!=='context')stop(event);
  contacts.delete(event.pointerId);
  if(['gesture','scroll'].includes(session?.kind)){if(event.type==='pointercancel')session.cancelled=true;if(!contacts.size){session=gesture=undefined;blocked=false;}return;}
  if(event.type==='pointercancel'||!usable()){cancel();return;}
  try{
   if(session?.kind==='document'){suppressClick={target:session.handle,point:p,until:Date.now()+700};if(session.transfer)endDocument(p,true);else session.handle.click();}
   else if(session?.kind==='row'&&!session.moved){suppressClick={target:session.target,point:p,until:Date.now()+700};session.target.click();}
   else if(session?.kind==='command'){suppressClick={target:session.target,point:p,until:Date.now()+700};if(!session.held&&distance(p,session.origin)<10)session.target.click();}
   else if(session?.kind==='canvas'&&!session.held){
    if(session.following)hover(p);
    else if(session.dragging){dispatch('pointermove',p,{button:-1,buttons:1});dispatch('pointerup',p,{ctrlKey:Boolean(adapter.holdRoute?.())});}
    else if(!adapter.tap?.(p)){hover(p);dispatch('pointerdown',p,{buttons:1});dispatch('pointerup',p);}
    suppressClick={target:view,point:p,until:Date.now()+700};adapter.changed?.(p);
   }
  }catch(error){adapter.notify?.(error.message);adapter.cancel();}
  session=undefined;blocked=false;
 }
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up};
 const route=(name,event)=>{try{
  if(handlers[name])handlers[name](event);
  // Avoid Pixi's touch hover workflow and the second TouchEvent input stream.
  else if(usable()&&event.target===view&&(name.startsWith('touch')||['touch','pen'].includes(event.pointerType)))stop(event);
 }catch(error){adapter.notify?.(error.message);cancel();}};
 routes.add(route);
 window.addEventListener('contextmenu',event=>{if(event.isTrusted&&usable()&&(event.target===view||session?.held))stop(event);},{capture:true,signal});
 window.addEventListener('click',event=>{if(usable()&&event.isTrusted&&suppressClick&&Date.now()<suppressClick.until&&(suppressClick.target.contains(event.target)||distance(point(event),suppressClick.point)<12)){stop(event);suppressClick=undefined;}},{capture:true,signal});
 window.addEventListener('blur',cancel,{signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();},{signal});
 refresh();return {refresh,cancel,dispose(){cancel();routes.delete(route);abort.abort();if(view)view.style.touchAction=viewStyle;view=undefined;}};
}
