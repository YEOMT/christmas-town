import { arcadeMastery } from './score-rules.js';

const svgNS = 'http://www.w3.org/2000/svg';
const storyCards = [
  {
    name: '들판의 양',
    passage: '누가복음 2:8–11',
    url: 'https://ebible.org/engwebp/LUK02.htm#V8',
    line: '밤에 양을 지키던 목자들에게 천사가 구주의 탄생을 알렸어요.',
    art: '<path fill="#538584" d="M1 53q16-13 34-5t28 2v14H1Z"/><path d="M21 51v6m17-8v6" stroke="#654a54" stroke-width="4" stroke-linecap="round"/><path d="M13 44q-5-7 2-10 2-8 10-6 4-6 10-2 8-2 10 5 7 2 5 8 1 10-11 10H21q-7 0-8-5Z" fill="#f8e6c5"/><path d="M41 36q3-7 9-3l6 6-1 8-7 2-6-6Z" fill="#725460"/><path d="m42 36-7 2 4 6 4-2Z" fill="#a18583"/><circle cx="51" cy="40" r="1.5" fill="#fff3cb"/><path fill="#f3c67e" d="m18 7 2 6 5 2-5 2-2 6-2-6-5-2 5-2Z"/>',
  },
  {
    name: '아기와 구유',
    passage: '누가복음 2:12, 16',
    url: 'https://ebible.org/engwebp/LUK02.htm#V12',
    line: '목자들은 베들레헴에서 마리아와 요셉, 구유에 누워 계신 아기를 만났어요.',
    art: '<path d="m10 42 19 17m23-18L33 59m-1-14-15 15m18-16 13 15" stroke="#855a46" stroke-width="4" stroke-linecap="round"/><path fill="#e3ad64" d="m2 33 9 1-2-8 11 6 4-11 8 8 12-6-1 6 13-3-4 8 10-2-4 9-45 4Z"/><path d="M16 34q-1-12 9-15 9-2 15 6 9 2 12 9l-3 9-28-1Z" fill="#efdbbd"/><circle cx="27" cy="27" r="7" fill="#d8a27e"/><path d="m21 24 5-6 7 3" fill="none" stroke="#fff3d7" stroke-width="3" stroke-linecap="round"/><path d="m34 26 12 9-13-2m-3-4 11 9" fill="none" stroke="#c3a994" stroke-width="2"/><path d="m4 37 55-4-6 15-42 3Z" fill="#af744e"/><path d="m8 39 48-3-2 4-44 4Z" fill="#d49862"/><path d="M25 27h2m3-1h1" stroke="#795a54" stroke-width="1.2"/>',
  },
  {
    name: '길을 비춘 별',
    passage: '마태복음 2:9–10',
    url: 'https://ebible.org/engwebp/MAT02.htm#V9',
    line: '별은 동방박사들 앞서 가다가 아기가 있는 곳에 머물렀어요. 그들은 크게 기뻐했어요.',
    art: '<circle cx="33" cy="30" r="22" fill="#efce8c" opacity=".28"/><path d="m33 3 5 18 14-11-10 15 20 5-20 6 11 15-15-10-5 20-6-20-15 10 10-16-20-5 20-5-10-15 16 11Z" fill="#f9d77e"/><path d="M33 3v27L22 25l6-4Zm0 27 9 6 11 15-15-10-5 20Z" fill="#d69559"/><path d="m33 10 4 16 16 4-16 4-4 18-4-18-14-4 14-4Z" fill="#fff5cf"/>',
  },
  {
    name: '세 가지 예물',
    passage: '마태복음 2:11',
    url: 'https://ebible.org/engwebp/MAT02.htm#V11',
    line: '동방박사들은 아기 예수님께 엎드려 경배하고 황금과 유향과 몰약을 드렸어요.',
    art: '<path d="M32 41q-10-4-7-14l5-5v-3h7v3l5 5q2 9-5 13Z" fill="#7c9ea5"/><path d="M25 27q6-11 17-1l1 3-18 1Z" fill="#e6c791"/><circle cx="33" cy="18" r="2.5" fill="#d0ae73"/><path d="M40 52q-10-12-3-18l5-3v-9h8v8l5 4q7 9-3 18Z" fill="#996782"/><path d="M40 23h12v4H40Zm-4 13q10-5 20 0v3q-10-3-20 0Z" fill="#e4c28a"/><path d="m5 41 19-5 13 5-2 12-20 3-9-4Z" fill="#c89650"/><path d="m5 41 4-6 16-4 12 10-21 5Z" fill="#f6d185"/><path d="m30 43-6 1-8-10 5-1Z" fill="#ffe8a3"/>',
  },
];

function picture(markup) {
  return '<svg viewBox="0 0 64 64" aria-hidden="true">' + markup + '</svg>';
}

const cardBack = picture(
  '<path d="m32 4 6 18 15-11-10 15 17 6-17 6 10 15-15-10-6 17-6-17-15 10 10-15-17-6 17-6-10-15 15 11Z" fill="none" stroke="#ccaa85" stroke-width="1.5"/><path d="m32 16 4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="#f1d2a3"/><circle cx="32" cy="32" r="3" fill="#855c75"/>',
);

