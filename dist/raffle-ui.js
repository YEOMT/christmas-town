import {
  configureRaffle,
  correctRaffle,
  drawRaffle,
  eligibleEntries,
  freshRaffle,
  getRibbonTickets,
  parseParticipants,
  raffleCSV,
  remainingPrizes,
  restoreRaffle,
  ticketSerial,
  validateRaffleSnapshot,
} from './raffle-model.js';

const namespace = 'christmas-town-raffle-v1';
const memory = new Map();
let dbPromise;
function database() {
  if (!dbPromise)
    dbPromise = new Promise((resolve) => {
      if (!globalThis.indexedDB) {
        resolve(null);
        return;
      }
      let request;
      try {
        request = indexedDB.open(namespace, 1);
      } catch {
        resolve(null);
        return;
      }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('rooms'))
          request.result.createObjectStore('rooms');
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
  return dbPromise;
}
function storeFor(roomKey) {
  const key = namespace + ':' + roomKey,
    api = { ephemeral: false, read, change };
  function fallbackRead() {
    let raw;
    try {
      raw = globalThis.localStorage?.getItem(key);
    } catch {
      api.ephemeral = true;
    }
    const saved = raw ? validateRaffleSnapshot(JSON.parse(raw)) : freshRaffle(),
      cached = memory.get(key);
    if (cached && cached.revision > saved.revision) {
      api.ephemeral = true;
      return cached;
    }
    return saved;
  }
  async function read() {
    const db = await database();
    if (!db) return fallbackRead();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('rooms', 'readonly'),
        req = tx.objectStore('rooms').get(roomKey);
      req.onsuccess = () => {
        try {
          resolve(req.result ? validateRaffleSnapshot(req.result) : freshRaffle());
        } catch (e) {
          reject(e);
        }
      };
      req.onerror = () => reject(new Error('저장한 추첨 기록을 읽을 수 없어요.'));
    });
  }
  function apply(previous, fn, expected) {
    if (previous.revision !== expected)
      throw new Error('다른 화면에서 기록을 바꿨어요. 최신 내역을 확인한 뒤 다시 눌러 주세요.');
    return fn(previous);
  }
  async function change(fn, expected) {
    const db = await database();
    if (!db) {
      const write = () => {
        const save = apply(fallbackRead(), fn, expected);
        try {
          if (!globalThis.localStorage) throw Error();
          localStorage.setItem(key, JSON.stringify(save));
        } catch {
          api.ephemeral = true;
        }
        memory.set(key, save);
        return save;
      };
      return globalThis.navigator?.locks ? navigator.locks.request(key, write) : write();
    }
    // A read/write transaction also protects inventory when two projector tabs are open.
    return new Promise((resolve, reject) => {
      let result, reason;
      const tx = db.transaction('rooms', 'readwrite'),
        table = tx.objectStore('rooms'),
        get = table.get(roomKey);
      get.onsuccess = () => {
        try {
          result = apply(
            get.result ? validateRaffleSnapshot(get.result) : freshRaffle(),
            fn,
            expected,
          );
          table.put(result, roomKey);
        } catch (e) {
          reason = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(reason || new Error('저장 공간을 확인하고 다시 시도해 주세요.'));
      tx.onerror = () => {
        reason ||= new Error('당첨 결과를 저장할 수 없어요. 기기의 저장 공간을 확인해 주세요.');
      };
    });
  }
  return api;
}
function node(tag, css, value) {
  const el = document.createElement(tag);
  if (css) el.className = css;
  if (value != null) el.textContent = String(value);
  return el;
}
function btn(label, click, css = 'raffle-button') {
  const b = node('button', css, label);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
}
function input(type, value, description) {
  const el = node('input');
  el.type = type;
  el.value = value ?? '';
  el.setAttribute('aria-label', description);
  return el;
}
const formatted = (n) => n.toLocaleString('ko-KR');
const clockStamp = (n) =>
  new Intl.DateTimeFormat('ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(n);
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = node('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}
function boxArt() {
  const wrap = node('div', 'raffle-gift');
  wrap.setAttribute('aria-hidden', 'true');
  for (const css of [
    'rf-gift-shadow',
    'rf-box-left',
    'rf-box-side',
    'rf-box-ribbon',
    'rf-gift-seal',
  ])
    wrap.append(node('i', css));
  const lid = node('div', 'rf-lid');
  for (const css of [
    'rf-lid-left',
    'rf-lid-side',
    'rf-lid-top',
    'rf-lid-ribbon',
    'rf-bow-left',
    'rf-bow-right',
    'rf-bow-knot',
  ])
    lid.append(node('i', css));
  wrap.append(lid);
  return wrap;
}

function ticketSummary(tickets) {
  return (
    formatted(new Set(tickets.map((t) => t.ownerId)).size) +
    '명 · 경품권 ' +
    formatted(tickets.length) +
    '장'
  );
}
function ticketRoster(tickets) {
  const list = node('ol', 'rf-ticket-roster');
  list.setAttribute('aria-label', '경품권 번호와 소유자');
  for (const t of tickets) {
    const row = node('li');
    row.append(node('code', null, ticketSerial(t.ticketId)), node('strong', null, t.name));
    list.append(row);
  }
  return list;
}
const hasEntries = (state) => state.people.length > 0 || state.tickets?.length > 0;
const winningNumber = (d) => (d.ticketId ? '경품권 ' + ticketSerial(d.ticketId) : '');

export function openRaffle({ room = 'solo', getState, onClose } = {}) {
  const roomKey = String(
      typeof room === 'string' ? room : room?.code || room?.id || room?.room || 'solo',
    ).slice(0, 128),
    store = storeFor(roomKey);
  const draftKey = namespace + ':draft:' + roomKey,
    fastKey = namespace + ':fast';
  let state = freshRaffle(),
    liveState = null,
    tab = 'setup',
    draft = null,
    dirty = false,
    draftRevision = 0,
    selected = '',
    closed = false,
    loaded = false,
    busy = false,
    revealing = false,
    timer,
    focusBack = document.activeElement,
    restoreCandidate = null,
    shownId = null;
  let fast = false;
  try {
    fast = sessionStorage.getItem(fastKey) === '1';
  } catch {}
  const modal = node('dialog', 'raffle-dialog');
  modal.setAttribute('aria-label', '성탄 선물 추첨소');
  const head = node('header', 'raffle-head'),
    heading = node('h2', null, '성탄 선물 추첨소'),
    exit = btn('닫기', close, 'raffle-quiet');
  head.append(heading, exit);
  modal.append(head);
  const nav = node('nav', 'raffle-tabs');
  nav.setAttribute('aria-label', '추첨소 메뉴');
  const tabs = {};
  for (const [id, title] of [
    ['setup', '명단·경품'],
    ['draw', '선물 추첨'],
    ['log', '당첨 내역'],
  ]) {
    tabs[id] = btn(title, () => switchTab(id), 'raffle-tab');
    nav.append(tabs[id]);
  }
  modal.append(nav);
  const body = node('section', 'raffle-body'),
    status = node('p', 'raffle-status', '저장한 기록을 불러오고 있어요.');
  status.setAttribute('role', 'status');
  modal.append(body, status);
  document.body.append(modal);
  modal.showModal();
  let channel = null;
  try {
    if (typeof BroadcastChannel === 'function')
      channel = new BroadcastChannel(namespace + ':' + roomKey);
  } catch {}
  if (channel) channel.onmessage = () => refresh();
  const storageListener = (e) => {
    if (e.key === namespace + ':' + roomKey) refresh();
  };
  window.addEventListener('storage', storageListener);
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  const ready = store
    .read()
    .then((saved) => {
      if (closed) return;
      state = saved;
      loaded = true;
      try {
        const prev = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
        if (
          prev &&
          prev.revision === saved.revision &&
          typeof prev.people === 'string' &&
          Array.isArray(prev.prizes)
        ) {
          draft = prev;
          dirty = true;
          draftRevision = saved.revision;
        }
      } catch {}
      tab = hasEntries(state) && state.prizes.length && !draft ? 'draw' : 'setup';
      status.textContent = '';
      render();
    })
    .catch((err) => {
      if (!closed) message(err.message);
    });

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    channel?.close();
    window.removeEventListener('storage', storageListener);
    modal.close();
    modal.remove();
    if (focusBack?.isConnected) focusBack.focus({ preventScroll: true });
    onClose?.();
  }
  function message(msg) {
    status.textContent =
      msg +
      (store.ephemeral
        ? ' 이 기기의 저장 공간을 사용할 수 없어, 닫기 전에 백업을 내려받아 주세요.'
        : '');
  }
  async function refresh() {
    if (closed || busy) return;
    try {
      const latest = await store.read();
      if (closed || latest.revision <= state.revision) return;
      state = latest;
      if (revealing) {
        clearTimeout(timer);
        revealing = false;
      }
      if (tab !== 'setup' || !draft) render();
      message('다른 화면의 최신 당첨 내역을 불러왔어요.');
    } catch (e) {
      message(e.message);
    }
  }
  async function modify(fn, expected) {
    if (busy || closed || !loaded) return null;
    busy = true;
    try {
      const updated = await store.change(fn, expected ?? state.revision);
      state = updated;
      channel?.postMessage(updated.revision);
      return updated;
    } catch (e) {
      try {
        state = await store.read();
      } catch {}
      if (!closed) message(e.message);
      return null;
    } finally {
      busy = false;
    }
  }
  function saveDraft() {
    if (!draft) return;
    dirty = true;
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ ...draft, revision: draftRevision }));
    } catch {}
  }
  function forgetDraft() {
    draft = null;
    dirty = false;
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
  }
  function switchTab(id) {
    if (!loaded || closed || busy) return;
    if (revealing) revealNow();
    if (tab === 'setup' && !dirty) forgetDraft();
    tab = id;
    restoreCandidate = null;
    message('');
    render();
  }
  function render() {
    if (closed || !loaded) return;
    body.replaceChildren();
    for (const key of Object.keys(tabs)) {
      tabs[key].setAttribute('aria-current', key === tab ? 'page' : 'false');
    }
    if (tab === 'setup') setupView();
    else if (tab === 'draw') drawView();
    else logView();
  }
  function setupView() {
    if (!draft) {
      draftRevision = state.revision;
      draft = {
        people: state.people.join('\n'),
        tickets: state.tickets || [],
        prizes: state.prizes.length
          ? state.prizes.map((p) => ({ ...p }))
          : [{ id: null, label: '', quantity: 1 }],
        excludeWinners: state.excludeWinners,
      };
    }
    const form = node('form', 'raffle-form'),
      peopleBox = node('section', 'raffle-fieldset'),
      prizesBox = node('section', 'raffle-fieldset');
    const label = node('label', 'raffle-legend', '참가자 명단'),
      ta = node('textarea', 'raffle-roster');
    ta.id = 'raffle-roster';
    label.htmlFor = ta.id;
    ta.value = draft.people;
    ta.rows = 8;
    ta.placeholder = '01 김하늘\n02 이기쁨\n03 박별빛';
    const count = node('span', 'raffle-count');
    function countPeople() {
      try {
        const parsed = parseParticipants(ta.value);
        count.textContent =
          formatted(parsed.people.length) +
          '명' +
          (parsed.duplicates ? ' · 중복 ' + parsed.duplicates + '줄 합침' : '');
      } catch {
        count.textContent = '명단을 확인해 주세요.';
      }
    }
    countPeople();
    ta.addEventListener('input', () => {
      draft.people = ta.value;
      countPeople();
      saveDraft();
    });
    const titleLine = node('div', 'raffle-line');
    titleLine.append(label, count);
    peopleBox.append(
      titleLine,
      ta,
      node(
        'small',
        'raffle-note',
        '한 줄에 한 명씩 입력해요. 동명이인은 번호를 붙여 구분해 주세요.',
      ),
    );
    const addOnline = btn(
      '접속자 명단 추가',
      () => {
        const snapshot = typeof getState === 'function' ? getState() : liveState;
        const players = Array.isArray(snapshot?.players)
          ? snapshot.players
          : Object.values(snapshot?.players || {});
        const names = players.map((p) => p?.name).filter((s) => typeof s === 'string' && s.trim());
        if (!names.length) {
          message('현재 불러올 접속자가 없어요. 이름이나 번호를 직접 입력해 주세요.');
          return;
        }
        try {
          draft.people = parseParticipants([...ta.value.split(/\r?\n/), ...names]).people.join(
            '\n',
          );
          ta.value = draft.people;
          countPeople();
          saveDraft();
          message('접속자 이름을 명단에 추가했어요. 동명이인은 번호로 구분해 주세요.');
        } catch (e) {
          message(e.message);
        }
      },
      'raffle-link-button',
    );
    const ticketMode = Array.isArray(draft.tickets) && draft.tickets.length > 0;
    const rule = node('p', 'rf-ticket-rule');
    function updateRule() {
      rule.textContent = draft.excludeWinners
        ? '쪽지 한 장당 한 번 응모해요. 당첨되면 그 사람이 가진 다른 경품권도 추첨에서 빠져요.'
        : '쪽지 한 장당 한 번 응모해요. 당첨된 번호만 빠지고 같은 사람의 다른 경품권은 유효해요.';
    }
    if (ticketMode) {
      updateRule();
      const top = node('div', 'raffle-line rf-ticket-total');
      top.append(
        node('h3', 'raffle-legend', '빨간 리본 쪽지'),
        node('span', 'raffle-count', ticketSummary(draft.tickets)),
      );
      peopleBox.replaceChildren(top, ticketRoster(draft.tickets), rule);
    } else if (typeof getState === 'function' || liveState?.players) peopleBox.append(addOnline);
    const sourceActions = node('div', 'rf-source-actions');
    if (typeof getState === 'function' || liveState?.ribbons) {
      sourceActions.append(
        btn(
          ticketMode ? '경품권 새로 불러오기' : '빨간 리본 경품권 불러오기',
          () => {
            const tickets = getRibbonTickets(getState?.() ?? liveState);
            if (!tickets.length) {
              message('아직 받은 경품권이 없어요. 마을에서 빨간 리본 쪽지를 찾아보세요.');
              return;
            }
            draft.tickets = tickets;
            saveDraft();
            render();
            message(
              ticketSummary(tickets) +
                '을 불러왔어요. 이후에 찾은 쪽지는 경품권을 새로 불러오면 추가돼요.',
            );
          },
          'raffle-button rf-import-tickets',
        ),
      );
    }
    if (ticketMode)
      sourceActions.append(
        btn(
          '명단 직접 입력',
          () => {
            draft.tickets = [];
            saveDraft();
            render();
            message('직접 입력한 명단으로 추첨해요. 경품권 당첨 내역은 보관돼요.');
          },
          'raffle-link-button',
        ),
      );
    if (sourceActions.children.length) peopleBox.append(sourceActions);
    if (state.draws.some((d) => d.voidedAt === null && !!d.ticketId !== ticketMode))
      peopleBox.append(
        node(
          'p',
          'rf-ticket-rule',
          '중복 당첨은 명단별로 확인해요. 직접 입력은 이름이나 번호로, 경품권은 소유자로 구분해요.',
        ),
      );
    prizesBox.append(node('h3', 'raffle-legend', '경품과 수량'));
    const rows = node('div', 'raffle-prize-rows');
    prizesBox.append(rows);
    function fillRows() {
      rows.replaceChildren();
      draft.prizes.forEach((p, i) => {
        const row = node('div', 'raffle-prize-row'),
          name = input('text', p.label, i + 1 + '번째 경품 이름'),
          qty = input('number', p.quantity, i + 1 + '번째 경품 수량');
        name.placeholder = i === 0 ? '예: 성탄 선물 세트' : '경품 이름';
        name.maxLength = 70;
        qty.min = '1';
        qty.max = '9999';
        qty.step = '1';
        qty.inputMode = 'numeric';
        name.addEventListener('input', () => {
          p.label = name.value;
          saveDraft();
        });
        qty.addEventListener('input', () => {
          p.quantity = qty.value;
          saveDraft();
        });
        const del = btn(
          '삭제',
          () => {
            if (draft.prizes.length === 1) {
              p.id = null;
              p.label = '';
              p.quantity = 1;
            } else draft.prizes.splice(i, 1);
            fillRows();
            saveDraft();
          },
          'raffle-row-remove',
        );
        del.setAttribute('aria-label', (p.label || String(i + 1) + '번째 경품') + ' 줄 삭제');
        row.append(name, qty, del);
        rows.append(row);
      });
    }
    fillRows();
    prizesBox.append(
      btn(
        '＋ 경품 추가',
        () => {
          draft.prizes.push({ id: null, label: '', quantity: 1 });
          fillRows();
          rows.lastElementChild?.querySelector('input')?.focus();
          saveDraft();
        },
        'raffle-link-button',
      ),
    );
    const check = node('label', 'raffle-check'),
      checkInput = input('checkbox', '', '중복 당첨 방지');
    checkInput.checked = draft.excludeWinners;
    checkInput.addEventListener('change', () => {
      draft.excludeWinners = checkInput.checked;
      if (ticketMode) updateRule();
      saveDraft();
    });
    check.append(checkInput, node('span', null, '한 사람에게 한 번만 당첨'));
    const actions = node('div', 'raffle-form-actions'),
      save = btn('저장하고 추첨하기', () => {}, 'raffle-primary');
    save.type = 'submit';
    actions.append(check, save);
    form.append(peopleBox, prizesBox, actions);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inputData = structuredClone(draft);
      const result = await modify((s) => configureRaffle(s, inputData), draftRevision);
      if (result && !closed) {
        forgetDraft();
        tab = 'draw';
        shownId = null;
        message(
          ticketMode
            ? '경품권과 경품을 저장했어요. 추가로 찾은 쪽지는 명단·경품에서 새로 불러오세요.'
            : '참가자와 경품을 저장했어요.',
        );
        render();
      } else if (!closed && draftRevision !== state.revision) {
        const reload = btn(
          '최신 설정 다시 열기',
          () => {
            forgetDraft();
            render();
            message('최신 명단과 경품을 불러왔어요.');
          },
          'raffle-link-button',
        );
        status.append(document.createTextNode(' '), reload);
      }
    });
    body.append(form);
  }
  function revealNow() {
    if (!revealing) return;
    clearTimeout(timer);
    revealing = false;
    render();
    const last = state.draws.find((d) => d.id === shownId);
    if (last)
      message(last.prizeLabel + ' 당첨자, ' + last.participant + '님! ' + winningNumber(last));
  }
  function drawView() {
    if (!hasEntries(state) || !state.prizes.length) {
      body.append(
        node('p', 'raffle-empty', '참가자와 경품을 등록하면 선물상자를 열 수 있어요.'),
        btn('명단과 경품 등록', () => switchTab('setup'), 'raffle-primary'),
      );
      return;
    }
    const ticketMode = !!state.tickets?.length;
    const pool = eligibleEntries(state),
      available = state.prizes.filter((p) => remainingPrizes(state, p.id) > 0);
    if (!available.some((p) => p.id === selected)) selected = available[0]?.id || '';
    const last =
      state.draws.find(
        (d) => d.id === shownId && d.voidedAt === null && !!d.ticketId === ticketMode,
      ) || state.draws.filter((d) => d.voidedAt === null && !!d.ticketId === ticketMode).at(-1);
    const stage = node(
      'div',
      'raffle-stage' + (revealing ? ' rf-opening' : last ? ' rf-winner' : ''),
    );
    stage.append(node('div', 'rf-glow'), boxArt());
    const announcement = node('div', 'raffle-announcement');
    announcement.setAttribute('aria-live', 'polite');
    if (revealing) {
      announcement.append(
        node('span', 'rf-prize-name', last?.prizeLabel || ''),
        node('strong', 'rf-draw-title', '선물상자를 열어요'),
      );
    } else if (last) {
      announcement.append(
        node('span', 'rf-prize-name', last.prizeLabel + ' 당첨'),
        node(
          'strong',
          'rf-winner-name' + ([...last.participant].length > 15 ? ' rf-long-name' : ''),
          last.participant,
        ),
        node('span', 'rf-congrats', winningNumber(last) || '축하합니다!'),
      );
    } else {
      announcement.append(
        node('span', 'rf-prize-name', '첫 번째 선물'),
        node(
          'strong',
          'rf-draw-title',
          state.prizes.find((p) => p.id === selected)?.label || '성탄 선물',
        ),
      );
    }
    stage.append(announcement);
    body.append(stage);
    const control = node('div', 'raffle-draw-controls'),
      selectWrap = node('label', 'raffle-select'),
      select = node('select');
    select.setAttribute('aria-label', '추첨할 경품');
    selectWrap.append(node('span', null, '추첨할 경품'), select);
    for (const p of state.prizes) {
      const rem = remainingPrizes(state, p.id),
        opt = node('option', null, p.label + ' · 남은 ' + formatted(rem) + '개');
      opt.value = p.id;
      opt.disabled = rem <= 0;
      select.append(opt);
    }
    select.value = selected;
    select.disabled = revealing || !available.length;
    select.addEventListener('change', () => {
      selected = select.value;
      render();
    });
    const primary = btn(
      revealing
        ? '바로 열기'
        : available.length && pool.length
          ? last
            ? '다음 당첨자 뽑기'
            : '당첨자 뽑기'
          : '추첨 완료',
      async () => {
        if (revealing) {
          revealNow();
          return;
        }
        if (busy) return;
        primary.disabled = true;
        const updated = await modify((s) => drawRaffle(s, selected));
        if (closed) return;
        if (!updated) {
          render();
          return;
        }
        shownId = updated.draws.at(-1).id;
        const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        revealing = !fast && !reduced;
        render();
        if (revealing) timer = setTimeout(revealNow, 1540);
        else
          message(
            updated.draws.at(-1).participant +
              '님, 축하합니다! ' +
              winningNumber(updated.draws.at(-1)),
          );
      },
      'raffle-primary',
    );
    primary.disabled = !revealing && (!available.length || !pool.length);
    control.append(selectWrap, primary);
    body.append(control);
    const foot = node('div', 'raffle-stage-foot'),
      fastLabel = node('label', 'raffle-check'),
      fastBox = input('checkbox', '', '빠른 발표');
    fastBox.checked = fast;
    fastBox.addEventListener('change', () => {
      fast = fastBox.checked;
      try {
        sessionStorage.setItem(fastKey, fast ? '1' : '0');
      } catch {}
      if (fast && revealing) revealNow();
    });
    fastLabel.append(fastBox, node('span', null, '빠른 발표'));
    foot.append(
      node(
        'span',
        'raffle-note',
        '추첨 대상 ' +
          (ticketMode ? ticketSummary(pool) : formatted(pool.length) + '명') +
          ' · ' +
          (state.excludeWinners ? '1인 1회 당첨' : '중복 당첨 허용'),
      ),
      fastLabel,
    );
    body.append(foot);
    if (ticketMode && !revealing) {
      const disclosure = node('details', 'rf-eligible');
      disclosure.append(node('summary', null, '남은 경품권 번호와 소유자 보기'));
      disclosure.addEventListener('toggle', () => {
        if (disclosure.open && disclosure.children.length === 1)
          disclosure.append(
            ticketRoster(
              pool.map((entry) => ({ ticketId: entry.ticketId, name: entry.participant })),
            ),
          );
      });
      if (pool.length) body.append(disclosure);
      body.append(
        node(
          'p',
          'rf-ticket-rule',
          '새로 찾은 쪽지는 명단·경품에서 경품권을 다시 불러오면 추첨에 포함돼요.',
        ),
      );
    }
    if (!pool.length && available.length)
      body.append(
        node(
          'p',
          'raffle-empty',
          '모든 참가자가 선물을 받았어요. 남은 경품은 ' +
            available.reduce((n, p) => n + remainingPrizes(state, p.id), 0) +
            '개예요.',
        ),
      );
  }
  function logView() {
    const active = state.draws.filter((d) => d.voidedAt == null);
    const count = node('div', 'raffle-line');
    count.append(
      node('h3', 'raffle-legend', '당첨 내역'),
      node('span', 'raffle-count', formatted(active.length) + '건'),
    );
    body.append(count);
    if (!state.draws.length)
      body.append(node('p', 'raffle-empty', '선물상자를 열면 이곳에 당첨자가 기록돼요.'));
    else {
      const list = node('ol', 'raffle-log');
      list.reversed = true;
      for (const d of state.draws.slice().reverse()) {
        const li = node('li', d.voidedAt == null ? '' : 'rf-void'),
          line = node('div', 'rf-log-name');
        line.append(node('strong', null, d.participant), node('span', null, d.prizeLabel));
        if (d.ticketId) line.append(node('code', 'rf-log-ticket', winningNumber(d)));
        const stamp = node(
          'small',
          'rf-log-date',
          clockStamp(d.at) + (d.voidedAt == null ? '' : ' · 취소됨'),
        );
        const correct = btn(
          d.voidedAt == null ? '당첨 취소' : '취소 되돌리기',
          async () => {
            const updated = await modify((s) => correctRaffle(s, d.id, d.voidedAt == null));
            if (!closed && updated) {
              message(
                d.voidedAt == null
                  ? '당첨을 취소하고 경품 수량을 복구했어요.'
                  : '당첨 기록을 되돌렸어요.',
              );
              render();
            }
          },
          'raffle-link-button',
        );
        li.append(line, stamp, correct);
        list.append(li);
      }
      body.append(list);
    }
    const actions = node('div', 'raffle-backups');
    const exportCsv = btn('당첨 명단 CSV', () =>
      download('성탄-당첨-명단.csv', raffleCSV(state), 'text/csv;charset=utf-8'),
    );
    exportCsv.disabled = !state.draws.length;
    const backup = btn('전체 백업', () =>
      download(
        '성탄-추첨소-백업.json',
        JSON.stringify({ format: namespace, data: state }, null, 2),
        'application/json',
      ),
    );
    const upload = input('file', '', '백업 파일 선택');
    upload.hidden = true;
    upload.accept = '.json,application/json';
    upload.addEventListener('change', async () => {
      const file = upload.files?.[0];
      if (!file) return;
      try {
        if (file.size > 10 * 1024 * 1024)
          throw new Error('10MB 이하의 추첨소 백업을 선택해 주세요.');
        const parsed = JSON.parse(await file.text());
        if (parsed.format !== namespace)
          throw new Error('크리스마스 타운 추첨소의 전체 백업을 선택해 주세요.');
        restoreCandidate = validateRaffleSnapshot(parsed.data);
        render();
        message('복원할 명단과 기록을 확인해 주세요.');
      } catch (e) {
        message(e instanceof SyntaxError ? '백업 파일을 읽을 수 없어요.' : e.message);
      }
    });
    actions.append(
      exportCsv,
      backup,
      btn('백업 불러오기', () => upload.click()),
      upload,
    );
    body.append(actions);
    if (restoreCandidate) {
      const p = node('div', 'raffle-import-review');
      p.append(
        node('strong', null, '이 백업으로 현재 기록을 교체할까요?'),
        node(
          'p',
          null,
          (restoreCandidate.tickets?.length
            ? ticketSummary(restoreCandidate.tickets)
            : '참가자 ' + restoreCandidate.people.length + '명') +
            ' · 경품 ' +
            restoreCandidate.prizes.length +
            '종 · 추첨 기록 ' +
            restoreCandidate.draws.length +
            '건',
        ),
      );
      const saved = restoreCandidate;
      p.append(
        btn(
          '복원하기',
          async () => {
            const restored = await modify((s) => restoreRaffle(s, saved));
            if (restored && !closed) {
              restoreCandidate = null;
              forgetDraft();
              shownId = null;
              render();
              message('추첨소 백업을 복원했어요.');
            }
          },
          'raffle-primary',
        ),
        btn('취소', () => {
          restoreCandidate = null;
          render();
        }),
      );
      body.append(p);
    }
  }
  return {
    close,
    ready,
    update(snapshot) {
      liveState = snapshot;
    },
    get element() {
      return modal;
    },
  };
}
