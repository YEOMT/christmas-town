const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const EVENT_ROOM = /^CT-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
export const roomName = (value) =>
  String(value || '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .trim()
    .slice(0, 36);
export function makeEventCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return 'CT-' + chars.slice(0, 4) + '-' + chars.slice(4);
}
export function extractRoom(value, direct = false) {
  let raw = String(value || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      raw = new URL(raw).searchParams.get('room') || '';
    } catch {
      return '';
    }
    direct = true;
  }
  raw = raw.normalize('NFC');
  const code = raw.toUpperCase().replace(/[\s-]/g, '');
  const parts = /^(?:CT)?([A-HJ-NP-Z2-9]{4})([A-HJ-NP-Z2-9]{4})$/.exec(code);
  if ((parts && !direct) || (/^ct[-\s]/i.test(raw) && parts))
    return 'CT-' + parts[1] + '-' + parts[2];
  if (/^ct[-\s]/i.test(raw)) return '';
  return direct && /^[\p{L}\p{N}_-]{1,48}$/u.test(raw) ? raw : '';
}
export function invitationURL(address, room, origin) {
  const here = new URL(address),
    url = new URL(here.pathname, origin || here.origin);
  url.searchParams.set('room', room);
  return url.href;
}
export async function inviteTargets(room, address, getLan) {
  const url = new URL(address),
    direct = invitationURL(address, room);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    return { urls: [direct], reachable: true, lan: false };
  try {
    const origins = await getLan();
    const urls = [...new Set(origins.map((o) => invitationURL(address, room, o)))];
    if (urls.length) return { urls, reachable: true, lan: true };
  } catch {}
  return { urls: [direct], reachable: false, lan: false };
}
export function chooseRoom({ error = '', previous = '', onlineAvailable = true } = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'event-entry';
    dialog.setAttribute('aria-labelledby', 'event-heading');
    dialog.innerHTML =
      '<div class="event-entry-art" aria-hidden="true"></div><section class="event-entry-body"><span class="event-kicker">CHRISTMAS TOWN</span><h1 id="event-heading">어느 모임에 함께할까요?</h1><p>진행자는 행사방을 만들고, 참가자는 초대받은 방에 모이세요.</p><div class="event-entry-choices"><button type="button" data-view="create">모임 만들기 <small>호스트</small></button><button type="button" data-view="join">초대받은 모임 입장</button></div><form class="event-entry-form" hidden><label></label><input required autocomplete="off" spellcheck="false"><div class="event-error" role="status"></div><button type="submit" class="event-submit"></button></form></section>';
    const body = dialog.querySelector('.event-entry-body');
    const solo = document.createElement('button');
    solo.type = 'button';
    solo.className = 'event-solo';
    solo.textContent = '혼자 둘러보기';
    solo.onclick = () => {
      dialog.close();
      dialog.remove();
      resolve({ room: 'solo-preview', solo: true, createEvent: null });
    };
    body.append(solo);
    const note = document.createElement('p');
    note.className = 'event-preview-note';
    note.textContent = '혼자 둘러보기의 기록은 이 브라우저에만 저장돼요.';
    body.append(note);
    if (!onlineAvailable) {
      dialog.querySelector('h1').textContent = '크리스마스 타운에 오신 걸 환영해요';
      body.querySelector('p').textContent =
        '함께 모이는 기능을 준비하고 있어요. 지금은 캐릭터를 꾸미고, 예배당과 11가지 게임을 혼자 즐길 수 있어요.';
      dialog.querySelector('.event-entry-choices').hidden = true;
      if (error) note.textContent = error + ' 혼자 둘러보기의 기록은 이 브라우저에만 저장돼요.';
      solo.classList.add('event-submit');
    }
    const form = dialog.querySelector('form'),
      input = form.querySelector('input'),
      label = form.querySelector('label'),
      message = form.querySelector('[role=status]'),
      submit = form.querySelector('.event-submit');
    input.id = 'event-entry-value';
    label.htmlFor = input.id;
    let view = '';
    function tab(mode, focus = true) {
      view = mode;
      form.hidden = false;
      const create = mode === 'create';
      for (const b of dialog.querySelectorAll('[data-view]'))
        b.setAttribute('aria-pressed', String(b.dataset.view === mode));
      label.textContent = create ? '행사 이름' : '초대 코드 또는 초대 링크';
      input.value = create ? '' : previous;
      input.placeholder = create ? '예) 별빛교회 성탄 모임' : 'CT-ABCD-2345';
      input.maxLength = create ? 36 : 2048;
      submit.textContent = create ? '내 행사방 만들기' : '이 방에 입장';
      message.textContent = error;
      if (focus) input.focus({ preventScroll: true });
    }
    for (const b of dialog.querySelectorAll('[data-view]')) b.onclick = () => tab(b.dataset.view);
    form.onsubmit = (e) => {
      e.preventDefault();
      const name = roomName(input.value),
        room = view === 'create' ? makeEventCode() : extractRoom(input.value);
      if (!room || (view === 'create' && !name)) {
        message.textContent =
          view === 'create'
            ? '행사 이름을 입력하세요.'
            : '호스트가 알려 준 초대 코드나 초대 링크를 입력하세요.';
        input.focus();
        return;
      }
      dialog.close();
      dialog.remove();
      resolve({ room, createEvent: view === 'create' ? { name } : null });
    };
    dialog.addEventListener('cancel', (e) => e.preventDefault());
    document.body.append(dialog);
    dialog.showModal();
    if (onlineAvailable && (error || previous)) tab('join', false);
  });
}
