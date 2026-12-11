import { makeKey } from './room-core.js';
import { createPartyScene } from './party-scene.js';
import {
  BOARD_TILES,
  PARTY_ITEMS,
  SLED_NAMES,
  TEAM_COLORS,
  PARTY_MINIGAMES,
  reduceParty,
  partyElapsed,
  partyStandings,
  validatePartySnapshot,
} from './party-model.js';
import { NAME_THREE } from './name-three.js';

const el = (tag, cls = '', text = '') => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};
const button = (label, fn, cls = 'party-btn') => {
  const n = el('button', cls, label);
  n.type = 'button';
  n.onclick = fn;
  return n;
};
const field = (label, input) => {
  const n = el('label', 'party-field');
  n.append(el('span', '', label), input);
  return n;
};
const input = (value = '', type = 'text') => {
  const n = el('input');
  n.type = type;
  n.value = value;
  return n;
};
const select = (options, value) => {
  const n = el('select');
  for (const [k, v] of options) {
    const o = el('option', '', v);
    o.value = k;
    n.append(o);
  }
  n.value = value;
  return n;
};
const clock = (n) =>
  Math.floor(Math.max(0, n) / 60) + ':' + String(Math.floor(Math.max(0, n) % 60)).padStart(2, '0');

export function openParty(options) {
  const modal = el('dialog', 'party-dialog'),
    shell = el('div', 'party-shell'),
    head = el('header', 'party-top');
  const brand = el('div', 'party-brand');
  brand.append(
    el('span', 'party-eyebrow', 'CHRISTMAS TOWN · TOGETHER'),
    el('h2', '', '합심 썰매 레이스'),
  );
  const tools = el('div', 'party-tools'),
    main = el('main', 'party-main'),
    notice = el('p', 'party-notice');
  notice.setAttribute('role', 'status');
  head.append(brand, tools);
  shell.append(head, notice, main);
  modal.append(shell);
  document.body.append(modal);
  let snapshot = options.getState(),
    party = snapshot.party || null,
    scene = null,
    disposed = false,
    busy = false,
    offline = false,
    miniController = null,
    miniSession = null,
    rouletteTimer = null,
    completedRoll = null,
    completedMove = null;
  let rendered = '',
    lastMotion = null,
    lastRoll = null,
    interval,
    quizTickPending = false,
    mode = 'board',
    lastEvent = null,
    lastQuestion = null;
  const fallbackKey = 'christmas-town:party-backup:' + options.room;
  let lastBackupId,
    lastBackupRevision,
    lastBackupAt = 0;
  let canvas, controls, hud, teamBar, phaseTimer;
  const isHost = () => options.localOnly || offline || snapshot.hostId === options.playerId;
  const myTeam = () => {
    const member = snapshot.partyMembers?.[options.playerId];
    return member?.partyId === party?.id ? member?.teamId : undefined;
  };
  const gameName = (id) => options.games.find((g) => g.id === id)?.title || id;
  const say = (message) => {
    notice.textContent = message;
  };
  function saveLocal(force = false) {
    if (!party) return;
    const now = Date.now();
    if (
      !force &&
      lastBackupId === party.id &&
      lastBackupRevision === party.revision &&
      now - lastBackupAt < 15000
    )
      return;
    try {
      localStorage.setItem(fallbackKey, JSON.stringify({ ...party, snapshotAt: now }));
      lastBackupId = party.id;
      lastBackupRevision = party.revision;
      lastBackupAt = now;
    } catch {
      say('이 기기의 저장 공간이 부족해요. 진행 저장 파일을 내려받아 주세요.');
    }
  }
  async function send(action) {
    if (disposed || busy || !isHost()) return false;
    busy = true;
    action = { id: makeKey(), ...action };
    try {
      if (offline) {
        party = reduceParty(party, action);
        snapshot = { ...snapshot, party };
        if (action.type === 'restore') resetScene();
        saveLocal();
        render(true);
        return true;
      }
      const result = await options.send('party', { action });
      if (disposed) return false;
      if (!result?.ok) {
        say(result?.error || '연결을 확인해 주세요.');
        if (isHost()) showOffline();
        return false;
      }
      snapshot = options.getState();
      party = snapshot.party || party;
      if (action.type === 'restore') resetScene();
      saveLocal();
      render(true);
      return true;
    } catch (error) {
      say(error.message);
      return false;
    } finally {
      busy = false;
    }
  }
  function showOffline() {
    if (notice.querySelector('button')) return;
    notice.append(
      button(
        '이 기기에서 이어가기',
        () => {
          offline = true;
          say('이 기기에서 진행 중 · 다른 기기에는 반영되지 않아요. 진행 파일로 보관할 수 있어요.');
          render(true);
        },
        'party-link',
      ),
    );
  }
  function download() {
    if (!party) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            format: 'christmas-party',
            savedAt: Date.now(),
            party: { ...party, snapshotAt: Date.now() },
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob),
      a = el('a');
    a.href = url;
    a.download = 'Christmas-Town-행사진행.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function restore(file) {
    try {
      const data = JSON.parse(await file.text());
      const restored = validatePartySnapshot(data.party || data);
      if (await send({ type: 'restore', state: restored })) say('저장한 행사 진행을 불러왔어요.');
    } catch (e) {
      say('불러오지 못했어요. ' + e.message);
    }
  }
  function toolbar() {
    tools.replaceChildren();
    if (party && isHost()) {
      if (party.phase !== 'finished')
        tools.append(
          button(
            party.pausedAt ? '다시 시작' : '잠깐 쉬기',
            () => send({ type: party.pausedAt ? 'resume' : 'pause' }),
            'party-tool',
          ),
        );
      tools.append(button('진행 저장', download, 'party-tool'));
      tools.append(
        button(
          '운영 도구',
          () => {
            mode = mode === 'admin' ? 'board' : 'admin';
            render(true);
          },
          'party-tool',
        ),
      );
    }
    tools.append(button('마을로', close, 'party-tool'));
  }
  function setup() {
    scene?.dispose();
    scene = null;
    main.replaceChildren();
    main.classList.add('is-setup');
    const cover = el('div', 'party-setup-art'),
      intro = el('div', 'party-setup-copy');
    intro.append(
      el('span', 'party-eyebrow', 'ONE TOWN, MANY FRIENDS'),
      el('h3', '', '같이 생각하고, 함께 달려요.'),
      el(
        'p',
        '',
        '주사위를 던지고, 선물상자의 세 가지 답을 함께 찾아요. 미니게임과 뜻밖의 사건이 기다리는 한 바퀴!',
      ),
    );
    cover.append(intro);
    const form = el('form', 'party-setup-form');
    if (!isHost()) {
      form.append(
        el('h3', '', '진행자가 팀을 준비하고 있어요.'),
        el('p', '', '같은 모임에 연결되어 있으면 이곳에서 함께 볼 수 있어요.'),
      );
      main.append(cover, form);
      return;
    }
    const teamCount = select(
        [2, 3, 4, 5, 6].map((v) => [String(v), v + '팀']),
        '3',
      ),
      teams = el('div', 'party-team-inputs');
    const draft = Array.from({ length: 6 }, (_, i) => ({
      name: ['기쁨', '평화', '소망', '사랑', '별빛', '은혜'][i] + '팀',
      color: TEAM_COLORS[i],
      sled: 'classic',
      members: '',
    }));
    function renderTeams() {
      teams.replaceChildren();
      for (let i = 0; i < Number(teamCount.value); i++) {
        const d = draft[i],
          row = el('fieldset', 'party-team-row'),
          name = input(d.name),
          color = input(d.color, 'color'),
          sled = select(Object.entries(SLED_NAMES), d.sled),
          members = el('textarea');
        members.rows = 2;
        members.value = d.members;
        members.placeholder = '예: 민준, 은혜, 성호';
        name.maxLength = 20;
        name.oninput = () => (d.name = name.value);
        color.oninput = () => (d.color = color.value);
        sled.onchange = () => (d.sled = sled.value);
        members.oninput = () => (d.members = members.value);
        row.append(
          el('legend', '', `${i + 1}팀`),
          field('팀 이름', name),
          field('팀 색', color),
          field('우리 썰매', sled),
          field('팀원 이름 · 주사위와 대표 순서를 번갈아 맡아요', members),
        );
        teams.append(row);
      }
    }
    teamCount.onchange = renderTeams;
    renderTeams();
    const minutes = input(32, 'number'),
      rounds = input(12, 'number'),
      answers = input(20, 'number'),
      every = input(2, 'number'),
      limit = input(3, 'number');
    for (const n of [minutes, rounds, answers, every, limit]) {
      n.min = '1';
      n.max = '120';
    }
    limit.min = '0';
    const settings = el('details', 'party-settings');
    settings.append(el('summary', '', '시간과 미니게임 설정'));
    const settingsGrid = el('div', 'party-settings-grid');
    settingsGrid.append(
      field('행사 시간 · 분', minutes),
      field('최대 라운드', rounds),
      field('세 가지 답하기 · 초', answers),
      field('미니게임 주기 · 라운드', every),
      field('미니게임 최대 횟수', limit),
    );
    settings.append(
      settingsGrid,
      el(
        'p',
        'party-small',
        '기본은 5초 생각하기, 20초 답하기. 모든 팀이 두 번씩 주사위를 굴리면 미니게임을 해요. 시간 종료 시 진행자가 결과를 확정할 수 있어요.',
      ),
    );
    const restoreInput = input('', 'file');
    restoreInput.accept = '.json,application/json';
    restoreInput.onchange = () => restoreInput.files[0] && restore(restoreInput.files[0]);
    const start = button('우리 팀의 여행 시작', () => {}, 'party-btn gold');
    start.type = 'submit';
    form.onsubmit = async (e) => {
      e.preventDefault();
      await send({
        type: 'setup',
        config: {
          teams: draft.slice(0, Number(teamCount.value)),
          minutes: minutes.value,
          rounds: rounds.value,
          answerSeconds: answers.value,
          miniEvery: every.value,
          miniLimit: limit.value,
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
        },
      });
    };
    form.append(
      el('h3', '', '팀을 소개해 주세요'),
      field('참가 팀 수', teamCount),
      teams,
      settings,
      start,
      field('저장한 행사 불러오기', restoreInput),
    );
    try {
      const backup = JSON.parse(localStorage.getItem(fallbackKey));
      if (backup)
        form.append(
          button(
            '이 기기에 남은 진행 이어가기',
            () => send({ type: 'restore', state: backup }),
            'party-btn',
          ),
        );
    } catch {}
    main.append(cover, form);
  }
  function buildBoard() {
    main.classList.remove('is-setup');
    main.replaceChildren();
    const stage = el('section', 'party-map-panel');
    canvas = el('canvas', 'party-map');
    canvas.setAttribute(
      'aria-label',
      '성탄 마을 순환 보드. 실제 길을 따라 팀의 썰매가 움직입니다.',
    );
    hud = el('div', 'party-map-hud');
    const overview = button(
      '마을 전체 보기',
      () => {
        scene?.setOverview(overview.classList.toggle('is-follow'));
        overview.textContent = overview.classList.contains('is-follow')
          ? '현재 썰매 따라가기'
          : '마을 전체 보기';
      },
      'party-map-toggle',
    );
    stage.append(canvas, hud, overview);
    controls = el('aside', 'party-action-panel');
    controls.setAttribute('aria-live', 'polite');
    teamBar = el('div', 'party-team-bar');
    const board = el('div', 'party-board-layout');
    board.append(stage, controls);
    main.append(board, teamBar);
    scene = createPartyScene(canvas, {
      effectsEnabled: () => options.effectsEnabled?.() !== false,
      onDiceResult: (result) => {
        completedRoll = {
          type: 'diceResult',
          id: makeKey(),
          rollId: result.rollId,
          values: result.values,
        };
        syncAnimation();
      },
      onMotionDone: (result) => {
        completedMove = { type: 'moveDone', id: makeKey(), motionId: result.motionId };
        syncAnimation();
      },
    });
    scene.updateState({ ...party, tiles: BOARD_TILES });
    scene.setOverview(false);
  }
  function resetScene() {
    scene?.dispose();
    scene = null;
    lastRoll = lastMotion = lastEvent = lastQuestion = null;
    completedMove = completedRoll = null;
  }
  function syncAnimation() {
    if (disposed || !scene || !party || party.pausedAt) return;
    if (party.phase === 'rolling') {
      const { id, seed, count } = party.roll;
      if (completedRoll?.rollId === id) {
        if (isHost() && !busy) send(completedRoll);
      } else if (lastRoll !== id && scene.rollDice({ id, seed, count })) lastRoll = id;
    } else if (party.phase === 'moving') {
      const movement = party.pendingMovement;
      if (completedMove?.motionId === movement.id) {
        if (isHost() && !busy) send(completedMove);
      } else if (lastMotion !== movement.id && scene.move(movement)) lastMotion = movement.id;
    }
  }
  function heading(kicker, title, description) {
    controls.append(el('span', 'party-eyebrow', kicker), el('h3', '', title));
    if (description) controls.append(el('p', 'party-description', description));
  }
  function action(label, type, extra = {}, primary = true) {
    const b = button(
      label,
      () => send({ type, ...extra }),
      primary ? 'party-btn gold' : 'party-btn',
    );
    b.disabled = !isHost() || (!!party.pausedAt && type !== 'resume');
    controls.append(b);
    return b;
  }
  function teamSummary() {
    teamBar.replaceChildren();
    for (const t of partyStandings(party)) {
      const n = el(
        'div',
        'party-team-chip' + (t.id === party.teams[party.turnIndex].id ? ' current' : ''),
      );
      n.style.setProperty('--team-color', t.color);
      n.append(
        el('strong', '', `${t.rank}위 · ${t.name}`),
        el('span', '', `${t.position} / 24칸${t.position >= 24 ? ' · 완주' : ''}`),
      );
      if (t.items.length)
        n.append(el('small', '', t.items.map((x) => PARTY_ITEMS[x].name).join(' · ')));
      if (t.shield) n.append(el('small', '', '눈꽃 방패 준비'));
      teamBar.append(n);
    }
  }
  function miniPanel() {
    const m = party.mini;
    heading('MINIGAME TIME', '모든 팀이 함께!', gameName(m.gameId));
    if (party.phase === 'mini-intro') {
      const roulette = el('div', 'party-roulette', gameName(m.gameId));
      controls.append(roulette);
      if (isHost()) {
        const choice = select(
          PARTY_MINIGAMES.map((id) => [id, gameName(id)]),
          m.gameId,
        );
        choice.onchange = () => send({ type: 'miniSelect', gameId: choice.value });
        controls.append(field('이번 종목', choice));
        controls.append(
          button(
            '룰렛 돌리기',
            () => {
              if (rouletteTimer || !isHost() || party?.pausedAt || party?.phase !== 'mini-intro')
                return;
              let n = 0;
              rouletteTimer = setInterval(() => {
                if (
                  disposed ||
                  !isHost() ||
                  party?.phase !== 'mini-intro' ||
                  party?.pausedAt ||
                  party?.mini?.id !== m.id ||
                  !roulette.isConnected
                ) {
                  clearInterval(rouletteTimer);
                  rouletteTimer = null;
                  return;
                }
                roulette.textContent = gameName(PARTY_MINIGAMES[n++ % PARTY_MINIGAMES.length]);
                if (n === 18) {
                  clearInterval(rouletteTimer);
                  rouletteTimer = null;
                  if (!disposed)
                    send({
                      type: 'miniSelect',
                      gameId:
                        PARTY_MINIGAMES[
                          crypto.getRandomValues(new Uint32Array(1))[0] % PARTY_MINIGAMES.length
                        ],
                    });
                }
              }, 65);
            },
            'party-btn',
          ),
        );
        action('각 팀 기기에서 동시 시작', 'miniOpen');
      }
      controls.append(
        el(
          'p',
          'party-small',
          'PC 한 대라면 아래 팀을 차례로 선택하세요. 모든 팀은 같은 코스와 조건에서 플레이합니다. 연습은 결과에 남지 않아요.',
        ),
      );
    }
    for (const t of party.teams) {
      const row = el('div', 'party-mini-row'),
        r = m.results[t.id];
      row.style.setProperty('--team-color', t.color);
      row.append(el('strong', '', t.name), el('span', '', m.representatives[t.id]));
      if (r)
        row.append(
          el(
            'b',
            '',
            m.gameId === 'starlight'
              ? (r.rawScore / 10).toFixed(1) + 'm'
              : r.rawScore.toLocaleString() + '점',
          ),
        );
      if (isHost() || myTeam() === t.id) {
        const received = !!r || !!snapshot.partyResults?.[m.id]?.[t.id];
        const practiceOnly = !isHost() && (received || party.phase !== 'mini-playing');
        row.append(
          button(
            practiceOnly
              ? received
                ? '제출 완료 · 자유 연습'
                : '시작 전 연습'
              : r
                ? '진행자 재경기'
                : '대표 선수 시작',
            () => launchMini(t.id, practiceOnly),
            'party-btn small',
          ),
        );
        if (!practiceOnly && !r)
          row.append(button('먼저 연습', () => launchMini(t.id, true), 'party-link'));
      }
      if (isHost()) {
        const details = el('details', 'party-manual'),
          score = input(
            r ? (m.gameId === 'starlight' ? r.rawScore / 10 : r.rawScore) : '',
            'number',
          ),
          seconds = input(r?.seconds || 0, 'number');
        score.min = m.gameId === 'snowball' ? '-100000' : '0';
        seconds.min = '0';
        score.step = m.gameId === 'starlight' ? '.1' : '1';
        details.append(
          el('summary', '', '진행자가 기록 입력'),
          field(m.gameId === 'starlight' ? '최종 거리 · m' : '획득 점수', score),
          field('걸린 시간 · 초', seconds),
          button(
            '이 기록 적용',
            () =>
              send({
                type: 'miniScore',
                miniId: m.id,
                teamId: t.id,
                rawScore: Number(score.value) * (m.gameId === 'starlight' ? 10 : 1),
                seconds: Number(seconds.value),
              }),
            'party-btn small',
          ),
        );
        row.append(details);
      }
      controls.append(row);
    }
    if (party.phase === 'mini-results') action('모두의 보너스 적용', 'miniAwards');
    if (isHost()) action('이번 미니게임 건너뛰기', 'miniSkip', {}, false);
  }
  async function launchMini(teamId, practice = false) {
    if (disposed || miniSession || busy || !party?.phase.startsWith('mini-') || party.pausedAt)
      return;
    const hostAtStart = isHost();
    if (
      !hostAtStart &&
      (myTeam() !== teamId ||
        (!practice &&
          (party.phase !== 'mini-playing' ||
            party.mini.results[teamId] ||
            snapshot.partyResults?.[party.mini.id]?.[teamId])))
    )
      return;
    const m = party.mini,
      t = party.teams.find((t) => t.id === teamId);
    if (!t) return;
    const session = { partyId: party.id, miniId: m.id, gameId: m.gameId };
    miniSession = session;
    try {
      if (!practice && hostAtStart && !(await send({ type: 'miniStart', teamId }))) return;
      if (
        disposed ||
        miniSession !== session ||
        !isCurrentMini(session) ||
        party.pausedAt ||
        (hostAtStart && !isHost())
      )
        return;
      modal.close();
      scene?.setPaused(true);
      const seed = m.seed;
      miniController = options.openGame({
        id: m.gameId,
        mode: practice ? 'practice' : 'party',
        seed,
        eventMode: party.settings.eventMode,
        profile: { ...options.profile, name: m.representatives[teamId], color: t.color },
        onPauseToggle: isHost()
          ? () => send({ type: party.pausedAt ? 'resume' : 'pause' })
          : undefined,
        onFinish: async (result) => {
          if (practice) return { ok: true };
          if (disposed || miniSession !== session || !isCurrentMini(session))
            return { ok: false, error: '이 팀 대항전이 끝났어요.' };
          if (isHost()) {
            const ok = await send({
              type: 'miniScore',
              miniId: m.id,
              teamId,
              rawScore: result.rawScore ?? result.score,
              seconds: result.seconds,
            });
            return { ok, improved: true, bestScore: result.rawScore ?? result.score };
          }
          return options.send('partyResult', {
            partyId: session.partyId,
            miniId: m.id,
            gameId: m.gameId,
            teamId,
            rawScore: result.rawScore ?? result.score,
            seconds: result.seconds,
          });
        },
        onClose: () => {
          if (miniSession !== session) return;
          miniSession = null;
          miniController = null;
          if (disposed) return;
          if (!modal.open) modal.showModal();
          scene?.setPaused(!!party?.pausedAt);
          render(true);
        },
      });
    } catch (error) {
      if (!disposed) {
        if (!modal.open) modal.showModal();
        scene?.setPaused(!!party?.pausedAt);
        say(error.message);
      }
    } finally {
      if (!miniController && miniSession === session) miniSession = null;
    }
  }
  function isCurrentMini(session) {
    return (
      party?.id === session.partyId &&
      party.phase.startsWith('mini-') &&
      party.mini?.id === session.miniId &&
      party.mini?.gameId === session.gameId
    );
  }
  function admin() {
    heading(
      'HOST DESK',
      '진행자의 작은 책상',
      '수정한 내용은 행사 기록에 남습니다. 개인 랭킹에는 영향을 주지 않아요.',
    );
    for (const t of party.teams) {
      const value = input(t.position, 'number');
      value.min = '0';
      value.max = '200';
      const row = el('div', 'party-correction');
      row.append(
        field(t.name + ' 누적 이동', value),
        button(
          '정정',
          () =>
            send({
              type: 'correct',
              teamId: t.id,
              position: Number(value.value),
              reason: '진행자 이동 기록 정정',
            }),
          'party-btn small',
        ),
      );
      controls.append(row);
    }
    const confirm = el('details', 'party-danger');
    confirm.append(
      el('summary', '', '현재 위치로 경기 마치기'),
      el('p', '', '남은 이동 없이 지금 위치로 최종 결과를 확정합니다.'),
      button(
        '이 순위로 확정',
        () => {
          mode = 'board';
          send({ type: 'end' });
        },
        'party-btn',
      ),
    );
    controls.append(confirm);
    const restoreInput = input('', 'file');
    restoreInput.accept = '.json';
    restoreInput.disabled = !party.pausedAt && ['rolling', 'moving'].includes(party.phase);
    restoreInput.onchange = () => restoreInput.files[0] && restore(restoreInput.files[0]);
    controls.append(field('진행 파일 불러오기', restoreInput));
    if (restoreInput.disabled)
      controls.append(
        el(
          'p',
          'party-small',
          '주사위와 썰매가 멈춘 뒤 불러오세요. 지금 불러오려면 먼저 잠깐 쉬기를 눌러 주세요.',
        ),
      );
    const history = el('details');
    history.append(el('summary', '', '최근 이동 기록'));
    for (const h of party.history.slice(-30).reverse())
      history.append(el('p', 'party-small', `${h.round}라운드 · ${h.message}`));
    controls.append(history);
  }
  function render(force = false) {
    if (disposed || miniController) return;
    const received = snapshot.partyResults?.[party?.mini?.id]?.[myTeam()];
    const key = [party?.id, party?.revision, isHost(), mode, myTeam(), !!received, offline].join(
      ':',
    );
    if (key === rendered && !force) return;
    rendered = key;
    toolbar();
    if (!party) {
      setup();
      return;
    }
    if (!scene) buildBoard();
    scene.updateState({ ...party, tiles: BOARD_TILES });
    scene.setPaused(!!party.pausedAt);
    syncAnimation();
    if (party.phase === 'event' && lastEvent !== party.revision) {
      lastEvent = party.revision;
      scene.showEvent?.({ kind: party.event.id, teamId: party.event.teamId, duration: 3 });
    }
    if (party.phase === 'name3-think' && lastQuestion !== party.question.id) {
      lastQuestion = party.question.id;
      scene.showEvent({ kind: 'quiz', teamId: party.teams[party.turnIndex].id, duration: 3 });
    }
    hud.replaceChildren(
      el('strong', '', `${party.round}라운드`),
      el('span', 'party-elapsed', clock(partyElapsed(party))),
      el(
        'span',
        '',
        party.pausedAt
          ? '잠깐 쉬는 중'
          : party.phase === 'finished'
            ? '여행 완료'
            : party.teams[party.turnIndex].name + ' 차례',
      ),
    );
    teamSummary();
    controls.replaceChildren();
    phaseTimer = null;
    if (mode === 'admin' && isHost()) {
      admin();
      return;
    }
    if (party.pausedAt) {
      heading('TAKE A BREATH', '잠깐 쉬어 가요', '타이머와 주사위, 썰매가 모두 기다리고 있어요.');
      action('다시 함께 달리기', 'resume');
      return;
    }
    if (!isHost()) {
      const join = select(
        [['', '우리 팀을 골라요'], ...party.teams.map((t) => [t.id, t.name])],
        myTeam() || '',
      );
      join.onchange = async () => {
        if (join.value) {
          const r = await options.send('partyJoin', { teamId: join.value });
          if (!r?.ok) say(r?.error || '팀을 확인해 주세요.');
        }
      };
      controls.append(field('내 팀', join));
    }
    const t = party.teams[party.turnIndex],
      roller = t.members[t.rolls % Math.max(1, t.members.length)] || t.name + ' 대표';
    if (party.phase.startsWith('mini-')) {
      miniPanel();
      return;
    }
    if (party.phase === 'finished') {
      heading('JOY TOGETHER', '우리 모두 완주한 기쁨', party.endReason);
      for (const row of partyStandings(party)) {
        const r = el('div', 'party-podium');
        r.style.setProperty('--team-color', row.color);
        r.append(
          el('b', '', row.rank + '위'),
          el('strong', '', row.name),
          el('span', '', row.position + '칸'),
        );
        controls.append(r);
      }
      controls.append(
        button(
          '이제 성탄 그림 함께 완성하기',
          () => {
            close();
            options.openQuest?.();
          },
          'party-btn gold',
        ),
      );
      if (isHost())
        controls.append(
          button(
            '성탄 선물 추첨소',
            () => {
              close();
              options.openRaffle?.();
            },
            'party-btn',
          ),
        );
      return;
    }
    if (party.phase === 'ready') {
      heading('YOUR TURN', t.name + '의 차례', roller + ' 님이 주사위를 굴려 주세요.');
      action('주사위 던지기', 'roll');
      for (const item of t.items.filter((x) => x !== 'rewind'))
        action(PARTY_ITEMS[item].name + ' 사용', 'useItem', { item }, false);
      if (party.activeItem)
        controls.append(el('p', 'party-small', PARTY_ITEMS[party.activeItem].name + ' 준비 완료'));
      if (t.shield) controls.append(el('p', 'party-small', '눈꽃 방패가 함께해요.'));
    } else if (party.phase === 'rolling') {
      heading('ROLLING', '통통, 어디에 멈출까요?', '주사위가 완전히 멈추면 윗면을 함께 확인해요.');
    } else if (party.phase === 'rolled') {
      heading(
        'LET’S GO',
        party.roll.total + '칸 앞으로!',
        party.roll.values.join(' + ') + (party.activeItem === 'booster' ? ' + 부스터 3' : ''),
      );
      action('썰매 출발', 'advance');
      if (t.items.includes('rewind'))
        action('모래시계로 다시 굴리기', 'useItem', { item: 'rewind' }, false);
    } else if (party.phase === 'moving') {
      heading(
        'ON OUR WAY',
        t.name + '의 여행',
        `${party.pendingMovement.from}칸에서 ${party.pendingMovement.to}칸으로`,
      );
    } else if (party.phase.startsWith('name3-')) {
      const q = NAME_THREE.find((q) => q.id === party.question.id),
        v = party.question;
      heading(
        'NAME 3 · ' + q.category,
        q.prompt,
        party.phase === 'name3-think'
          ? '서로 눈을 맞추고 잠깐 생각해요.'
          : party.phase === 'name3-review'
            ? '함께 말한 답을 확인하고 보너스를 받아요.'
            : '팀원이 돌아가며 서로 다른 답을 하나씩 말해요.',
      );
      phaseTimer = el('div', 'party-quiz-clock');
      controls.append(phaseTimer);
      const trio = el('div', 'party-relay');
      for (let i = 0; i < 3; i++) {
        const who = t.members[(v.first + i) % Math.max(1, t.members.length)] || `${i + 1}번째 답`;
        trio.append(
          el('div', i < v.accepted ? 'accepted' : '', `${i < v.accepted ? '✓ ' : ''}${who}`),
        );
      }
      controls.append(trio);
      if (party.phase !== 'name3-think') {
        controls.append(
          el(
            'p',
            'party-small',
            v.accepted === 3
              ? '세 가지 답을 모두 모았어요!'
              : '지금은 ' +
                  (t.members[(v.first + v.actor) % Math.max(1, t.members.length)] || t.name) +
                  ' 님의 답을 들어요.',
          ),
        );
        if (v.accepted < 3)
          action('정답 인정 · ' + v.accepted + ' / 3', 'answer', {
            accepted: Math.min(3, v.accepted + 1),
          });
        if (v.accepted) action('방금 인정 취소', 'answer', { accepted: v.accepted - 1 }, false);
        if (party.phase === 'name3-answer') action('패스 · 팀원 도움받기', 'help', {}, false);
        action(
          v.accepted === 3
            ? '2칸 보너스 받기'
            : v.accepted === 2
              ? '1칸 보너스 받기'
              : '도전 마치기',
          'quizDone',
          {},
          false,
        );
      }
      if (isHost()) {
        const examples = el('details', 'party-examples');
        examples.append(
          el('summary', '', '진행자 참고 답'),
          el('p', '', q.examples.join(' · ')),
          el('small', '', '예시는 참고예요. 주제에 맞는 다른 답도 인정해 주세요.'),
        );
        controls.append(examples);
      }
    } else if (party.phase === 'event') {
      heading('A LITTLE SURPRISE', party.event.title, party.event.text);
      if (t.shield && party.event.move < 0)
        controls.append(el('strong', '', '눈꽃 방패가 이 사건을 막아요!'));
      action('함께 보아요', 'eventDone');
    } else if (party.phase === 'item') {
      const item = PARTY_ITEMS[party.itemOffer];
      heading('A GIFT FOR YOU', item.name, item.hint);
      if (t.items.length < 2) action('썰매에 싣기', 'takeItem');
      else {
        controls.append(el('p', '', '두 개까지 가지고 다녀요. 하나와 바꿀까요?'));
        t.items.forEach((x, i) =>
          action(PARTY_ITEMS[x].name + '와 바꾸기', 'takeItem', { replace: i }, false),
        );
      }
      action('이번 선물은 지나가기', 'takeItem', { skip: true }, false);
    } else if (party.phase === 'choice') {
      heading('CHOOSE TOGETHER', '어느 길로 갈까요?', '팀원들과 함께 의논해요.');
      action('안전한 산책길 · 1칸 전진', 'choose', { route: 'safe' });
      action('빙판 지름길 · 3칸 전진 도전', 'choose', { route: 'shortcut' }, false);
      controls.append(
        el('p', 'party-small', '지름길은 네 번 중 한 번 정도 눈더미에 걸려 1칸 뒤로 가요.'),
      );
    } else if (party.phase === 'turn-end') {
      heading(
        'WELL DONE',
        t.name + ' 수고했어요!',
        t.position >= 24
          ? '마지막 팀까지 같은 라운드를 함께 마쳐요.'
          : '다른 팀의 여행도 함께 응원해요.',
      );
      action('다음 팀에게 차례 넘기기', 'next');
    }
    if (!isHost()) controls.append(el('p', 'party-small', '진행자가 큰 화면에서 진행하고 있어요.'));
  }
  function update(next) {
    if (disposed) return;
    const previous = party;
    snapshot = next;
    if (!offline) party = next.party || null;
    if (
      previous &&
      (previous.id !== party?.id ||
        (party?.pausedAt &&
          (previous.phase !== party.phase ||
            previous.roll?.id !== party.roll?.id ||
            previous.pendingMovement?.id !== party.pendingMovement?.id)))
    )
      resetScene();
    if (miniSession && !isCurrentMini(miniSession)) {
      if (miniController) miniController.close();
      else miniSession = null;
    }
    miniController?.setPaused?.(!!party?.pausedAt);
    saveLocal();
    render();
    if (isHost() && party?.phase === 'mini-playing' && !party.pausedAt && !busy) {
      const pending = Object.values(next.partyResults?.[party.mini.id] || {}).find(
        (r) => !party.mini.results[r.teamId],
      );
      if (pending) send({ type: 'miniScore', miniId: party.mini.id, ...pending });
    }
  }
  function tick() {
    if (disposed || !party) return;
    syncAnimation();
    if (isHost() && party.phase === 'mini-playing' && !busy && !party.pausedAt) {
      const pending = Object.values(snapshot.partyResults?.[party.mini.id] || {}).find(
        (r) => !party.mini.results[r.teamId],
      );
      if (pending) send({ type: 'miniScore', miniId: party.mini.id, ...pending });
    }
    const node = hud?.querySelector('.party-elapsed');
    if (node) node.textContent = clock(partyElapsed(party)) + ' / ' + party.settings.minutes + '분';
    if (phaseTimer) {
      const remaining = party.pausedAt
        ? party.question.deadline - party.pausedAt
        : party.question.deadline - Date.now();
      phaseTimer.textContent =
        party.phase === 'name3-review'
          ? party.question.accepted === 3
            ? '성공!'
            : '답 확인'
          : Math.ceil(Math.max(0, remaining) / 1000) + '초';
    }
    if (
      isHost() &&
      !party.pausedAt &&
      ['name3-think', 'name3-answer'].includes(party.phase) &&
      Date.now() >= party.question.deadline &&
      !quizTickPending
    ) {
      quizTickPending = true;
      send({ type: 'tick' }).finally(() => (quizTickPending = false));
    }
    if (
      partyElapsed(party) >= party.settings.minutes * 60 &&
      party.phase !== 'finished' &&
      !notice.textContent.includes('설정한 시간이')
    )
      say(
        '설정한 시간이 되었어요. 운영 도구에서 현재 위치로 결과를 확정하거나 조금 더 진행할 수 있어요.',
      );
  }
  function close() {
    if (disposed) return;
    saveLocal(true);
    disposed = true;
    clearInterval(interval);
    clearInterval(rouletteTimer);
    scene?.dispose();
    miniController?.close();
    modal.close();
    modal.remove();
    options.onClose?.();
  }
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  modal.showModal();
  render(true);
  interval = setInterval(tick, 200);
  tick();
  return { update, close };
}
