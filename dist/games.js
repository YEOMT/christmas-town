import { ROUND_RESULT_GRACE_MS } from './round-policy.js';
import { startLabel, showCountdown } from './arcade-start.js';
import { asset } from './local-assets.js';
import { arcadeStations, ARCADE_GAMES } from './arcade-games.js';
import { gameRulesVersion, formatRecord } from './score-rules.js';
import { ONE_BUTTON_INFO } from './one-button-info.js';
import { starFlightStation } from './star-flight.js';
import { STAR_FINISH_METRES } from './star-physics.js';
import { partyArcadeStations } from './party-arcade.js';

const { starlight, gifts } = ONE_BUTTON_INFO;
export const GAMES = [starlight, ARCADE_GAMES[0], gifts].map((g) => ({
  ...g,
  image: asset('art/game-' + g.id + '.svg'),
  label: g.category,
}));
const stations = {
  starlight: starFlightStation,
  tower: arcadeStations.tower,
  gifts: partyArcadeStations.gifts,
};
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
function seedFor(value) {
  let n = 17;
  for (const c of String(value)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n;
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function button(text, handler, cl = 'ctg-button') {
  const b = element('button', cl, text);
  b.type = 'button';
  b.addEventListener('click', handler);
  return b;
}

// Course 37 is the stable, reproducible festival course. Practice is intentionally free play.
export function courseSeed(id, mode, roundId, customSeed, time = Date.now()) {
  if (id === 'starlight' && (mode === 'challenge' || mode === 'official')) return 37;
  return seedFor(customSeed ?? (mode === 'official' ? roundId || id : time));
}
export function openGame(options) {
  const { id, mode = 'practice', profile = {}, round = {}, onMove, onFinish, onClose } = options;
  const game = GAMES.find((g) => g.id === id);
  if (!game) throw new Error('알 수 없는 미니게임입니다.');

  const official = mode === 'official',
    ranked = official || mode === 'challenge',
    previousFocus = document.activeElement;
  const roundId = round?.id,
    roundSeed = timedSeed();
  function timedSeed() {
    return official && id === 'gifts' && Number.isInteger(round?.layoutSeed)
      ? round.layoutSeed
      : courseSeed(id, mode, roundId, options.seed);
  }
  const timed = official && Number.isFinite(round?.startsAt) && Number.isFinite(round?.endsAt);
  const now = options.now || Date.now;
  let closed = false,
    stage = 'intro',
    frame = 0,
    lastTime = 0,
    elapsed = 0,
    hasFinished = false,
    cleanups = [],
    carried = 0,
    updateStation,
    audioCtx = null,
    toastUntil = 0,
    noticeEl,
    timerEl;
  const modal = element('dialog', 'ct-game-dialog');
  modal.dataset.game = id;
  let effectsOn = true;
  try {
    effectsOn = localStorage.getItem('christmas-town:effects') !== 'off';
  } catch {}
  modal.setAttribute('aria-label', game.title);
  document.body.append(modal);
  const shell = element('div', 'ctg-shell');
  modal.append(shell);

  const header = element('header', 'ctg-head'),
    heading = element('div', 'ctg-heading'),
    modeTag = element('span', 'ctg-tag', official ? '본경기' : ranked ? '기록 도전' : '연습');
  heading.append(modeTag, element('h2', '', game.title));
  header.append(heading);
  function leave() {
    if (
      official &&
      !hasFinished &&
      !window.confirm('공식 경기에서 나갈까요? 제출하지 않은 이번 기록은 남지 않아요.')
    )
      return;
    close();
  }
  const closeButton = button('닫기', leave, 'ctg-close');
  closeButton.setAttribute('aria-label', '게임 닫기');
  const audioButton = button(
    '',
    () => {
      effectsOn = !effectsOn;
      try {
        localStorage.setItem('christmas-town:effects', effectsOn ? 'on' : 'off');
      } catch {}
      setSoundLabel();
      if (effectsOn) {
        initAudio();
        cue('collect');
      }
    },
    'ctg-audio-toggle',
  );
  function setSoundLabel() {
    audioButton.textContent = effectsOn ? '효과음 켜짐' : '효과음 꺼짐';
    audioButton.setAttribute('aria-pressed', String(effectsOn));
  }
  setSoundLabel();
  const headerActions = element('div', 'ctg-header-actions');
  headerActions.append(audioButton, closeButton);
  header.append(headerActions);
  shell.append(header);
  const content = element('div', 'ctg-content');
  shell.append(content);
  const eventClock = timed ? element('p', 'ctg-event-countdown') : null;
  if (eventClock) header.after(eventClock);
  const gate = element('div', 'arcade-gate');
  const countdown = element('strong', 'arcade-count');
  countdown.setAttribute('role', 'status');
  gate.append(countdown);
  shell.append(gate);
  let launching = false;
  function start() {
    if (stage !== 'intro' || closed) return;
    stage = 'playing';
    modal.dataset.stage = stage;
    gate.remove();
    content.inert = false;
    updateStation?.startClock?.();
    initAudio();
    const fieldTarget = content.querySelector('canvas, svg');
    fieldTarget?.setAttribute('tabindex', '-1');
    fieldTarget?.focus({ preventScroll: true });
    frame = requestAnimationFrame(tick);
  }
  function arm() {
    countdown.hidden = true;
    const go = button(
      '시작',
      async () => {
        if (launching || closed || stage !== 'intro') return;
        launching = true;
        go.disabled = true;
        try {
          if ((await options.onStart?.()) !== false) {
            start();
            return;
          }
        } catch {}
        launching = false;
        go.disabled = false;
        go.textContent = '다시 시작';
        go.focus();
      },
      'arcade-start',
    );
    gate.append(go);
    go.focus({ preventScroll: true });
  }
  let eventTimer;
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    leave();
  });
  modal.showModal();

  function initAudio() {
    if (!effectsOn || audioCtx) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        audioCtx = new Audio();
        audioCtx.resume().catch(() => {});
      }
    } catch {}
  }
  function cue(type) {
    if (!effectsOn || !audioCtx || audioCtx.state === 'closed') return;
    const notes = {
      collect: [659, 880],
      win: [523, 659, 784],
      jump: [294, 392],
      miss: [262, 220],
      whistle: [740, 988],
      ready: [494],
    };
    const phrase = notes[type];
    if (!phrase) return;
    try {
      phrase.forEach((hz, i) => {
        const now = audioCtx.currentTime + i * 0.07,
          o = audioCtx.createOscillator(),
          g = audioCtx.createGain();
        o.type = 'sine';
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.055, now + 0.014);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start(now);
        o.stop(now + 0.16);
      });
    } catch {}
  }
  function listen(target, name, fn, opts) {
    target.addEventListener(name, fn, opts);
    cleanups.push(() => target.removeEventListener(name, fn, opts));
  }
  function close() {
    if (closed) return;
    if (stage !== 'intro' && !hasFinished) sendGame({ status: 'left' });
    closed = true;
    clearInterval(eventTimer);
    cancelAnimationFrame(frame);

    for (const f of cleanups) f();
    cleanups = [];
    if (audioCtx) audioCtx.close().catch(() => {});
    modal.close();
    modal.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    onClose?.();
  }

  const canInput = () =>
    !closed && !hasFinished && stage === 'playing' && (!timed || now() < round.endsAt);
  function settle() {
    if (hasFinished || closed) return;
    if (stage === 'intro' || now() > round.endsAt + ROUND_RESULT_GRACE_MS)
      return timeOut(stage === 'settle' && id === 'starlight');
    if (stage === 'playing') {
      stage = 'settle';
      eventClock.textContent = '마지막 동작 확인 중';
      if (!updateStation?.settle?.()) timeOut();
    }
  }
  function timeOut(technical = false) {
    if (closed || hasFinished) return;
    if (stage === 'playing') sendGame({ status: 'left' });
    hasFinished = true;
    stage = 'finished';

    cancelAnimationFrame(frame);

    clearInterval(eventTimer);
    for (const cleanup of cleanups.splice(0)) cleanup();
    modal.classList.remove('ob-dialog');
    if (eventClock) eventClock.textContent = technical ? '측정 중단' : '시간 종료';
    if (options.party && official)
      Promise.resolve(
        onFinish?.({
          status: technical ? 'technical' : 'miss',
          rawScore: 0,
          seconds: elapsed,
          detail: technical ? '별빛 측정 중단' : '시간 종료',
        }),
      ).catch(() => {});
    const box = element('div', 'ctg-intro');
    box.append(
      element(
        'h3',
        'ctg-result-title',
        technical ? '별빛 측정이 중단됐어요' : '제한 시간이 끝났어요.',
      ),
      element(
        'p',
        'ctg-how',
        technical
          ? options.party
            ? '진행자에게 재경기를 요청해 주세요.'
            : '다시 도전해 주세요.'
          : '경기 시간이 끝났어요.',
      ),
      button(options.party ? '돌아가기' : '마을로 돌아가기', close, 'ctg-primary'),
    );
    content.replaceChildren(box);
  }
  function updateEventClock() {
    if (closed || hasFinished) return;
    const stamp = now();
    if (stamp >= round.endsAt) return settle();
    if (stage === 'intro' && stamp < round.startsAt) {
      eventClock.hidden = true;
      showCountdown(countdown, startLabel(round.startsAt, stamp, game.title));
    } else {
      eventClock.hidden = false;
      if (stage === 'intro') start();
      const seconds = Math.ceil((round.endsAt - Math.max(stamp, round.startsAt)) / 1000);
      eventClock.textContent =
        '남은 시간 ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }
  }

  function rankedTime() {
    return updateStation?.rankSeconds?.() ?? elapsed;
  }
  function showResult(award, summary, recap, rankSecondsOverride, metrics = {}) {
    if (closed || hasFinished) return;
    if (timed && now() > round.endsAt + ROUND_RESULT_GRACE_MS) return timeOut();
    clearInterval(eventTimer);
    if (eventClock) eventClock.textContent = '경기 완료';
    hasFinished = true;
    stage = modal.dataset.stage = 'finished';

    cue('win');
    const seconds = Math.min(
        timed ? (round.endsAt - round.startsAt) / 1000 : Infinity,
        Math.max(
          0.1,
          Math.round(
            (Number.isFinite(rankSecondsOverride) ? rankSecondsOverride : rankedTime()) * 10,
          ) / 10,
        ),
      ),
      score = clamp(Math.round(award), 0, 100);
    const rawScore = Number.isFinite(metrics.rawScore) ? Math.round(metrics.rawScore) : undefined;

    if (official) sendGame({ finished: true });
    for (const dispose of cleanups.splice(0)) dispose();
    modal.classList.remove('ob-dialog');
    modal.scrollTop = 0;
    if (closed) return;
    content.replaceChildren();
    const img = element('img', 'ctg-result-art');
    const reachedManger = id === 'starlight' && rawScore === STAR_FINISH_METRES * 10;
    img.src = reachedManger ? asset('art/nativity-puzzle.webp') : game.image;
    img.alt = reachedManger ? '베들레헴 구유에 누우신 아기 예수님과 마리아, 요셉, 목자들' : '';
    const box = element('div', 'ctg-intro');
    box.append(element('h3', 'ctg-result-title', summary));
    const summaryRow = element('div', 'ctg-result-grid');
    for (const [name, value] of [
      [
        id === 'starlight' ? '멈춘 거리' : ranked ? '획득 점수' : '연습 점수',
        formatRecord(rawScore ?? score, id),
      ],

      ['플레이 시간', seconds + '초'],
    ]) {
      const cell = element('div');
      cell.append(element('span', '', name), element('strong', '', value));
      summaryRow.append(cell);
    }
    box.append(summaryRow);
    if (recap) box.append(recap);
    const receipt = element('p', 'ctg-how', ranked ? '기록을 저장하고 있어요.' : '');
    receipt.setAttribute('role', 'status');
    box.append(
      receipt,
      button(options.party ? '돌아가기' : '마을로 돌아가기', close, 'ctg-primary'),
    );
    let retryRun = null;
    if (!official && options.onRetry) {
      retryRun = button(
        mode === 'practice' ? '다시 연습' : '재도전',
        () => {
          close();
          options.onRetry();
        },
        'ctg-sub-button ctg-retry',
      );
      retryRun.disabled = ranked;
      box.append(retryRun);
      if (mode === 'practice')
        box.append(
          button(
            '도전',
            () => {
              close();
              options.onRetry('challenge');
            },
            'ctg-primary',
          ),
        );
    }
    content.append(img, box);
    if (ranked) {
      let busy = false,
        saved = false;
      const retrySave = button('기록 다시 저장', submit, 'ctg-sub-button ctg-retry');
      retrySave.hidden = true;
      box.append(retrySave);
      async function submit() {
        if (busy || saved || closed) return;
        busy = true;
        retrySave.hidden = true;
        receipt.textContent = '기록을 저장하고 있어요.';
        try {
          const result = await onFinish?.({
            gameId: id,
            score,
            seconds,

            ...(id === 'tower'
              ? { floors: metrics.floors }
              : { rulesVersion: gameRulesVersion(id) }),
            ...(rawScore === undefined ? {} : { rawScore }),
          });
          if (result?.ok === false)
            throw new Error(result.error || '서버 연결을 확인한 뒤 다시 저장해 주세요.');
          saved = true;
          if (!closed) {
            receipt.textContent =
              (result?.improved ? '개인 최고 기록을 세웠어요!' : '경기 기록을 저장했어요.') +
              (Number.isFinite(result?.bestScore)
                ? ' 종목 최고 ' + formatRecord(result.bestScore, id)
                : '');
            if (retryRun) retryRun.disabled = false;
            if (options.ranking) {
              const list = element('section', 'ctg-standings');
              list.innerHTML = '<b>종목별 최고 기록</b>' + options.ranking();
              box.append(list);
            }
          }
        } catch (error) {
          if (!closed) {
            receipt.textContent = error.message || '연결을 확인한 뒤 다시 저장해 주세요.';
            retrySave.hidden = false;
          }
        } finally {
          busy = false;
        }
      }
      submit();
    }
  }
  function announce(text, duration = 2.5) {
    if (!noticeEl) return;
    noticeEl.textContent = text;
    toastUntil = performance.now() + duration * 1000;
  }

  function sendGame(extra = {}) {
    if (official && !closed) onMove?.({ id, roundId, x: 0.5, y: 0.5, progress: carried, ...extra });
  }
  function prepare() {
    modal.dataset.stage = 'ready';
    content.inert = true;
    const hud = element('div', 'ctg-hud'),
      status = element('strong'),
      progressEl = element('span');
    timerEl = element('span', 'ctg-clock', '0초');
    hud.append(status, progressEl, timerEl);
    const field = element('div', 'ctg-field'),
      footer = element('div', 'ctg-controls');
    noticeEl = element('div', 'ctg-notice');
    noticeEl.setAttribute('role', 'status');
    content.replaceChildren(hud, field, noticeEl, footer);
    updateStation = stations[id]({
      field,
      footer,
      element,
      button,
      announce,
      seed: roundSeed,
      profile,
      mode,
      official,
      canInput,
      party: !!options.party,
      onCleanup: (fn) => cleanups.push(fn),
      effectsEnabled: () => effectsOn,
      autoStart: true,
      finish: (score, summary, recap, seconds, metrics) =>
        showResult(score, summary, recap, seconds, metrics),
      progress(title, value, total) {
        carried = value;
        status.textContent = title;
        progressEl.textContent = value + ' / ' + total;
        if (stage === 'playing') sendGame();
      },
    });
    listen(document, 'visibilitychange', () => {
      lastTime = 0;
    });
    if (id === 'gifts') updateStation(0);
  }
  function tick(t) {
    if (closed || hasFinished) return;
    if (timed && now() >= round.endsAt) {
      settle();
      if (closed || hasFinished) return;
    }
    const delta = lastTime && !document.hidden ? clamp((t - lastTime) / 1000, 0, 0.25) : 0;
    lastTime = t;
    elapsed += delta;
    timerEl.textContent = Math.floor(rankedTime()) + '초';
    if (document.hidden) {
      frame = requestAnimationFrame(tick);
      return;
    }
    try {
      updateStation?.(delta);
    } catch (error) {
      if (id !== 'starlight') throw error;
      console.error('starlight', error);
      return timeOut(true);
    }
    if (closed || hasFinished) return;
    if (toastUntil && t > toastUntil) {
      noticeEl.textContent = '';
      toastUntil = 0;
    }
    frame = requestAnimationFrame(tick);
  }
  prepare();
  if (timed) {
    eventTimer = setInterval(updateEventClock, 40);
    updateEventClock();
  } else if (options.manualStart || (options.party && mode === 'practice')) arm();
  else start();
  return {
    update() {
      if (timed && !closed && !hasFinished) updateEventClock();
    },
    close,
  };
}
