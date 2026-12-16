import { sharedRibbons } from './ribbon-locations.js';
export function progress(ribbons, uid, solo = false) {
  const mine = sharedRibbons({ [uid]: ribbons?.[uid] });
  const found = solo ? mine : sharedRibbons(ribbons);
  const count = Object.keys(found).length,
    personal = Object.keys(mine).length;
  const caption =
    '내가 찾은 말씀 ' + personal + '/12' + (solo ? '' : ' · 우리가 찾은 말씀 ' + count + '/12');
  return { mine, found, count, personal, caption };
}
