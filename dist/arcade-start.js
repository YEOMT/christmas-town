// One wall-clock origin for the spectator and every station. No local countdown timers.
export function startLabel(startsAt, now, title) {
  const ms = startsAt - now;
  return ms > 3000 ? title : ms > 0 ? String(Math.ceil(ms / 1000)) : '';
}
export function showCountdown(node, label) {
  if (node.textContent !== label) node.textContent = label;
  node.hidden = !label;
  node.classList.toggle('count-title', label.length > 1);
}
export const townTips = {
  ski: '누르면 방향이 바뀌어요',
  bowling: '회전 → 방향 → 힘',
  reaction: '두더지가 나오면 누르세요',
  starlight: '각도와 힘을 차례로 정해요',
  gifts: '집게를 옮기고 내려요',
  tower: '상자가 겹칠 때 누르세요',
};
export function deviceKey(name, game) {
  return JSON.stringify(['town-arcade', name.normalize('NFC').trim(), game.id, game.version]);
}
export function deviceScore(game, previous, result) {
  const { status, rawScore } = result;
  if (status !== 'ok' || !Number.isInteger(rawScore) || rawScore < 0 || rawScore > game.max)
    return previous;
  if (game.id === 'reaction')
    return rawScore === 0 ? previous : Math.min(previous ?? Infinity, rawScore);
  return Math.max(previous ?? 0, rawScore);
}
export function deviceLabel(game, n) {
  return n == null
    ? ''
    : '이 기기 최고 · ' + n.toLocaleString('ko-KR') + (game.id === 'reaction' ? ' ms' : '점');
}
