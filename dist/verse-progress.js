import { sharedRibbons } from './ribbon-locations.js';
import { CHRISTMAS_VERSES } from './christmas-verses.js';
export function progress(ribbons, uid, solo = false) {
  const mine = sharedRibbons({ [uid]: ribbons?.[uid] });
  const found = solo ? mine : sharedRibbons(ribbons);
  const count = Object.keys(found).length,
    personal = Object.keys(mine).length;
  const caption =
    '내가 찾은 말씀 ' + personal + '/12' + (solo ? '' : ' · 우리가 찾은 말씀 ' + count + '/12');
  return { mine, found, count, personal, caption };
}
export function reflection(v, mine) {
  if (v.number === 12 && !(mine[CHRISTMAS_VERSES[0].id] && mine[v.id]))
    return '우리 가운데 오신 예수님에게 어떤 두 가지가 가득했나요?';
  return v.reflection;
}