storyCards.push(
  {
    name: '기쁜 소식',
    passage: '누가복음 2:9–11',
    url: 'https://ebible.org/engwebp/LUK02.htm#V9',
    line: '주의 천사는 두려워하는 목자들에게 모든 백성을 위한 큰 기쁨의 소식을 전했어요.',
    art: '<path d="M5 45q-5-14 5-25l18 9 5 18-11 3Z" fill="#c6d8d5"/><path d="M59 45q6-14-4-25l-18 9-5 18 11 3Z" fill="#c6d8d5"/><path d="m20 52 8-19h8l9 19-12 5Z" fill="#fff0cd"/><circle cx="32" cy="26" r="8" fill="#d9a882"/><path d="M24 25q-2-12 8-11 11 0 8 11l-4-6-6 3Z" fill="#855f54"/><ellipse cx="32" cy="10" rx="11" ry="3.4" fill="none" stroke="#f6cf72" stroke-width="2.4"/><path d="m15 34-6-6m41 7 6-7" stroke="#fff3d9" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    name: '아기를 만난 집',
    passage: '마태복음 2:11',
    url: 'https://ebible.org/engwebp/MAT02.htm#V11',
    line: '동방박사들은 집 안에서 아기와 그의 어머니 마리아를 보고 엎드려 경배했어요.',
    art: '<path d="m6 33 25-19 26 19-5 3v19H12V35Z" fill="#c58c6b"/><path d="M4 33 31 10l29 23-3 5-26-20L9 38Z" fill="#785463"/><path d="M25 55V40q7-11 14 0v15Z" fill="#744e50"/><path d="M15 38h9v9h-9zm27 0h8v9h-8Z" fill="#f8d68d"/><path d="M31 3 33 8l5 1-5 2-2 5-2-5-5-2 5-1Z" fill="#f1c679"/><path d="M7 55h50l4 5H4Z" fill="#9c7d6c"/>',
  },
  {
    name: '다른 길',
    passage: '마태복음 2:12',
    url: 'https://ebible.org/engwebp/MAT02.htm#V12',
    line: '박사들은 꿈에 헤롯에게 돌아가지 말라는 경고를 받고 다른 길로 고향에 돌아갔어요.',
    art: '<path d="M1 51 18 30l10 7L40 22l23 24v14H1Z" fill="#7faaa0"/><path d="M2 55 19 40l9 4 12-11 22 18v10H2Z" fill="#65958b"/><path d="M19 60q28-9 13-15t7-12q-12 8 0 11t-5 16Z" fill="#efd69e"/><path d="M47 23q-11-1-8-12 1-5 5-8-3 15 11 16-3 4-8 4Z" fill="#f4cd7d"/><path d="M15 17v23m0-22h12l5 4-5 4H15Z" fill="#b28865" stroke="#8b6b59" stroke-width="2"/>',
  },
);
const clues = [
  '목자들이 밤에 지키던 동물',
  '목자들이 아기를 발견한 곳',
  '동방박사들을 인도한 표지',
  '황금·유향·몰약',
  '천사가 목자들에게 전한 것',
  '박사들이 들어가 경배한 곳',
  '박사들이 고향으로 돌아간 길',
];
const chapters = [
  { title: '목자들의 밤', ids: [0, 4, 1], rows: [2, 4], motif: '✧' },
  { title: '별을 따른 길', ids: [2, 5, 3, 6], rows: [2, 4, 2], motif: '✶' },
  { title: '기쁜 소식을 찾아서', ids: [0, 4, 1, 2, 5], rows: [3, 4, 3], motif: '❖' },
  { title: '그림과 말씀 단서', ids: [0, 1, 2, 3, 4, 6], rows: [3, 4, 5], clues: true, motif: '✤' },
];
const totalPairs = chapters.reduce((n, chapter) => n + chapter.ids.length, 0);
const rankSeal = (raw) =>
  raw >= 10000 ? '금빛 별' : raw >= 7500 ? '은빛 별' : raw >= 5000 ? '동빛 별' : '첫 등불';
