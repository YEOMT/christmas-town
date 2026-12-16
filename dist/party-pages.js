import { cueSVG } from './party-demo.js';
import { READINGS, ERAS } from './journey-readings.js';
import { GAMES4, standings4, pendingAction } from './party-core.js';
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
  const { draft, solo, control, stored } = ctx;
  const bank = draft.bank;
  return `<header>${cap('compass', '약속의 여정')}${btn('dismiss', icon('door-open') + '마을로')}</header>
 <main class="jy-setup">
 <section class="jy-itinerary">
 ${cap('sparkles', solo ? '혼자 연습' : '함께 떠나는 성탄 여행')}
 <h1>약속의 여정</h1>
 <div class="jy-chain">말씀 ${icon('chevron-right')} 퀴즈 ${icon('chevron-right')} 여행판 ${icon('chevron-right')} 경기</div>
 <div class="jy-postcards">${GAMES4.map((g, i) => `<div><b>${i + 1}</b>${cueSVG(g.id)}<span>${g.name}</span></div>`).join('')}</div>
 </section>
 <section class="jy-settings"><h2>${icon('sparkles')} 퀴즈 선택</h2>
 <div class="jy-row">${[2, 3].map((n) => btn('sample' + n, `${6 * n}문제`, draft.sample && bank.length === 6 * n ? 'chosen' : '')).join('')}</div>
 <div class="jy-row"><label class="jy-input">${icon('upload')}문제 불러오기<input type="file" accept=".csv,.json" id="jy-upload"></label>${btn('template', 'CSV 양식')}</div>
 <details><summary>${draft.sample ? '기본' : '가져온'} ${bank.length}문제 · 정답 확인</summary><ol>${bank.map((q) => `<li>${safe(q.prompt)}<strong>${safe(q.choices[q.answer])}</strong></li>`).join('')}</ol></details>
 <label class="jy-select">한 문제당 시간<select id="jy-duration">${[15, 25, 40].map((v) => `<option ${draft.quizSeconds === v ? 'selected' : ''} value="${v}">${v}초</option>`).join('')}</select></label>
 ${ctx.authLimited ? '<p class="jy-warn">새로고침하면 연결이 끊겨요. 일반 브라우저로 열어 주세요.</p>' : ''}
 ${stored?.finalResults ? btn('last', '지난 시상 결과', 'full') : ''}
 </section>
 </main><footer>${!solo ? '<span>입장한 친구들과 팀을 나눠요</span>' : ''}${control ? btn('begin', icon(solo ? 'play' : 'door-open') + (solo ? '혼자 시작' : '여정관 열기'), 'primary') : btn('claim', '이 창에서 진행', 'primary')}</footer>`;
}
function lobby(s, ctx) {
  const { players, draft, id } = ctx;
  if (!ctx.host) {
    const me = players.find((v) => v.id === id);
    return `<section class="jy-wait">${me ? portrait(me) : icon('compass')}<h1>${safe(me?.name)}님, 반가워요!</h1><p>모두 모이면 팀을 알려 드릴게요.</p><div class="jy-chain">말씀 ${icon('chevron-right')} 퀴즈 ${icon('chevron-right')} 여행판 ${icon('chevron-right')} 경기</div></section>`;
  }
  return `<section class="jy-lobby"><aside><div class="jy-code" aria-label="마을 입장 QR"></div><b>${safe(ctx.room)}</b><p>마을에서 ‘약속의 여정 입장’을 눌러요.</p></aside><div class="jy-admit">
 <div class="jy-roster-title"><h1>여정관 <strong>${players.length}명</strong></h1>${ctx.control ? btn('rename', icon('pencil') + '팀 이름') : ''}${btn('shuffle', icon('shuffle') + '팀 섞기', '', players.length < 2)}</div>
 <div class="jy-seats">${s.teams
   .map(
     (t) =>
       `<div style="--team:${t.color}">${mark(t)}${players
         .filter((p) => draft.teams[p.id] === t.id)
         .map(
           (p) =>
             `<label>${portrait(p)}<b>${safe(p.name)}</b>${icon('chevron-down')}<select aria-label="${safe(p.name)} 팀" data-player="${safe(p.id)}">${s.teams.map((other) => `<option value="${other.id}" ${other === t ? 'selected' : ''}>${safe(other.name)}</option>`).join('')}</select></label>`,
         )
         .join('')}</div>`,
   )
   .join('')}</div></div></section>`;
}
function reading(s) {
  const v = READINGS[s.verseId];
  return (
    '<section class="jy-reading">' +
    cap(
      'book-open',
      s.round && s.phase !== 'epilogue'
        ? '말씀 ' + s.round + ' / 6'
        : s.phase === 'prologue'
          ? '프롤로그'
          : '에필로그',
    ) +
    '<h1>' +
    safe(v.title) +
    '</h1><blockquote>' +
    v.verses.map((line) => '<p>' + safe(line) + '</p>').join('') +
    '</blockquote><cite>' +
    v.reference +
    ' · ' +
    v.translation +
    '</cite></section>'
  );
}
const signed = (n) => (n > 0 ? '+' : '') + n;
function announcement(s, t, p) {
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
  return safe([...mine, ...fromOthers].join(' · ') || signed(p.reward || 0)) + ' ★';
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
          { rolls: '주사위 대기', boxes: '선물 선택 중' }[type] || announcement(s, t, p);
        const online = ctx.players.filter((v) => s.roster[v.id] === t.id && v.id !== p.rep);
        const name = s.participants[p.rep].name;
        let controls = '';
        if (type && mine && !moving) {
          if (type === 'rolls') controls = btn('roll', icon('dices') + '주사위 굴리기', 'primary');

          if (type === 'boxes')
            controls = [0, 1, 2]
              .map((i) => btn('box-' + i, icon('gift') + (i + 1) + '번', 'primary'))
              .join('');
        }
        if (control && type && !mine) {
          controls =
            btn('proxy-' + t.id, '대신 선택', 'proxy') +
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
          (mine ? ' · 나' : '') +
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
        early: '너무 빨랐어요',
        miss: '시간 초과',
        technical: '측정 중단',
        left: '직접 종료',
      }[r.status] ||
      (r.gameId === 'reaction'
        ? r.rawScore + 'ms'
        : r.gameId === 'starlight'
          ? r.rawScore / 10 + 'm'
          : r.rawScore + '점');
function resultPage(s, ctx) {
  const r = s.ledger.at(-1);
  const all = standings4(s);

  const individual = r.individual[ctx.id];
  return (
    '<section class="jy-card">' +
    cap('award', '여정 ' + s.round + ' / 6') +
    '<h1>' +
    (r.void ? '이번 라운드는 무효예요' : s.config.games[s.round - 1].name + ' 결과') +
    '</h1>' +
    (s.review
      ? '<p class="jy-review">측정 중단 · ' +
        safe(
          Object.keys(r.individual)
            .filter((u) => r.individual[u].result.status === 'technical')
            .map((u) => s.participants[u].name)
            .join(', '),
        ) +
        ' · 진행자 확인 중</p>'
      : '') +
    (individual && !r.void
      ? '<p>나의 기록 · ' +
        record(individual.result) +
        '　퀴즈 ' +
        pts(individual.quiz) +
        '점 · 게임 ' +
        (s.review && individual.result.status === 'technical'
          ? '확인 중'
          : pts(individual.game) + '점') +
        '</p>'
      : '') +
    '<div class="jy-table"><div><b>팀</b><b>퀴즈</b><b>보드</b><b>게임</b><b>누적</b></div>' +
    all.teams
      .map((t) => {
        const people = Object.entries(r.individual).filter(([id]) => r.roster[id] === t.id);
        const mean = (k) =>
          r.void ? 0 : people.reduce((v, [, a]) => v + a[k], 0) / (people.length || 1);
        return (
          '<div>' +
          mark(t) +
          '<b>' +
          pts(r.void ? 0 : Math.round(mean('quiz'))) +
          '</b><b>' +
          signed(r.void ? 0 : r.paths[t.id]?.reward || 0) +
          '</b><b>' +
          (s.review ? '대기' : pts(r.void ? 0 : Math.round(mean('game')))) +
          '</b><strong>' +
          pts(t.points) +
          ' ★</strong></div>'
        );
      })
      .join('') +
    '</div><details><summary>모두의 기록 확인</summary>' +
    Object.entries(r.individual)
      .map(
        ([id, v]) =>
          '<p>' +
          safe(s.participants[id].name) +
          ' · ' +
          record(v.result) +
          ' ' +
          safe(v.result.detail || '') +
          '</p>',
      )
      .join('') +
    '</details></section>'
  );
}
function scoreRail(s, ctx, kind, item) {
  const ids = Object.keys(s.roster);
  const response = ctx.inputs[kind] || {};
  const collected = ids.filter((uid) => response[uid]).length;
  const text = kind === 'answers' ? '응답' : kind === 'ready' ? '준비됨' : '제출';
  return `<aside class="jy-rail"><div class="jy-rail-head">${icon(item ? 'star' : 'users')} ${item ? '우리 팀이 얻은 별' : `${collected} / ${ids.length}명 ${text}`}</div>
 <div class="jy-meters">${s.teams
   .map((t) => {
     const members = ids.filter((uid) => s.roster[uid] === t.id);
     if (!members.length) return '';
     const n = members.filter((uid) =>
       item ? item.answers[uid] === item.correct : response[uid],
     ).length;
     const percent = n / members.length;
     return `<div class="jy-meter" style="--team:${t.color};--share:${100 * percent}%">${mark(t)}<b>${item ? '+' + pts((percent * 40) / s.config.per) + ' ★' : n + ' / ' + members.length}</b><i></i></div>`;
   })
   .join('')}</div></aside>`;
}
function clockDial() {
  return `<div class="jy-clock"><b data-clock></b></div>`;
}
function quizPage(s, ctx) {
  const reveal = s.phase === 'reveal',
    q = s.question,
    item = s.quiz[s.index];
  const chosen = reveal ? item.answers[ctx.id] : ctx.inputs.answers?.[ctx.id]?.answer;
  const player = !!s.roster[ctx.id],
    enabled = player && !reveal && chosen == null && !s.paused;
  const correct = chosen === item?.correct;
  const big = ctx.host && !ctx.solo;
  const long = q.prompt.length > 54 || q.choices.some((c) => c.length > 18);
  const choices = q.choices
    .map((v, i) => {
      const right = reveal && i === item.correct;
      const n = reveal && big ? Object.values(item.answers).filter((v) => v === i).length : null;
      const symbol = ['triangle', 'diamond', 'circle', 'square'][i];
      const inner = `<b>${icon(symbol)}${'ABCD'[i]}</b><span>${safe(v)}</span>${right ? icon('check-circle') : i === chosen ? icon(reveal ? 'x' : 'check') : ''}${n != null ? `<small>${n}명</small>` : ''}`;
      const classes = `jy-answer a${i} ${right ? 'good' : chosen === i ? 'picked' : ''} ${chosen != null && chosen !== i && !right ? 'dim' : ''}`;
      return big
        ? `<div class="${classes}">${inner}</div>`
        : btn('answer-' + i, inner, classes, !enabled);
    })
    .join('');
  const feedback = reveal
    ? player
      ? chosen == null
        ? '시간이 다 됐어요'
        : correct
          ? '맞혔어요!'
          : '다음 문제에 다시 도전해요'
      : '정답'
    : player && chosen != null
      ? '내 답을 보냈어요'
      : '';
  return `<section class="jy-match ${big ? 'with-rail' : ''}"><div class="jy-question ${long ? 'long' : ''}">
 <div class="jy-context">${cap('help-circle', `문제 ${s.index + 1} / ${s.config.per}`)}${reveal ? `<strong>${feedback}</strong>` : clockDial()}</div>
 <h1>${safe(q.prompt)}</h1>
 <div class="jy-choices ${long ? 'long' : ''} n${q.choices.length} ${reveal ? 'revealed' : ''}">${choices}</div>
 ${reveal ? `<div class="jy-response">${icon('check-circle')}<span>${safe(q.choices[item.correct])}</span></div>` : feedback ? `<div class="jy-response" role="status">${icon('check-circle')}${feedback}</div>` : ''}
 </div>${big ? scoreRail(s, ctx, 'answers', reveal ? item : null) : ctx.solo ? `<span class="jy-solo-result">${reveal ? (correct ? '+' + pts(40 / s.config.per) + ' ★' : '0 ★') : ''}</span>` : ''}</section>`;
}
function gamePage(s, ctx) {
  const g = s.config.games[s.round - 1],
    me = s.roster[ctx.id],
    ready = s.phase === 'ready';
  const received = ctx.inputs.results?.[ctx.id];
  const must = g.id === 'reaction' && !ctx.practiced;
  const confirmed = !!ctx.inputs.ready?.[ctx.id];
  const detail =
    s.gameId === 'reaction' && !s.readyIds?.includes(ctx.id)
      ? '이번 경기는 함께 응원해요'
      : received
        ? '접수 완료 · ' + record(received)
        : ctx.inputs.starts?.[ctx.id]
          ? '경기 중'
          : '곧 시작해요';
  const big = ctx.host && !ctx.solo;
  const demo = `<div class="jy-demo demo-${g.id}">${cueSVG(g.id)}${ready ? icon('pointer') : ''}</div>`;
  return `<section class="jy-match ${big ? 'with-rail' : ''}"><div class="jy-round">
 ${cap(g.icon, ready ? '경기 준비' : '본경기')}<h1>${g.name}</h1>
 ${ready ? `${demo}<h2>${g.tip}</h2>` : clockDial()}
 ${
   ready && me
     ? `<div class="jy-row">${
         confirmed
           ? `<strong>${icon('check-circle')} 준비 완료</strong>`
           : btn(
               'practice',
               icon('play') + (g.id === 'bowling' ? '한 번 굴려 보기' : '연습하기'),
               must ? 'primary' : '',
               g.id === 'reaction' && ctx.practiced,
             ) + btn('ready', '준비됐어요', 'primary', must)
       }</div>`
     : ''
 }
 ${ready && g.id === 'reaction' && !confirmed ? '<p>한 번 연습한 뒤 한 번만 도전해요.</p>' : ''}
 ${!ready && me ? `<p>${detail}</p><p id="jy-saving" role="status"></p>` : ''}</div>
 ${big ? scoreRail(s, ctx, ready ? 'ready' : 'results') : ''}</section>`;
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
  const teams = ctx.host && !ctx.solo ? s.teams : team ? [team] : s.teams;
  return (
    '<div class="jy-hud">' +
    teams
      .map((t) => {
        const playing = s.teams.filter((v) =>
          Object.values(s.participants).some((p) => p.team === v.id),
        );
        const rank = playing.includes(t) ? 1 + playing.filter((v) => v.score > t.score).length : 0;
        return (
          '<section style="--team:' +
          t.color +
          '"><b>' +
          safe(t.name) +
          '</b><strong>' +
          t.score +
          '점</strong><span>' +
          (rank ? rank + '위' : '–') +
          '</span><small>' +
          (t.shieldCharges ? icon('shield') : '') +
          t.position +
          '/20 · ' +
          t.laps +
          '회</small></section>'
        );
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
  const title =
    step < 0
      ? '약속의 여정'
      : s.round +
        ' / 6 · ' +
        ERAS[s.round] +
        (s.phase === 'board' ? ' · ' + s.boardTurnIndex + '/2' : '');
  if (s.phase !== 'lobby' && s.config.edition === 402)
    return (
      '<div class="jy-headline">' +
      cap('compass', title) +
      '<b>' +
      ({
        board: '여행판',
        quiz: '퀴즈',
        ready: '경기 준비',
        game: '본경기',
        awards: '시상식',
        result: '결과',
        reveal: '정답',
        verse: '말씀',
      }[s.phase] || '') +
      '</b></div>' +
      scoreHUD(s, ctx, t)
    );
  return `${cap('compass', title)}${step < 0 ? '' : `<nav class="jy-stops" aria-label="지금 순서">${['말씀', '퀴즈', '여행판', '경기', '결과'].map((label, i) => `<span class="${i === step ? 'here' : i < step ? 'passed' : ''}">${icon(i < step ? 'check' : ['book-open', 'help-circle', 'dices', 'gamepad-2', 'trophy'][i])}${label}</span>`).join('')}</nav>`}
 ${t ? mark(t) : ctx.host ? cap('crown', '진행자') : s.phase === 'lobby' ? cap('users', '입장 완료') : cap('clock', '다음 라운드부터 참여')}`;
}
export function footer(s, ctx) {
  if (s.phase === 'closed') return btn('dismiss', '마을로', 'primary');
  if (ctx.host && !ctx.control) return btn('claim', '이 창에서 진행하기');
  const total = Object.keys(s.roster).length;
  if (!ctx.control) {
    const path = s.paths[s.roster[ctx.id]];
    const mine = path?.rep === ctx.id;
    const next = path && pendingAction(path);
    const msg = {
      lobby: '진행자가 시작하면 출발해요',
      prologue: '다 함께 읽어요',
      verse: '다 함께 읽어요',
      epilogue: '다 함께 읽어요',
      quiz: !s.roster[ctx.id]
        ? '함께 풀어 봐요'
        : ctx.inputs.answers?.[ctx.id]
          ? '정답 공개를 기다려요'
          : '정답을 하나 골라요',
      reveal: s.index + 1 < s.config.per ? '다음은 퀴즈예요' : '다음은 여행판이에요',
      board: !path
        ? '대표를 응원해요'
        : !next
          ? '우리 팀 도착!'
          : !mine
            ? safe(s.participants[path.rep].name) + '님을 응원해요'
            : {
                rolls: '우리 팀 대표예요',
                boxes: '선물을 하나 골라요',
              }[next],
      ready: ctx.inputs.ready?.[ctx.id]
        ? '함께 출발할 때까지 기다려요'
        : '휴대폰에서 연습해 보세요',
      result: s.review
        ? '진행자가 기록을 확인하고 있어요.'
        : s.round === 6
          ? '마지막 말씀을 함께 읽어요'
          : '곧 다음 시대로 떠나요',
    }[s.phase];
    return s.paused ? '<span>잠시 쉬어 가요</span>' : msg ? `<span>${msg}</span>` : '';
  }
  const blocked =
    !!s.review ||
    (s.phase === 'board' && Object.values(s.paths).some((p) => pendingAction(p))) ||
    (s.phase === 'game' && Object.keys(ctx.inputs.results || {}).length < total) ||
    (s.phase === 'lobby' && !ctx.players.length) ||
    (s.phase === 'ready' && !Object.keys(ctx.inputs.ready || {}).length) ||
    (s.phase === 'quiz' && Object.keys(ctx.inputs.answers || {}).length < total);
  const label = {
    lobby: '함께 출발',
    prologue: '첫 말씀',
    verse: s.verseId === 5 ? '탄생 말씀' : '퀴즈 시작',
    quiz: '정답 공개',
    reveal: s.index + 1 < s.config.per ? '다음 문제' : '여행판 열기',
    board: s.boardTurnIndex === 1 ? '두 번째 주사위' : '경기 준비',
    ready: '본경기 시작',
    game: '기록 확정',
    result: s.round === 6 ? '에필로그' : '다음 시대로',
    epilogue: '시상식 열기',
    awards: '함께 마을로',
  }[s.phase];
  return (
    (s.phase !== 'awards' ? btn('manage', icon('settings') + '진행 관리') : '') +
    (s.paused
      ? btn('resume', '진행 재개', 'primary')
      : btn('next', label + icon('arrow-right'), 'primary', blocked))
  );
}
