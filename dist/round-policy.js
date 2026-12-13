// Four seconds of countdown precede the host's play window.
// Keep the v4 transport grace for slow browsers and the last physical carry.
export const ROUND_RESULT_GRACE_MS = 15000;
export const minimumSeconds = (id) => ({ tower: 80, gifts: 70, starlight: 45 })[id] || 90;
export function roundPhase(round, now) {
  if (!round) return 'closed';
  if (now < round.startsAt) return 'ready';
  if (!round.endsAt || now < round.endsAt) return 'play';
  return now <= round.endsAt + ROUND_RESULT_GRACE_MS ? 'settle' : 'closed';
}
export const needsConfirmation = (round, now) =>
  !!round && round.finished.length < round.members.length && roundPhase(round, now) !== 'closed';
