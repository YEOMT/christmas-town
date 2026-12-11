import { RIBBON_LOCATIONS } from './ribbon-locations.js';
import { getRibbonTickets, ticketSerial } from './raffle-model.js';

export { getRibbonTickets, ticketSerial };

const areaNames = { plaza: '별빛 마을', church: '예배당', cafe: '코코아 카페' };
const locations = new Map(RIBBON_LOCATIONS.map((p) => [p.id, p]));

function element(tag, cls, text) {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function ribbon() {
  const bow = element('span', 'rw-bow');
  bow.setAttribute('aria-hidden', 'true');
  bow.append(element('i', 'rw-loop'), element('i', 'rw-loop'), element('i', 'rw-knot'));
  return bow;
}
function ticketCard(ticket) {
  const place = locations.get(ticket.location);
  const card = element('li', 'rw-ticket');
  const stamp = element('div', 'rw-stamp');
  stamp.append(ribbon());
  const printed = element('div', 'rw-print');
  printed.append(
    element('small', 'rw-place', areaNames[place.area] + ' · ' + place.title),
    element('strong', 'rw-owner', ticket.name),
    element('code', 'rw-number', ticketSerial(ticket.ticketId)),
  );
  card.append(stamp, printed);
  return card;
}
export function openTicketWallet({ playerId, getState, onClose } = {}) {
  const focusBack = document.activeElement;
  const modal = element('dialog', 'raffle-dialog ribbon-wallet');
  modal.setAttribute('aria-label', '내 경품권');
  const title = element('header', 'raffle-head');
  const exit = element('button', 'raffle-quiet', '닫기');
  exit.type = 'button';
  title.append(element('h2', '', '내 경품권'), exit);
  const headline = element('section', 'rw-summary');
  const count = element('strong', 'rw-count');
  count.setAttribute('aria-live', 'polite');
  headline.append(
    ribbon(),
    count,
    element('p', 'rw-caption', '빨간 리본 쪽지를 찾으면 한 장씩 받아요.'),
  );
  const body = element('section', 'rw-body');
  const map = element('ul', 'rw-areas');
  const list = element('ol', 'rw-list');
  const hint = element('p', 'rw-tip');
  body.append(map, hint, list);
  modal.append(title, headline, body);
  document.body.append(modal);
  let closed = false,
    signature;
  function close() {
    if (closed) return;
    closed = true;
    modal.close();
    modal.remove();
    if (focusBack?.isConnected) focusBack.focus({ preventScroll: true });
    onClose?.();
  }
  function update(snapshot) {
    if (closed) return;
    const mine = getRibbonTickets(snapshot, playerId);
    const next = mine.map((t) => t.ticketId).join('|');
    if (next === signature) return;
    signature = next;
    count.textContent = '경품권 ' + mine.length + '장';
    const found = new Set(mine.map((t) => t.location));
    map.replaceChildren();
    for (const [area, label] of Object.entries(areaNames)) {
      const spots = RIBBON_LOCATIONS.filter((p) => p.area === area);
      const collected = spots.filter((p) => found.has(p.id)).length;
      const row = element('li', collected === spots.length ? 'rw-done' : '');
      row.append(
        element('span', '', label),
        element('strong', '', collected + ' / ' + spots.length),
      );
      map.append(row);
    }
    hint.textContent =
      mine.length === RIBBON_LOCATIONS.length
        ? '쪽지를 모두 찾았어요! 경품 추첨 때 당첨 번호를 확인하세요.'
        : mine.length
          ? '경품권 한 장에 추첨 기회가 한 번씩 생겨요. 당첨되면 이 번호를 보여 주세요.'
          : '광장과 예배당, 카페를 둘러보세요. 쪽지 가까이 다가가면 경품권을 받을 수 있어요.';
    list.replaceChildren(...mine.map(ticketCard));
  }
  exit.addEventListener('click', close);
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  update(getState?.());
  modal.showModal();
  return { close, update, element: modal };
}
