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
  snowball: 23500,
  tower: 5000,
  preparation: 8000,
});
export const isArcade = (gameId) => Object.hasOwn(ARCADE_SCORE_TARGETS, gameId);
export const ONE_BUTTON_VERSION = 2;
export const usesOneButton = (gameId) => isArcade(gameId) && gameId !== 'tower';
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
    const nextVersion = candidate?.rulesVersion === ONE_BUTTON_VERSION ? 2 : 1;
    const oldVersion = previous?.rulesVersion === ONE_BUTTON_VERSION ? 2 : 1;
    if (nextVersion !== oldVersion) return nextVersion > oldVersion;
  }
  return (
    !previous ||
    recordPoints(candidate, gameId) > recordPoints(previous, gameId) ||
    (recordPoints(candidate, gameId) === recordPoints(previous, gameId) &&
      candidate.seconds < previous.seconds)
  );
}
