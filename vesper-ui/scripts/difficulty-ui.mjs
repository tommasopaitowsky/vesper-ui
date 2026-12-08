import { element, icon } from './ui.mjs';
import { DIFFICULTY_TIERS, difficultyTier } from './difficulty.mjs';

export function difficultyCard(state, compact = false) {
  const tier = difficultyTier(state?.tier);
  const card = element('div', compact ? 'v-threat v-threat-floating' : 'v-threat');
  card.dataset.tier = tier?.id || 'pending';
  card.setAttribute('role','status'); card.setAttribute('aria-live','polite');
  if (compact) {
    const mark = element('span', 'v-threat-mark'); mark.innerHTML = icon('swords');
    card.append(mark, element('small','','SCONTRO'), element('strong','',tier?.label || 'In valutazione'));
    card.setAttribute('aria-label',`Difficoltà dello scontro: ${tier?.label || 'in valutazione'}`);
    return card;
  }
  const heading = element('div','v-threat-heading'); heading.append(element('span','v-eyebrow','DIFFICOLTÀ DELLO SCONTRO'),element('strong','',tier?.label || 'Non disponibile'));
  const scale = element('div','v-threat-scale'); scale.setAttribute('aria-hidden','true');
  const active = DIFFICULTY_TIERS.findIndex(candidate=>candidate.id===tier?.id);
  for(let index=0;index<5;index++)scale.append(element('i',index<=active?'is-active':''));
  card.append(heading,scale);
  card.append(element('p','v-threat-hint',state.reason || 'Stima XP · D&D 2024'));
  if (state.thresholds) {
    const number = value=>new Intl.NumberFormat('it',{maximumFractionDigits:0}).format(value);
    const details=element('details','v-threat-details');
    details.append(element('summary','',`XP ${number(state.enemyXP)} · soglie`),element('p','v-threat-budget',`XP ${number(state.enemyXP)} · Bassa ${number(state.thresholds[0])} · Moderata ${number(state.thresholds[1])} · Alta ${number(state.thresholds[2])}`));
    card.append(details);
  }
  return card;
}
