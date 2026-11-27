import { t, inr } from '../i18n.js';
import { S, go, ev } from '../state.js';
import { playAct } from '../game.js';
import { QUICK_SCENES } from '../sim.js';
import { colourName } from '../ui.js';

// The laptop for act 1 is the shopper's own Gut Pick, unless they already picked an AI PC.
export function typicalLaptop() {
  const cards = S.bundle.gut_cards;
  const mine = cards.find(c => c.id === S.session.gut);
  const card = mine && mine.engine === 'none' ? mine : cards.find(c => c.engine === 'none');
  const own = card === mine;
  return {
    colour: card.colour,
    label: t(own ? 'game.your_pick' : 'game.popular_pick', { colour: colourName(card.colour) }),
    sub: `${inr(card.price_inr)} · ${t('game.looks_10')}`,
  };
}

export const AIPC = () => ({ colour: 'Graphite', label: t('lane.ai'), sub: t('game.aipc_sub') });

// S5 and S7: one act each. params.n = 1 (typical laptop) or 2 (Intel AI PC).
export default {
  render(root, { n }) {
    const s = S.session;
    const laptopId = n === 1 ? 'typical' : 'aipc';
    const run = playAct(root, {
      laptopId,
      sceneIds: s.mode === 'quick' ? QUICK_SCENES : null,
      laptop: n === 1 ? typicalLaptop() : AIPC(),
      guided: s.duel && n === 2 ? 'aipc' : laptopId,
      player: s.duel ? n : null,
      cue: S.assisted ? (S.bundle.scripts[`act${n}`] || {})[s.lang] : null,
      onEvent: (name, p) => ev(name, p),
    });
    run.promise.then(sum => {
      s.acts[n - 1] = sum;
      ev('act_end', { act: n, ...sum });
      if (n === 1) go('swap');
      else go('sniper');
    });
    return run.abort;
  },
};
