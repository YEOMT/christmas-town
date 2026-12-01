import { recordPoints } from './score-rules.js';
export function standings(scores, gameId = 'total') {
  const rows = [];
  for (const player of scores) {
    const game = gameId === 'total' ? null : player.games?.[gameId];
    if (gameId !== 'total' && !game) continue;
    rows.push({
      id: player.id,
      name: player.name,
      points: game ? recordPoints(game, gameId) : player.total,
      seconds: game?.seconds ?? null,
      rounds: player.rounds,
    });
  }
  rows.sort(
    (a, b) =>
      b.points - a.points ||
      (a.seconds ?? 0) - (b.seconds ?? 0) ||
      a.name.localeCompare(b.name, 'ko'),
  );
  let last = null;
  for (const [index, row] of rows.entries()) {
    row.rank =
      last && last.points === row.points && last.seconds === row.seconds ? last.rank : index + 1;
    last = row;
  }
  return rows;
}