function chimes(onCleanup) {
  let audio,
    closed = false;
  onCleanup?.(() => {
    closed = true;
    audio?.close().catch(() => {});
  });
  return function play(notes, volume = 0.036) {
    if (closed) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audio ||= new Audio();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      notes.forEach((hz, i) => {
        const at = audio.currentTime + i * 0.06,
          oscillator = audio.createOscillator(),
          gain = audio.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.23);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(at);
        oscillator.stop(at + 0.25);
      });
    } catch {
      /* A browser with silent audio still has the complete visual score. */
    }
  };
}
function boardCoordinates(rows) {
  const max = Math.max(...rows);
  return rows.flatMap((count, row) =>
    Array.from({ length: count }, (_, column) => ({
      x: max - count + column * 2,
      y: row,
    })),
  );
}
function makeRecap(element, title, rows) {
  const recap = element('details', 'ctg-picture-recap');
  recap.append(element('summary', '', title));
  for (const row of rows) {
    const page = element('div', 'ctg-picture-page');
    if (row.art) {
      const pic = element('span');
      pic.innerHTML = picture(row.art);
      page.append(pic);
    }
    const txt = element('div');
    if (row.url) {
      const source = element('a', 'ctg-source', row.passage);
      source.href = row.url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      txt.append(source);
    } else if (row.name) txt.append(element('strong', '', row.name));
    txt.append(element('p', '', row.line));
    page.append(txt);
    recap.append(page);
  }
  return recap;
}
function storyPairs({
  field,
  footer,
  seed,
  shuffle,
  element,
  button,
  later,
  progress,
  announce,
  finish,
  onCleanup,
  effectsEnabled = () => true,
}) {
  field.classList.add('ctg-story-table', 'ctg-book-table', 'cp-book');
  const playNotes = chimes(onCleanup);
  const book = element('div', 'ctg-open-book'),
    header = element('div', 'ctg-book-heading');
  const title = element('strong'),
    stats = element('span', 'ctg-book-stats');
  const board = element('div', 'ctg-card-grid');
  board.setAttribute('role', 'group');
  header.append(title, stats);
  const spine = element('div', 'cp-tabs');
  spine.setAttribute('aria-label', '장별 진행');
  const tabs = chapters.map((ch, i) => element('span', '', ch.motif + ' ' + (i + 1) + '장'));
  spine.append(...tabs);
  book.append(header, spine, board);
  field.append(book);
  const explanation = element('span', 'ctg-control-hint'),
    hint = button('책갈피 힌트', useHint, 'ctg-sub-button');
  const action = button('기억했어요 · 카드 가리기', advance, 'ctg-primary');
  const reference = element('a', 'ctg-reference ctg-pair-reference');
  reference.target = '_blank';
  reference.rel = 'noopener noreferrer';
  reference.hidden = true;
  footer.append(explanation, reference, hint, action);
  let chapterIndex = 0,
    deck = [],
    tiles = [],
    matches = new Set(),
    seen = new Set(),
    state = 'study',
    first = null;
  let hintUsed = false,
    found = 0,
    turns = 0,
    discoveryMisses = 0,
    recallMisses = 0,
    hints = 0,
    combo = 0,
    bestCombo = 0;
  let raw = 0,
    chapterTurns = 0,
    chapterMistakes = 0,
    untouched = new Set(),
    locations = [];
  let choosingMs = 0,
    choosingSince = null;
  function syncClock() {
    const now = performance.now();
    if (choosingSince !== null) choosingMs += Math.max(0, now - choosingSince);
    choosingSince = state === 'play' && !document.hidden ? now : null;
  }
  function setPhase(next) {
    state = next;
    syncClock();
  }
  function rankSeconds() {
    return (
      (choosingMs + (choosingSince === null ? 0 : Math.max(0, performance.now() - choosingSince))) / 1000
    );
  }
  if (onCleanup && document.addEventListener) {
    document.addEventListener('visibilitychange', syncClock);
    onCleanup(() => document.removeEventListener('visibilitychange', syncClock));
  }
  function chapter() {
    return chapters[chapterIndex];
  }
  function sound(notes) {
    if (effectsEnabled()) playNotes(notes);
  }
  function statsLine() {
    stats.textContent = Math.max(0, raw).toLocaleString('ko-KR') + '점 · ' + combo + '연속';
  }
  function paint(i, side) {
    const tile = tiles[i],
      card = deck[i],
      story = storyCards[card.id];
    tile.replaceChildren();
    tile.setAttribute('data-side', side);
    tile.setAttribute('aria-disabled', String(side === 'matched' || state === 'study'));
    tile.disabled = side === 'matched';
    if (side === 'back') {
      tile.innerHTML = cardBack;
      tile.append(element('span', 'cp-card-motif', chapter().motif));
      tile.append(element('span', 'ctg-card-number', String(i + 1)));
      tile.setAttribute('aria-label', i + 1 + '번 카드, 뒤집기');
      return;
    }
    if (card.clue) {
      const mark = element('span', 'ctg-clue-mark', '말씀 단서'),
        text = element('span', 'ctg-clue-text', clues[card.id]);
      tile.append(mark, text);
    } else {
      tile.innerHTML = picture(story.art);
      tile.append(element('span', 'ctg-tile-name', story.name));
    }
    tile.setAttribute(
      'aria-label',
      i +
        1 +
        '번 ' +
        (side === 'matched' ? '찾은 짝, ' : '카드, ') +
        (card.clue ? clues[card.id] : story.name),
    );
  }
  function startChapter() {
    setPhase('study');
    first = null;
    matches = new Set();
    seen = new Set();
    hintUsed = false;
    chapterTurns = 0;
    chapterMistakes = 0;
    untouched = new Set(chapter().ids);
    locations = boardCoordinates(chapter().rows);
    deck = shuffle(
      chapter().ids.flatMap((id) => [
        { id, clue: false },
        { id, clue: !!chapter().clues },
      ]),
      seed + 193 * chapterIndex,
    );
    board.replaceChildren();
    tiles = [];
    const cols = Math.max(...chapter().rows);
    board.style.gridTemplateColumns = 'repeat(' + cols * 2 + ', minmax(0, 1fr))';
    book.dataset.chapter = String(chapterIndex + 1);
    tabs.forEach(
      (tab, i) => (tab.dataset.page = i < chapterIndex ? 'done' : i === chapterIndex ? 'open' : 'next'),
    );
    board.setAttribute('aria-label', chapter().title + ', 카드 ' + deck.length + '장');
    deck.forEach((_, i) => {
      const tile = button('', () => turn(i), 'ctg-story-tile');
      tile.style.gridColumn = locations[i].x + 1 + ' / span 2';
      tile.style.gridRow = String(locations[i].y + 1);
      tiles.push(tile);
      board.append(tile);
      paint(i, 'front');
      tile.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const { x, y } = locations[i],
          horizontal = ['ArrowLeft', 'ArrowRight'].includes(e.key);
        const direction = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
        const options = locations
          .map((p, index) => ({ index, dx: p.x - x, dy: p.y - y }))
          .filter(
            (p) =>
              !tiles[p.index].disabled &&
              (horizontal ? !p.dy && p.dx * direction > 0 : p.dy * direction > 0),
          )
          .sort((a, b) =>
            horizontal
              ? Math.abs(a.dx) - Math.abs(b.dx)
              : Math.abs(a.dy) - Math.abs(b.dy) || Math.abs(a.dx) - Math.abs(b.dx),
          );
        tiles[options[0]?.index]?.focus({ preventScroll: true });
      });
    });
    title.textContent = chapterIndex + 1 + '장 · ' + chapter().title;
    statsLine();
    hint.hidden = true;
    reference.hidden = true;
    action.hidden = false;
    action.textContent = '기억했어요 · 카드 가리기';
    explanation.textContent = chapter().clues
      ? '그림과 같은 뜻의 단서를 기억해요.'
      : '같은 그림이 있는 두 자리를 기억해요.';
    announce('준비되면 카드를 가리세요. 동점 순위에는 카드를 고른 시간만 들어가요.', 8);
    progress('찾은 짝', found, totalPairs);
    action.focus({ preventScroll: true });
  }
  function advance() {
    if (state === 'book-complete') {
      finalPage();
      return;
    }
    if (state === 'chapter-complete') {
      chapterIndex++;
      startChapter();
      return;
    }
    if (state !== 'study') return;
    beginChoosing();
    action.hidden = true;
    hint.hidden = false;
    hint.disabled = false;
    hint.textContent = '책갈피 힌트 · −180점';
    tiles.forEach((_, i) => paint(i, 'back'));
    tiles[0].focus({ preventScroll: true });
    announce('첫 시도에 찾으면 보너스! 연속으로 짝을 맞히면 다음 짝의 점수가 올라요.', 7);
  }
  function beginChoosing() {
    setPhase('play');
    reference.hidden = true;
    explanation.textContent = chapter().clues
      ? '그림 한 장과 뜻이 맞는 단서 한 장을 골라요.'
      : '카드 두 장을 골라 짝을 찾아요.';
  }
  function useHint() {
    if (hintUsed || (state !== 'play' && state !== 'reading')) return;
    beginChoosing();
    const index = first ?? deck.findIndex((card) => !matches.has(card.id)),
      id = deck[index].id;
    const show = deck.flatMap((card, i) => (card.id === id ? [i] : []));
    setPhase('hint');
    hintUsed = true;
    hints++;
    raw -= 180;
    combo = 0;
    untouched.delete(id);
    statsLine();
    sound([349, 392]);
    hint.disabled = true;
    hint.textContent = '힌트 사용 완료';
    for (const i of show) {
      seen.add(i);
      paint(i, 'front');
    }
    announce(
      '책갈피가 ' + (show[0] + 1) + '번과 ' + (show[1] + 1) + '번을 짚었어요. 위치를 기억하세요.',
      4,
    );
    later(() => {
      for (const i of show) if (i !== first) paint(i, 'back');
      beginChoosing();
    }, 1500);
  }
  function turn(index) {
    if ((state !== 'play' && state !== 'reading') || index === first || matches.has(deck[index].id))
      return;
    if (state === 'reading') {
      beginChoosing();
      announce('짝이 될 카드를 골라요.', 2);
    }
    const previouslySeen = seen.has(index);
    seen.add(index);
    sound([deck[index].clue ? 494 : 420]);
    paint(index, 'front');
    if (first === null) {
      first = index;
      tiles[index].dataset.remembered = String(previouslySeen);
      return;
    }
    const a = first;
    first = null;
    turns++;
    chapterTurns++;
    if (deck[a].id !== deck[index].id) {
      const known = tiles[a].dataset.remembered === 'true' && previouslySeen;
      if (known) recallMisses++;
      else discoveryMisses++;
      combo = 0;
      chapterMistakes++;
      untouched.delete(deck[a].id);
      untouched.delete(deck[index].id);
      raw -= known ? 105 : 45;
      statsLine();
      setPhase('turning');
      announce(
        known
          ? '기억했던 카드예요 · −105점. 다른 짝을 찾아요.'
          : '두 자리를 기억해요 · −45점. 다음 시도에 활용해요.',
        3,
      );
      later(() => {
        paint(a, 'back');
        paint(index, 'back');
        beginChoosing();
      }, 850);
      return;
    }
    const record = storyCards[deck[index].id];
    setPhase('reading');
    matches.add(deck[index].id);
    combo++;
    const firstTry = untouched.has(deck[index].id);
    const gained = 320 + Math.min(5, combo - 1) * 25 + (firstTry ? 55 : 0);
    raw += gained;
    bestCombo = Math.max(bestCombo, combo);
    found++;
    for (const i of [a, index]) paint(i, 'matched');
    const flourish = element('span', 'cp-match-flourish', '✦ +' + gained);
    flourish.setAttribute('aria-hidden', 'true');
    tiles[index].append(flourish);
    later(() => flourish.remove(), 850);
    sound(combo > 2 ? [523, 659, 784] : [523, 659]);
    statsLine();
    reference.hidden = false;
    reference.href = record.url;
    reference.textContent = record.passage + ' · 본문';
    progress('찾은 짝', found, totalPairs);
    announce(record.line, Infinity);
    if (matches.size !== chapter().ids.length) {
      explanation.textContent = '말씀을 읽는 동안 시계가 멈춰요. 다음 카드를 고르면 다시 시작해요.';
      const next = tiles.find((tile) => !tile.disabled);
      next?.focus({ preventScroll: true });
      return;
    }
    hint.hidden = true;
    const efficiency = Math.max(0, 175 - 35 * (chapterTurns - chapter().ids.length));
    const chapterBonus = efficiency + (!chapterMistakes && !hintUsed ? 225 : 0);
    raw += chapterBonus;
    statsLine();
    if (chapterIndex < chapters.length - 1) {
      setPhase('chapter-complete');
      action.hidden = false;
      action.textContent = '다음 장 펼치기';
      explanation.textContent =
        chapter().title + ' 완성 · 장 보너스 +' + chapterBonus + '점 · 말씀 읽는 시간';
      action.focus({ preventScroll: true });
      return;
    }
    setPhase('book-complete');
    explanation.textContent = '마지막 말씀을 읽고 기록을 확인하세요.';
    action.hidden = false;
    action.textContent = '그림책 기록 확인';
    action.focus({ preventScroll: true });
  }
  function finalPage() {
    if (state !== 'book-complete') return;
    setPhase('complete');
    const recap = makeRecap(element, '기록과 성탄 그림책 다시 읽기', [
      {
        name: '나의 기억 기록',
        line:
          totalPairs +
          '쌍 · ' +
          turns +
          '번 시도 · 최고 ' +
          bestCombo +
          '쌍 연속 · 처음 본 그림 실수 ' +
          discoveryMisses +
          '회 · 기억 실수 ' +
          recallMisses +
          '회 · 힌트 ' +
          hints +
          '회',
      },
      ...[0, 4, 1, 2, 5, 3, 6].map((i) => storyCards[i]),
    ]);
    const earned = Math.max(0, raw);
    finish(
      arcadeMastery('pairs', earned),
      rankSeal(earned) + ' · 성탄 그림책 네 장을 완성했어요',
      recap,
      rankSeconds(),
      { rawScore: earned },
    );
  }
  startChapter();
  // The board is event-driven. The shared HUD reads the same clock as the result.
  return Object.assign(() => {}, { rankSeconds });
}

