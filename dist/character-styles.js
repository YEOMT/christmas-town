// Stable wire IDs also let the old solo and event profiles keep their outfits.
export const MODELS = [
  ['human', '남자'],
  ['girl', '여자'],
  ['robot', '로봇'],
  ['cat', '고양이'],
  ['dog', '강아지'],
  ['rabbit', '토끼'],
];
export const isPerson = (id) => id === 'human' || id === 'girl';
export const isAnimal = (id) => id === 'cat' || id === 'dog' || id === 'rabbit';
export const currentModel = (id) => (id === 'fox' ? 'cat' : id === 'bear' ? 'dog' : id);
export const COATS = [
  ['duffle', '더플코트'],
  ['knit', '눈꽃 니트'],
  ['cape', '겨울 망토'],
  ['quilt', '누빔 패딩'],
  ['parka', '후드 파카'],
  ['cardigan', '아가일 가디건'],
  ['overalls', '코듀로이 멜빵'],
  ['pea', '금장 피코트'],
  ['varsity', '야구 점퍼'],
  ['tux', '벨벳 재킷'],
  ['dress', '눈꽃 드레스'],
  ['pinafore', '리본 원피스'],
];
export const modelDefaults = {
  human: {
    hat: 'santa',
    hairStyle: 'short',
    hair: '#4c3441',
    color: '#ce5d56',
    coat: 'duffle',
    trim: '#e1b76e',
    accessory: 'scarf',
  },
  girl: {
    hat: 'beret',
    hairStyle: 'braid',
    hair: '#72504c',
    color: '#9d405a',
    coat: 'dress',
    trim: '#f4e9cc',
    accessory: 'brooch',
  },
  robot: {
    hat: 'none',
    fur: '#f1ebd6',
    hair: '#64f6ed',
    marking: 'plain',
    color: '#599498',
    coat: 'quilt',
    trim: '#e5bd6d',
    accessory: 'scarf',
  },
  cat: {
    fur: '#a1a6b8',
    hat: 'headband',
    color: '#a285ad',
    trim: '#f4e9cc',
    coat: 'pinafore',
    accessory: 'none',
  },
  dog: {
    fur: '#cf9b70',
    hat: 'beanie',
    color: '#648d79',
    trim: '#e1b76e',
    coat: 'varsity',
    accessory: 'satchel',
  },
  rabbit: {
    fur: '#ead8b9',
    hat: 'none',
    color: '#db91a0',
    trim: '#f4e9cc',
    coat: 'knit',
    accessory: 'bow',
  },
};
const set = (id, label, hat, coat, accessory, color, trim, extra = {}) => ({
  id,
  label,
  look: { hat, coat, accessory, color, trim, ...extra },
});
const custom = {
  human: [
    set('skate', '스케이트부', 'beanie', 'varsity', 'none', '#566581', '#f4e9cc', {
      hairStyle: 'tuft',
    }),
    set('piano', '피아니스트', 'none', 'tux', 'bow', '#648d79', '#e1b76e', { hairStyle: 'short' }),
    set('trail', '숲길 탐험가', 'earmuffs', 'parka', 'camera', '#be8a55', '#45576c', {
      hairStyle: 'curl',
    }),
    set('delivery', '산타 우체부', 'santa', 'pea', 'satchel', '#ce5d56', '#f4e9cc', {
      hairStyle: 'short',
    }),
  ],
  girl: [
    set('choir', '성탄 합창단', 'beret', 'dress', 'brooch', '#9d405a', '#f4e9cc', {
      hairStyle: 'braid',
    }),
    set('snow', '눈꽃 요정', 'headband', 'dress', 'none', '#6e9db8', '#f4e9cc', {
      hairStyle: 'curl',
    }),
    set('bakery', '쿠키 가게', 'none', 'pinafore', 'satchel', '#be8a55', '#8c4e53', {
      hairStyle: 'tuft',
    }),
    set('berry', '딸기 라떼', 'earmuffs', 'quilt', 'scarf', '#db91a0', '#f4e9cc', {
      hairStyle: 'bob',
    }),
  ],
  robot: [
    set('mint', '민트 전구', 'none', 'quilt', 'scarf', '#599498', '#e5bd6d', {
      marking: 'plain',
      fur: '#f1ebd6',
      hair: '#64f6ed',
    }),
    set('heart', '하트 배달', 'santa', 'varsity', 'satchel', '#ce5d56', '#f4e9cc', {
      marking: 'patch',
      fur: '#ffd2be',
      hair: '#ff85a3',
    }),
    set('moon', '달빛 탐사', 'none', 'overalls', 'camera', '#566581', '#e1b76e', {
      marking: 'speckles',
      fur: '#bfcff0',
      hair: '#ffe477',
    }),
    set('carol', '캐럴 연주', 'antlers', 'tux', 'bow', '#648d79', '#f4e9cc', {
      marking: 'blaze',
      fur: '#c5e1d0',
      hair: '#baff91',
    }),
  ],
};
export function styleSets(id, common) {
  return custom[id] || common;
}
export const robotOptions = {
  hair: [
    ['#64f6ed', '민트'],
    ['#ff85a3', '분홍'],
    ['#ffe477', '레몬'],
    ['#baff91', '연두'],
    ['#f7fbff', '눈빛'],
    ['#90b9ff', '하늘'],
    ['#e4a3ff', '보라'],
    ['#ff9564', '주황'],
  ],
  fur: [
    ['#f1ebd6', '아이보리'],
    ['#bfcff0', '은하수'],
    ['#ffd2be', '살구'],
    ['#c5e1d0', '박하'],
    ['#e3a13b', '황금'],
    ['#d97964', '석류'],
    ['#617997', '남색'],
    ['#4d515d', '흑연'],
  ],
  marking: [
    ['plain', '반짝 눈'],
    ['blaze', '웃는 눈'],
    ['patch', '하트 눈'],
    ['speckles', '별빛 눈'],
  ],
};
export function optionsFor(id, key, options) {
  if (id === 'robot' && robotOptions[key]) return robotOptions[key];
  if (key === 'hairStyle' && id === 'girl')
    return [
      ['braid', '리본 양갈래'],
      ['bob', '둥근 단발'],
      ['curl', '물결 웨이브'],
      ['tuft', '포니테일'],
      ['short', '옆 가르마'],
      ['sweep', '빗어 넘긴 머리'],
      ['crop', '짧은 커트'],
    ];
  if (key === 'coat') {
    const first =
      id === 'girl'
        ? ['dress', 'pinafore', 'cape', 'cardigan']
        : id === 'human'
          ? ['varsity', 'tux', 'duffle', 'pea']
          : ['knit', 'parka', 'overalls', 'quilt'];
    return [
      ...first.map((k) => COATS.find(([v]) => v === k)),
      ...COATS.filter(([v]) => !first.includes(v)),
    ];
  }
  return options;
}

