// Opposite routes share a fixed board, never re-randomized on reconnect.
// Order starts at the gate and follows the short clockwise path on the left.
const letters = { S: 'star', P: 'gift', G: 'gold', B: 'bell' };
const boards = [
  'SPGBPGSGSBP',
  'SGSPBGPSPBG',
  'PSPGBGGSBPS',
  'BSGSPGSPBGP',
  'BPSPGGSBPSG',
  'PBSGSGPBGPS',
];
export function rewardKind(round, node) {
  if (!Number.isInteger(node) || node < 1 || node > 11 || !boards[round - 1]) return 'gate';
  return letters[boards[round - 1][node - 1]];
}
