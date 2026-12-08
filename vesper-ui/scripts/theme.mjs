export const DEFAULT_BACKGROUND='#142120';
export const DEFAULT_ACCENT='#d0b782';
const ACCENTS={gold:DEFAULT_ACCENT,occult:'#99c1b2',neon:'#a3d8e4'};

export function colorHex(value,fallback){
  const text=String(value||'').trim();
  if(/^#[0-9a-f]{6}$/i.test(text))return text.toLowerCase();
  if(/^#[0-9a-f]{3}$/i.test(text))return '#'+[...text.slice(1)].map(part=>part+part).join('').toLowerCase();
  return fallback;
}
const rgb=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
export function themeColors({palette='gold',background=DEFAULT_BACKGROUND,accent=DEFAULT_ACCENT}={}){
  const bg=colorHex(background,DEFAULT_BACKGROUND);const chosen=colorHex(accent,DEFAULT_ACCENT);
  const active=palette==='custom'?chosen:ACCENTS[palette]||DEFAULT_ACCENT;
  const light=rgb(bg).map(value=>value/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
  const bright=.2126*light[0]+.7152*light[1]+.0722*light[2]>.4;
  return {background:bg,accent:active,customAccent:chosen,bgRGB:rgb(bg).join(','),accentRGB:rgb(active).join(','),text:bright?'#182222':'#eeeade',muted:bright?'#485555':'#b7bdb5',faint:bright?'#627070':'#929c96'};
}
const BODY_PROPERTIES=['--vesper-core-accent','--vesper-core-line','--vesper-core-background','--vesper-core-text','--vesper-core-muted'];
export function applyNativeAppearance(body,preferences){
  const colors=themeColors(preferences);body.dataset.vesperPalette=preferences.palette;
  const values=[colors.accent,`rgba(${colors.accentRGB},.28)`,colors.background,colors.text,colors.muted];
  BODY_PROPERTIES.forEach((name,index)=>body.style.setProperty(name,values[index]));
}
export function clearNativeAppearance(body){BODY_PROPERTIES.forEach(name=>body.style.removeProperty(name));delete body.dataset.vesperPalette;}