// Onsets are written in beats. A positive tail is a held note, and starred notes reward a centred strike.
const districts = [
  {
    name: '목자의 들판',
    color: '#7abdb2',
    bpm: 80,
    passage: '누가복음 2:8–11',
    url: storyCards[0].url,
    line: storyCards[0].line,
    beats: [0, 1, 2, 3, 4, 5, 6, 7],
    lanes: '01021201',
    holds: {},
    accents: [3, 7],
  },
  {
    name: '겨울 장터',
    color: '#e9b36e',
    bpm: 88,
    passage: '누가복음 2:15–16',
    url: 'https://ebible.org/engwebp/LUK02.htm#V15',
    line: '목자들은 베들레헴으로 가서 천사가 전한 일을 보자고 서로 말했어요.',
    beats: [0, 1, 2, 3.5, 4.5, 5.5, 6.5, 8, 9, 10],
    lanes: '2101201021',
    holds: { 2: 1, 6: 0.9 },
    accents: [4, 9],
  },
  {
    name: '별빛 성문',
    color: '#c2a4de',
    bpm: 96,
    passage: '마태복음 2:9–11',
    url: storyCards[2].url,
    line: storyCards[2].line,
    beats: [0, 0.75, 1.5, 2.5, 4, 5, 5.75, 6.5, 7.5, 8.5, 10, 11],
    lanes: '021012210120',
    holds: { 3: 0.92, 9: 0.9 },
    accents: [2, 6, 11],
  },
  {
    name: '성탄 예배당',
    color: '#e6bc85',
    bpm: 104,
    passage: '요한복음 8:12',
    url: 'https://ebible.org/engwebp/JHN08.htm#V12',
    line: '예수님은 자신이 세상의 빛이며, 따르는 사람은 생명의 빛을 얻는다고 말씀하셨어요.',
    beats: [0, 0.75, 1.5, 2.25, 3.5, 4.5, 5.5, 6.25, 7, 8, 9.5, 10.25, 11, 12],
    lanes: '01210201210120',
    holds: { 3: 0.8, 9: 0.9, 13: 0.8 },
    accents: [2, 6, 10, 12],
  },
];
const lanes = [
  { mark: '◆', name: '마름모', key: 'D', color: '#74cbbf' },
  { mark: '●', name: '동그라미', key: 'F', color: '#efbd74' },
  { mark: '▲', name: '세모', key: 'J', color: '#d4a6d4' },
];
const keyLanes = new Map([
  ['KeyD', 0],
  ['ArrowLeft', 0],
  ['KeyF', 1],
  ['ArrowDown', 1],
  ['KeyJ', 2],
  ['ArrowRight', 2],
]);
const windows = { perfect: 0.066, good: 0.125, edge: 0.205 };
const labels = { perfect: '정확', good: '좋아요', edge: '아슬', miss: '놓침' };
const values = { perfect: 165, good: 125, edge: 75, miss: 0 };
const sceneArt =
  '<defs><linearGradient id="cp-road-sky" x2="0" y2="1"><stop stop-color="#17253d"/><stop offset="1" stop-color="#556072"/></linearGradient><linearGradient id="cp-road-snow" x2="0" y2="1"><stop stop-color="#859caa"/><stop offset="1" stop-color="#c3c9bd"/></linearGradient><linearGradient id="cp-road-track" x2="0" y2="1"><stop stop-color="#344456"/><stop offset="1" stop-color="#25323e"/></linearGradient><g id="cp-pine"><path d="m0 0-10 21h6l-11 18h30L4 21h6Z" fill="#355d61"/><path d="m0 0-7 15 5-2 3 3 5-2Z" fill="#a3bab5"/><path d="M0 36v8" stroke="#675454" stroke-width="3"/></g><g id="cp-house"><path d="M2 16h32v26H2Z" fill="#765a63"/><path d="M-3 18 16 2l23 16-4 2L16 8 0 21Z" fill="#c3c9bd"/><path d="M7 23h7v8H7zm14 0h8v8h-8Z" fill="#ffd788"/><path d="M16 27h5v15h-5Z" fill="#493d4e"/></g><g id="cp-lamp"><path d="M0 0v30" stroke="#4b414b" stroke-width="3"/><path d="m-5-10 5-4 5 4-1 11h-8Z" fill="#f0be70" stroke="#705b50" stroke-width="2"/><circle cy="-5" r="14" fill="#ffe397" opacity=".12"/></g></defs>' +
  '<path fill="url(#cp-road-sky)" d="M0 0h540v310H0z"/><g fill="#f4deb0"><circle cx="37" cy="39" r="1.5"/><circle cx="82" cy="59" r="1"/><circle cx="152" cy="32" r="1.8"/><circle cx="328" cy="20" r="1"/><circle cx="455" cy="37" r="1.6"/><circle cx="500" cy="56" r="1"/><path d="m401 19 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/></g><path d="M0 121 58 82l54 23 49-49 60 51 61-23 42 19 61-43 61 45 49-21 45 23v51H0Z" fill="#526578"/><path d="M0 129q108-34 205-2t186-6 149-8v197H0Z" fill="url(#cp-road-snow)"/>' +
  '<g class="cp-landmark cp-meadow"><use href="#cp-pine" x="55" y="91"/><use href="#cp-pine" x="77" y="100"/><use href="#cp-pine" x="462" y="85"/><use href="#cp-pine" x="485" y="95"/><path d="m25 191 72-17m-69 24 68-16m-60-10 2 34m24-40 2 33m24-40 2 32" stroke="#7d716c" stroke-width="4"/></g>' +
  '<g class="cp-landmark cp-market"><use href="#cp-house" x="42" y="93"/><use href="#cp-house" x="453" y="90"/><path d="M14 165h80l-8-17H23Z" fill="#b97a66"/><path d="M18 166v28m72-28v23" stroke="#665560" stroke-width="4"/><path d="M429 148h80l-9-16h-61Z" fill="#708c7d"/></g>' +
  '<g class="cp-landmark cp-gate" fill="#8b8583"><path d="M20 158V88h11v7h8v-7h11v9h9v-9h10v66ZM461 147V79h10v7h9v-7h11v8h8v-8h11v66Z"/><path d="M63 112h56v23H63zm351-10h49v22h-49Z"/><path d="M40 116h8v19h-8zm435-6h8v19h-8Z" fill="#efc488"/></g>' +
  '<g class="cp-landmark cp-chapel"><path d="M423 144V98l22-22 22 22v46Zm-38 0v-24l24-22 20 12v34Z" fill="#856775"/><path d="m417 101 28-34 28 34-6-1-22-23-21 24ZM381 121l29-28 20 14-3 6-16-11-25 22Z" fill="#e0d5bf"/><path d="M445 58v13m-6-9h12" stroke="#f8cb83" stroke-width="3"/><path d="M440 142v-21q5-8 10 0v21zm-45-24h8v10h-8Z" fill="#f8cf84"/><use href="#cp-house" x="45" y="108"/></g>' +
  '<path d="M239 103h62l199 207H40Z" fill="url(#cp-road-track)" stroke="#e2c69c" stroke-width="3"/><path d="m260 105-66 205m86-205 66 205" stroke="#acb9b6" stroke-width="1.5" opacity=".56"/><path d="m98 261 344 0" stroke="#fae5b9" stroke-width="3" opacity=".74"/><use href="#cp-lamp" x="98" y="166"/><use href="#cp-lamp" x="444" y="159"/>';
