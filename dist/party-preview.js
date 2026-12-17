import { validRoll } from './journey-tiles.js';
// Same command contract as the Firebase session, confined to one rehearsal tab.
export function rehearsalGateway(id) {
  const key = 'christmas-town:journey404:preview';
  let saved = { state: null, inputs: {}, bank: [] },
    update;
  try {
    saved = JSON.parse(sessionStorage.getItem(key)) || saved;
  } catch {}
  const publish = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(saved));
    } catch {}
    update?.({ ...saved, control: true });
  };
  return {
    now: Date.now,
    subscribe(fn) {
      update = fn;
      publish();
      return () => {
        update = null;
      };
    },
    async create(state, bank) {
      saved = { state, bank, inputs: {} };
      publish();
    },
    async commit(expected, state) {
      if (expected.revision !== saved.state.revision || expected.phaseId !== saved.state.phaseId)
        throw Error('진행 상황이 바뀌었어요.');
      if (state.phaseId !== expected.phaseId) saved.inputs = {};
      saved.state = state;
      publish();
    },
    async submit(expected, type, value) {
      const { state, inputs } = saved;
      if (
        expected.phaseId !== state.phaseId ||
        inputs[type]?.[id] ||
        (state.paused && type !== 'results')
      )
        throw Error('이미 접수됐거나 마감된 동작이에요.');
      if (
        ['starts', 'results'].includes(type) &&
        (state.phase !== 'game' ||
          !state.attempts[id] ||
          value.attemptId !== state.attempts[id] ||
          (type === 'results' && inputs.starts?.[id]?.attemptId !== value.attemptId))
      )
        throw Error('지난 경기의 기록이에요.');
      if (
        type === 'rolls' &&
        (state.phase !== 'board' ||
          state.paths[state.roster[id]]?.rep !== id ||
          !validRoll(
            state.teams.find((t) => t.id === state.roster[id]),
            value,
          ))
      )
        throw Error('이동 경로를 확인해 주세요.');
      if (type === 'answers' && Date.now() > state.endsAt) throw Error('답변 시간이 끝났어요.');
      saved.inputs = { ...inputs, [type]: { [id]: value } };
      publish();
    },
  };
}
