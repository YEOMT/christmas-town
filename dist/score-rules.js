// Raw arcade records retain precision after the overall mastery score reaches 100.
export const ARCADE_SCORE_TARGETS = Object.freeze({
  verse: 10000,
  race: 10000,
  gifts: 10000,
  escape: 10000,
  bells: 10000,
  stars: 10000,
  pairs: 10000,
  lanterns: 10000,
  snowball: 14000,
  tower: 5000,
  preparation: 33000,
  starlight: 12000,
});
export const isArcade = (gameId) => Object.hasOwn(ARCADE_SCORE_TARGETS, gameId);
export const ONE_BUTTON_VERSION = 4;
export const gameRulesVersion = (gameId) =>
  ['gifts', 'escape', 'snowball', 'starlight'].includes(gameId) ? 4 : 3;
export const usesOneButton = (gameId) => isArcade(gameId) && gameId !== 'tower';
export const formatRecord = (points, gameId) =>
  gameId === 'starlight'
    ? (points / 10).toLocaleString('ko-KR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }) + 'm'
    : points.toLocaleString('ko-KR') + '점';
export function arcadeMastery(gameId, rawScore) {
  return Math.max(0, Math.min(100, Math.round((rawScore / ARCADE_SCORE_TARGETS[gameId]) * 100)));
}
export const LEGACY_GAME_IDS = [
  'verse',
  'race',
  'gifts',
  'escape',
  'bells',
  'stars',
  'pairs',
  'lanterns',
];
export function recordPoints(record, gameId) {
  return Number.isFinite(record?.rawScore)
    ? record.rawScore
    : Math.round(
        (record?.score ?? 0) *
          (LEGACY_GAME_IDS.includes(gameId) ? ARCADE_SCORE_TARGETS[gameId] / 100 : 1),
      );
}
export function isBetterRecord(candidate, previous, gameId) {
  if (usesOneButton(gameId) && previous) {
    const version = (r) =>
      Number.isInteger(r?.rulesVersion) &&
      r.rulesVersion >= 1 &&
      r.rulesVersion <= ONE_BUTTON_VERSION
        ? r.rulesVersion
        : 1;
    const nextVersion = version(candidate);
    const oldVersion = version(previous);
    if (nextVersion !== oldVersion) return nextVersion > oldVersion;
  }
  return (
    !previous ||
    recordPoints(candidate, gameId) > recordPoints(previous, gameId) ||
    (recordPoints(candidate, gameId) === recordPoints(previous, gameId) &&
      candidate.seconds < previous.seconds)
  );
}
