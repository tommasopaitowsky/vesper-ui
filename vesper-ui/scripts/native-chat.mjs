import {element} from './ui.mjs';

/** Move the live ChatLog element, retaining its listeners, history and system hooks. */
export function createNativeChat(root,{application,active}) {
  const host=element('div','v-native-chat-host');host.setAttribute('aria-label','Chat completa di Foundry');
  root.querySelector('#v-journal-pane').append(host);
  let node,marker,parent;
  function release(){
    if(!node)return;
    node.classList.remove('v-native-chat-surface');
    if(application()?.element===node){
      const target=marker?.parentNode||(parent?.isConnected?parent:parent?.id&&document.getElementById(parent.id));
      if(marker?.parentNode)marker.replaceWith(node);
      else if(target)target.append(node);
      else parent?.append(node);
    }else node.remove(); // A native re-render has replaced this obsolete element.
    marker?.remove();node=marker=parent=undefined;
  }
  function refresh(){
    if(!active()){release();root.classList.remove('has-native-chat');host.hidden=true;return;}
    const next=application()?.element;
    if(!(next instanceof HTMLElement)||next===root||next.contains(root)){host.hidden=true;root.classList.remove('has-native-chat');return;}
    if(next!==node){
      release();node=next;parent=node.parentNode;marker=document.createComment('Vesper: native ChatLog position');
      parent?.insertBefore(marker,node);
    }
    if(node.parentNode!==host)host.append(node);
    node.classList.add('v-native-chat-surface');host.hidden=false;root.classList.add('has-native-chat');
  }
  refresh();
  return {refresh,dispose(){release();root.classList.remove('has-native-chat');host.remove();}};
}
