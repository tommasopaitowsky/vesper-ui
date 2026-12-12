/* Native v14 API doubles, not a licensed Foundry runtime. Real browser input reaches this canvas. */
const c=globalThis.canvas;
const board=document.createElement('canvas');board.id='fixture-touch-board';board.width=innerWidth;board.height=innerHeight;board.style.cssText='position:fixed;inset:0;width:100%;height:100%;background:#344341;z-index:0';document.body.prepend(board);
c.app={view:board};c.stage={scale:{x:1},pivot:{x:innerWidth/2,y:innerHeight/2}};
c.canvasCoordinatesFromClient=point=>({x:c.stage.pivot.x+(point.x-innerWidth/2)/c.stage.scale.x,y:c.stage.pivot.y+(point.y-innerHeight/2)/c.stage.scale.x});
c.clientCoordinatesFromCanvas=point=>({x:innerWidth/2+(point.x-c.stage.pivot.x)*c.stage.scale.x,y:innerHeight/2+(point.y-c.stage.pivot.y)*c.stage.scale.x});
c.pan=position=>{c.stage.pivot.x=position.x;c.stage.pivot.y=position.y;c.stage.scale.x=position.scale;calls.touchPans||=[];calls.touchPans.push(position);Hooks.call('canvasPan');};
c.grid={size:50};
const tokens=[];
for(const [id,x,owned,hidden]of [['owned',200,true,false],['enemy',400,false,false],['hidden',600,false,true]]){
 const document={id,x,y:260,elevation:10,hidden,isOwner:owned,rotation:0,canUserModify(_user,action){return game.user.isGM||owned;},getSnappedPosition:p=>({x:Math.round(p.x/50)*50,y:Math.round(p.y/50)*50}),async move(waypoints,options){if(!this.canUserModify(game.user,'update'))throw new Error('Forbidden');if(game.paused&&!game.user.isGM)throw new Error('Paused');calls.touchMoves||=[];calls.touchMoves.push({id,waypoints,options});Object.assign(this,waypoints.at(-1));return !globalThis.touchMovementBlocked;}};
 const token={id,name:`Token ${id}`,document,visible:!hidden||game.user.isGM,isVisible:!hidden||game.user.isGM,isOwner:owned||game.user.isGM,w:50,h:50,get center(){return {x:document.x+25,y:document.y+25};},get bounds(){return {contains:(x,y)=>x>=document.x&&x<=document.x+50&&y>=document.y&&y<=document.y+50};},async rotate(angle,snap){if(!document.canUserModify(game.user,'update'))throw new Error('Forbidden');document.rotation=angle;calls.touchRotations||=[];calls.touchRotations.push({id,angle,snap});},setTarget(value,options){calls.touchTargets||=[];calls.touchTargets.push({id,value,options});this.isTargeted=value;},_addDragWaypoint(point){manager.interactionData.waypoints.push(point);},_removeDragWaypoint(){manager.interactionData.waypoints.pop();},_triggerDragLeftCancel(){manager.cancel();},_triggerDragLeftDrop(){finishToken();}};tokens.push(token);
}
const ruler={path:[],get active(){return this.path.length>0;},reset(){this.path=[];},_addDragWaypoint(point){this.path=[...this.path.slice(0,-1),{...point,elevation:0},{...point,elevation:0}];},_removeDragWaypoint(){this.path=this.path.length>2?this.path.toSpliced(-2,1):[];}};
const manager={state:0,interactionData:{},cancel(){calls.touchCancels=(calls.touchCancels||0)+1;this.state=0;this.interactionData={};c.currentMouseManager=null;c.tokens._draggedToken=null;ruler.reset();}};
c.currentMouseManager=null;c.mouseInteractionManager=manager;c.controls={ruler};c.tokens={active:true,placeables:tokens,controlled:[],_draggedToken:null};
const area={id:'area',visible:true,bounds:{contains:(x,y)=>x>=700&&x<=800&&y>=260&&y<=360},document:{hidden:false,locked:false,canUserModify:()=>game.user.isGM||!globalThis.lockTouchArea,async delete(){calls.touchDeletes=(calls.touchDeletes||0)+1;c.templates.placeables=[];}}};
c.templates={active:false,placeables:[area],options:{canDragCreate:true}};
Object.defineProperty(game,'activeTool',{get:()=>ui.controls.tool.name});
const activate=ui.controls.activate;ui.controls.activate=async function(options){await activate.call(this,options);c.tokens.active=options.control==='tokens';c.templates.active=options.control==='templates';};
let pressed,origin,dragging=false,token;
function hit(point){return tokens.find(token=>token.visible&&token.bounds.contains(point.x,point.y));}
async function showHUD(token){
 document.querySelector('#token-hud')?.remove();const node=document.createElement('section');node.id='token-hud';node.className='app';node.style.cssText='position:fixed;left:200px;top:380px;z-index:100';node.innerHTML='<button data-native-hud>Native HUD</button>';document.body.append(node);c.tokens.hud={object:token,element:node};await Hooks.call('renderTokenHUD',c.tokens.hud,node);
}
function finishToken(){
 if(!c.tokens._draggedToken)return;
 const token=c.tokens._draggedToken,point=manager.interactionData.destination,waypoints=[...(manager.interactionData.waypoints||[]),point].map(point=>({x:point.x-25,y:point.y-25,elevation:token.document.elevation}));token.document.move(waypoints,{method:'dragging'});manager.cancel();
}
for(const name of ['pointermove','pointerdown','pointerup'])board.addEventListener(name,event=>{
 calls.touchPointers||=[];calls.touchPointers.push({type:event.type,pointerType:event.pointerType,button:event.button,ctrlKey:event.ctrlKey});
 const point=c.canvasCoordinatesFromClient({x:event.clientX,y:event.clientY});
 if(name==='pointerdown'){
  if(event.button===2){const target=hit(point);if(target?.document.canUserModify(game.user,'update'))showHUD(target);return;}
  pressed=true;origin=point;token=hit(point);dragging=false;manager.interactionData={origin:point,destination:point,waypoints:[]};manager.state=2;c.currentMouseManager=manager;
  if(game.activeTool==='target'&&token){token.setTarget(!token.isTargeted,{releaseOthers:!event.shiftKey});return;}
  if(token?.isOwner)c.tokens.controlled=[token];
 }
 if(name==='pointermove'){
  if(!pressed&&!c.tokens._draggedToken&&!ruler.active)return;
  if(!origin)return;
  manager.interactionData.destination=point;
  if(Math.hypot(point.x-origin.x,point.y-origin.y)>10){dragging=true;manager.state=4;}
  if(!dragging)return;
  if(game.activeTool==='ruler')ruler.path=ruler.active?[...ruler.path.slice(0,-1),{...point,elevation:0}]:[{...origin,elevation:0},{...point,elevation:0}];
  else if(token?.isOwner){token.ruler={};token.mouseInteractionManager=manager;c.tokens._draggedToken=token;}
 }
 if(name==='pointerup'){
  if(event.button===2)return;
  pressed=false;
  if(dragging&&c.tokens._draggedToken){if(!event.ctrlKey)finishToken();}
  else if(!event.ctrlKey){ruler.reset();manager.state=0;c.currentMouseManager=null;}
 }
});
board.addEventListener('dragover',event=>event.preventDefault());board.addEventListener('drop',event=>{event.preventDefault();calls.touchDrops||=[];calls.touchDrops.push(JSON.parse(event.dataTransfer.getData('text/plain')));});
globalThis.touchFixture={tokens,area,ruler,manager,board,showHUD};
