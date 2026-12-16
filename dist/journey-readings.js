import { NATIVITY_TEXTS, NATIVITY_TRANSLATION } from './nativity-texts.js';
// 대한성서공회 성경전서 개역개정판. Site owner confirmed permission for web publication.
// Each tuple keeps the editorial heading separate from the passage and its source.
const readings = [
  [
    '약속의 시작',
    '창세기 3:15',
    [
      '내가 너로 여자와 원수가 되게 하고 네 후손도 여자의 후손과 원수가 되게 하리니 여자의 후손은 네 머리를 상하게 할 것이요 너는 그의 발꿈치를 상하게 할 것이니라 하시고',
    ],
  ],
  [
    '족장 · 별 아래의 약속',
    '창세기 22:18',
    [
      '또 네 씨로 말미암아 천하 만민이 복을 받으리니 이는 네가 나의 말을 준행하였음이니라 하셨다 하니라',
    ],
  ],
  [
    '다윗 왕국 · 영원한 왕국',
    '사무엘하 7:16',
    ['네 집과 네 나라가 내 앞에서 영원히 보전되고 네 왕위가 영원히 견고하리라 하셨다 하라'],
  ],
  ['선지자 · 오실 평강의 왕', '이사야 9:6', [NATIVITY_TEXTS[0]]],
  [
    '구약 말기 · 길을 준비하는 소리',
    '말라기 3:1',
    [
      '만군의 여호와가 이르노라 보라 내가 내 사자를 보내리니 그가 내 앞에서 길을 준비할 것이요 또 너희가 구하는 바 주가 갑자기 그의 성전에 임하시리니 곧 너희가 사모하는 바 언약의 사자가 임하실 것이라',
    ],
  ],
  [
    '탄생 예고 · 다윗의 왕위를 이으실 분',
    '누가복음 1:32~33',
    [
      '그가 큰 자가 되고 지극히 높으신 이의 아들이라 일컬어질 것이요 주 하나님께서 그 조상 다윗의 왕위를 그에게 주시리니',
      '영원히 야곱의 집을 왕으로 다스리실 것이며 그 나라가 무궁하리라',
    ],
  ],
  [
    '탄생 · 우리에게 오신 구주',
    '누가복음 2:10~11',
    [
      '천사가 이르되 무서워하지 말라 보라 내가 온 백성에게 미칠 큰 기쁨의 좋은 소식을 너희에게 전하노라',
      NATIVITY_TEXTS[4],
    ],
  ],
  [
    '십자가와 부활',
    '고린도전서 15:3~4',
    [
      '내가 받은 것을 먼저 너희에게 전하였노니 이는 성경대로 그리스도께서 우리 죄를 위하여 죽으시고',
      '장사 지낸 바 되셨다가 성경대로 사흘 만에 다시 살아나사',
    ],
  ],
  [
    '높임을 받으신 주',
    '에베소서 1:20~21',
    [
      '그의 능력이 그리스도 안에서 역사하사 죽은 자들 가운데서 다시 살리시고 하늘에서 자기의 오른편에 앉히사',
      '모든 통치와 권세와 능력과 주권과 이 세상뿐 아니라 오는 세상에 일컫는 모든 이름 위에 뛰어나게 하시고',
    ],
  ],
];
const sources = [
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?book=gen&cVersion=SAENEW%5E&chap=3&fontSize=15px&fontWeight=normal&sec=15&version=GAE',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?linkBible=%22BGAEgen022018%22',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?back=yes&book=2sa&chap=7&sec=16&version=GAE',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?book=isa&chap=9&sec=6&version=GAE',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?book=mal&chap=3&sec=1&version=GAE',
  'https://bible.bskorea.or.kr/bible/NKRV/LUK.1',
  'https://bible.bskorea.or.kr/bible/NKRV/LUK.2',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?book=1co&chap=15&sec=3&version=GAE',
  'https://www.bskorea.or.kr/bible/korbibReadpage.php?book=eph&chap=1&sec=20&version=GAE',
];
export const ERAS = [
  '',
  '족장 시대',
  '다윗 왕국',
  '선지자 시대',
  '구약 말기',
  '베들레헴',
  '십자가와 부활',
];
export const READINGS = readings.map(([title, reference, verses], index) => ({
  id: index,
  era: ERAS[[0, 1, 2, 3, 4, 5, 5, 6, 0][index]],
  background: [0, 1, 2, 3, 4, 4, 5, 6, 7][index],
  title,
  reference,
  verses,
  translation: NATIVITY_TRANSLATION,
  source: sources[index],
}));
