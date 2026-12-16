import { NATIVITY_TEXTS } from './nativity-texts.js';
import { RIBBON_LOCATIONS } from './ribbon-locations.js';

// Korean Revised Version (개역개정), checked against the Korean Bible Society GAE text.
const passages = [
  [
    'chapel-window',
    '임마누엘',
    '이사야 7:14',
    '그러므로 주께서 친히 징조를 너희에게 주실 것이라 보라 처녀가 잉태하여 아들을 낳을 것이요 그의 이름을 임마누엘이라 하리라',
  ],
  [
    'snow-lamp',
    '어둠 속의 큰 빛',
    '이사야 9:2',
    '흑암에 행하던 백성이 큰 빛을 보고 사망의 그늘진 땅에 거주하던 자에게 빛이 비치도다',
  ],
  ['workshop', '우리에게 주신 아들', '이사야 9:6', NATIVITY_TEXTS[0]],
  [
    'snow-path',
    '그루터기에서 돋는 싹',
    '이사야 11:1',
    '이새의 줄기에서 한 싹이 나며 그 뿌리에서 한 가지가 나서 결실할 것이요',
  ],
  ['church-flower', '다윗에게 약속하신 왕', '예레미야 23:5', NATIVITY_TEXTS[1]],
  ['hill', '작은 베들레헴', '미가 5:2', NATIVITY_TEXTS[2]],
  ['chapel-pew', '그 이름 예수', '마태복음 1:21', NATIVITY_TEXTS[3]],
  [
    'chapel-manger',
    '구유에 누이신 아기',
    '누가복음 2:7',
    '첫아들을 낳아 강보로 싸서 구유에 뉘었으니 이는 여관에 있을 곳이 없음이러라',
  ],
  ['pasture', '목자들에게 전한 기쁜 소식', '누가복음 2:11', NATIVITY_TEXTS[4]],
  [
    'bridge',
    '하늘에는 영광, 땅에는 평화',
    '누가복음 2:14',
    '지극히 높은 곳에서는 하나님께 영광이요 땅에서는 하나님이 기뻐하신 사람들 중에 평화로다 하니라',
  ],
  [
    'tent',
    '아기께 드린 예물',
    '마태복음 2:11',
    '집에 들어가 아기와 그의 어머니 마리아가 함께 있는 것을 보고 엎드려 아기께 경배하고 보배합을 열어 황금과 유향과 몰약을 예물로 드리니라',
  ],
  [
    'cafe-book',
    '우리 가운데 오신 말씀',
    '요한복음 1:14',
    '말씀이 육신이 되어 우리 가운데 거하시매 우리가 그의 영광을 보니 아버지의 독생자의 영광이요 은혜와 진리가 충만하더라',
  ],
];
export const CHRISTMAS_VERSES = Object.freeze(
  passages.map(([id, title, ref, text], i) => {
    const ribbon = RIBBON_LOCATIONS.find((r) => r.id === id);
    return Object.freeze({
      ...ribbon,
      location: ribbon.title,
      number: i + 1,
      title,
      ref,
      text,
      chapter: i < 6 ? '오실 예수님' : '오신 예수님',
      credit: '성경전서 개역개정판 · 대한성서공회',
    });
  }),
);
