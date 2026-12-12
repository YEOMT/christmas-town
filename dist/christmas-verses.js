import { NATIVITY_TEXTS, NATIVITY_LICENSE_NOTICE } from './nativity-texts.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';

const passages = [
  [
    'chapel-window',
    '임마누엘',
    '이사야 7:14',
    '그러므로 주께서 친히 너희에게 표징을 주실 것이다. 보라, 처녀가 잉태하여 아들을 낳고 그 이름을 임마누엘이라 부를 것이다.',
    '임마누엘은 ‘하나님이 우리와 함께 계신다’는 뜻이에요. 오늘 누구와 그 기쁨을 나누고 싶나요?',
    'ISA07.htm#V14',
  ],
  [
    'snow-lamp',
    '어둠 속의 큰 빛',
    '이사야 9:2',
    '어둠 속을 걷던 백성이 큰 빛을 보았다. 죽음의 그늘진 땅에 살던 이들 위에 빛이 비쳤다.',
    '눈길의 가로등처럼, 어두운 곳에 찾아오실 예수님을 기다려 봐요.',
    'ISA09.htm#V2',
  ],
  [
    'workshop',
    '우리에게 주신 아들',
    '이사야 9:6',
    NATIVITY_TEXTS[0],
    '선물 상자를 하나씩 쌓으며 우리에게 오실 아기의 이름을 읽어 봐요. 어떤 이름이 마음에 남나요?',
  ],
  [
    'snow-path',
    '그루터기에서 돋는 싹',
    '이사야 11:1',
    '이새의 그루터기에서 한 싹이 나고, 그 뿌리에서 자란 가지가 열매를 맺을 것이다.',
    '눈에 덮인 그루터기에서도 싹이 나요. 다윗의 아버지 이새의 집안에서 오실 분을 떠올려 봐요.',
    'ISA11.htm#V1',
  ],
  [
    'church-flower',
    '다윗에게 약속하신 왕',
    '예레미야 23:5',
    NATIVITY_TEXTS[1],
    '하나님이 약속하신 왕은 세상을 어떻게 다스리실까요? 말씀에서 두 단어를 찾아보세요.',
  ],
  [
    'hill',
    '작은 베들레헴',
    '미가 5:2',
    NATIVITY_TEXTS[2],
    '언덕 아래 작은 집들을 바라보세요. 하나님은 작은 베들레헴에 어떤 약속을 주셨나요?',
  ],
  [
    'chapel-pew',
    '그 이름 예수',
    '마태복음 1:21',
    NATIVITY_TEXTS[3],
    '천사가 요셉에게 알려 준 아기의 이름과 그 이름을 지어 주신 이유를 함께 읽어 봐요.',
  ],
  [
    'chapel-manger',
    '구유에 누이신 아기',
    '누가복음 2:7',
    '마리아가 첫아들을 낳아 포대기로 싸서 구유에 뉘었다. 여관에 그들이 머물 자리가 없었기 때문이다.',
    '작은 구유 앞에서, 오늘 밤 쉴 곳을 찾는 이들을 위해 잠시 기도해요.',
    'LUK02.htm#V7',
  ],
  [
    'pasture',
    '목자들에게 전한 기쁜 소식',
    '누가복음 2:11',
    NATIVITY_TEXTS[4],
    '한밤중 들판을 지키던 목자들이 이 소식을 들었어요. “너희를 위하여”를 천천히 읽어 볼까요?',
  ],
  [
    'bridge',
    '하늘에는 영광, 땅에는 평화',
    '누가복음 2:14',
    '지극히 높은 곳에서는 하나님께 영광이요, 땅에는 평화요, 사람들에게는 선하신 뜻이로다.',
    '천사들의 찬양을 떠올리며 다리 건너 만날 사람에게 평화의 인사를 건네 보세요.',
    'LUK02.htm#V14',
  ],
  [
    'tent',
    '아기께 드린 예물',
    '마태복음 2:11',
    '그들은 집에 들어가 아이가 어머니 마리아와 함께 있는 것을 보고 엎드려 경배했다. 보물함을 열어 황금과 유향과 몰약을 예물로 드렸다.',
    '먼 길을 온 동방박사들처럼 아기 예수님께 어떤 마음을 드리고 싶나요?',
    'MAT02.htm#V11',
  ],
  [
    'cafe-book',
    '우리 가운데 오신 말씀',
    '요한복음 1:14',
    '말씀이 육신이 되어 우리 가운데 사셨다. 우리는 그분의 영광을 보았다. 아버지의 외아들이 지니신 영광으로, 은혜와 진리가 가득했다.',
    '처음 읽은 임마누엘의 약속과 마지막 쪽지를 이어 읽어 봐요. 예수님이 우리와 함께하신다는 건 어떤 기쁨인가요?',
    'JHN01.htm#V14',
  ],
];

export const CHRISTMAS_VERSES = Object.freeze(
  passages.map(([id, title, ref, text, reflection, source], i) =>
    Object.freeze({
      ...RIBBON_LOCATIONS.find((r) => r.id === id),
      location: RIBBON_LOCATIONS.find((r) => r.id === id).title,
      number: i + 1,
      title,
      ref,
      text,
      reflection,
      chapter: i < 6 ? '오실 예수님' : '오신 예수님',
      credit: source ? 'World English Bible에서 한국어로 옮김' : NATIVITY_LICENSE_NOTICE,
      url: source ? 'https://ebible.org/engwebp/' + source : null,
    }),
  ),
);
