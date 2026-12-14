import { asset } from './local-assets.js';
import { BUILD_ID, PROTOCOL_VERSION, PUBLIC_APP_URL } from './firebase-config.js';
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const EVENT_ROOM = /^CT-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
export const roomName = (value) =>
  String(value || '')
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .trim()
    .slice(0, 36)
    .replace(/[\uD800-\uDFFF]$/u, '');
export function makeEventCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  return 'CT-' + chars.slice(0, 4) + '-' + chars.slice(4);
}
export function extractRoom(value, direct = false) {
  let raw = String(value || '').trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const codes = new URL(raw).searchParams.getAll('room');
      if (codes.length !== 1) return '';
      raw = codes[0];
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
  return '';
}
const localOnly = (host) => /^(?:localhost\.?|127\..*|0\.0\.0\.0|\[::(?:1)?\])$/i.test(host);
const web = (url) =>
  ['https:', 'http:'].includes(url.protocol) && !!url.hostname && !url.username && !url.password;
export const isLanHost = (host) =>
  /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|127\.|localhost\.?$|0\.0\.0\.0$|\[::1\]$)|\.local$/i.test(
    host,
  );
function publishedSite() {
  try {
    const url = new URL(PUBLIC_APP_URL);
    if (!web(url) || url.protocol !== 'https:' || localOnly(url.hostname)) return null;
    url.search = url.hash = '';
    return url;
  } catch {
    return null;
  }
}
export function invitationURL(address, room, origin) {
  const here = new URL(address);
  if (!EVENT_ROOM.test(room) || !web(here)) return '';
  const url = new URL(origin || here.origin);
  if (!web(url) || localOnly(url.hostname)) return '';
  url.pathname = here.pathname.replace(/\/index\.html?$/i, '/');
  url.search = url.hash = '';
  url.searchParams.set('room', room);
  if (here.searchParams.get('via') === 'firebase') url.searchParams.set('via', 'firebase');
  return url.href;
}
export async function inviteTargets(room, address, getLan) {
  try {
    const url = new URL(address),
      direct = invitationURL(address, room);
    if (direct) return { urls: [direct], reachable: true, lan: isLanHost(url.hostname) };
    if (!web(url) || !localOnly(url.hostname)) throw Error();
    const origins = await getLan();
    const urls = [...new Set(origins.map((o) => invitationURL(address, room, o)).filter(Boolean))];
    if (urls.length) return { urls, reachable: true, lan: true };
  } catch {}
  return { urls: [], reachable: false, lan: false };
}
// QRCode.js owns its intermediate canvas (it may asynchronously replace it
// with an image). Copy synchronously to a stable, opaque, padded result. A
// 20% border guarantees at least four white modules even on a 21x21 code.
export function renderInviteQR(parent, address, size = 288) {
  parent.replaceChildren();
  try {
    const url = new URL(address);
    if (!web(url) || localOnly(url.hostname)) return false;
    const box = document.createElement('div');
    new window.QRCode(box, {
      text: url.href,
      width: size,
      height: size,
      colorDark: '#101e31',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M,
    });
    const canvas = document.createElement('canvas'),
      pad = Math.ceil(size / 5);
    canvas.width = canvas.height = size + 2 * pad;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '크리스마스 타운 초대 QR');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(box.querySelector('canvas'), pad, pad);
    parent.append(canvas);
    return true;
  } catch {
    parent.textContent = '아래 초대 링크를 사용하세요.';
    return false;
  }
}
export function chooseRoom({
  error = '',
  previous = '',
  onlineAvailable = true,
  peer = false,
} = {}) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'event-entry';
    dialog.setAttribute('aria-labelledby', 'event-heading');
    dialog.innerHTML =
      '<div class="event-entry-art" aria-hidden="true"></div><section class="event-entry-body"><span class="event-kicker">행복한제자교회　·　CHRISTMAS TOWN</span><h1 id="event-heading">크리스마스 타운</h1><p>눈 내리는 마을을 함께 거닐며 아기 예수님의 탄생을 축하해요.</p><div class="event-entry-choices"><button type="button" data-view="create">모임 만들기</button><button type="button" data-view="join">초대 코드로 입장</button></div><form class="event-entry-form" hidden><label></label><input required autocomplete="off" spellcheck="false"><div class="event-error" role="status"></div><button type="submit" class="event-submit"></button></form></section>';
    const hero = document.createElement('img');
    hero.src = asset('art/welcome.jpg');
    hero.alt = '';
    dialog.querySelector('.event-entry-art').append(hero);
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
    const preview = document.createElement('button');
    preview.type = 'button';
    preview.className = 'jy-preview';
    preview.textContent = '약속의 여정 리허설';
    preview.onclick = () => {
      dialog.close();
      dialog.remove();
      resolve({ room: 'solo-preview', solo: true, journey: true, createEvent: null });
    };
    body.append(preview);
    const note = document.createElement('p');
    note.className = 'event-preview-note';
    note.textContent = '혼자 둘러보기의 기록은 이 브라우저에만 저장돼요.';
    body.append(note);
    const file = location.protocol === 'file:';
    const site = file && publishedSite();
    if (site) {
      note.textContent = '모임은 인터넷 마을에서 열려요. 혼자서는 인터넷 없이도 즐길 수 있어요.';
      solo.classList.add('event-submit');
      body.querySelector('.event-entry-choices').before(solo);
      const lan = document.createElement('details');
      lan.className = 'event-phone';
      lan.innerHTML =
        '<summary>같은 Wi-Fi로 모이기</summary><p>진행자 PC에서 압축을 풀고 Start-Town.cmd를 실행하세요. 모임을 만든 뒤 같은 Wi-Fi에 연결한 휴대폰으로 진행 화면의 QR을 찍어 주세요.</p><a href="http://localhost:3000/?mode=create">이 PC의 마을 서버로 이동</a>';
      body.append(lan);
      const details = document.createElement('details');
      details.className = 'event-phone';
      details.innerHTML =
        '<summary>휴대폰으로 열기</summary><div class="event-qr-image"></div><p></p><a></a>';
      const link = details.querySelector('a');
      link.href = site.href;
      link.textContent = '공개 사이트 열기';
      body.append(details);
      function phone() {
        if (!details.open) return;
        const code = view === 'join' && extractRoom(input.value);
        details.querySelector('p').textContent = code
          ? code + ' · 접속 확인 전'
          : '공개 사이트 · 방 미지정';
        link.href = code ? invitationURL(site.href, code) : site.href;
        renderInviteQR(details.querySelector('.event-qr-image'), link.href);
      }
      details.ontoggle = phone;
      dialog.addEventListener('change', phone);
      dialog.addEventListener('input', phone);
    } else if (peer) {
      note.textContent = '모임은 진행자 화면이 열려 있는 동안 함께할 수 있어요.';
    } else if (!onlineAvailable) {
      note.textContent =
        error ||
        '함께 모이려면 운영자가 Firebase를 먼저 연결해야 해요. 지금은 혼자 마을을 둘러볼 수 있어요.';
      for (const b of dialog.querySelectorAll('[data-view]')) b.disabled = true;
      solo.classList.add('event-submit');
    }
    const form = dialog.querySelector('form'),
      input = form.querySelector('input'),
      label = form.querySelector('label'),
      message = form.querySelector('[role=status]'),
      submit = form.querySelector('.event-submit');
    input.id = 'event-entry-value';
    label.htmlFor = input.id;
    let view = '',
      busy = false;
    note.setAttribute('role', 'status');
    async function openOnline(room) {
      if (busy || !site) return;
      busy = true;
      note.textContent = '온라인 마을 버전을 확인하고 있어요…';
      try {
        const response = await fetch(new URL('town-build.json', site), {
          signal: AbortSignal.timeout(5000),
          cache: 'no-store',
          credentials: 'omit',
        });
        const build = response.ok && (await response.json());
        if (!build || build.protocol !== PROTOCOL_VERSION || build.version !== BUILD_ID) {
          note.textContent =
            '공개 마을과 이 파일의 버전이 달라요. 운영자에게 최신 링크를 요청해 주세요.';
          return;
        }
        if (!dialog.open) return;
        const target = new URL(site);
        if (room) target.searchParams.set('room', room);
        else target.searchParams.set('mode', 'create');
        location.assign(target);
      } catch {
        note.textContent =
          '공개 마을을 열 수 없어요. 인터넷 연결과 공개 주소를 확인한 뒤 다시 눌러 주세요.';
      } finally {
        busy = false;
      }
    }
    function tab(mode, focus = true) {
      if (busy) return;
      if (site && mode === 'create') return openOnline();
      view = mode;
      form.hidden = false;
      const create = mode === 'create';
      if (peer)
        note.textContent = create
          ? '최대 30명까지 함께해요. 이 탭을 닫거나 새로고침하면 모임과 기록이 사라져요. 진행자 PC에서 열어 두세요.'
          : '진행자의 기기에 연결해요. 연결이 어렵다면 Wi-Fi를 바꾸거나 모바일 데이터로 시도하세요.';
      for (const b of dialog.querySelectorAll('[data-view]'))
        b.setAttribute('aria-pressed', String(b.dataset.view === mode));
      label.textContent = create ? '행사 이름' : '초대 코드 또는 초대 링크';
      input.value = create ? '' : previous;
      input.placeholder = create ? '예) 행복한제자교회 성탄 모임' : 'CT-ABCD-2345';
      input.maxLength = create ? 36 : 2048;
      submit.textContent = create ? '내 행사방 만들기' : '이 방에 입장';
      message.textContent = create ? '' : error;
      if (focus) input.focus({ preventScroll: true });
    }
    for (const b of dialog.querySelectorAll('[data-view]')) b.onclick = () => tab(b.dataset.view);
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
    };
    input.oninput = () => (message.textContent = '');
    form.onsubmit = (e) => {
      e.preventDefault();
      if (busy || !dialog.open) return;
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
      if (site) return openOnline(room);
      dialog.close();
      dialog.remove();
      resolve({ room, createEvent: view === 'create' ? { name } : null });
    };
    dialog.addEventListener('cancel', (e) => e.preventDefault());
    document.body.append(dialog);
    dialog.showModal();
    if ((onlineAvailable || site) && (error || previous)) tab('join', false);
    else if (onlineAvailable && new URL(location.href).searchParams.get('mode') === 'create')
      tab('create', false);
  });
}