function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}
const xAt = (lane, depth) => 270 + (lane - 1) * (14 + 97 * depth);
const yAt = (depth) => 104 + 157 * depth;
function lanternTrail({
  field,
  footer,
  element,
  button,
  later,
  progress,
  announce,
  finish,
  onCleanup,
  musicEnabled = true,
  effectsEnabled = () => true,
}) {
  field.classList.add('cp-rhythm-field');
  footer.classList.add('cp-rhythm-footer');
  const scene = svgElement('svg', {
    viewBox: '0 0 540 310',
    role: 'img',
    'aria-label': '세 갈래 등불길과 판정선',
  });
  scene.innerHTML = sceneArt;
  const notesLayer = svgElement('g');
  const targets = lanes.map((lane, i) => {
    const target = svgElement('g', {
      class: 'cp-lane-target',
      transform: 'translate(' + xAt(i, 1) + ' 261)',
    });
    target.append(
      svgElement('ellipse', { rx: 23, ry: 8, fill: lane.color, opacity: 0.7 }),
      svgElement('ellipse', { rx: 16, ry: 4.4, fill: '#263343' }),
    );
    return target;
  });
  scene.append(...targets, notesLayer);
  const heading = element('div', 'cp-road-heading'),
    sectionName = element('strong'),
    outcome = element('span');
  heading.append(sectionName, outcome);
  const guide = element('div', 'cp-road-guide');
  const strip = element('div', 'cp-note-strip');
  strip.setAttribute('aria-label', '다가오는 네 음');
  const lamps = districts.map((district, i) => {
    const lamp = element('span', 'cp-lamp-stamp', String(i + 1));
    lamp.title = district.name;
    return lamp;
  });
  const route = element('div', 'cp-districts');
  route.append(...lamps);
  field.append(scene, heading, route, guide, strip);
  const panel = element('div', 'cp-lane-buttons'),
    feedback = element('div', 'cp-road-feedback');
  feedback.setAttribute('role', 'status');
  let state = 'ready',
    stage = 0,
    notes = [],
    cursor = 0,
    elapsed = 0,
    last = 0,
    active = 0,
    closed = false;
  let combo = 0,
    bestCombo = 0,
    stageScore = 0,
    bank = 0,
    penalties = 0,
    hits = 0,
    clean = true;
  let mistakes = 0,
    hitCount = 0,
    absError = 0,
    holdsCleared = 0,
    resumeCount = 0,
    lastBeat = null,
    lastStrip = '',
    lastCall = '';
  const gradeCount = { perfect: 0, good: 0, edge: 0, miss: 0 };
  const pointers = new Map(),
    down = new Set();
  const postTap = [-Infinity, -Infinity, -Infinity];
  let reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    soundtrack = !!musicEnabled;
  const play = chimes(onCleanup),
    current = () => districts[stage];
  const accentLabel = (n) => (n.hold ? '길게' : n.accent ? '강세' : '');
  const points = () => Math.max(0, bank + stageScore - penalties);
  const syncHud = () =>
    (outcome.textContent = points().toLocaleString('ko-KR') + '점 · ' + combo + '연속');
  const pads = lanes.map((lane, i) => {
    const pad = button(
      '',
      (e) => {
        if (e?.detail > 0 && performance.now() - postTap[i] < 1200) return;
        if (state !== 'playing') return;
        if (notes[cursor]?.holding && notes[cursor].lane === i) {
          release(i);
          return;
        }
        press(i);
        if (!notes[cursor]?.holding) down.delete(i);
      },
      'cp-lane-key',
    );
    pad.dataset.lane = String(i);
    pad.setAttribute('aria-label', lane.name + ' 길, ' + lane.key + ' 키');
    pad.append(element('b', '', lane.mark), element('span', '', lane.name), element('kbd', '', lane.key));
    pad.addEventListener('pointerdown', (e) => {
      if ((e.button !== undefined && e.button !== 0) || state !== 'playing') return;
      e.preventDefault();
      const key = e.pointerId ?? 'touch' + i;
      postTap[i] = performance.now();
      pointers.set(key, i);
      try {
        pad.setPointerCapture?.(e.pointerId);
      } catch {}
      press(i);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      pad.addEventListener(type, (e) => {
        const key = e.pointerId ?? 'touch' + i;
        if (!pointers.has(key)) return;
        pointers.delete(key);
        release(i);
      });
    return pad;
  });
  panel.append(...pads);
  const resume = button('다음 구역 연주', advance, 'ctg-primary cp-next');
  const motion = button(
    '',
    () => {
      reduced = !reduced;
      options();
      render(true);
    },
    'ctg-sub-button',
  );
  const music = button(
    '',
    () => {
      soundtrack = !soundtrack;
      options();
      if (soundtrack) play([392]);
    },
    'ctg-sub-button',
  );
  const optionsPanel = element('div', 'cp-road-settings');
  optionsPanel.append(motion, music);
  const reading = element('a', 'ctg-reference cp-road-source');
  reading.target = '_blank';
  reading.rel = 'noopener noreferrer';
  footer.append(panel, feedback, resume, reading, optionsPanel);
  function options() {
    motion.textContent = reduced ? '정지 악보' : '움직이는 악보';
    music.textContent = soundtrack ? '반주 켜짐' : '반주 꺼짐';
    motion.setAttribute('aria-pressed', String(reduced));
    music.setAttribute('aria-pressed', String(soundtrack));
    field.dataset.static = String(reduced);
  }
  function hear(pitches) {
    if (effectsEnabled()) play(pitches);
  }
  function stamp(lane, grade, text) {
    targets[lane].setAttribute('data-grade', grade);
    pads[lane].dataset.flash = grade;
    feedback.textContent = text;
    const flash = element('span', 'cp-hit-spark', grade === 'miss' ? '·' : '✦');
    flash.setAttribute('aria-hidden', 'true');
    pads[lane].append(flash);
    later(() => flash.remove(), 420);
    const burst = svgElement('g', {
      transform: 'translate(' + xAt(lane, 1) + ' 261)',
      class: 'cp-road-burst',
      'aria-hidden': 'true',
    });
    const color = grade === 'miss' ? '#dab5ad' : lanes[lane].color;
    const shape = svgElement('g');
    shape.append(
      svgElement('ellipse', { rx: 21, ry: 9, fill: 'none', stroke: color, 'stroke-width': 2 }),
    );
    if (grade !== 'miss')
      shape.append(
        svgElement('path', {
          d: 'm-19-5-7-4m6 12-8 3m10 3-3 3m42-16 6-4m-2 11 5 1m-25-11V-18',
          fill: 'none',
          stroke: color,
          'stroke-width': 2,
          'stroke-linecap': 'round',
        }),
      );
    burst.append(shape);
    scene.append(burst);
    later(() => burst.remove(), 380);
  }
  function begin() {
    const d = current(),
      beat = 60 / d.bpm;
    notesLayer.replaceChildren();
    notes = d.beats.map((b, i) => {
      const lane = Number(d.lanes[i]),
        hold = (d.holds[i] || 0) * beat,
        accent = d.accents.includes(i);
      const token = svgElement('g', {
        class: 'cp-road-note',
        'data-lane': lane,
        'data-kind': hold ? 'hold' : accent ? 'accent' : 'tap',
        'data-grade': 'waiting',
        'data-index': i,
      });
      const shaft = svgElement('path', {
        fill: 'none',
        stroke: lanes[lane].color,
        'stroke-width': 7,
        'stroke-linecap': 'round',
        opacity: 0.83,
      });
      const glyph = svgElement('g');
      glyph.append(
        svgElement('ellipse', {
          rx: 15,
          ry: 10,
          fill: '#263842',
          stroke: lanes[lane].color,
          'stroke-width': 2,
        }),
      );
      const ink = svgElement('text', {
        y: 3.7,
        'text-anchor': 'middle',
        fill: lanes[lane].color,
        'font-size': 13,
        'font-weight': 800,
      });
      ink.textContent = hold ? '━' : accent ? '✦' : lanes[lane].mark;
      glyph.append(ink);
      token.append(shaft, glyph);
      notesLayer.append(token);
      return {
        time: b * beat,
        lane,
        hold,
        accent,
        token,
        glyph,
        shaft,
        grade: null,
        holding: false,
        headError: 0,
      };
    });
    cursor = 0;
    hits = 0;
    clean = true;
    stageScore = 0;
    elapsed = -2 * beat;
    last = performance.now();
    lastBeat = null;
    lastStrip = '';
    lastCall = '';
    state = 'playing';
    down.clear();
    pointers.clear();
    resume.hidden = true;
    reading.hidden = true;
    guide.hidden = false;
    field.dataset.district = String(stage);
    lamps.forEach(
      (node, i) => (node.dataset.light = i < stage ? 'lit' : i === stage ? 'current' : 'next'),
    );
    sectionName.textContent = stage + 1 + '구역 · ' + d.name + ' · ' + d.bpm + ' BPM';
    pads.forEach((p) => (p.disabled = false));
    feedback.textContent = '두 박자 뒤 시작해요. ✦ 강세는 중심을, ━ 긴 음은 꼬리까지 누르세요.';
    announce('판정선에 닿는 길을 눌러요. 길마다 모양이 달라요. D·F·J 또는 ←·↓·→', 5);
    options();
    syncHud();
    render(true);
  }
  function render(force = false) {
    if (state !== 'playing') return;
    const ahead = 1.85,
      n = notes[cursor];
    if (!n) return;
    for (let i = 0; i < notes.length; i++) {
      const note = notes[i],
        distance = note.time - elapsed,
        visible = !note.grade && i < cursor + 6 && (reduced ? i < cursor + 4 : distance < ahead);
      note.token.setAttribute('visibility', visible ? 'visible' : 'hidden');
      if (!visible) continue;
      const depth = reduced ? 1 - (i - cursor) * 0.22 : Math.max(0, Math.min(1.12, 1 - distance / ahead));
      const front = note.holding ? 1 : depth;
      const tail = reduced
        ? Math.max(0.05, front - 0.18)
        : Math.max(0, Math.min(front, 1 - (distance + note.hold) / ahead));
      const x = xAt(note.lane, front),
        y = yAt(front);
      note.glyph.setAttribute(
        'transform',
        'translate(' +
          x.toFixed(2) +
          ' ' +
          y.toFixed(2) +
          ') scale(' +
          (0.43 + 0.68 * front).toFixed(3) +
          ')',
      );
      if (note.hold)
        note.shaft.setAttribute(
          'd',
          'M' +
            xAt(note.lane, tail).toFixed(2) +
            ' ' +
            yAt(tail).toFixed(2) +
            ' L' +
            x.toFixed(2) +
            ' ' +
            y.toFixed(2),
        );
    }
    if (force || lastStrip !== String(cursor)) {
      strip.replaceChildren();
      for (const item of notes.slice(cursor, cursor + 4))
        strip.append(
          element('span', 'cp-upcoming', lanes[item.lane].mark + (accentLabel(item) || '한 박')),
        );
      lastStrip = String(cursor);
    }
    const left = n.holding ? n.time + n.hold - elapsed : n.time - elapsed;
    const call = n.holding
      ? '길게 유지 · ' + lanes[n.lane].name
      : Math.abs(left) <= 0.07
        ? '지금 · ' + lanes[n.lane].name
        : left < 0.23
          ? '곧 · ' + lanes[n.lane].name
          : Math.max(0, left).toFixed(1) + '초 · ' + lanes[n.lane].name;
    if (force || call !== lastCall) {
      guide.textContent = call;
      lastCall = call;
    }
    pads.forEach((pad, i) => (pad.dataset.ready = String(i === n.lane && Math.abs(left) < windows.edge)));
  }
  function record(grade, delta, sustained = false) {
    const n = notes[cursor];
    if (!n || n.grade || closed) return;
    n.grade = grade;
    n.holding = false;
    n.token.setAttribute('data-grade', grade);
    n.token.setAttribute('visibility', 'hidden');
    gradeCount[grade]++;
    if (grade === 'miss') {
      combo = 0;
      clean = false;
      mistakes++;
      stamp(n.lane, grade, '놓침 · 다음 길을 준비하세요.');
    } else {
      hits++;
      hitCount++;
      absError += Math.abs(delta);
      combo++;
      bestCombo = Math.max(bestCombo, combo);
      const gained =
        values[grade] +
        Math.min(10, combo - 1) * 5 +
        (n.accent && grade === 'perfect' ? 45 : 0) +
        (sustained ? 85 : 0);
      if (sustained) holdsCleared++;
      if (grade !== 'perfect') clean = false;
      stageScore += gained;
      stamp(
        n.lane,
        grade,
        labels[grade] +
          ' +' +
          gained +
          ' · ' +
          (sustained
            ? '긴 음 완주'
            : n.accent && grade === 'perfect'
              ? '강세 보너스'
              : Math.round(Math.abs(delta) * 1000) + 'ms') +
          ' · ' +
          combo +
          '연속',
      );
      hear([330, 392, 494].slice(n.lane, n.lane + 1));
    }
    cursor++;
    syncHud();
    if (cursor === notes.length) endDistrict();
    else render(true);
  }
  function press(i) {
    update();
    if (state !== 'playing' || down.has(i) || document.hidden) return;
    down.add(i);
    const n = notes[cursor];
    if (!n) return;
    if (n.holding) return;
    const delta = elapsed - n.time;
    if (elapsed < -0.32 && cursor === 0) return;
    if (n.lane !== i || Math.abs(delta) > windows.edge) {
      clean = false;
      combo = 0;
      stageScore -= 35;
      mistakes++;
      syncHud();
      stamp(i, 'miss', n.lane !== i ? '다른 길 · −35점' : '박자 앞섬 · −35점');
      return;
    }
    const grade =
      Math.abs(delta) <= windows.perfect ? 'perfect' : Math.abs(delta) <= windows.good ? 'good' : 'edge';
    if (n.hold) {
      n.holding = true;
      n.headError = delta;
      n.headGrade = grade;
      feedback.textContent = '긴 음 · 꼬리까지 누르고 있어요';
      render(true);
      return;
    }
    record(grade, delta);
  }
  function release(i) {
    update();
    down.delete(i);
    if (state !== 'playing') return;
    const n = notes[cursor];
    if (!n?.holding || n.lane !== i) return;
    if (elapsed >= n.time + n.hold - 0.105) record(n.headGrade, n.headError, true);
    else {
      clean = false;
      combo = 0;
      record('edge', n.headError);
    }
  }
  function endDistrict() {
    const d = current();
    pads.forEach((p) => (p.disabled = true));
    down.clear();
    pointers.clear();
    guide.hidden = true;
    strip.replaceChildren();
    const passed = hits >= Math.ceil(notes.length * 0.5);
    if (!passed) {
      state = 'retry';
      penalties += 120;
      stageScore = 0;
      combo = 0;
      resume.hidden = false;
      resume.textContent = '이 구역 다시 연주';
      feedback.textContent = hits + '/' + notes.length + '음 적중 · 절반 이상 맞히면 등불이 켜져요.';
      syncHud();
      return;
    }
    const bonus = clean ? 240 : hits === notes.length ? 110 : 35;
    bank += stageScore + bonus;
    stageScore = 0;
    syncHud();
    lamps[stage].dataset.light = 'lit';
    progress('밝힌 구역', stage + 1, districts.length);
    announce(d.line, Infinity);
    reading.href = d.url;
    reading.textContent = d.passage + ' · 말씀 읽기';
    reading.hidden = false;
    feedback.textContent =
      d.name + ' 점등 · ' + hits + '/' + notes.length + '음 · 구역 보너스 +' + bonus + '점';
    state = stage === districts.length - 1 ? 'complete' : 'between';
    resume.hidden = false;
    resume.textContent = state === 'complete' ? '연주 기록 확인' : '다음 구역 연주';
    resume.focus({ preventScroll: true });
  }
  function advance() {
    if (closed) return;
    if (state === 'complete') {
      state = 'result';
      const raw = points();
      const avg = hitCount ? Math.round((absError * 1000) / hitCount) : 0;
      const recap = makeRecap(element, '연주 기록과 함께 읽을 말씀', [
        {
          name: '44음의 등불길',
          line:
            '정확 ' +
            gradeCount.perfect +
            ' · 좋아요 ' +
            gradeCount.good +
            ' · 아슬 ' +
            gradeCount.edge +
            ' · 놓침 ' +
            gradeCount.miss,
        },
        {
          name: '연주 기록',
          line:
            '최장 ' +
            bestCombo +
            '연속 · 긴 음 ' +
            holdsCleared +
            '개 · 평균 오차 ' +
            avg +
            'ms · 구역 재도전 ' +
            resumeCount +
            '회',
        },
        ...districts,
      ]);
      finish(
        arcadeMastery('lanterns', raw),
        rankSeal(raw) + ' · 예배당까지 빛을 이었어요',
        recap,
        active,
        { rawScore: raw },
      );
      return;
    }
    if (state === 'paused') {
      last = performance.now();
      state = 'playing';
      guide.hidden = false;
      resume.hidden = true;
      pads.forEach((p) => (p.disabled = false));
      feedback.textContent = '박자를 이어서 연주해요.';
      render(true);
      return;
    }
    if (state === 'between') stage++;
    else if (state === 'retry') resumeCount++;
    else return;
    begin();
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    down.clear();
    pointers.clear();
    pads.forEach((p) => (p.disabled = true));
    resume.hidden = false;
    resume.textContent = '이어서 연주';
    feedback.textContent = '연주가 멈췄어요. 준비되면 이어서 연주하세요.';
    guide.hidden = true;
  }
  function update() {
    if (state !== 'playing' || closed || document.hidden) return;
    const now = performance.now(),
      dt = Math.max(0, (now - last) / 1000);
    last = now;
    if (dt > 0.75) {
      pause();
      return;
    }
    elapsed += dt;
    active += dt;
    const beat = Math.floor((elapsed * current().bpm) / 60 + 0.00001);
    if (beat !== lastBeat) {
      lastBeat = beat;
      if (soundtrack) play([beat < 0 ? 247 : 164.81], 0.016);
    }
    while (state === 'playing' && notes[cursor]) {
      const n = notes[cursor];
      if (n.holding && elapsed >= n.time + n.hold) {
        const held = down.has(n.lane);
        record(held ? n.headGrade : 'edge', n.headError, held);
      } else if (!n.holding && elapsed > n.time + windows.edge) record('miss', 0);
      else break;
    }
    render();
  }
  function keyDown(e) {
    const i = keyLanes.get(e.code);
    if (i === undefined || state !== 'playing' || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!e.repeat) press(i);
  }
  function keyUp(e) {
    const i = keyLanes.get(e.code);
    if (i !== undefined && state === 'playing') {
      e.preventDefault();
      release(i);
    }
  }
  const hidden = () => {
    if (document.hidden) pause();
  };
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', pause);
  document.addEventListener?.('visibilitychange', hidden);
  onCleanup?.(() => {
    closed = true;
    window.removeEventListener('keydown', keyDown);
    window.removeEventListener('keyup', keyUp);
    window.removeEventListener('blur', pause);
    document.removeEventListener?.('visibilitychange', hidden);
  });
  progress('밝힌 구역', 0, districts.length);
  begin();
  return Object.assign(update, { rankSeconds: () => active });
}
export const festivalStations = { pairs: storyPairs, lanterns: lanternTrail };
