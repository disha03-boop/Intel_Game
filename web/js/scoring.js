// Badges ("powers") are earned from the Intel AI PC day; the typical day is shown alongside for contrast.
export function powers(day, sniperCorrect, tuning) {
  if (!day) return {};
  const p = {
    offline: day.wifiFails === 0 && day.onTime > 0,
    private: day.leaks === 0,
    cool: day.overheats === 0,
    allday: day.battery >= tuning.powers.allday_battery,
    smooth: day.framesTotal > 0 && day.framesOk === day.framesTotal,
    future: day.localTotal > 0 && day.localDone === day.localTotal,
  };
  if (sniperCorrect != null) p.spotter = sniperCorrect >= tuning.sniper.spotter_at;
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ? 'on' : 'missed']));
}

export function leaderboardScore(acts, sniperCorrect, tuning) {
  return acts.reduce((s, a) => s + (a ? a.points : 0), 0) + (sniperCorrect || 0) * tuning.sniper.bonus_per_correct;
}

export function persona(priorities, tuning) {
  return (priorities && tuning.personas[priorities[0]]) || 'all_rounder';
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function claimCode(rng) {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)];
  return c;
}

export const emiPerMonth = (price, months) => Math.ceil(price / months / 10) * 10;
