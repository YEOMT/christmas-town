import { cueSVG } from './party-demo.js';
import { currentScene, ERAS, isFollowUp, afterAnswer } from './journey-readings.js';
import {
  activeGame,
  normalizeGame,
  gameProgress,
  GAMES4,
  standings4,
  pendingAction,
} from './party-core.js';
import { tileName } from './journey-tiles.js';
export const safe = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pts = (v) => Number(v.toFixed(1)).toLocaleString('ko-KR');
export const icon = (id) => '<i data-lucide="' + id + '" aria-hidden="true"></i>';
export const btn = (action, label, cls = '', off = false) =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  safe(action) +
  '" ' +
  (off ? 'disabled' : '') +
  '>' +
  label +
  '</button>';
const cap = (iconName, text) => '<span class="jy-cap">' + icon(iconName) + text + '</span>';
const mark = (t) => '<b class="jy-team" style="--team:' + t.color + '">' + safe(t.name) + '</b>';
function portrait(p) {
  return `<canvas class="jy-face" width="112" height="112" aria-hidden="true" data-face="${safe(p.id)}"></canvas>`;
}
export function setupPage(ctx) {
  const { draft, control, stored } = ctx;
  const bank = draft.bank;
  return `<header>${cap('compass', '언약의 여정')}${btn('dismiss', icon('door-open') + '마을로')}</header>
 <main class="jy-setup">
 <section class="jy-itinerary">
 ${cap('sparkles', '함께 떠나는 성탄 여행')}
 <h1>언약의 여정</h1>
 <div class="jy-chain">말씀 ${icon('chevron-right')} 퀴즈 ${icon('chevron-right')} 여행판 ${icon('chevron-right')} 경기</div>
 <div class="jy-postcards">${GAMES4.map((g, i) => `<div><b>${i === 5 ? '★' : i + 1}</b>${cueSVG(g.id)}<span>${i === 5 ? '보너스 · ' : ''}${g.name}</span></div>`).join('')}</div>
 </section>
 <section class="jy-settings"><h2>${icon('sparkles')} 퀴즈 선택</h2>
 <div class="jy-row">${btn('sample', '기본 20문제', draft.sample ? 'chosen' : '')}${btn('template-json', 'JSON 양식')}</div>
 <div class="jy-row"><label class="jy-input">${icon('upload')}문제 불러오기<input type="file" accept=".csv,.json" id="jy-upload"></label>${btn('template', 'CSV 양식')}</div>
 <details><summary>${draft.sample ? '기본' : '가져온'} ${bank.length}문제 · 정답 확인</summary><ol>${bank.map((q) => `<li>${safe(q.prompt)}<strong>${safe(q.choices[q.answer])}</strong></li>`).join('')}</ol></details>
 <label class="jy-select">한 문제당 시간<select id="jy-duration">${[15, 25, 40].map((v) => `<option ${draft.quizSeconds === v ? 'selected' : ''} value="${v}">${v}초</option>`).join('')}</select></label>
 ${ctx.authLimited ? '<p class="jy-warn">새로고침하면 연결이 끊겨요. 일반 브라우저로 열어 주세요.</p>' : ''}
 ${stored?.finalResults ? btn('last', '지난 시상 결과', 'full') : ''}
 </section>
 </main><footer><span>입장한 친구들과 팀을 나눠요</span>${control ? btn('begin', icon('door-open') + '여정관 열기', 'primary') : btn('claim', '진행 권한 가져오기', 'primary')}</footer>`;
}
function lobby(s, ctx) {
  const { players, draft, id } = ctx;
  if (!ctx.host) {
    const me = players.find((v) => v.id === id);
    return `<section class="jy-wait">${me ? portrait(me) : icon('compass')}<h1>${safe(me?.name)}님, 반가워요!</h1><p>모두 모이면 팀을 알려 드릴게요.</p><div class="jy-chain">말씀 ${icon('chevron-right')} 퀴즈 ${icon('chevron-right')} 여행판 ${icon('chevron-right')} 경기</div></section>`;
  }
  const all = ctx.attendance || players.map((p) => ({ ...p, count: 1, entered: true }));
  const seated = all.filter((p) => p.entered);
  const waiting = all.filter((p) => !p.entered && p.count);
  const offline = all.filter((p) => !p.count);
  const status = (list) => list.map((p) => safe(p.name)).join(' · ');
  return `<section class="jy-lobby"><aside><div class="jy-code" aria-label="마을 입장 QR"></div><b>${safe(ctx.room)}</b><p>마을에 입장한 뒤 ‘여정 참여하기’를 눌러 주세요.</p></aside><div class="jy-admit">
 <div class="jy-roster-title"><h1>여정관 <strong>${players.length}명</strong></h1>${ctx.control ? btn('rename', icon('pencil') + '팀 이름') : ''}${btn('shuffle', icon('shuffle') + '팀 섞기', '', !ctx.control || seated.length < 2)}</div>
 <div class="jy-attendance">입장 완료 ${players.length}명 · <span class="${waiting.length ? 'jy-waiting' : ''}">입장 대기 ${waiting.length}명 ${status(waiting)}</span> · <span class="${offline.length ? 'jy-offline' : ''}">연결 끊김 ${offline.length}명 ${status(offline)}</span></div>
 <div class="jy-seats">${s.teams
   .map(
     (t) =>
       `<div style="--team:${t.color}">${mark(t)}<small>접속 ${seated.filter((p) => p.count && draft.teams[p.id] === t.id).length} / ${seated.filter((p) => draft.teams[p.id] === t.id).length}명</small>${seated
         .filter((p) => draft.teams[p.id] === t.id)
         .map(
           (p) =>
             `<label>${p.count ? portrait(p) : icon('clock')}<b>${safe(p.name)}${!p.count ? '<small>연결 끊김</small>' : p.count > 1 ? '<small>중복 접속</small>' : ''}</b>${icon('chevron-down')}<select ${ctx.control ? '' : 'disabled'} aria-label="${safe(p.name)} 팀" data-player="${safe(p.id)}">${s.teams.map((other) => `<option value="${other.id}" ${other === t ? 'selected' : ''}>${safe(other.name)}</option>`).join('')}</select></label>`,
         )
         .join('')}</div>`,
   )
   .join('')}</div></div></section>`;
}
function image(art, alt) {
  const path = 'art/cj-' + art + '.webp';
  return (
    '<img class="cj-art" alt="' +
    safe(alt) +
    '" src="' +
    safe(globalThis.townAssets?.[path] || path) +
    '">'
  );
}
const credit = '<small class="cj-credit">성경전서 개역개정판 · 대한성서공회</small>';
function reading(s) {
  const v = currentScene(s);
  if (!v.verses) {
    return (
      '<section class="cj-page cj-close ' +
      s.closingStep +
      '">' +
      (v.art ? image(v.art, '') : '') +
      '<article><h1>' +
      safe(v.title) +
      '</h1><div class="cj-text">' +
      safe(v.text) +
      '</div></article></section>'
    );
  }
  const ending = s.phase === 'epilogue';
  return (
    '<section class="cj-page cj-reading ' +
    (ending ? 'cj-final' : '') +
    '">' +
    image(v.art, v.reference) +
    '<article><cite>' +
    safe(v.reference) +
    '</cite><blockquote>' +
    v.verses.map((line) => '<p>' + safe(line) + '</p>').join('') +
    '</blockquote>' +
    (ending ? '' : credit) +
    '</article></section>'
  );
}
function revealPage(s, ctx, item) {
  const card = item.explanation || {},
    choice = s.question.choices[item.correct],
    mine = ctx.ownChoice;
  const teams = s.teams
    .map((t) => {
      const members = Object.keys(s.roster).filter((id) => s.roster[id] === t.id);
      if (!members.length) return '';
      const count = item.byTeam[t.id] || 0;
      const delta =
        s.scoreEvents.find((e) => e.eventId === s.roundId + '-q' + s.index + t.id)?.deltaByTeam[
          t.id
        ] ?? 0;
      return (
        '<div>' +
        mark(t) +
        '<span>' +
        count +
        ' / ' +
        members.length +
        '명 정답</span><strong>+' +
        delta +
        ' ★</strong></div>'
      );
    })
    .join('');
  const heading =
    '<div class="cj-answer">' +
    icon('check-circle') +
    ' ' +
    'ABCD'[item.correct] +
    ' · ' +
    safe(choice) +
    '</div>';
  const comment =
    ctx.host && !ctx.solo
      ? ''
      : s.roster[ctx.id]
        ? '<b>' +
          (mine === item.correct
            ? '맞혔어요! +' +
              (10 + (item.speed?.[ctx.id] || 0)) +
              ' ★' +
              (item.speed?.[ctx.id] ? ' · 속도 +' + item.speed[ctx.id] + ' 포함' : '')
            : mine == null
              ? '정답을 확인해 보세요'
              : '내가 고른 답 · ' + 'ABCD'[mine]) +
          '</b>'
        : '';
  return (
    '<section class="cj-reveal">' +
    heading +
    comment +
    (s.chapter === 4 && card.verse
      ? '<div class="cj-page">' +
        image(card.art, card.reference) +
        '<article><cite>' +
        safe(card.reference) +
        '</cite><blockquote>' +
        safe(card.verse) +
        '</blockquote>' +
        credit +
        '</article></div>'
      : '<h2 class="cj-prompt">' + safe(s.question.prompt) + '</h2>') +
    '<aside class="cj-scores">' +
    teams +
    '</aside></section>'
  );
}
const signed = (n) => (n > 0 ? '+' : '') + n;
function announcement(s, t, p) {
  if (p.kind === 'shortcut') return p.granted ? '다음 장 지름길 선택 가능' : '별빛 다리 도착';
  const latest = (s.scoreEvents || []).filter((e) => !e.void && e.boardTurnId === s.boardTurnId);
  const fromOthers = latest
    .filter((e) => e.actorTeam !== t.id && e.deltaByTeam[t.id])
    .map((e) => signed(e.deltaByTeam[t.id]));
  const mine = (p.effects || []).map((e) =>
    e.kind === 'guard'
      ? e.target === t.id
        ? '방어'
        : '상대 방어'
      : e.kind === 'steal' && e.target
        ? tileName[e.kind] +
          ' ' +
          signed(e.delta) +
          ' · ' +
          s.teams.find((v) => v.id === e.target).name +
          ' ' +
          signed(-e.delta)
        : tileName[e.kind] +
          (e.kind === 'express' ? ' +2칸' : e.kind === 'shield' ? '' : ' ' + signed(e.delta)),
  );
  return (
    (p.shortcutUsed ? '지름길 · ' : '') +
    safe([...mine, ...fromOthers].join(' · ') || signed(p.reward || 0)) +
    ' ★'
  );
}
function teamProgress(s, ctx) {
  if (ctx.host || !s.roster[ctx.id]) return '';
  const teams = s.teams.filter((t) => s.paths[t.id]);
  if (teams.length < 2) return '';
  return (
    '<div class="jy-progress-list">' +
    teams
      .map(
        (t) =>
          '<div style="--tint:' +
          t.color +
          ';--progress:' +
          5 * t.position +
          '%">' +
          mark(t) +
          '<span>' +
          t.position +
          '/20 · ' +
          t.laps +
          '회</span><strong>' +
          t.score +
          ' ★</strong></div>',
      )
      .join('') +
    '</div>'
  );
}
export function boardPanel(s, ctx) {
  const { id, inputs, control } = ctx;
  return (
    '<div class="jy-team-list">' +
    s.teams
      .filter((t) => s.paths[t.id] && (ctx.host || t.id === s.roster[id] || !s.roster[id]))
      .map((t) => {
        const p = s.paths[t.id],
          mine = p.rep === id,
          type = pendingAction(p),
          moving = inputs[type]?.[p.rep];
        const die = p.die ? '<b class="jy-num">' + icon('dices') + p.die + '</b>' : '';
        const message =
          { rolls: t.shortcutReady ? '8 → 14 · 길 선택' : '주사위 대기', boxes: '선물 선택 중' }[
            type
          ] || announcement(s, t, p);
        const online = ctx.players.filter((v) => s.roster[v.id] === t.id && v.id !== p.rep);
        const name = s.participants[p.rep].name;
        let controls = '';
        if (type && mine && !moving) {
          if (type === 'rolls')
            controls = t.shortcutReady
              ? btn('route-normal', '일반길로 가기') +
                btn('route-shortcut', '지름길로 가기', 'primary')
              : btn('roll', icon('dices') + '주사위 굴리기', 'primary');

          if (type === 'boxes')
            controls = [0, 1, 2]
              .map((i) => btn('box-' + i, icon('gift') + (i + 1) + '번', 'primary'))
              .join('');
        }
        if (control && type && !mine) {
          controls =
            btn('proxy-' + t.id, type === 'boxes' ? '대신 뽑기' : '대신 굴리기', 'proxy', true) +
            (t.shortcutReady ? btn('proxy-' + t.id + '-shortcut', '지름길', 'proxy', true) : '') +
            (online.length
              ? '<select aria-label="대표 바꾸기" data-rep="' +
                t.id +
                '"><option value="">대표 교체</option>' +
                online
                  .map((v) => '<option value="' + safe(v.id) + '">' + safe(v.name) + '</option>')
                  .join('') +
                '</select>'
              : '');
        }
        return (
          '<div class="jy-teamline ' +
          (mine ? 'mine' : '') +
          '"><div>' +
          mark(t) +
          die +
          '<span>' +
          safe(name) +
          (mine
            ? ' · 나'
            : ctx.control && !ctx.players.some((v) => v.id === p.rep)
              ? ' · 연결 끊김'
              : '') +
          '</span><strong>' +
          (moving ? '접수 중' : message) +
          '</strong></div>' +
          (controls ? '<aside>' + controls + '</aside>' : '') +
          '</div>'
        );
      })
      .join('') +
    teamProgress(s, ctx) +
    '</div>'
  );
}
const record = (r) =>
  !r
    ? ''
    : {
        missing: '미제출',
        absent: '미참가',
        early: '너무 빨랐어요',
        miss: '시간 초과',
        technical: '측정 중단',
        left: '직접 종료',
      }[r.status] ||
      (r.gameId === 'reaction'
        ? r.rawScore +
          'ms' +
          (normalizeGame(
            GAMES4.find((g) => g.id === 'reaction'),
            r.rawScore,
          ) === 0
            ? ' · 0점'
            : '')
        : r.gameId === 'starlight'
          ? r.rawScore / 10 + 'm'
          : r.rawScore + '점');
