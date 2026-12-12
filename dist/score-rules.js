// Raw arcade records retain precision after the overall mastery score reaches 100.
export const ARCADE_SCORE_TARGETS = Object.freeze({
  starlight: 12000,
  tower: 5000,
  gifts: 10000,
});
export const ACTIVE_GAME_IDS = Object.freeze(Object.keys(ARCADE_SCORE_TARGETS));
export const isArcade = (gameId) => Object.hasOwn(ARCADE_SCORE_TARGETS, gameId);
export const ONE_BUTTON_VERSION = 5;
export const gameRulesVersion = (gameId) =>
  gameId === 'starlight' ? 5 : gameId === 'gifts' ? 4 : gameId === 'tower' ? 3 : 0;
export function activeTotal(games) {
  return ACTIVE_GAME_IDS.reduce((total, id) => {
    const score = games?.[id]?.score;
    return total + (Number.isFinite(score) ? Math.min(100, Math.max(0, Math.round(score))) : 0);
  }, 0);
}
export const usesOneButton = (gameId) => isArcade(gameId) && gameId !== 'tower';
export const formatRecord = (points, gameId) =>
  gameId === 'starlight'
    ? (points / 10).toLocaleString('ko-KR', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }) + 'm'
    : points.toLocaleString('ko-KR') + '점';
export function arcadeMastery(gameId, rawScore) {
  if (!isArcade(gameId)) throw Error('종목을 다시 골라 주세요.');
  return Math.max(0, Math.min(100, Math.round((rawScore / ARCADE_SCORE_TARGETS[gameId]) * 100)));
}
// Only these original games can have legacy records without a raw score.
export const LEGACY_GAME_IDS = Object.freeze(['gifts']);
const historicPoints = Object.freeze({ race: 100, gifts: 100 });
export function recordPoints(record, gameId) {
  return Number.isFinite(record?.rawScore)
    ? record.rawScore
    : Math.round(
        (record?.score ?? 0) * (Object.hasOwn(historicPoints, gameId) ? historicPoints[gameId] : 1),
      );
}
export function isBetterRecord(candidate, previous, gameId) {
  if (usesOneButton(gameId) && previous) {
    const version = (r) =>
      Number.isInteger(r?.rulesVersion) &&
      r.rulesVersion >= 1 &&
      r.rulesVersion <= gameRulesVersion(gameId)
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
