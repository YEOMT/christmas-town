// Side-view action cues. Keep the end pose legible with reduced motion.
const sparkle =
  '<path fill="#ffdf74" stroke="#fff5c5" stroke-width="2" d="M0-15 5-5 16-4 8 4 10 15 0 9-10 15-8 4-16-4-5-5Z"/>';
const present =
  '<rect x="-35" y="-10" width="70" height="22" rx="4" fill="#ce554d"/><rect x="-37" y="-12" width="74" height="7" rx="2" fill="#fc8869"/><path stroke="#ffd782" stroke-width="9" d="M0-12V12"/>';
const pin =
  '<g transform="translate(0 -11)"><ellipse rx="8" ry="11" fill="#142744"/><ellipse cy="2" rx="6" ry="8" fill="#fff"/><circle cy="-9" r="7" fill="#293c60"/><ellipse cy="-8" rx="6" ry="4.5" fill="#fff"/><path stroke="#132a43" stroke-linecap="round" stroke-width="2.5" d="M-3-9h.1M3-9h.1"/><path d="M-3-7h6L0-4Z" fill="#ff9424"/><path stroke="#e63756" stroke-width="3" d="M-7-3H7"/></g>';
const loop = (prop, values) =>
  '<animateTransform attributeName="transform" type="' +
  prop +
  '" values="' +
  values +
  '" dur="3.2s" repeatCount="indefinite"/>';
const move = (x, y, frames, art) =>
  '<g transform="translate(' + x + ' ' + y + ')">' + loop('translate', frames) + art + '</g>';
const stripe =
  '<rect x="80" y="88" width="160" height="9" rx="4" fill="#14263d"/><rect x="191" y="88" width="31" height="9" rx="4" fill="#42bb9b"/>';
const cues = {
  starlight:
    '<path stroke="#ffe094" stroke-width="3" stroke-dasharray="4 6" fill="none" d="M52 74Q127 -30 254 62"/>' +
    stripe +
    move(209, 93, '80 93;80 93;173 93;207 93;207 93;207 93', '<circle r="7" fill="white"/>') +
    move(83, 38, '52 74;52 74;52 74;52 74;92 35;135 24;186 32;254 62', sparkle),
  tower:
    '<g transform="translate(160 84)">' +
    present +
    '</g><g transform="translate(160 60)">' +
    present +
    '</g>' +
    move(160, 33, '50 24;104 24;160 24;160 36;160 36;160 36', present),
  ski:
    '<path stroke="#e8f4ff" stroke-width="5" d="M74 75V33 M240 87V44"/><path fill="#ff6859" d="M74 33h26l-6 7 6 7H74zM240 44h-26l6 7-6 7h26z"/><path stroke="#ffffff8a" fill="none" stroke-width="4" d="M174 2Q30 25 158 51T153 108"/>' +
    move(
      158,
      51,
      '174 2;105 20;108 38;158 51;211 65;210 85;155 104',
      '<path stroke="#18283a" stroke-width="4" d="M-6-1V11M6-1V11"/><circle r="12" fill="#d54942"/><circle cy="-8" r="9" fill="#243047" stroke="ivory" stroke-width="4"/>',
    ),
  reaction:
    '<ellipse cx="160" cy="77" rx="49" ry="12" fill="#101e31" stroke="#c2deed" stroke-width="5"/>' +
    move(
      160,
      51,
      '160 125;160 125;160 125;160 125;160 51;160 51;160 122',
      '<circle r="28" fill="#a06441"/><ellipse rx="18" ry="11" cy="10" fill="#ffe3ac"/><circle cy="5" r="5" fill="#171122"/><circle cx="-12" cy="-3" r="3"/><circle cx="12" cy="-3" r="3"/><path stroke="ivory" stroke-width="7" stroke-linecap="round" d="M-24-16Q0-29 24-16"/>',
    ),
  gifts:
    '<g transform="translate(160 85)">' +
    present +
    '</g>' +
    move(
      160,
      64,
      '55 30;160 30;160 64;160 64;160 30;160 30',
      '<path stroke="#dce5ef" stroke-width="5" fill="none" d="M0-80V0M-19 24l-9-14L0-7 28 10 19 24"/><rect x="-13" y="-16" width="26" height="20" rx="6" fill="#faad58"/>',
    ),
  bowling:
    '<path fill="#c09060" d="M55 78H290V60H55z"/><g transform="translate(244 63)">' +
    pin +
    '</g><g transform="translate(261 63)">' +
    pin +
    '</g><g transform="translate(228 64)">' +
    pin +
    '</g>' +
    stripe +
    move(197, 92, '80 92;115 92;197 92;197 92;197 92', '<circle r="7" fill="white"/>') +
    move(
      114,
      55,
      '64 55;64 55;64 55;130 55;216 55',
      '<circle r="17" fill="#5aabe5" stroke="#c7ebfa" stroke-width="2"/><circle r="4" cx="-5" cy="-6" fill="white"/>',
    ),
};
export function cueSVG(id) {
  const scene = cues[id];
  const still =
    document.documentElement.classList.contains('still') ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    '<svg viewBox="0 0 320 110" aria-hidden="true" class="jy-cue">' +
    (still ? scene.replace(/<animateTransform[^>]*\/>/g, '') : scene) +
    '</svg>'
  );
}
