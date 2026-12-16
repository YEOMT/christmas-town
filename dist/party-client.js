import { warmScenery } from './party-paint.js';
import { primeCountdown, releaseCountdown, countdownBeat } from './snow-games.js';
import { startLabel, showCountdown } from './arcade-start.js';
import { drawPortrait, drawAvatar } from './avatar.js';
import { parseBank, csv } from './party-content.js';
import { createParty, advance, activeGame, pendingAction, boardPending } from './party-core.js';
import { safe, setupPage, btn, topbar, mainContent, footer } from './party-pages.js';
import { gameRunner } from './party-runner.js';
import { mountBoard } from './journey-board.js';
import { rehearsalGateway } from './party-preview.js';

function exportFile(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith('json') ? 'application/json' : 'text/csv;charset=utf-8',
    }),
  );
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function resultCSV(s) {
  const rows = [
    ['구분', '순위', '이름', '팀', '누적 별', '경기', '퀴즈', '보드', '게임', '원기록', '상태'],
  ];
  const { people, teams } = s.finalResults;
  const team = (id) => s.teams.find((t) => t.id === id).name;
  for (const t of teams) rows.push(['팀', t.rank, t.names.join(' · '), t.name, t.points]);
  for (const p of people) {
    rows.push(['개인', p.rank, p.name, team(p.team), p.points]);
    for (const r of s.ledger) {
      const i = r.individual[p.id];
      if (i)
        rows.push([
          r.gameId,
          '',
          p.name,
          team(r.roster[p.id]),
          '',
          r.kind === 'bonus' ? '보너스' : r.round,
          i.quiz,
          r.paths[p.team]?.reward || 0,
          i.game,
          i.result.rawScore,
          r.void ? 'void' : i.result.status,
        ]);
    }
  }
  rows.push(
    [],
    ['사건 ID', '경기', '차례 ID', '종류', '주체', '대상', ...s.teams.map((t) => t.name), '상태'],
  );
  for (const e of s.scoreEvents || [])
    rows.push([
      e.eventId,
      e.kind === 'bonus' ? '보너스' : e.round,
      e.boardTurnId || '',
      e.kind,
      team(e.actorTeam),
      e.targetTeam ? team(e.targetTeam) : '',
      ...s.teams.map((t) => e.deltaByTeam[t.id] ?? ''),
      e.void ? 'void' : 'ok',
    ]);
  return csv(rows);
}
export function journeySession({
  connection,
  solo,
  room,
  getTown,
  getProfile,
  setScene,
  setGate,
  invite,
  setReading,
  effects,
  showError,
}) {
  const id = solo ? 'rehearsal' : connection.id;
  const net = solo ? rehearsalGateway(id) : connection.party;
  if (!net) return null;
  const host = solo || getTown().hostId === id;
  const modal = document.createElement('dialog');
  modal.className = 'jy';
  modal.setAttribute('aria-label', '언약의 여정');
  document.body.appendChild(modal);
  const players = () => (solo ? [{ ...getProfile(), id }] : getTown().players);
  let content, ownAnswer;
  const answerKey = (s) => 'journey:my-answer:' + s.sessionId + ':' + id;
  const draft = { teams: {}, bank: [], sample: true, quizSeconds: 25 };
  const runner = gameRunner(net, id, getProfile, notice);
  let celebrate = false,
    finishShow,
    organ,
    editing = null;
  const stopShow = () => {
    celebrate = false;
    clearTimeout(finishShow);
    if (organ) {
      organ.close().catch(() => {});
      organ = null;
    }
  };
  function fanfare() {
    stopShow();
    celebrate = true;
    if (effects() && globalThis.AudioContext)
      try {
        const ctx = (organ = new AudioContext());
        for (const [i, hz] of [392, 523.25, 659.25, 784, 1046.5, 1318.5].entries()) {
          const o = ctx.createOscillator(),
            g = ctx.createGain(),
            at = ctx.currentTime + [0, 0.82, 1.64, 1.76, 1.88, 2][i];
          o.frequency.value = hz;
          o.type = 'triangle';
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(0.08, at + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, at + 0.85);
          o.connect(g).connect(ctx.destination);
          o.start(at);
          o.stop(at + 0.91);
        }
      } catch {}
    finishShow = setTimeout(() => {
      stopShow();
      if (modal.open && snap?.state?.phase === 'awards') render();
    }, 3500);
  }
  let snap,
    board,
    view = '',
    lastKey = '',
    busy = false,
    personal = false,
    manage = false,
    timer,
    practiceKey = '',
    sending = false,
    lastPlayers = '',
    closed = false,
    notifyTimeout,
    nextProcess = 0;
  const q = (sel) => modal.querySelector(sel);
  const active = () => snap?.state && snap.state.phase !== 'closed';
  const canEnter = () => !!active() && !['epilogue', 'awards'].includes(snap.state.phase);
  const present = () =>
    players().filter(
      (p) => !snap?.state?.config.gated || snap.visits?.[p.id] === snap.state.sessionId,
    );
  const rosterTag = () =>
    present()
      .map((p) => p.id + p.name)
      .join('|');
  const msg = (e) => (typeof e === 'string' ? e : e?.message || '다시 시도해 주세요.');
  function notice(e) {
    const el = q('#jy-saving') || q('.jy-notice');
    if (!modal.open || !el) {
      showError(msg(e));
      return;
    }
    el.textContent = msg(e);
    clearTimeout(notifyTimeout);
    notifyTimeout = setTimeout(() => {
      el.textContent = '';
    }, 4200);
  }
  // Keep edits on the PC while people are still arriving. Once the host
  // starts, the authoritative party snapshot contains the assignments.
  const lobbyKey = 'christmas-town:seating:' + room;
  function rememberTeams() {
    if (!host || solo || snap?.state?.phase !== 'lobby') return;
    try {
      sessionStorage.setItem(
        lobbyKey,
        JSON.stringify({ session: snap.state.sessionId, teams: draft.teams }),
      );
    } catch {}
  }
  function fillTeams(shuffle = false) {
    const visitors = present().filter((p) => p.id !== id || solo);
    if (shuffle)
      for (let i = visitors.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [visitors[i], visitors[j]] = [visitors[j], visitors[i]];
      }
    const counts = Array(4).fill(0);
    if (!shuffle)
      for (const p of visitors) {
        const team = draft.teams[p.id];
        if (/^t[0-3]$/.test(team)) counts[Number(team[1])]++;
      }
    for (const p of visitors) {
      if (!shuffle && /^t[0-3]$/.test(draft.teams[p.id])) continue;
      const slot = counts.indexOf(Math.min(...counts));
      draft.teams[p.id] = 't' + slot;
      counts[slot]++;
    }
    draft.teams[id] ??= solo ? 't0' : 't4';
  }
  function context() {
    return {
      ...snap,
      id,
      host,
      solo,
      room,
      players: present(),
      draft,
      stored: snap?.state,
      ownChoice: ownAnswer?.choice,
      personal,
      celebrate,
      practiced: practiceKey === snap?.state?.phaseId,
      authLimited: connection.persistentAuth === false,
    };
  }
  function leave() {
    stopShow();
    releaseCountdown();
    clearInterval(timer);
    clearTimeout(notifyTimeout);
    lastKey = view = '';
    runner.reset();
    board?.destroy();
    board = null;
    modal.close();
    modal.replaceChildren();
    setReading(false);
    setScene(false);
  }
  function show(which) {
    if (view !== which) lastKey = '';
    view = which;
    if (!modal.open) {
      setScene(true);
      modal.showModal();
      timer = setInterval(tick, 100);
    }
    render();
  }
  function render() {
    if (!modal.open) return;
    const s = snap?.state;
    if (s?.phase === 'ready' && s.gameId === 'gifts') warmScenery('crane');
    modal.dataset.phase = view === 'setup' ? 'setup' : s.phase;
    modal.dataset.role = solo ? 'solo' : host ? 'host' : 'player';
    if (s?.phase === 'lobby') {
      fillTeams();
      rememberTeams();
      lastPlayers = rosterTag();
    }
    if (
      s?.phase === 'awards' &&
      lastKey !== s.phaseId &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      try {
        const tag = 'jy:celebrate:' + s.sessionId;
        if (!sessionStorage.getItem(tag)) {
          sessionStorage.setItem(tag, '1');
          fanfare();
        }
      } catch {}
    }
    const ctx = context();
    if (s?.phase === 'epilogue') stopShow();
    if (view === 'setup') {
      lastPlayers = '';
      modal.innerHTML = setupPage(ctx) + '<div class="jy-notice" role="status"></div>';
    } else {
      const reading = ['verse', 'prologue', 'epilogue'].includes(s.phase);
      setReading(
        reading ||
          s.phase === 'awards' ||
          s.phase === 'closed' ||
          (!!s.roster[id] && s.phase === 'game') ||
          !host,
      );
      const mode = reading ? 'story' : s.phase === 'board' ? 'board' : 'stage';
      if (lastKey !== s.phaseId) {
        board?.destroy();
        board = null;
        manage = false;
        editing = null;
        lastKey = s.phaseId;
        modal.innerHTML =
          '<header></header><main class="jy-main jy-' +
          mode +
          '"><div class="jy-scene"></div><div class="jy-panel"></div></main><footer></footer><div class="jy-manage" hidden></div><div class="jy-notice" role="status"></div>';
        if (mode === 'board' || s.phase === 'awards' || (s.phase === 'closed' && s.finalResults))
          board = mountBoard(q('.jy-scene'));
      }
      q('header').innerHTML = topbar(s, ctx);
      q('footer').innerHTML = footer(s, ctx);
      const panel = q('.jy-panel');
      const prevScroll = panel.scrollTop;
      const qr = q('.jy-code');
      const wasOpen = q('.jy-panel details[open]');
      const savedScroll = q('.jy-seats')?.scrollTop;
      panel.innerHTML = mainContent(s, ctx);
      if (q('.jy-seats')) q('.jy-seats').scrollTop = savedScroll || 0;
      if (wasOpen && q('.jy-panel details')) q('.jy-panel details').open = true;
      if (q('.jy-code')) {
        if (qr) q('.jy-code').replaceWith(qr);
        else invite(q('.jy-code')).catch(() => {});
      }
      panel.scrollTop = prevScroll;
      const team = s.roster[id];
      board?.update({
        round: s.round || 1,
        viewerTeam: team,
        teams: s.teams
          .filter((t) => reading || s.paths[t.id])
          .map((t) => ({
            ...t,
            look:
              s.participants[s.paths[t.id]?.rep]?.look ||
              Object.values(s.participants).find((v) => v.team === t.id)?.look ||
              {},
          })),
        paths: s.paths,
        focus: team || '',
        scene: s.phase === 'board' ? 'board' : 'verse',
        sound: !reading && effects(),
        reduced:
          document.documentElement.classList.contains('still') ||
          matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
      const drawer = q('.jy-manage');
      drawer.hidden = !manage || !ctx.control;
      q('main').inert = q('footer').inert = !drawer.hidden;
      if (!drawer.hidden) drawer.innerHTML = managePanel(s);
      if (s.paused)
        panel.insertAdjacentHTML(
          'afterbegin',
          '<p class="jy-warn">잠시 쉬어 가요.' +
            (s.phase === 'game' ? ' 시작한 경기는 그대로 마치세요.' : '') +
            '</p>',
        );
      if (s.paused) panel.querySelectorAll('button,select').forEach((b) => (b.disabled = true));
    }
    for (const canvas of modal.querySelectorAll('[data-face]')) {
      const p = ctx.players.find((p) => p.id === canvas.dataset.face);
      if (p) drawPortrait(canvas, p);
    }
    for (const c of modal.querySelectorAll('[data-victor]')) {
      const v = s.participants[c.dataset.victor];
      if (v)
        drawAvatar(c.getContext('2d'), v.look || {}, 80, 165, 2.42, {
          direction: 'front',
          emotion: 'joy',
          time: 1,
          step: 0,
        });
    }
    if (window.lucide) window.lucide.createIcons({ attrs: { 'aria-hidden': 'true' }, root: modal });
    updateTime();
  }
  function managePanel(s) {
    if (editing)
      return (
        '<h2>팀 이름</h2>' +
        editing
          .map(
            (n, i) =>
              '<label>' +
              (i + 1) +
              '팀 <input data-name="' +
              i +
              '" maxlength="24" value="' +
              safe(n) +
              '"></label>',
          )
          .join('') +
        btn('saveNames', '저장', 'primary') +
        btn('manage', '취소')
      );
    const online = present(),
      kind = { quiz: 'answers', ready: 'ready', game: 'results' }[s.phase];
    const absent = Object.keys(s.roster).filter((u) => !online.some((p) => p.id === u));
    const missing = kind ? Object.keys(s.roster).filter((u) => !snap.inputs[kind]?.[u]) : [];
    const list = (ids) => safe(ids.map((u) => s.participants[u].name).join(' · '));
    return (
      '<h2>진행 관리</h2>' +
      (absent.length ? '<p>연결 끊김 ' + absent.length + '명 · ' + list(absent) + '</p>' : '') +
      (missing.length ? '<p>미제출 ' + missing.length + '명 · ' + list(missing) + '</p>' : '') +
      (s.phase === 'quiz' && !s.paused ? btn('extend', '15초 연장') : '') +
      (s.review && !s.paused ? btn('approve', '중단 기록 0점 승인') : '') +
      btn(s.paused ? 'resume' : 'pause', s.paused ? '진행 재개' : '진행 일시정지') +
      (s.paused
        ? ''
        : s.phase === 'result'
          ? btn('rematch', '이 경기 무효 · 전원 재경기') +
            btn('void', s.stageKind === 'bonus' ? '보너스만 무효' : '기술 장애 · 이번 장 무효')
          : ['game', 'board', 'ready', 'quiz'].includes(s.phase)
            ? btn('skip', '현재 단계 마감')
            : '') +
      btn('abort', s.phase === 'lobby' ? '여정관 닫기' : '여정 중단하기', 'danger') +
      btn('manage', '관리 닫기', 'primary')
    );
  }
  function updateTime() {
    const s = snap?.state;
    if (!s || view !== 'party') return;
    if (s.phase === 'board' && !s.paused) {
      const next = q('[data-do=next]');
      if (next) next.disabled = !!board?.moving() || Object.values(s.paths).some(pendingAction);
    }
    const now = net.now(),
      clock = q('[data-clock]');
    if (s.phase === 'game') {
      const label = startLabel(s.startsAt, now, activeGame(s).name);
      const counter = q('[data-jy-count]');
      if (counter) showCountdown(counter, label);
      if (clock) clock.closest('.jy-clock').hidden = !!label;
      countdownBeat(s.phaseId, label);
    }
    if (clock) {
      const frozen = s.paused && s.phase === 'quiz' ? s.pausedAt : now;
      const left = Math.ceil((s.endsAt - frozen) / 1000);
      clock.textContent =
        now < s.startsAt
          ? ''
          : left > 0
            ? left + '초'
            : s.phase === 'game' && left >= -15
              ? '마지막 기록 확인 중'
              : '입력 마감';
      const gauge = q('.jy-clock');
      gauge?.style.setProperty(
        '--fraction',
        String(Math.max(0, Math.min(1, (s.endsAt - frozen) / Math.max(1, s.endsAt - s.startsAt)))),
      );
      gauge?.classList.toggle('urgent', left > 0 && left <= 5);
      if (s.phase === 'quiz' && left <= 0 && !s.paused && q('[data-do=next]'))
        q('[data-do=next]').disabled = false;
      if (left <= 0 && s.phase === 'quiz') {
        modal.querySelectorAll('[data-do^=answer-]').forEach((b) => (b.disabled = true));
        const hint = q('footer > span');
        if (hint && !s.paused && hint.textContent !== '정답 공개를 기다려요')
          hint.textContent = '정답 공개를 기다려요';
      }
      if (s.phase === 'game' && left < -15) {
        const b = !s.paused && q('[data-do=next]');
        if (b) b.disabled = false;
      }
    }
    modal.querySelectorAll('.proxy').forEach((b) => {
      const [, team, route] = b.dataset.do.split('-');
      const seconds = Math.ceil((s.paths[team].since + 10000 - now) / 1000);
      b.disabled = seconds > 0;
      const label = route
        ? '지름길'
        : s.teams.find((t) => t.id === team).shortcutReady
          ? '일반길'
          : '대신 선택';
      b.textContent = label + (seconds > 0 ? ' ' + seconds + '초' : '');
    });
  }
  function tick() {
    if (view === 'party' && snap?.state?.phase === 'lobby' && lastPlayers !== rosterTag()) render();
    updateTime();
    const s = snap?.state;
    if (view !== 'party' || !s) return;
    if (s.phase === 'game' && !busy) runner.sync(snap);
    if (
      s.phase === 'board' &&
      snap.control &&
      !s.paused &&
      !busy &&
      boardPending(s, snap.inputs) &&
      Date.now() > nextProcess
    ) {
      nextProcess = Date.now() + 450;
      command({ type: 'process' });
    }
  }
  async function command(cmd) {
    if (busy || !snap?.control) return;
    const { state, bank, inputs } = snap;
    busy = true;
    try {
      const next = advance(state, cmd, {
        bank,
        inputs,
        now: net.now(),
        players: present(),
        hostId: id,
      });
      manage = false;
      await net.commit(state, next, inputs, cmd);
    } catch (e) {
      if (cmd.type !== 'process' || cmd.team) notice(e);
    } finally {
      busy = false;
    }
  }
  async function submit(type, value) {
    if (sending || !active()) return;
    sending = true;
    try {
      await net.submit(snap.state, type, value);
    } catch (e) {
      notice(e);
    } finally {
      sending = false;
    }
  }
  async function click(action) {
    const s = snap?.state;
    if (action === 'celebrate') {
      if (celebrate) stopShow();
      else fanfare();
      render();
      return;
    }
    if (action === 'rename') {
      editing = s.teams.map((t) => t.name);
      manage = true;
      render();
      q('input[data-name]')?.focus();
      return;
    }
    if (action === 'saveNames') {
      return command({ type: 'rename', names: editing });
    }
    if (action === 'claim') {
      if (confirm('이 창에서 행사를 진행할까요? 다른 진행 창은 보기만 할 수 있어요.'))
        await net.claim();
      return;
    }
    if (action === 'dismiss' && !active()) return leave();
    if (action === 'last') return show('archive');
    if (action === 'begin') {
      if (busy) return;
      draft.teams = {};
      if (solo) fillTeams();
      busy = true;
      try {
        const state = createParty(solo ? players() : [], draft.teams, draft.bank, {
          ...draft,
          solo,
          gated: !solo,
        });
        await net.create(state, draft.bank);
      } finally {
        busy = false;
      }
      return;
    }
    if (action === 'next' && s?.phase === 'lobby')
      return command({ type: 'next', teams: { ...draft.teams } });
    if (action === 'shuffle') {
      fillTeams(true);
      return render();
    }
    if (action === 'template')
      return exportFile('Covenant_Journey_Quiz_20_Questions.csv', content.sampleCSV());
    if (action === 'template-json')
      return exportFile(
        'Covenant_Journey_Quiz_20_Questions.json',
        JSON.stringify(content.sampleBank(), null, 2),
      );
    if (action === 'sample') {
      draft.bank = content.hostBank();
      draft.sample = true;
      return render();
    }
    if (!s) return;
    if (action === 'json')
      return exportFile('journey-' + s.sessionId + '.json', JSON.stringify(s, null, 2));
    if (action === 'csv') return exportFile('journey-' + s.sessionId + '.csv', resultCSV(s));
    if (action === 'teams' || action === 'individual') {
      stopShow();
      personal = action === 'individual';
      return render();
    }
    if (action === 'manage') {
      editing = null;
      manage = !manage;
      return render();
    }
    if (action === 'practice')
      return runner.practice(s, () => {
        if (snap.state.phaseId === s.phaseId) {
          practiceKey = s.phaseId;
          render();
        }
      });
    if (['route-normal', 'route-shortcut'].includes(action))
      return submit('rolls', { ok: true, route: action.slice(6) });
    if (action === 'roll') return submit('rolls', { ok: true });
    if (action === 'ready') {
      primeCountdown();
      return submit('ready', { ok: true });
    }
    if (action.startsWith('box-')) return submit('boxes', { box: +action.slice(4) });
    if (action.startsWith('answer-')) return submit('answers', { answer: +action.slice(7) });
    if (action.startsWith('proxy-'))
      return command({ type: 'process', team: action.split('-')[1], route: action.split('-')[2] });
    const warning = {
      approve: '중단된 기록을 0점으로 확정할까요?',
      skip:
        s.phase === 'board'
          ? '남은 팀의 차례만 대신 진행할까요?'
          : '지금 마감할까요? 아직 받지 못한 기록은 0점으로 처리해요.',
      rematch: '이번 종목의 모든 기록을 무효로 하고 전원이 다시 할까요?',
      void:
        s.stageKind === 'bonus'
          ? '보너스만 무효로 할까요?'
          : '이번 장의 퀴즈, 보드, 게임을 모두 0점으로 처리할까요?',
      abort: '시상 없이 모두 마을로 돌아갈까요? 지금 진행 중인 경기는 복구할 수 없어요.',
    };
    if (action === 'next' && s.phase === 'ready') primeCountdown();
    if (warning[action] && !confirm(warning[action])) return;
    if (
      action === 'next' &&
      s.phase === 'ready' &&
      Object.keys(snap.inputs.ready || {}).length < Object.keys(s.roster).length
    ) {
      if (s.gameId === 'reaction' && solo) throw Error('한 번 연습한 뒤 준비를 눌러 주세요.');
      if (
        !confirm(
          '아직 준비하지 않은 분이 있어요.' +
            (s.gameId === 'reaction' ? ' 준비하지 않은 분의 이번 기록은 0점이에요.' : '') +
            ' 지금 시작할까요?',
        )
      )
        return;
    }
    return command({ type: action });
  }
  modal.addEventListener('keydown', (e) => {
    if (
      !['prologue', 'verse', 'epilogue'].includes(snap?.state?.phase) ||
      manage ||
      e.repeat ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    )
      return;
    const action = { ArrowLeft: 'back', ArrowRight: 'next' }[e.key];
    if (action) {
      e.preventDefault();
      q('footer [data-do="' + action + '"]')?.click();
    }
  });
  modal.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b && !b.disabled) click(b.dataset.do).catch(notice);
  });
  modal.addEventListener('input', (e) => {
    if (editing && e.target.hasAttribute('data-name'))
      editing[+e.target.dataset.name] = e.target.value;
  });
  modal.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.player) {
      draft.teams[el.dataset.player] = el.value;
      render();
      return;
    }
    if (el.dataset.rep && el.value)
      return command({ type: 'rep', team: el.dataset.rep, id: el.value });
    if (el.id === 'jy-duration') draft.quizSeconds = Number(el.value);
    if (el.id !== 'jy-upload' || !el.files.length) return;
    try {
      const file = el.files[0];
      if (file.size > 131072) throw Error('128KB 이하만 불러올 수 있어요.');
      const bank = content.hostBank(parseBank(await file.text()));
      draft.bank = bank;
      draft.sample = false;
      render();
      q('details').open = false;
    } catch (e) {
      el.value = '';
      notice(e);
    }
  });
  modal.oncancel = (e) => {
    e.preventDefault();
    if (!active()) leave();
    else if (manage) {
      manage = false;
      render();
    }
  };
  const stop = net.subscribe((next) => {
    if (closed) return;
    if (next.error) {
      notice(next.error);
      return;
    }
    if (
      host &&
      !solo &&
      next.state?.phase === 'lobby' &&
      snap?.state?.sessionId !== next.state.sessionId
    ) {
      draft.teams = {};
      try {
        const cached = JSON.parse(sessionStorage.getItem(lobbyKey));
        if (cached?.session === next.state.sessionId && cached.teams) draft.teams = cached.teams;
      } catch {}
    }
    if (next.state && next.state.config?.edition !== 404 && next.state.phase !== 'closed') {
      if (!snap?.state) notice('이전 버전의 여정입니다. 새 모임을 열어 주세요.');
      setGate(false);
      return;
    }
    const current = next.state;
    if (current?.phase === 'quiz' || current?.phase === 'reveal') {
      const tag = current.roundId + '-' + current.index;
      const choice = next.inputs.answers?.[id]?.answer;
      if (Number.isInteger(choice)) {
        ownAnswer = { tag, choice };
        try {
          sessionStorage.setItem(answerKey(current), JSON.stringify(ownAnswer));
        } catch {}
      } else if (ownAnswer?.tag !== tag) {
        try {
          ownAnswer = JSON.parse(sessionStorage.getItem(answerKey(current)));
        } catch {}
        if (ownAnswer?.tag !== tag) ownAnswer = null;
      }
    } else if (current?.phase === 'closed') {
      ownAnswer = null;
      try {
        sessionStorage.removeItem(answerKey(current));
      } catch {}
    }
    snap = next;
    setGate(canEnter());
    if (!active()) {
      if (view === 'party') leave();
      else if (view === 'setup') render();
      return;
    }
    if (
      !host &&
      snap.state.config.gated &&
      snap.visits?.[id] !== snap.state.sessionId &&
      !snap.state.participants[id]
    )
      return;
    show('party');
    runner.sync(next);
  });
  return {
    isOpen: canEnter,
    async open() {
      if (!snap) return showError('행사 연결을 확인하고 있어요. 잠시 후 다시 눌러 주세요.');
      if (!host) {
        if (!canEnter()) return showError('다음 여정을 기다려 주세요.');
        if (snap.state.config.gated && snap.visits?.[id] !== snap.state.sessionId) {
          net.enter(snap.state).catch(notice);
          return;
        }
      }
      if (host && !active() && !content) {
        try {
          content = await import('./covenant-host.js');
          draft.bank = content.hostBank();
        } catch {
          return showError('문제 파일을 열지 못했어요. 다시 접속해 주세요.');
        }
        if (closed) return;
      }
      show(active() ? 'party' : 'setup');
    },
    close() {
      closed = true;
      stop();
      leave();
    },
  };
}
