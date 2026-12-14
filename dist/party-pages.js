import { cueSVG } from './party-demo.js';
import { READINGS } from './journey-readings.js';
import {
  TEAM_NAMES,
  TEAM_COLORS,
  GAMES4,
  standings4,
  pendingAction,
  routeNodes,
} from './party-core.js';
import { rewardKind } from './journey-tiles.js';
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
const ribbon = (s) =>
  '<div class="jy-stops" aria-label="여행 순서">' +
  s.config.games
    .map(
      (g, i) =>
        '<span class="' +
        (i + 1 === s.round ? 'here' : i < s.round ? 'passed' : '') +
        '">' +
        icon(i < s.round - 1 ? 'check' : g.icon) +
        '</span>',
    )
    .join('') +
  '</div>';
const stats = (list, teams) =>
  '<div class="jy-stats">' +
  list
    .map(
      (row) =>
        '<div>' +
        mark(teams.find((t) => t.id === row.id)) +
        '<b>' +
        pts(row.points) +
        ' ★</b></div>',
    )
    .join('') +
  '</div>';
export function setupPage(ctx) {
  const { draft, solo, players, control, stored } = ctx;
  const bank = draft.bank;
  return (
    '<header>' +
    cap('compass', solo ? '혼자 리허설' : '진행자 준비실') +
    btn('dismiss', '마을로') +
    '</header><main class="jy-setup"><section><div class="jy-heading"><div><h1>약속의 여정</h1><p>말씀 아홉 장과 여섯 시대를 함께 여행해요.</p></div>' +
    icon('map') +
    '</div><div class="jy-roster-title"><h2>팀 편성 · ' +
    players.length +
    '명</h2>' +
    btn('shuffle', '고르게 나누기') +
    '</div><div class="jy-roster">' +
    players
      .map(
        (p) =>
          '<label><b>' +
          safe(p.name) +
          (p.id === ctx.id ? ' · 나' : '') +
          '</b><select aria-label="' +
          safe(p.name) +
          ' 팀" data-player="' +
          safe(p.id) +
          '">' +
          TEAM_NAMES.concat('진행만')
            .map(
              (t, i) =>
                '<option value="t' +
                i +
                '" ' +
                (draft.teams[p.id] === 't' + i ? 'selected' : '') +
                '>' +
                t +
                '</option>',
            )
            .join('') +
          '</select></label>',
      )
      .join('') +
    '</div><p>참가자는 라운드 시작 때 확정해요. 늦게 온 분은 다음 라운드부터 채점해요.</p></section>' +
    '<section><h2>퀴즈 준비</h2><div class="jy-row">' +
    btn('sample2', '연습 12문제', draft.sample && bank.length === 12 ? 'chosen' : '') +
    btn('sample3', '연습 18문제', draft.sample && bank.length === 18 ? 'chosen' : '') +
    '</div><div class="jy-row"><label class="jy-input">문제 불러오기<input type="file" accept=".csv,.json" id="jy-upload"></label>' +
    btn('template', 'CSV 양식') +
    '</div>' +
    '<p>UTF-8 CSV 또는 JSON · 최대 128KB</p><details><summary>' +
    (draft.sample ? '검사용' : '가져온') +
    ' ' +
    bank.length +
    '문제 미리 보기</summary><ol>' +
    bank
      .map(
        (q) => '<li>' + safe(q.prompt) + '<strong>' + safe(q.choices[q.answer]) + '</strong></li>',
      )
      .join('') +
    '</ol></details>' +
    '<label class="jy-row">한 문제당 시간<select id="jy-duration">' +
    [15, 25, 40]
      .map(
        (v) =>
          '<option ' +
          (draft.quizSeconds === v ? 'selected' : '') +
          ' value="' +
          v +
          '">' +
          v +
          '초</option>',
      )
      .join('') +
    '</select></label>' +
    (draft.sample
      ? '<p class="jy-warn">연습 문제는 모두에게 공개돼 있어요. 행사 문제는 진행자 파일로 불러오세요.</p>'
      : '<p>정답은 진행자만 볼 수 있어요.</p>') +
    (ctx.authLimited
      ? '<p class="jy-warn">이 창은 로그인 정보를 저장하지 못합니다. 일반 브라우저에서 다시 입장하세요.</p>'
      : '') +
    (control
      ? btn('begin', icon('play') + (solo ? '리허설 시작' : '함께 시작하기'), 'primary full')
      : btn('claim', '이 창에서 진행하기', 'primary full')) +
    (stored?.finalResults ? btn('last', '이전 시상 결과 보기', 'full') : '') +
    '</section></main>'
  );
}
function reading(s) {
  const v = READINGS[s.verseId];
  return (
    '<section class="jy-reading">' +
    cap(
      'book-open',
      s.round && s.phase !== 'epilogue'
        ? '여정 ' + s.round + ' / 6'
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
const rewards = { star: '별빛 10점', gift: '선물 6~18점', gold: '황금별 20점', bell: '종 12점' };
export function boardPanel(s, ctx, selection) {
  const { id, inputs, control } = ctx;
  return (
    '<div class="jy-team-list">' +
    s.teams
      .filter((t) => s.paths[t.id])
      .map((t) => {
        const p = s.paths[t.id],
          mine = p.rep === id,
          type = pendingAction(p),
          moving = inputs[type]?.[p.rep];
        const die = p.die ? '<b class="jy-num">' + icon('dices') + p.die + '</b>' : '';
        const message =
          { rolls: '주사위 대기', routes: '길 선택 중', boxes: '선물 선택 중' }[type] ||
          '+' + p.reward + ' ★';
        const online = ctx.players.filter((v) => s.roster[v.id] === t.id && v.id !== p.rep);
        const name = s.participants[p.rep].name;
        let controls = '';
        if (type && mine && !moving) {
          if (type === 'rolls') controls = btn('roll', icon('dices') + '주사위 굴리기', 'primary');
          if (type === 'routes')
            controls = routeNodes(p.die)
              .map((n, i) =>
                btn(
                  'path-' + n,
                  (i ? '오른길' : '왼길') + ' · ' + rewards[rewardKind(s.round, n)],
                  'primary',
                ),
              )
              .join('');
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
    '</div>'
  );
}
const record = (r) =>
  !r
    ? ''
    : { missing: '미제출', early: '너무 빨랐어요', miss: '시간 초과', technical: '기술 무효' }[
        r.status
      ] ||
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
    (individual && !r.void
      ? '<p>나의 기록 · ' +
        record(individual.result) +
        '　퀴즈 ' +
        pts(individual.quiz) +
        '점 · 게임 ' +
        pts(individual.game) +
        '점</p>'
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
          pts(mean('quiz')) +
          '</b><b>' +
          (r.void ? 0 : r.paths[t.id]?.reward || 0) +
          '</b><b>' +
          pts(mean('game')) +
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
function quizPage(s, ctx) {
  const show = s.phase === 'reveal';
  const q = s.question,
    item = s.quiz[s.index];
  const chosen = show ? item.answers[ctx.id] : ctx.inputs.answers?.[ctx.id]?.answer;
  const enabled = !!s.roster[ctx.id] && !show && chosen == null && !s.paused;
  return (
    '<section class="jy-card jy-quiz">' +
    cap('circle-help', '문제 ' + (s.index + 1) + ' / ' + s.config.per) +
    '<h1>' +
    safe(q.prompt) +
    '</h1><div class="jy-choices">' +
    q.choices
      .map((v, i) =>
        btn(
          'answer-' + i,
          '<b>' +
            String.fromCharCode(65 + i) +
            '</b><span>' +
            safe(v) +
            '</span>' +
            (i === item?.correct ? icon('check-circle') : chosen === i ? icon('check') : ''),
          i === item?.correct ? 'good' : chosen === i ? 'chosen' : '',
          !enabled,
        ),
      )
      .join('') +
    '</div>' +
    (show
      ? '<p>정답은 <strong>' +
        safe(q.choices[item.correct]) +
        '</strong>' +
        (s.roster[ctx.id]
          ? ' · ' +
            (chosen == null
              ? '미응답'
              : chosen === item.correct
                ? '맞혔어요!'
                : '내 답은 ' + safe(q.choices[chosen]))
          : '') +
        '</p>' +
        stats(
          s.teams
            .filter((t) => s.paths[t.id] || Object.values(s.roster).includes(t.id))
            .map((t) => {
              const ids = Object.keys(s.roster).filter((u) => s.roster[u] === t.id);
              return {
                id: t.id,
                points:
                  (ids.filter((u) => item.answers[u] === item.correct).length * 40) /
                  ids.length /
                  s.config.per,
              };
            }),
          s.teams,
        )
      : '<p>' +
        (ctx.host
          ? Object.keys(ctx.inputs.answers || {}).length +
            ' / ' +
            Object.keys(s.roster).length +
            '명 응답'
          : chosen != null
            ? '내 답을 보냈어요'
            : '') +
        ' <b data-clock></b></p>') +
    '</section>'
  );
}
function gamePage(s, ctx) {
  const g = s.config.games[s.round - 1],
    me = s.roster[ctx.id],
    ready = s.phase === 'ready';
  const count = Object.keys(ctx.inputs[ready ? 'ready' : 'results'] || {}).length;
  const received = ctx.inputs.results?.[ctx.id];
  const rehearsed = ctx.practiced;
  const must = g.id === 'reaction' && !rehearsed;
  const detail =
    s.gameId === 'reaction' && !s.readyIds?.includes(ctx.id)
      ? '준비를 마치지 못해 이번 경기를 쉬어요.'
      : received
        ? '접수 완료 · ' + record(received)
        : ctx.inputs.starts?.[ctx.id]
          ? '시도를 시작했어요. 다시 열 수 없어요.'
          : '경기를 준비하고 있어요.';
  return (
    '<section class="jy-card jy-game">' +
    cap(g.icon, ready ? '다음 경기' : '본경기') +
    '<h1>' +
    g.name +
    '</h1>' +
    (ready
      ? '<div class="jy-demo demo-' +
        g.id +
        '">' +
        cueSVG(g.id) +
        icon('pointer') +
        '</div><h2>' +
        g.tip +
        '</h2><p>' +
        g.seconds +
        '초 · ' +
        (g.id === 'reaction'
          ? '연습 한 번 후 본경기 한 번'
          : '연습 기록은 점수에 들어가지 않아요.') +
        '</p>'
      : '<h2 data-clock></h2>') +
    (ctx.host
      ? '<p>' +
        count +
        ' / ' +
        Object.keys(s.roster).length +
        '명 ' +
        (ready ? '준비됨' : '제출') +
        '</p><div class="jy-stats">' +
        s.teams
          .filter((t) => Object.values(s.roster).includes(t.id))
          .map((t) => {
            const ids = Object.keys(s.roster).filter((u) => s.roster[u] === t.id);
            return (
              '<div>' +
              mark(t) +
              '<b>' +
              ids.filter((u) => ctx.inputs[ready ? 'ready' : 'results']?.[u]).length +
              ' / ' +
              ids.length +
              '</b></div>'
            );
          })
          .join('') +
        '</div>'
      : '') +
    (me
      ? ready
        ? '<div class="jy-row">' +
          btn(
            'practice',
            icon('play') + (g.id === 'bowling' ? '한 번 굴려 보기' : '연습하기'),
            '',
            !!ctx.inputs.ready?.[ctx.id] || (g.id === 'reaction' && rehearsed),
          ) +
          btn(
            'ready',
            ctx.inputs.ready?.[ctx.id] ? '준비 완료 ✓' : '준비됐어요',
            'primary',
            !!ctx.inputs.ready?.[ctx.id] || must,
          ) +
          '</div>'
        : '<p>' + detail + '</p><p id="jy-saving" role="status"></p>'
      : '') +
    '</section>'
  );
}
export function awards(s, ctx) {
  const data = s.finalResults;
  return (
    '<section class="jy-card jy-prizes">' +
    cap('trophy', '약속의 여정') +
    '<h1>함께 걸어온 길</h1><div class="jy-row">' +
    btn('teams', '팀 시상', !ctx.personal ? 'chosen' : '') +
    btn('individual', '개인 기록', ctx.personal ? 'chosen' : '') +
    '</div>' +
    '<div class="jy-winners">' +
    data[ctx.personal ? 'people' : 'teams']
      .map(
        (row) =>
          '<div><strong>' +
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
    '</div><p>모두에게 참여 선물을 드려요. 공동 순위는 함께 골라요.</p>' +
    (ctx.host
      ? '<div class="jy-row">' + btn('csv', 'CSV 저장') + btn('json', 'JSON 저장') + '</div>'
      : '') +
    '</section>'
  );
}
export function mainContent(s, ctx) {
  if (s.phase === 'board') return boardPanel(s, ctx);
  if (['quiz', 'reveal'].includes(s.phase)) return quizPage(s, ctx);
  if (['ready', 'game'].includes(s.phase)) return gamePage(s, ctx);
  if (s.phase === 'result') return resultPage(s, ctx);
  if (s.phase === 'awards' || s.phase === 'closed') return awards(s, ctx);
  return reading(s);
}
export function topbar(s, ctx) {
  const t = s.teams.find((t) => t.id === s.roster[ctx.id] || t.id === s.participants[ctx.id]?.team);
  return (
    cap(
      'compass',
      s.config.solo ? '리허설' : s.config.sample ? '여정 · 연습 문제' : '약속의 여정',
    ) +
    ribbon(s) +
    (t ? mark(t) : ctx.host ? '<b>진행자</b>' : '<b>다음 라운드부터 참여</b>')
  );
}
export function footer(s, ctx) {
  if (s.phase === 'closed') return btn('dismiss', '마을로', 'primary');
  if (ctx.host && !ctx.control) return btn('claim', '이 창으로 진행 권한 가져오기');
  if (!ctx.control)
    return (
      '<span>' +
      (s.paused
        ? '잠시 쉬어 가요'
        : s.phase === 'board'
          ? Object.values(s.paths).some((p) => p.rep === ctx.id)
            ? '빛나는 길을 선택해요.'
            : '대표가 우리 팀의 길을 정해요.'
          : '진행자와 함께 이동해요.') +
      '</span>'
    );
  const pending = s.phase === 'board' && Object.values(s.paths).some((p) => pendingAction(p));
  const waiting =
    s.phase === 'game' &&
    Object.keys(ctx.inputs.results || {}).length < Object.keys(s.roster).length;
  const label = {
    prologue: '첫 여정 시작',
    verse: s.verseId === 5 ? '탄생 말씀' : '퀴즈 열기',
    quiz: '정답 공개',
    reveal: s.index + 1 < s.config.per ? '다음 문제' : '여행판 열기',
    board: '경기 준비',
    ready: '본경기 시작',
    game: '기록 확정',
    result: s.round === 6 ? '에필로그' : '다음 시대',
    epilogue: '점수 확정 · 시상',
    awards: '함께 마을로',
  }[s.phase];
  return (
    (s.phase !== 'awards' ? btn('manage', icon('settings') + '진행 관리') : '') +
    (s.paused
      ? btn('resume', '진행 재개', 'primary')
      : btn('next', label + icon('arrow-right'), 'primary', pending || waiting))
  );
}
