import { activeGame, SUBMISSION_GRACE } from './party-core.js';
import { openGame } from './games.js';
import { openSnowGame } from './snow-games.js';

// The claim is written BEFORE the first frame. Never launch from an observed claim:
// it can be a different tab or a refresh of an interrupted attempt.
export function gameRunner(net, id, getProfile, notice) {
  let practicing = false,
    active,
    launching = '',
    retry,
    tryAfter = 0,
    phase = '',
    queue = null,
    posting = false;
  const store = (key, value) => {
    try {
      value ? sessionStorage.setItem(key, JSON.stringify(value)) : sessionStorage.removeItem(key);
    } catch {}
  };
  const read = (k) => {
    try {
      return JSON.parse(sessionStorage.getItem(k));
    } catch {
      return null;
    }
  };
  function reset() {
    phase = '';
    launching = '';
    clearTimeout(retry);
    tryAfter = 0;
    posting = false;
    queue = null;
    const old = active;
    active = null;
    old?.close();
  }
  function run(s, practice, done) {
    const g = activeGame(s);
    let completed = false;
    practicing = practice;
    const options = {
      id: g.id,
      seed: s.seed ?? 1,
      now: net.now,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      mode: practice ? 'practice' : 'official',
      profile: getProfile(),
      party: true,
      round: { startsAt: s.startsAt, endsAt: s.endsAt, id: s.phaseId, layoutSeed: s.seed },
      onFinish: (result) => {
        completed = true;
        practicing = false;
        return done(result);
      },
      onClose: () => {
        active = null;
        if (practice && !completed && phase === s.phaseId) done();
        if (!practice && !completed && phase === s.phaseId)
          done({
            status: 'left',
            rawScore: 0,
            seconds: 0,
            detail: '경기 도중 창이 닫혔어요.',
          });
      },
    };
    active = ['ski', 'reaction', 'bowling'].includes(g.id)
      ? openSnowGame(options)
      : openGame(options);
  }
  function sync({ state: s, inputs }) {
    if (phase !== s?.phaseId) {
      reset();
      phase = s?.phaseId || '';
    }
    if (s?.phase !== 'game' || !s.attempts[id]) return;
    const attemptId = s.attempts[id],
      key = 'journey:receipt:' + s.sessionId + ':' + id;
    if (inputs.results?.[id]) {
      // A receipt remains final even as Firebase clears the previous phase's input subtree.
      launching = attemptId;
      clearTimeout(retry);
      store(key, null);
      return;
    }
    if (s.gameId === 'reaction' && !s.readyIds?.includes(id)) return;
    const current = () => phase === s.phaseId;
    const post = async () => {
      if (posting || !queue || !current() || net.now() > s.endsAt + SUBMISSION_GRACE)
        return { ok: false };
      // A reload or early exit during the countdown creates a technical
      // receipt before RTDB opens the results window. Persist it now and
      // submit once after the synchronized start, just like an in-game finish.
      const wait = s.startsAt - net.now();
      if (wait > 0) {
        clearTimeout(retry);
        retry = setTimeout(post, wait + 100);
        return { ok: false, error: '시작 신호에 맞춰 기록을 보낼게요.' };
      }
      posting = true;
      try {
        await net.submit(s, 'results', queue);
        if (current()) {
          store(key, null);
          queue = null;
          notice('기록을 접수했어요.');
        }
        return { ok: true };
      } catch {
        if (current()) {
          notice('연결을 확인하고 있어요. 같은 기록을 다시 보냅니다.');
          clearTimeout(retry);
          retry = setTimeout(post, 1300);
        }
        return { ok: false, error: '기록을 다시 보내고 있어요.' };
      } finally {
        if (current()) posting = false;
      }
    };
    const finish = (result) => {
      if (!current()) return { ok: false };
      if (!queue) {
        queue = {
          attemptId,
          gameId: s.gameId,
          rulesVersion: s.rulesVersion,
          rawScore: result.rawScore ?? 0,
          seconds: Math.min(activeGame(s).seconds, Math.max(0, result.seconds || 0)),
          status: result.status || 'ok',
          detail: (result.detail || '').slice(0, 80),
        };
        store(key, queue);
      }
      return post();
    };
    if (launching === attemptId) return;
    if (inputs.starts?.[id]) {
      const saved = read(key);
      if (saved?.attemptId === attemptId) {
        launching = attemptId;
        if (saved.running)
          finish({ status: 'technical', detail: '새로고침으로 측정이 중단됐어요.' });
        else {
          queue = saved;
          post();
        }
      }
      return;
    }
    if (s.paused || net.now() >= s.endsAt || net.now() < s.startsAt - 4000 || net.now() < tryAfter)
      return;
    launching = attemptId;
    net
      .submit(s, 'starts', { attemptId })
      .then(() => {
        if (!current()) return;
        store(key, { attemptId, running: true });
        if (
          net.now() >= s.endsAt ||
          document.hidden ||
          (s.gameId === 'reaction' && net.now() > s.startsAt + 300)
        )
          return finish({ status: 'technical', detail: '시작 화면을 제때 표시하지 못했어요.' });
        try {
          run(s, false, finish);
        } catch {
          return finish({ status: 'technical', detail: '경기 화면을 열지 못했어요.' });
        }
      })
      .catch(() => {
        if (current()) {
          if (net.now() >= s.startsAt) notice('경기 입장을 확인하고 있어요.');
          if (read(key)?.attemptId !== attemptId) {
            launching = '';
            tryAfter = net.now() + 750;
          }
        }
      });
  }
  return {
    practicing: () => !!active && practicing,
    sync,
    reset,
    practice(s, done) {
      if (!active)
        run(s, true, (result) => {
          done(!!result);
          return { ok: true };
        });
    },
  };
}