function reviewMessage(s, row) {
  const lines = [];
  for (const [status, label] of [
    ['missing', '미제출'],
    ['technical', '측정 중단'],
  ]) {
    const ids = Object.keys(row.individual).filter(
      (u) => row.individual[u].result.status === status,
    );
    if (!ids.length) continue;
    const groups = s.teams
      .map((t) => {
        const n = ids.filter((id) => row.roster[id] === t.id).length;
        return n ? safe(t.name) + ' ' + n + '명' : '';
      })
      .filter(Boolean);
    lines.push('<strong>' + label + ' ' + ids.length + '명</strong> · ' + groups.join(' / '));
  }
  return '<div class="jy-review">' + lines.join('<br>') + '</div>';
}
export function gameRanks(row) {
  const rows = Object.entries(row.individual).map(([id, v]) => ({
    id,
    ...v,
    valid: !row.void && v.result.status === 'ok',
    raw: row.gameId === 'reaction' ? -v.result.rawScore : v.result.rawScore,
  }));
  rows.sort((a, b) => Number(b.valid) - Number(a.valid) || b.game - a.game || b.raw - a.raw);
  let last;
  return rows.map((v, i) => {
    const rank = !v.valid ? null : last?.game === v.game && last.raw === v.raw ? last.rank : i + 1;
    last = { ...v, rank };
    return last;
  });
}
function roundRanks(s, ctx, row) {
  if (row.void) return '';
  return (
    '<section class="jy-places"><h2>이번 경기 개인 순위</h2><ol tabindex="0">' +
    gameRanks(row)
      .map(({ id, result, rank, game }) => {
        const t = s.teams.find((t) => t.id === row.roster[id]);
        return `<li class="${id === ctx.id ? 'mine' : ''}" style="--team:${t.color}"><strong>${rank ? rank + '위' : '–'}</strong><b>${safe(s.participants[id].name)}</b><span>${record(result)}</span><em>${rank ? pts(game) + '점' : '–'}</em></li>`;
      })
      .join('') +
    '</ol></section>'
  );
}
function resultPage(s, ctx) {
  const r = s.ledger.at(-1);
  const all = standings4(s);

  const individual = r.individual[ctx.id];
  return (
    '<section class="jy-card">' +
    cap('award', r.kind === 'bonus' ? '보너스 · 최대 20점' : s.round + '장 / 5') +
    '<h1>' +
    (r.void ? '이번 기록은 무효예요' : activeGame(s).name + ' 결과') +
    '</h1>' +
    (s.review ? reviewMessage(s, r) : '') +
    (individual && !r.void
      ? '<p>나의 기록 · ' +
        record(individual.result) +
        (r.kind === 'bonus' ? '　보너스 ' : '　퀴즈 ' + pts(individual.quiz) + '점 · 게임 ') +
        (s.review && ['missing', 'technical'].includes(individual.result.status)
          ? '확인 중'
          : pts(individual.game) + '점') +
        '</p>'
      : '') +
    '<div class="jy-report">' +
    (r.kind === 'bonus'
      ? '<div class="jy-table cj-bonus"><div><b>팀</b><b>보너스</b><b>누적</b></div>'
      : '<div class="jy-table"><div><b>팀</b><b>퀴즈</b><b>보드</b><b>게임</b><b>누적</b></div>') +
    all.teams
      .map((t) => {
        const people = Object.entries(r.individual).filter(([id]) => r.roster[id] === t.id);
        const mean = (k) =>
          r.void ? 0 : people.reduce((v, [, a]) => v + a[k], 0) / (people.length || 1);
        return { t, quiz: Math.round(mean('quiz')), game: Math.round(mean('game')) };
      })
      .sort((a, b) => b.game - a.game || b.t.points - a.t.points)
      .map(({ t, quiz, game }) => {
        return (
          '<div>' +
          mark(t) +
          (r.kind === 'bonus'
            ? ''
            : '<b>' +
              pts(quiz) +
              '</b><b>' +
              signed(r.void ? 0 : r.paths[t.id]?.reward || 0) +
              '</b>') +
          '<b class="jy-round-score">' +
          (s.review ? '대기' : pts(game)) +
          '</b><strong>' +
          pts(t.points) +
          ' ★</strong></div>'
        );
      })
      .join('') +
    '</div>' +
    roundRanks(s, ctx, r) +
    '</div></section>'
  );
}
function scoreRail(s, ctx, kind) {
  const game = kind === 'results' ? gameProgress(s, ctx.inputs) : null;
  const ids = game?.expected ?? Object.keys(s.roster);
  const response = ctx.inputs[kind] || {};
  const collected = game?.received.length ?? ids.filter((uid) => response[uid]).length;
  const text = game
    ? collected +
      '/' +
      ids.length +
      ' 기록 도착' +
      (game.absent.length ? ' · ' + game.absent.length + '명 미참가' : '')
    : collected + ' / ' + ids.length + '명 응답';
  return `<aside class="jy-rail"><div class="jy-rail-head">${icon('users')} ${text}</div>
 <div class="jy-meters">${s.teams
   .map((t) => {
     const members = ids.filter((uid) => s.roster[uid] === t.id);
     const roster = Object.keys(s.roster).filter((uid) => s.roster[uid] === t.id);
     if (!roster.length && kind === 'answers') return '';
     const n = members.filter((uid) => (game ? game.received.includes(uid) : response[uid])).length;
     const percent = members.length ? n / members.length : 0;
     const playing = game
       ? members.filter(
           (u) => ctx.inputs.starts?.[u]?.attemptId === s.attempts[u] && !game.received.includes(u),
         ).length
       : 0;
     const counts =
       kind === 'answers'
         ? ''
         : `<small>도전 중 <span data-playing="${playing}">0</span> · 접수 ${game ? n : 0}</small>`;
     const tally = !roster.length ? '—' : !members.length ? '미참가' : n + ' / ' + members.length;
     return `<div class="jy-meter" style="--team:${t.color};--share:${100 * percent}%">${mark(t)}<b>${tally}</b><i></i>${counts}</div>`;
   })
   .join('')}</div></aside>`;
}
function clockDial() {
  return `<div class="jy-clock"><b data-clock></b></div>`;
}
function spectator(s, id) {
  const when =
    s.retired?.[id] || s.transfers?.some((t) => t.from === id)
      ? '기기를 교체해 관람 중이에요'
      : s.spectators?.includes(id) || s.stageKind === 'bonus'
        ? '이번 여정은 관람만 할 수 있어요'
        : s.chapter === 5
          ? '보너스 경기부터 참여해요'
          : s.chapter + 1 + '장부터 참여해요';
  return '<p class="jy-spectate" role="status">' + icon('users') + when + '</p>';
}
function quizPage(s, ctx) {
  if (s.phase === 'reveal') return revealPage(s, ctx, s.quiz[s.index]);
  const q = s.question,
    chosen = ctx.inputs.answers?.[ctx.id]?.answer;
  const enabled = s.roster[ctx.id] && chosen == null && !s.paused,
    big = ctx.host && !ctx.solo;
  if (!big && !s.roster[ctx.id])
    return (
      '<section class="jy-question"><div class="jy-context">' +
      cap('help-circle', s.chapter + '장 · ' + (s.index + 1) + '/4') +
      clockDial() +
      '</div><h1>' +
      safe(q.prompt) +
      '</h1>' +
      spectator(s, ctx.id) +
      '</section>'
    );
  const long =
    q.prompt.length > 54 ||
    q.choices.some((c) => c.length > 18) ||
    q.choices.every((c) => c.length >= 7);
  const choices = q.choices
    .map((v, i) => {
      const inner =
        '<b>' +
        icon(['triangle', 'diamond', 'circle', 'square'][i]) +
        'ABCD'[i] +
        '</b><span>' +
        safe(v) +
        '</span>' +
        (chosen === i ? icon('check') : '');
      const cls = 'jy-answer a' + i + (chosen === i ? ' picked' : chosen != null ? ' dim' : '');
      return big
        ? '<div class="' + cls + '">' + inner + '</div>'
        : btn('answer-' + i, inner, cls, !enabled);
    })
    .join('');
  return (
    '<section class="jy-match ' +
    (big ? 'with-rail' : '') +
    '"><div class="jy-question ' +
    (long ? 'long' : '') +
    '"><div class="jy-context">' +
    cap('help-circle', s.chapter + '장 · ' + (s.index + 1) + '/4') +
    clockDial() +
    '</div><h1>' +
    safe(q.prompt) +
    '</h1><div class="jy-choices n4 ' +
    (long ? 'long' : '') +
    '">' +
    choices +
    '</div>' +
    (chosen != null
      ? '<div class="jy-response" role="status">' + icon('check-circle') + '답변 완료!</div>'
      : '') +
    '</div>' +
    (big ? scoreRail(s, ctx, 'answers') : '') +
    '</section>'
  );
}
function gamePage(s, ctx) {
  const g = activeGame(s),
    me = s.roster[ctx.id],
    ready = s.phase === 'ready';
  const received = ctx.inputs.results?.[ctx.id];
  const detail = received
    ? '<strong class="jy-final-record">' + safe(record(received)) + '</strong>기록 저장 완료'
    : ctx.inputs.starts?.[ctx.id]
      ? '경기 중'
      : '곧 시작해요';
  const big = ctx.host && !ctx.solo;
  const demo =
    ready && (big || me)
      ? `<div class="jy-demo demo-${g.id}">${cueSVG(g.id)}</div><h2>${g.tip}</h2>`
      : '';
  return `<section class="jy-match ${big && !ready ? 'with-rail' : ''}"><div class="jy-round">
 ${!ready && s.stageKind === 'bonus' ? cap(g.icon, '최대 20점') : ''}<h1>${g.name}</h1>
 ${ready ? demo : '<strong class="arcade-count" data-jy-count role="status" hidden></strong>' + clockDial()}
 ${!big && !me ? spectator(s, ctx.id) : ''}${!ready && me ? `<p>${detail}</p><p id="jy-saving" role="status"></p>` : ''}</div>
 ${big && !ready ? scoreRail(s, ctx, 'results') : ''}</section>`;
}
function podium(s, rows, ctx) {
  const ties = (r) => (rows.filter((t) => t.rank === r.rank).length > 1 ? '공동 ' : '');
  const spot = (r, i) =>
    '<article style="--tint:' +
    r.color +
    ';--rank:' +
    r.rank +
    ';--delay:' +
    (3 - r.rank) * 0.82 +
    's" class="medal m' +
    r.rank +
    '"><div class="figures">' +
    Object.entries(s.participants)
      .filter(([, v]) => v.team === r.id)
      .slice(0, 3)
      .map(([id]) => '<canvas width="160" height="180" data-victor="' + safe(id) + '"></canvas>')
      .join('') +
    '</div><div class="plinth"><b>' +
    ties(r) +
    r.rank +
    '위</b><strong>' +
    safe(r.name) +
    '</strong><span>' +
    pts(r.points) +
    ' ★</span></div></article>';
  const top = rows.filter((r) => r.rank <= 3);
  if (top.length > 1) [top[0], top[1]] = [top[1], top[0]];
  return (
    '<div class="jy-podium ' +
    (ctx.celebrate ? 'reveal' : '') +
    '" style="--teams:' +
    top.length +
    '">' +
    top.map(spot).join('') +
    '</div><div class="jy-honour">' +
    rows
      .filter((r) => r.rank > 3)
      .map((r) => mark(r) + ' · ' + r.rank + '위 · ' + r.points + ' ★')
      .join('') +
    btn('celebrate', ctx.celebrate ? '건너뛰기' : '시상 다시 보기') +
    '</div>'
  );
}
export function awards(s, ctx) {
  const data = s.finalResults;
  return (
    '<section class="jy-card jy-prizes">' +
    '<div class="jy-celebrate"><h1>' +
    icon('trophy') +
    '함께 걸어온 길</h1><div class="jy-row">' +
    btn('teams', '팀 시상', !ctx.personal ? 'chosen' : '') +
    btn('individual', '개인 기록', ctx.personal ? 'chosen' : '') +
    '</div>' +
    '</div>' +
    (!ctx.personal
      ? podium(s, data.teams, ctx)
      : '<div class="jy-winners">' +
        data.people
          .map(
            (row) =>
              '<div class="' +
              (row.rank === 1 ? 'leading' : '') +
              '" style="--team:' +
              s.teams.find((t) => t.id === (row.team || row.id)).color +
              '"><strong>' +
              row.rank +
              '위</strong><div>' +
              mark(s.teams.find((t) => t.id === (row.team || row.id))) +
              '<span>' +
              safe(row.names?.join(' · ') || row.name) +
              '</span></div><b>' +
              pts(row.points) +
              (s.ledger.at(-1)?.kind === 'bonus'
                ? ' <small>보너스 ' +
                  pts(s.ledger.at(-1).void ? 0 : s.ledger.at(-1).individual[row.id]?.game || 0) +
                  '</small>'
                : '') +
              ' ★</b></div>',
          )
          .join('') +
        '</div>') +
    (ctx.host
      ? '<div class="jy-row jy-files">' +
        btn('csv', 'CSV 저장') +
        btn('json', 'JSON 저장') +
        '</div>'
      : '') +
    '</section>'
  );
}
export function mainContent(s, ctx) {
  if (s.phase === 'lobby') return lobby(s, ctx);
  if (s.phase === 'board') return boardPanel(s, ctx);
  if (['quiz', 'reveal'].includes(s.phase)) return quizPage(s, ctx);
  if (['ready', 'game'].includes(s.phase)) return gamePage(s, ctx);
  if (s.phase === 'result') return resultPage(s, ctx);
  if (s.phase === 'awards' || s.phase === 'closed') return awards(s, ctx);
  return reading(s);
}
function scoreHUD(s, ctx, team) {
  const playing = new Set(Object.values(s.participants).map((p) => p.team));
  const teams = s.teams
    .slice()
    .sort((a, b) => Number(playing.has(b.id)) - Number(playing.has(a.id)) || b.score - a.score);
  return (
    '<div class="jy-hud" aria-label="팀 종합 순위">' +
    teams
      .map((t) => {
        const rank = playing.has(t.id)
          ? 1 + teams.filter((v) => playing.has(v.id) && v.score > t.score).length
          : 0;
        return `<section data-rank="${rank}" class="${t.id === team?.id ? 'mine' : ''}" style="--team:${t.color}">
    <span>${rank ? rank + '위' : '–'}</span><b>${safe(t.name)}</b><strong>${t.score}점</strong>
    <small>${t.shieldCharges ? icon('shield') : ''}${t.position}/20 · ${t.laps}회</small></section>`;
      })
      .join('') +
    '</div>'
  );
}
export function topbar(s, ctx) {
  const t = s.teams.find((t) => t.id === s.roster[ctx.id] || t.id === s.participants[ctx.id]?.team);
  const step = ['verse', 'quiz', 'board', 'ready', 'result'].indexOf(
    { reveal: 'quiz', game: 'ready' }[s.phase] || s.phase,
  );
  if (['prologue', 'verse', 'epilogue'].includes(s.phase)) return '';
  const title =
    s.stageKind === 'bonus' && ['ready', 'game', 'result'].includes(s.phase)
      ? '모두의 축제 · 보너스 경기'
      : step < 0
        ? '언약의 여정'
        : s.chapter +
          (s.phase === 'quiz' || s.phase === 'reveal' ? '장' : '장 · ' + ERAS[s.chapter]);
  if (s.phase !== 'lobby' && s.config.edition === 404)
    return (
      '<div class="jy-headline">' +
      cap('compass', title) +
      '<b>' +
      ({
        board: '여행판',
        quiz: '퀴즈',
        ready: '경기 준비',
        game: s.stageKind === 'bonus' ? '' : '미니게임',
        awards: '시상식',
        result: '결과',
        reveal: '정답',
        verse: '말씀',
      }[s.phase] || '') +
      '</b></div>' +
      scoreHUD(s, ctx, t)
    );
  return `${cap('compass', title)}${step < 0 ? '' : `<nav class="jy-stops" aria-label="지금 순서">${['말씀', '퀴즈', '여행판', '경기', '결과'].map((label, i) => `<span class="${i === step ? 'here' : i < step ? 'passed' : ''}">${icon(i < step ? 'check' : ['book-open', 'help-circle', 'dices', 'gamepad-2', 'trophy'][i])}${label}</span>`).join('')}</nav>`}
 ${t ? mark(t) : ctx.host ? cap('crown', '진행자') : s.phase === 'lobby' ? cap('users', '입장 완료') : cap('clock', '다음 경기부터 참여')}`;
}
export function footer(s, ctx) {
  if (s.phase === 'closed') return btn('dismiss', '마을로', 'primary');
  if (ctx.host && !ctx.control) return btn('claim', '진행 권한 가져오기');
  const total = Object.keys(s.roster).length;
  if (!ctx.control) {
    if (['prologue', 'verse', 'epilogue'].includes(s.phase)) return '';
    if (!s.roster[ctx.id] && ['quiz', 'ready', 'game'].includes(s.phase)) return '';
    const path = s.paths[s.roster[ctx.id]];
    const mine = path?.rep === ctx.id;
    const next = path && pendingAction(path);
    const msg = {
      lobby: '진행자가 시작하면 출발해요',

      quiz: ctx.inputs.answers?.[ctx.id] ? '' : '정답을 하나 골라요',
      reveal: afterAnswer(s)
        ? ''
        : s.index + 1 < s.config.per
          ? '다음은 퀴즈예요'
          : '다음은 여행판이에요',
      board: !path
        ? '대표를 응원해요'
        : !next
          ? '우리 팀 도착!'
          : !mine
            ? safe(s.participants[path.rep].name) +
              (next === 'boxes'
                ? '님이 선물을 골라요'
                : s.teams.find((t) => t.id === s.roster[ctx.id])?.shortcutReady
                  ? '님이 길을 골라요'
                  : '님이 주사위를 굴려요')
            : {
                rolls: s.teams.find((t) => t.id === s.roster[ctx.id])?.shortcutReady
                  ? '길을 선택해 주세요!'
                  : '주사위를 굴려 주세요!',
                boxes: '선물을 하나 골라 주세요!',
              }[next],
      result: s.review
        ? '진행자가 기록을 확인하고 있어요.'
        : s.stageKind === 'bonus'
          ? '곧 시상식이 열려요'
          : s.chapter === 5
            ? '보너스 경기가 남았어요'
            : '곧 다음 장으로 떠나요',
    }[s.phase];
    return s.paused ? '<span>잠시 쉬어 가요</span>' : msg ? `<span>${msg}</span>` : '';
  }
  const blocked =
    !!s.review ||
    (s.phase === 'board' && Object.values(s.paths).some((p) => pendingAction(p))) ||
    (s.phase === 'game' && gameProgress(s, ctx.inputs).missing.length > 0) ||
    (s.phase === 'lobby' && !ctx.players.length) ||
    (s.phase === 'quiz' && Object.keys(ctx.inputs.answers || {}).length < total);
  const label = {
    lobby: '함께 출발',
    prologue: '다음 장면',
    verse: isFollowUp(s) ? (s.index + 1 < s.config.per ? '다음 문제' : '여행판 열기') : '퀴즈 시작',
    quiz: '정답 공개',
    reveal: afterAnswer(s) ? '말씀 보기' : s.index + 1 < s.config.per ? '다음 문제' : '여행판 열기',
    board: '경기 준비',
    ready: '게임 시작',
    game:
      s.phase === 'game' && gameProgress(s, ctx.inputs).missing.length ? '기록 확인' : '기록 확정',
    result:
      s.stageKind === 'bonus'
        ? '시상식 열기'
        : s.chapter === 5
          ? '마지막 보너스 경기!'
          : '다음 장으로',
    epilogue: {
      verse: '영접기도문',
      prayer: '여정의 끝',
      farewell: '함께 마을로',
    }[s.closingStep],
    awards: '말씀으로 마무리',
  }[s.phase];
  return (
    (!['epilogue', 'awards'].includes(s.phase)
      ? btn('manage', icon('settings') + '진행 관리')
      : '') +
    (!s.paused &&
    ((s.phase === 'epilogue' && s.closingStep !== 'verse') ||
      (s.phase === 'verse' && s.sceneIndex > 0 && !isFollowUp(s)))
      ? btn('back', '이전')
      : '') +
    (s.review && !s.paused
      ? btn('rematch', '다시 경기하기') +
        btn(
          'approve',
          Object.values(s.ledger.at(-1).individual).some((v) => v.result.status === 'missing')
            ? '미제출 0점으로 확정'
            : '미완료 기록을 0점으로 처리',
          'primary',
        )
      : s.paused
        ? btn('resume', '진행 재개', 'primary')
        : btn('next', label + icon('arrow-right'), 'primary', blocked))
  );
}