export const DEFAULT_LOOK = {
  species: 'human',
  fur: '#cf9b70',
  marking: 'plain',
  skin: '#f2c5a5',
  hair: '#4c3441',
  color: '#ce5d56',
  trim: '#e1b76e',
  hat: 'santa',
  hairStyle: 'short',
  coat: 'duffle',
  accessory: 'scarf',
  eyes: 'spark',
  frames: 'none',
};
export const LOOK_OPTIONS = {
  species: MODELS,
  fur: [
    ['#cf9b70', '비스킷'],
    ['#ead8b9', '바닐라'],
    ['#8f776c', '코코아'],
    ['#a1a6b8', '은회색'],
    ['#6b6475', '먹빛'],
    ['#c98451', '귤빛'],
    ['#bc959c', '딸기 우유'],
    ['#b6a995', '밀크티'],
  ],
  marking: [
    ['plain', '단색'],
    ['blaze', '가운데 줄'],
    ['patch', '눈가 얼룩'],
    ['speckles', '점박이'],
  ],
  hairStyle: [
    ['short', '단정한 앞머리'],
    ['bob', '둥근 단발'],
    ['curl', '보송한 곱슬'],
    ['braid', '양갈래 땋기'],
    ['tuft', '삐죽 웨이브'],
    ['sweep', '빗어 넘긴 머리'],
    ['crop', '짧은 커트'],
  ],
  hat: [
    ['santa', '산타 모자'],
    ['beanie', '방울 니트'],
    ['beret', '베레모'],
    ['earmuffs', '털 귀마개'],
    ['antlers', '사슴 뿔'],
    ['headband', '리본 머리띠'],
    ['none', '모자 벗기'],
  ],
  coat: COATS,
  eyes: [
    ['spark', '초롱초롱'],
    ['round', '동그란 눈'],
    ['gentle', '차분한 눈'],
    ['happy', '웃는 눈'],
  ],
  frames: [
    ['none', '안경 없음'],
    ['round', '둥근 테'],
    ['square', '사각 테'],
    ['wire', '금빛 금속 테'],
  ],
  accessory: [
    ['scarf', '줄무늬 목도리'],
    ['glasses', '동그란 안경'],
    ['satchel', '메신저 가방'],
    ['bow', '나비넥타이'],
    ['brooch', '호랑가시 브로치'],
    ['camera', '필름 카메라'],
    ['none', '소품 빼기'],
  ],
  skin: [
    ['#ffe0c7', '아이보리'],
    ['#f2c5a5', '복숭아'],
    ['#e5ae88', '살구'],
    ['#d49674', '꿀빛'],
    ['#bc855f', '구리빛'],
    ['#a66c53', '캐러멜'],
    ['#885941', '밤빛'],
    ['#694636', '진한 밤빛'],
    ['#f9d5bd', '크림빛'],
    ['#dc967e', '장밋빛'],
    ['#92654c', '시나몬'],
    ['#503731', '에스프레소'],
  ],
  hair: [
    ['#4c3441', '흑갈색'],
    ['#413e49', '먹빛'],
    ['#72504c', '밀크초콜릿'],
    ['#ac6b49', '적갈색'],
    ['#bf9564', '헤이즐넛'],
    ['#ddc292', '금발'],
    ['#d9d0c3', '은빛'],
    ['#997792', '자두빛'],
    ['#597782', '푸른 잿빛'],
    ['#271e21', '짙은 흑갈색'],
    ['#d7a272', '밝은 갈색'],
    ['#77777c', '회색'],
    ['#adb9c7', '은회색'],
    ['#fff9ed', '백발'],
    ['#753c58', '포도빛'],
  ],
  color: [
    ['#ce5d56', '홀리 레드'],
    ['#9d405a', '크랜베리'],
    ['#db91a0', '겨울 장미'],
    ['#be8a55', '캐러멜'],
    ['#e5bd6d', '꿀빛'],
    ['#a6b688', '세이지'],
    ['#648d79', '전나무'],
    ['#599498', '민트'],
    ['#6e9db8', '눈꽃 파랑'],
    ['#566581', '밤하늘'],
    ['#a285ad', '라일락'],
    ['#ddd3ba', '바닐라'],
  ],
  trim: [
    ['#e1b76e', '샴페인'],
    ['#f4e9cc', '크림'],
    ['#e98c88', '산호'],
    ['#8cc5ad', '민트'],
    ['#98bdd7', '서리'],
    ['#ad97c8', '라벤더'],
    ['#8c4e53', '포도주'],
    ['#45576c', '남색'],
  ],
};
const values = Object.fromEntries(
  ['species', 'marking', 'hat', 'hairStyle', 'coat', 'accessory', 'eyes', 'frames'].map((k) => [
    k,
    new Set(LOOK_OPTIONS[k].map((o) => o[0])),
  ]),
);

// Both networked and local players use the same validation and migration.
const validColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export function normalizeLook(p = {}, prior = {}) {
  const requested = currentModel(p.species),
    previous = currentModel(prior.species);
  const species = values.species.has(requested)
    ? requested
    : values.species.has(previous)
      ? previous
      : DEFAULT_LOOK.species;
  const defaults = modelDefaults[species];
  const result = { species };
  for (const name of ['skin', 'hair', 'color', 'trim', 'fur']) {
    result[name] = validColor(p[name])
      ? p[name]
      : validColor(prior[name])
        ? prior[name]
        : (defaults[name] ?? DEFAULT_LOOK[name]);
  }
  for (const [name, allowed] of Object.entries(values)) {
    if (name === 'species') continue;
    result[name] = allowed.has(p[name])
      ? p[name]
      : allowed.has(prior[name])
        ? prior[name]
        : (defaults[name] ?? DEFAULT_LOOK[name]);
  }
  if (result.accessory === 'glasses') {
    result.frames = 'round';
    result.accessory = 'none';
  }
  return result;
}
