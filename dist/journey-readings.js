import { NATIVITY_TRANSLATION } from './nativity-texts.js';
function scene(art, reference, passage, ...verses) {
  const [book, chap, sec] = passage.split('.');
  return {
    art,
    reference,
    verses,
    translation: NATIVITY_TRANSLATION,
    source:
      'https://www.bskorea.or.kr/bible/korbibReadpage.php?version=GAE&book=' +
      book +
      '&chap=' +
      chap +
      '&sec=' +
      sec,
  };
}
// Only introductions are sequential. After-answer readings are keyed by one-based question number.
export const CHAPTERS = [
  {
    scenes: [
      scene('creation', '창세기 1:1', 'gen.1.1', '태초에 하나님이 천지를 창조하시니라'),
      scene(
        'fall',
        '창세기 3:6',
        'gen.3.6',
        '여자가 그 나무를 본즉 먹음직도 하고 보암직도 하고 지혜롭게 할 만큼 탐스럽기도 한 나무인지라 여자가 그 열매를 따먹고 자기와 함께 있는 남편에게도 주매 그도 먹은지라',
      ),
    ],
  },
  {
    scenes: [
      scene(
        'first-promise',
        '창세기 3:15',
        'gen.3.15',
        '내가 너로 여자와 원수가 되게 하고 네 후손도 여자의 후손과 원수가 되게 하리니 여자의 후손은 네 머리를 상하게 할 것이요 너는 그의 발꿈치를 상하게 할 것이니라 하시고',
      ),
    ],
    after: {
      1: scene(
        'noah',
        '창세기 7:17',
        'gen.7.17',
        '홍수가 땅에 사십 일 동안 계속된지라 물이 많아져 방주가 땅에서 떠올랐고',
      ),
      2: scene(
        'abraham',
        '창세기 15:5',
        'gen.15.5',
        '그를 이끌고 밖으로 나가 이르시되 하늘을 우러러 뭇별을 셀 수 있나 보라 또 그에게 이르시되 네 자손이 이와 같으리라',
      ),
      3: scene(
        'exodus',
        '출애굽기 14:21~22',
        'exo.14.21',
        '모세가 바다 위로 손을 내밀매 여호와께서 큰 동풍이 밤새도록 바닷물을 물러가게 하시니 물이 갈라져 바다가 마른 땅이 된지라',
        '이스라엘 자손이 바다 가운데를 육지로 걸어가고 물은 그들의 좌우에 벽이 되니',
      ),
      4: scene(
        'sinai',
        '출애굽기 34:28',
        'exo.34.28',
        '모세가 여호와와 함께 사십 일 사십 야를 거기 있으면서 떡도 먹지 아니하였고 물도 마시지 아니하였으며 여호와께서는 언약의 말씀 곧 십계명을 그 판들에 기록하셨더라',
      ),
    },
  },
  {
    scenes: [
      scene(
        'king',
        '사무엘하 7:13',
        '2sa.7.13',
        '그는 내 이름을 위하여 집을 건축할 것이요 나는 그의 나라 왕위를 영원히 견고하게 하리라',
      ),
    ],
  },
  {
    scenes: [
      scene(
        'prophecy',
        '미가 5:2',
        'mic.5.2',
        '베들레헴 에브라다야 너는 유다 족속 중에 작을지라도 이스라엘을 다스릴 자가 네게서 내게로 나올 것이라 그의 근본은 상고에, 영원에 있느니라',
      ),
    ],
  },
  {
    scenes: [
      scene(
        'nativity',
        '누가복음 2:11',
        'luk.2.11',
        '오늘 다윗의 동네에 너희를 위하여 구주가 나셨으니 곧 그리스도 주시니라',
      ),
    ],
    after: {
      2: scene(
        'disciples',
        '마가복음 3:14',
        'mrk.3.14',
        '이에 열둘을 세우셨으니 이는 자기와 함께 있게 하시고 또 보내사 전도도 하며',
      ),
      3: scene(
        'cross',
        '고린도전서 15:3',
        '1co.15.3',
        '내가 받은 것을 먼저 너희에게 전하였노니 이는 성경대로 그리스도께서 우리 죄를 위하여 죽으시고',
      ),
      4: scene(
        'resurrection',
        '고린도전서 15:4',
        '1co.15.4',
        '장사 지낸 바 되셨다가 성경대로 사흘 만에 다시 살아나사',
      ),
    },
  },
];
export const ERAS = ['', '창조와 타락', '첫 언약', '왕의 언약', '선지자들의 예언', '약속의 성취'];
export const CLOSING = {
  verse: scene(
    'john316',
    '요한복음 3:16',
    'jhn.3.16',
    '하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니 이는 그를 믿는 자마다 멸망하지 않고 영생을 얻게 하려 하심이라',
  ),
  prayer: {
    title: '영접기도문',
    text: '주 예수님, 저는 죄인입니다.\n\n예수님께서 내 죄를 위해서 십자가에서 죽으시고\n3일 만에 다시 사신 것을 내가 믿습니다.\n\n지금 이 시간 내 마음속에 오셔서\n영원토록 나를 다스려주세요.\n\n예수님 이름으로 기도합니다. 아멘.',
  },
  farewell: {
    art: 'john316',
    title: '여정의 끝',
    text: '함께해 주셔서 고맙습니다. 예수님의 사랑과 평화가 여러분과 늘 함께하기를 기도합니다. 기쁜 성탄 보내세요!',
  },
};
export const closingSteps = Object.keys(CLOSING);
export const afterAnswer = (s) => CHAPTERS[s.chapter - 1]?.after?.[s.index + 1];
export const isFollowUp = (s) =>
  s.phase === 'verse' && s.sceneIndex > 0 && !!CHAPTERS[s.chapter - 1]?.after;
export function currentScene(s) {
  if (s.phase === 'epilogue') return CLOSING[s.closingStep] ?? CLOSING.verse;
  if (isFollowUp(s)) {
    if (s.sceneIndex !== s.index + 1 || s.quiz.length !== s.sceneIndex || !afterAnswer(s))
      throw Error('말씀 순서를 확인해 주세요.');
    return afterAnswer(s);
  }
  return CHAPTERS[s.chapter - 1].scenes[s.sceneIndex];
}
