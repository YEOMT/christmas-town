import { festivalStations } from './festival-games.js';
import { arcadeStations, ARCADE_GAMES } from './arcade-games.js';
import { classicActionStations } from './classic-action-games.js';
import { classicFieldStations } from './classic-field-games.js';
import {
  ARCADE_SCORE_TARGETS,
  arcadeMastery,
  gameRulesVersion,
  formatRecord,
} from './score-rules.js';
import { drawAvatar } from './avatar.js';
import { oneButtonActionStations } from './one-button-action.js';
import { oneButtonFestivalStations } from './one-button-festival.js';
import { oneButtonStoryStations } from './one-button-story.js';
import { ONE_BUTTON_INFO } from './one-button-info.js';
import { packingRushStation } from './packing-rush.js';
import { starFlightStation } from './star-flight.js';
import { partyArcadeStations } from './party-arcade.js';
import { nativityQuestStation } from './nativity-quest.js';
import { NATIVITY_VERSES } from './nativity-model.js';
import { NATIVITY_TEXTS, NATIVITY_TRANSLATION } from './nativity-texts.js';

// Christian Christmas game stations. Scripture translations are based on the public-domain WEB.
const bible = (chapter, verse) => `https://ebible.org/engwebp/${chapter}.htm#V${verse}`;
export const VERSES = [
  {
    id: 'luke211',
    ref: '누가복음 2:11',
    source: bible('LUK02', 11),
    text: '오늘 다윗의 성에서 여러분을 위하여 구주께서 태어나셨습니다. 그분은 그리스도이신 주님입니다.',
    question: '천사가 목자들에게 전한 아기의 소식은 무엇이었나요?',
    answers: [
      '구주 그리스도께서 태어나셨어요.',
      '새 궁전이 세워졌어요.',
      '왕의 군대가 도착했어요.',
    ],
  },
  {
    id: 'john316',
    ref: '요한복음 3:16',
    source: bible('JHN03', 16),
    text: '하나님께서는 세상을 이처럼 사랑하여 외아들을 주셨습니다. 그를 믿는 사람은 누구나 멸망하지 않고 영원한 생명을 얻습니다.',
    question: '하나님께서 외아들을 주신 까닭은 무엇인가요?',
    answers: [
      '세상을 사랑하셨기 때문이에요.',
      '새 성전을 지으시기 위해서예요.',
      '세상의 보물을 모으기 위해서예요.',
    ],
  },
  {
    id: 'acts412',
    ref: '사도행전 4:12',
    source: bible('ACT04', 12),
    text: '다른 누구에게도 구원이 없습니다. 하늘 아래 사람들에게 주신 이름 가운데 우리가 구원을 얻을 다른 이름이 없기 때문입니다.',
    question: '베드로가 산헤드린 앞에서 구원을 전하며 증언한 이름은 누구인가요?',
    answers: ['예수 그리스도', '다윗 왕', '가이사 아구스도'],
  },
  {
    id: 'john414',
    ref: '요한일서 4:14',
    source: bible('1JN04', 14),
    text: '아버지께서 아들을 세상의 구주로 보내셨음을 우리가 보았고 증언합니다.',
    question: '요한은 아버지께서 아들을 어떤 분으로 보내셨다고 증언하나요?',
    answers: ['세상의 구주', '베들레헴의 여관 주인', '동방의 별을 관찰하는 사람'],
  },
  {
    id: 'matt121',
    ref: '마태복음 1:21',
    source: bible('MAT01', 21),
    text: '마리아가 아들을 낳을 것입니다. 이름을 예수라고 부르십시오. 그가 자기 백성을 그들의 죄에서 구원할 것이기 때문입니다.',
    question: '천사가 요셉에게 아기의 이름을 예수라 하라고 한 까닭은 무엇인가요?',
    answers: [
      '자기 백성을 죄에서 구원하실 분이라서예요.',
      '목자들을 왕궁에 초대할 분이라서예요.',
      '가장 큰 보물을 가진 분이라서예요.',
    ],
  },
];
const collectionKey = 'christmas-town:verses:v1';
export function getCollectedVerses() {
  try {
    const saved = JSON.parse(localStorage.getItem(collectionKey) || '[]');
    return [
      ...VERSES,
      ...NATIVITY_VERSES.map((v, i) => ({
        ...v,
        text: NATIVITY_TEXTS[i],
        translation: NATIVITY_TRANSLATION,
      })),
    ].filter((v) => Array.isArray(saved) && saved.includes(v.id));
  } catch {
    return [];
  }
}
function rememberVerse(verse) {
  try {
    const known = getCollectedVerses().map((item) => item.id);
    if (known.includes(verse.id)) return;
    localStorage.setItem(collectionKey, JSON.stringify([...known, verse.id]));
    window.dispatchEvent(new CustomEvent('town:verse-found', { detail: verse }));
  } catch {
    /* Private browsing may provide no persistent storage. */
  }
}

export const GAMES = [
  {
    id: 'verse',
    title: '함께 완성하는 성탄 이야기',
    subtitle: '다섯 조각과 말씀으로 완성하는 우리의 성탄.',
    category: '협동 말씀 여정',
    cooperative: true,
    ref: '이사야 9:6 · 누가복음 2:11 외',
    accent: '#a997ef',
    source: bible('LUK02', 11),
    description:
      '넓은 마을을 걸으며 다섯 그림 조각을 함께 찾으세요. 성탄 그림을 맞추고 다섯 말씀을 순서대로 소리 내어 읽으면 여정이 완성돼요. 점수나 시간 제한 없이 서로 도와주세요.',
    story:
      '천사는 다윗의 성에 구주가 태어나셨다는 소식을 전했어요. 복음서와 서신서에는 이 아기가 누구신지 알려 주는 말씀이 더 있어요.',
  },
  {
    id: 'race',
    title: '별빛 낙타 레이스',
    subtitle: '별을 따라 낙타와 함께 사막을 달려요.',
    category: '달리기',
    ref: '마태복음 2:9–11',
    accent: '#e1b16e',
    source: bible('MAT02', 9),
    description:
      '시장길·바람 고개·별빛 마을의 장애물 15곳을 달려요. 짧고 긴 점프로 은별·금별 경로를 고르고, 낮은 문에서는 뛰지 않고 지나가요. 연속 통과와 위험한 별길에 높은 점수가 기다려요.',
    story:
      '별을 따라간 동방박사들은 집에 들어가 아기 예수님께 경배했어요. 낙타를 타는 경주는 이 여행을 떠올리며 즐기는 놀이예요.',
  },
  {
    id: 'gifts',
    title: '동방박사의 경배',
    subtitle: '집게로 황금·유향·몰약을 들어 올려요.',
    category: '예물 크레인',
    ref: '마태복음 2:11',
    accent: '#84cbb1',
    source: bible('MAT02', 11),
    description:
      '집게를 좌우·앞뒤로 움직여 예물 위에 맞춘 뒤 내리세요. 세 갈래 집게로 집은 물건을 배출구로 옮기면 획득해요. 60초 동안 황금·유향·몰약을 모두 모아 보세요.',
    story:
      '동방박사들은 아기 예수님과 어머니 마리아를 보고 엎드려 경배했어요. 보물함을 열어 황금과 유향과 몰약을 드렸어요.',
  },
  {
    id: 'escape',
    title: '헤롯을 피해라',
    subtitle: '군사가 돌아보기 전에 멈추고, 이집트로 향해요.',
    category: '멈춰! 달려!',
    ref: '마태복음 2:13–15',
    accent: '#b0a3cf',
    source: bible('MAT02', 13),
    description:
      '버튼을 누르는 동안 달리고, 떼면 바로 멈춰요. 군사의 고개와 횃불을 살피세요. 바위 뒤에서는 안전해요. 들켜도 조금만 뒤로 돌아가 다시 도전할 수 있어요.',
    story:
      '주의 천사가 꿈에 나타나 요셉에게 피하라고 일렀어요. 요셉은 밤에 아기와 마리아를 데리고 이집트로 떠났어요.',
  },
  {
    id: 'bells',
    title: '성탄 종소리',
    subtitle: '들려오는 세 가지 종소리를 기억해요.',
    category: '음악 기억',
    ref: '누가복음 2:13–14',
    accent: '#e5a3aa',
    source: bible('LUK02', 13),
    description:
      '네 종으로 3·4·5·6음의 네 악절에 화답해요. 리듬선에 맞춰 연주하고, 역순 악절과 별표 음을 길게 잇는 합주에 도전하세요. 정확도·연속 연주·도움 사용이 점수를 가릅니다.',
    story:
      '수많은 천사가 하나님께 영광을 돌리며 평화를 노래했어요. 그 기쁜 소식을 떠올리며 종으로 작은 화음을 만들어요.',
  },
  {
    id: 'stars',
    title: '목자의 여정',
    subtitle: '목자가 되어 들판의 양들을 데리고 가요.',
    category: '길 찾기',
    ref: '누가복음 2:8–20',
    accent: '#8dbbc8',
    source: bible('LUK02', 8),
    description:
      '밤 들판·시냇길·베들레헴 우리를 지나 양 세 마리를 이끌어요. 호루라기로 부르고 빗장을 열며 풀을 뜯거나 뒤처진 양을 돌보세요. 세 마리가 실제로 우리에 들어와야 다음 구역이 열려요.',
    story:
      '밤에 양을 지키던 목자들은 천사의 소식을 듣고 베들레헴으로 갔어요. 그들은 마리아와 요셉, 그리고 구유에 누운 아기를 만났어요.',
  },
  {
    id: 'pairs',
    title: '성탄 이야기 짝맞추기',
    subtitle: '그림과 단서를 짝지어 세 장의 성탄 그림책을 완성해요.',
    category: '기억 놀이',
    ref: '누가복음 2:8–20 외',
    accent: '#d3a7b8',
    source: bible('LUK02', 8),
    description:
      '네 장의 성탄 그림책에서 3·4·5·6쌍을 맞춰요. 모양이 달라지는 카드 배치와 마지막 그림·말씀 단서를 기억해 연속 성공 보너스를 모으세요. 준비와 말씀 읽기 중에는 기록 시계가 쉬어요.',
    story:
      '누가는 목자들이 들은 기쁜 소식과 구유에 누운 아기를, 마태는 별을 따라온 동방박사들의 경배와 예물을 전해요.',
  },
  {
    id: 'lanterns',
    title: '베들레헴 등불길',
    subtitle: '음표·박자를 읽고 다섯 등불을 밝혀요.',
    category: '타이밍',
    ref: '요한복음 8:12',
    accent: '#afd3c3',
    source: bible('JHN08', 12),
    description:
      '들판·시장·성문·예배당의 세 레인을 연주해요. 44개의 누름음·길게 잇는 음·강세음을 정확히 이어 등불길을 밝혀요. 화면 버튼 또는 D·F·J / ←·↓·→를 사용해요.',
    story:
      '예수님은 자신이 세상의 빛이며, 따르는 사람은 생명의 빛을 얻는다고 말씀하셨어요. 그 말씀을 기억하며 마을의 길을 밝혀요.',
  },
  ...ARCADE_GAMES,
  {
    id: 'starlight',
    title: '별빛 멀리 날리기',
    category: '탄성 비행',
    subtitle: '각도와 힘을 맞춰 별을 멀리 보내요',
    ref: '마태복음 2:9–10',
    source: bible('MAT02', 9),
    accent: '#f2cf8a',
    description:
      '각도를 정하고 힘을 맞춰 별을 날려요. 언덕·바위·강물·지붕을 튕기고 굴러 멈춘 곳까지의 거리를 겨뤄요. 힘을 너무 넘기면 삐끗해요!',
    story:
      '동방박사들은 다시 나타난 별을 보고 매우 기뻐했어요. 이 놀이는 별의 안내를 기억하는 상상 속 여행이에요.',
  },
].map((game) => ({
  ...game,
  ...ONE_BUTTON_INFO[game.id],
  image: game.id === 'verse' ? 'art/nativity-puzzle.webp' : `art/game-${game.id}.svg`,
  label: ONE_BUTTON_INFO[game.id]?.category || game.category,
}));

const W = 720,
  H = 350,
  NS = 'http://www.w3.org/2000/svg';
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const validColor = (color, fallback) => (/^#[a-f\d]{6}$/i.test(color || '') ? color : fallback);
const safeName = (name) =>
  String(name ?? '마을 친구')
    .slice(0, 16)
    .replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c],
    );
const svgNode = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
const symbol = (name, x, y, scale = 1) =>
  `<use href="#ctg-${name}" transform="translate(${x} ${y}) scale(${scale})"/>`;
const starAt = (x, y, s = 1) => symbol('star', x, y, s);
function shuffle(list, seed) {
  const items = list.slice();
  let n = seed >>> 0;
  for (let i = items.length - 1; i > 0; i--) {
    n = (1664525 * n + 1013904223) >>> 0;
    const j = n % (i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
function seedFor(value) {
  let n = 17;
  for (const c of String(value)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n;
}
const svgDefinitions = `<defs>
 <linearGradient id="ctg-field" x2="0" y2="1"><stop stop-color="#a5b9c5"/><stop offset="1" stop-color="#d5d5d8"/></linearGradient>
 <linearGradient id="ctg-sand" x2="0" y2="1"><stop stop-color="#ad9299"/><stop offset="1" stop-color="#dbc3a9"/></linearGradient>
 <linearGradient id="ctg-sky" x2="0" y2="1"><stop stop-color="#292b50"/><stop offset="1" stop-color="#a77f96"/></linearGradient>
 <radialGradient id="ctg-light"><stop stop-color="#ffeaa3" stop-opacity=".9"/><stop offset="1" stop-color="#ffce76" stop-opacity="0"/></radialGradient>
 <g id="ctg-star"><path fill="#fff1ad" d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z"/></g>
 <g id="ctg-tree"><ellipse cy="1" rx="19" ry="5" fill="#3e5262" opacity=".28"/><path d="M-3 0V-23H4V0" fill="#785960"/><path d="m-24-10 24-41 25 40-22 4Z" fill="#315b69"/><path d="m0-51 25 40-25-8Z" fill="#477787"/><path d="m-19-17 19-34 10 17-12-2-6 7-4-2Z" fill="#a9c8ce"/><path d="M-17-29 0-65 18-30 1-25Z" fill="#548697"/><path d="m-16-30 16-35 12 25-6-3-7 6-4-2Z" fill="#d9e6e6"/></g>
 <g id="ctg-palm"><ellipse rx="18" ry="4" fill="#776775" opacity=".3"/><path d="m-4 0 2-22 4-27 5-1-5 29 2 21Z" fill="#826d6c"/><path d="M4-48q-15-24-34-11 12-2 30 13-24-5-32 12 16-11 32-11-9 8-11 21 10-16 15-19 16-17 30-12-10-13-27 4 5-14 16-20Q8-71 4-48Z" fill="#47766e"/><path d="M4-46q24-9 36 8-17-10-34-6 14 2 20 17-10-10-22-15Z" fill="#64978a"/></g>
 <g id="ctg-house"><ellipse cy="3" rx="42" ry="8" fill="#554c62" opacity=".22"/><path d="m-34-3 0-32 40-10 0 46Z" fill="#c38d7b"/><path d="m6 1 0-44 31 13 0 21Z" fill="#98747d"/><path d="m-39-31 20-29 39 0L6-39Z" fill="#ba655e"/><path d="m6-39 14-21 21 28-5 2Z" fill="#99525b"/><path d="m-39-31 20-29h39l-5 8-7-1-4 4-22 4-6 5Z" fill="#dae1e4"/><path d="m-24-23 9-2v12l-9 2Zm10-2 9-2v12l-9 2Z" fill="#ffdf95"/><path d="M18-25q6-8 10 0v17l-10 3Z" fill="#675465"/></g>
 <g id="ctg-flat"><ellipse cy="3" rx="38" ry="7" fill="#786b72" opacity=".3"/><path fill="#c9a293" d="m-32-34 37-9v46l-37-8Z"/><path fill="#a9868a" d="m5-43 30 10v28L5 3Z"/><path fill="#ead0ae" d="m-36-35 38-11 35 11-31 9Z"/><path fill="#a38183" d="m-36-35 42 9v5l-42-9Z"/><path fill="#796a77" d="m-19-22 10 2v8l-10-2Zm32 0q4-7 10-2v18l-10 3Z"/></g>
 <g id="ctg-rock"><ellipse rx="13" ry="3" fill="#5d5b6e" opacity=".3"/><path fill="#858397" d="m-14-2 5-13 12-4 10 9 1 7-13 4Z"/><path fill="#aaa5af" d="m-14-2 5-13 12-4-4 13Z"/><path fill="#757285" d="m3-19 10 9-14 4Z"/></g>
 <g id="ctg-sheep"><ellipse cy="1" rx="12" ry="3" fill="#5e5d71" opacity=".26"/><path d="M-7 0v-8m12 8v-8" fill="none" stroke="#4c4a60" stroke-width="3"/><ellipse cy="-10" rx="11" ry="7" fill="#dcd4d5"/><path d="M-12-9q-4-7 3-9 2-5 7-3 6-4 9 2 7-1 6 6-4 5-10 4-11 4-15 0Z" fill="#f9eccf"/><ellipse cx="9" cy="-9" rx="4.5" ry="6" fill="#635663"/><circle cx="10" cy="-11" r="1" fill="#fff5d1"/></g>
 <g id="ctg-note"><ellipse cy="2" rx="12" ry="3" fill="#736880" opacity=".25"/><path fill="#ba8b61" d="m-10-18 18-4 5 20-18 4Z"/><path fill="#fff0c7" d="m-11-20 18-4 4 19-18 4Z"/><path d="m-7-15 11-3m-10 7 9-2" stroke="#aa875f" stroke-width="1.8"/><path d="m3-5 5-2 3 6-4-1-2 3Z" fill="#c46570"/></g>
 <g id="ctg-gold"><path d="m-15-12 20-5 11 4-2 14-23 2-7-5Z" fill="#cf9458"/><path d="m-15-12 8-6 16-5 7 10-25 5Z" fill="#f2c66e"/><path d="m-6-18 4-2 8 8 0 13-4 1v-12Z" fill="#ffde84"/></g>
 <g id="ctg-incense"><path d="M-8 1q-13-13-4-21l7-3v-2H5v2l7 3Q21-11 8 1Z" fill="#92a6b3"/><path d="M-11-21q10-16 22 0Zm-4 7h30v4h-30Z" fill="#f4d8a3"/><circle cy="-31" r="3" fill="#dbb785"/></g>
 <g id="ctg-myrrh"><path d="M-8 0q-14-13-4-21l7-3v-4H5v4l7 3Q21-9 8 0Z" fill="#965c78"/><path d="M-8-28H8v4H-8Zm-7 11h30v4h-30Z" fill="#eac78f"/><path d="m-4-29 1-7H4l1 7Z" fill="#ae805d"/></g>
 <g id="ctg-lamp"><ellipse cy="-19" rx="28" ry="27" fill="url(#ctg-light)"/><path d="M0 0v-14" stroke="#735364" stroke-width="4"/><path d="m-7-24 7-7 7 7-2 11H-5Z" fill="#976b5c"/><path d="M-4-23H4L3-16H-3Z" fill="#ffe099"/></g>
 <g id="ctg-camel"><ellipse cx="-1" cy="0" rx="23" ry="4" fill="#594158" opacity=".27"/><path d="m-16-18-4 15-5 3h7l9-17m18-1 10 14-5 3h9l-8-18" fill="#ac715b"/><path d="M-23-14q-4-8 1-11 6-3 9-8 4-4 8 1l4 4q5-8 10-1l3 4q7-5 8-14l2-8 6-1 2 2 5 1 2 3-5 3-6-1-3 13-5 9q-6 7-17 6Z" fill="#dfaa74"/><path d="m-16-16 5 14 6 1-1 2h-9l-7-17m27-1 5 2-9 13 5 1-2 2h-10Z" fill="#c68964"/><path d="m-13-29 17 1 4 6-2 6-17-3-4-5Z" fill="#a35f70"/><path d="m-9-27 13 1 1 3-12 0Z" fill="#f2c479"/><circle cx="29" cy="-45" r="1" fill="#4d3848"/></g>
 </defs>`;

function avatar(color, role) {
  const coat =
    role === 'soldier' ? '#ac5f72' : role === 'family' ? '#708fb0' : validColor(color, '#7697bf');
  const hat =
    role === 'soldier'
      ? '<path d="m-8-24 0-7 6-5 8 1 4 9-5-1-7-3-3 6Z" fill="#9e9fab"/><path d="m0-36 2-6 6-1-2 8Z" fill="#bf6472"/>'
      : '<path d="M-9-21q-1-7 4-10 3-5 8-1 5 0 7 8l-6-4-7 1-4 6Z" fill="#e5c5a6"/>';
  return `<ellipse cy="1" rx="12" ry="3.6" fill="#4f4767" opacity=".30"/><path d="M-7-2v-7h5v7Zm10 0v-7h5v7Z" fill="#575167"/><path d="M-10-4q1-14 4-15h10q5 4 6 15Z" fill="${coat}"/><path d="m-7-18 12-1-2 4-7 1Z" fill="#f0c980"/><ellipse cy="-23" rx="8.5" ry="8" fill="#e2b498"/>${hat}<path d="M-4-23v2m7-2v2" stroke="#4a3a49" stroke-width="1.65" stroke-linecap="round"/><path d="M-6 0h4m5 0h4" stroke="#504454" stroke-width="3" stroke-linecap="round"/>`;
}
function label(x, y, text, color = '#344356') {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="750" fill="${color}" stroke="#f3e9d9" stroke-width="3.1" paint-order="stroke">${safeName(text)}</text>`;
}
function anchorMark(name, x, y, r = 23) {
  return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.48}" fill="#f9dc85" fill-opacity=".32" stroke="#fff3ba" stroke-width="2" stroke-dasharray="4 4"/>${symbol(name, x, y, 0.94)}`;
}
const destinations = {
  verse: { x: 356, y: 112, name: '예배당' },
  gifts: { x: 547, y: 115, name: '아기 예수님의 집' },
  stars: { x: 541, y: 115, name: '베들레헴 구유' },
  escape: { x: 655, y: 91, name: '이집트 가는 길' },
};
const objects = {
  verse: [
    { x: 137, y: 153, name: '쪽지', sprite: 'note' },
    { x: 581, y: 207, name: '쪽지', sprite: 'note' },
    { x: 296, y: 293, name: '쪽지', sprite: 'note' },
  ],
  gifts: [
    { x: 122, y: 148, name: '황금', sprite: 'gold' },
    { x: 421, y: 278, name: '유향', sprite: 'incense' },
    { x: 639, y: 236, name: '몰약', sprite: 'myrrh' },
  ],
  stars: [
    { x: 158, y: 146, name: '첫째 양', sprite: 'sheep' },
    { x: 364, y: 266, name: '둘째 양', sprite: 'sheep' },
    { x: 611, y: 213, name: '셋째 양', sprite: 'sheep' },
  ],
  escape: [
    { x: 212, y: 204, name: '첫 번째 등불', sprite: 'lamp' },
    { x: 438, y: 271, name: '두 번째 등불', sprite: 'lamp' },
    { x: 592, y: 218, name: '세 번째 등불', sprite: 'lamp' },
  ],
};

const dwellings = [
  [69, 135, 0.78],
  [215, 137, 0.67],
  [468, 136, 0.62],
  [682, 182, 0.59],
];
const terrainDetails = {
  verse: [
    { type: 'brook', x: 131, y: 288, w: 144, h: 12 },
    { type: 'brook', x: 317, y: 288, w: 149, h: 12 },
    { type: 'garden', x: 213, y: 202, w: 68, h: 18 },
  ],
  gifts: [
    { type: 'stall', x: 284, y: 153, w: 51, h: 13 },
    { type: 'stall', x: 498, y: 268, w: 52, h: 14 },
    { type: 'pottery', x: 348, y: 221, w: 35, h: 13 },
  ],
  stars: [
    { type: 'fence', x: 216, y: 236, w: 73, h: 5 },
    { type: 'fence', x: 421, y: 183, w: 76, h: 5 },
    { type: 'hay', x: 281, y: 136, w: 32, h: 14 },
  ],
  escape: [
    { type: 'wall', x: 295, y: 147, w: 74, h: 8 },
    { type: 'wall', x: 479, y: 286, w: 67, h: 8 },
    { type: 'pottery', x: 397, y: 197, w: 29, h: 11 },
    { type: 'wall', x: 555, y: 104, w: 53, h: 8 },
    { type: 'garden', x: 303, y: 315, w: 56, h: 12 },
  ],
};
const escapePatrols = [
  [
    { x: 180, y: 183 },
    { x: 280, y: 183 },
    { x: 280, y: 245 },
    { x: 180, y: 245 },
  ],
  [
    { x: 372, y: 250 },
    { x: 460, y: 250 },
    { x: 460, y: 313 },
    { x: 372, y: 313 },
  ],
  [
    { x: 550, y: 133 },
    { x: 625, y: 133 },
    { x: 625, y: 247 },
    { x: 550, y: 247 },
  ],
];
function terrainArt(p) {
  const { x, y, w, h, type } = p;
  let art = '';
  if (type === 'brook') {
    art =
      '<rect x="-2" y="-2" width="' +
      (w + 4) +
      '" height="' +
      (h + 4) +
      '" rx="8" fill="#aabfc2"/><rect width="' +
      w +
      '" height="' +
      h +
      '" rx="6" fill="#79a4af"/>';
    for (let n = 5; n < w - 5; n += 18)
      art += '<path d="M' + n + ' 7q5-3 10-1" fill="none" stroke="#cfdfd9" stroke-width="1.5"/>';
  } else if (type === 'garden') {
    art =
      '<rect width="' +
      w +
      '" height="' +
      h +
      '" rx="8" fill="#778f86" stroke="#acaca0" stroke-width="3"/>';
    for (let n = 7; n < w - 3; n += 9)
      art +=
        '<path d="m' +
        n +
        ' 12-4-7 5 2 2-5 2 7-4-1Z" fill="#b2c5a0"/><circle cx="' +
        (n + 2) +
        '" cy="5" r="2" fill="#c8786f"/>';
  } else if (type === 'stall') {
    art =
      '<ellipse cx="' +
      w / 2 +
      '" cy="14" rx="' +
      (w / 2 + 5) +
      '" ry="5" fill="#8c767c" opacity=".3"/><path d="M2 13V-16m' +
      (w - 4) +
      ' 29V-16" stroke="#7f6361" stroke-width="3"/><path d="M0 2h' +
      w +
      'v10H0Z" fill="#b3896c"/><path d="m-4-13 6-10h' +
      (w - 3) +
      'l6 10Z" fill="#d4aa86"/>';
    for (let n = -4, i = 0; n < w + 3; n += 9, i++)
      art +=
        '<path d="M' + n + '-14h9v5q-5 4-9 0Z" fill="' + (i % 2 ? '#f3d6a1' : '#bb7874') + '"/>';
    for (let n = 6; n < w - 4; n += 9)
      art += '<circle cx="' + n + '" cy="0" r="4" fill="' + (n % 2 ? '#e6bd71' : '#b77e72') + '"/>';
  } else if (type === 'fence' || type === 'wall') {
    if (type === 'wall') {
      art =
        '<path d="M0 0 ' +
        w +
        ' 0v8H0Z" fill="#ad8a7e"/><path d="m0 0 4-5h' +
        (w - 4) +
        'l-1 5Z" fill="#d4b398"/>';
      for (let n = 13; n < w; n += 15)
        art += '<path d="m' + n + ' 1-1 6" stroke="#8e7878" stroke-width="1.5"/>';
    } else {
      art = '<path d="M0-2H' + w + 'M0-8H' + w + '" stroke="#b99370" stroke-width="3"/>';
      for (let n = 0; n <= w; n += w / 4)
        art += '<path d="M' + n + ' 4v-17" stroke="#99735f" stroke-width="4"/>';
    }
  } else if (type === 'hay') {
    art =
      '<path d="M0 0 8-7h19l5 6v14H0Z" fill="#d8b46d"/><path d="m1 0 31-1m-24-6v20m15-20 1 20" fill="none" stroke="#a98355" stroke-width="2"/>';
  } else {
    for (let n = 4; n < w - 2; n += 9)
      art +=
        '<path d="M' +
        (n - 3) +
        ' 0q-5 6 0 11 6 3 10-2 2-4-3-9v-5h-7Z" fill="' +
        (n % 2 ? '#b57d70' : '#b68d71') +
        '" stroke="#8d726b" stroke-width="1"/>';
  }
  return '<g transform="translate(' + x + ' ' + y + ')">' + art + '</g>';
}

// Walk on the ground around the footprint of a building, including beneath its projecting roof.
function navigationFor(id) {
  const solids = [];
  const add = (x, y, w, h) =>
    solids.push({
      left: x - 3,
      right: x + w + 3,
      top: Math.max(80, y - 3),
      bottom: y + h + 3,
    });
  for (const [x, y, s] of dwellings) add(x - 32 * s, y - 23 * s, 65 * s, 25 * s);
  if (id !== 'escape') {
    const d = destinations[id];
    add(d.x - 32, d.y - 32, 65, 28);
  }
  for (const p of terrainDetails[id]) add(p.x, p.y, p.w, p.h);
  const inside = (p, r) => p.x > r.left && p.x < r.right && p.y > r.top && p.y < r.bottom;
  const blocked = (p) => solids.some((r) => inside(p, r));
  // Intersection of the segment's horizontal and vertical intervals inside an obstacle.
  function clear(a, b) {
    return !solids.some((r) => {
      let enter = 0,
        leave = 1;
      for (const [start, delta, min, max] of [
        [a.x, b.x - a.x, r.left, r.right],
        [a.y, b.y - a.y, r.top, r.bottom],
      ]) {
        if (Math.abs(delta) < 0.001) {
          if (start <= min || start >= max) return false;
          continue;
        }
        const first = (min - start) / delta,
          last = (max - start) / delta;
        enter = Math.max(enter, Math.min(first, last));
        leave = Math.min(leave, Math.max(first, last));
      }
      return enter < leave - 0.00001;
    });
  }
  const corners = solids
    .flatMap((r) => [
      { x: r.left - 0.7, y: r.top - 0.7 },
      { x: r.right + 0.7, y: r.top - 0.7 },
      { x: r.left - 0.7, y: r.bottom + 0.7 },
      { x: r.right + 0.7, y: r.bottom + 0.7 },
    ])
    .filter((p) => p.y >= 80 && !blocked(p));
  const edges = corners.map((p, i) =>
    corners.flatMap((q, j) => (i !== j && clear(p, q) ? [j] : [])),
  );
  function walkablePoint(p) {
    const r = solids.find((r) => inside(p, r));
    if (!r) return p;
    const exits = [
      { x: p.x, y: r.bottom + 1 },
      { x: r.left - 1, y: p.y },
      { x: r.right + 1, y: p.y },
      { x: p.x, y: r.top - 1 },
    ];
    return (
      exits
        .filter((q) => q.y >= 80 && !blocked(q))
        .sort((a, b) => distance(a, p) - distance(b, p))[0] || p
    );
  }
  function route(start, requested) {
    const end = walkablePoint(requested);
    if (clear(start, end)) return [end];
    const cost = corners.map((q) => (clear(start, q) ? distance(start, q) : Infinity));
    const previous = corners.map(() => -1),
      visited = new Set();
    let finish = -1,
      shortest = Infinity;
    while (visited.size < corners.length) {
      let i = -1,
        best = shortest;
      for (let n = 0; n < cost.length; n++)
        if (!visited.has(n) && cost[n] < best) {
          i = n;
          best = cost[n];
        }
      if (i < 0) break;
      visited.add(i);
      const through = best + distance(corners[i], end);
      if (through < shortest && clear(corners[i], end)) {
        finish = i;
        shortest = through;
      }
      for (const j of edges[i]) {
        const next = best + distance(corners[i], corners[j]);
        if (next < cost[j]) {
          cost[j] = next;
          previous[j] = i;
        }
      }
    }
    if (finish < 0) return [];
    const path = [end];
    for (let i = finish; i >= 0; i = previous[i]) path.unshift(corners[i]);
    return path;
  }
  return { route, clear, blocked, walkablePoint };
}
function mapBase(id) {
  const sand = id === 'gifts' || id === 'escape',
    ground = sand ? 'ctg-sand' : 'ctg-field';
  const tree = sand ? 'palm' : 'tree',
    house = sand ? 'flat' : 'house',
    d = destinations[id];
  // Scenery stands beyond the play paths so small screens retain clear movement targets.
  let layer = `<rect width="720" height="350" fill="url(#ctg-sky)"/><path d="M0 73 63 40 115 63 177 35 221 54 275 30 338 51 391 29 470 51 539 35 602 55 662 35 720 46V97H0Z" fill="${sand ? '#937a8d' : '#65768e'}"/><path d="M0 77q104-32 209-12t210-3q92-18 160-3t141-2v293H0Z" fill="url(#${ground})"/>`;
  for (let i = 0; i < 29; i++) {
    const x = (i * 173 + 15) % 720,
      y = (i * 29 + 9) % 47;
    layer += starAt(x, y, i % 5 === 0 ? 0.34 : 0.15);
  }
  const pathColor = sand ? '#e2c7a8' : '#e5dfdd';
  if (id === 'escape') {
    layer +=
      '<path d="M251 91Q272 205 247 350H490Q477 190 494 83Z" fill="#6a9881" opacity=".18"/><path d="M494 83q-17 107-4 267h230V85Z" fill="#f2bf7c" opacity=".12"/>';
    for (const [i, path] of escapePatrols.entries())
      layer +=
        '<path d="M' +
        path.map((p) => p.x + ' ' + p.y).join('L') +
        'Z" fill="none" stroke="#8c6c79" stroke-opacity=".38" stroke-width="2" stroke-dasharray="2 7"/>' +
        label([128, 379, 614][i], 83, ['성문 거리', '올리브 길', '사막의 등불'][i]);
    for (const [x, y] of [
      [299, 97],
      [342, 105],
      [394, 111],
      [487, 99],
    ])
      layer += symbol('palm', x, y, 0.51);
  }
  layer += `<path d="M-30 322Q114 278 216 210T375 177Q501 168 546 121Q596 80 739 90M235 202Q327 264 454 274Q586 276 753 203" fill="none" stroke="${pathColor}" stroke-width="30" opacity=".58"/>`;
  for (let i = 0; i < 72; i++) {
    const x = (i * 133 + 22) % 712,
      y = 81 + ((i * 79 + 6) % 266);
    layer += `<path d="m${x} ${y} 4-1 3 1-4 1Z" fill="${sand ? '#b79b94' : '#a4b6bd'}" opacity=".62"/>`;
  }
  for (const [x, y, s] of [
    [32, 96, 0.81],
    [81, 88, 0.61],
    [197, 100, 0.82],
    [252, 87, 0.55],
    [423, 88, 0.6],
    [588, 83, 0.62],
    [678, 98, 0.72],
    [705, 129, 0.67],
    [43, 189, 0.77],
    [176, 243, 0.61],
    [471, 226, 0.76],
    [666, 285, 0.76],
    [68, 331, 0.84],
  ])
    layer += symbol(tree, x, y, s);
  for (const [x, y, s] of dwellings) layer += symbol(house, x, y, s);
  for (const [x, y, s] of [
    [29, 242, 0.76],
    [240, 171, 0.6],
    [345, 219, 0.48],
    [505, 320, 0.7],
    [639, 147, 0.43],
  ])
    layer += symbol('rock', x, y, s);
  if (id === 'gifts')
    layer +=
      '<g fill="none" stroke="#a18476" stroke-width="1.5" opacity=".45"><path d="M177 181Q350 178 490 184M175 189Q339 186 488 192M435 234q87-4 199 0m-200 8q90-4 200 0" stroke-dasharray="3 5"/></g>';
  if (id === 'verse') layer += '<path d="M269 294h53" stroke="#97b6bf" stroke-width="11"/>';
  for (const p of terrainDetails[id]) layer += terrainArt(p);
  layer += `<ellipse cx="${d.x}" cy="${d.y}" rx="38" ry="14" fill="#ffebad" opacity=".68"/>`;
  if (id === 'escape')
    layer += `<path d="M-4 0v-35m-17 5h37l10 6-10 6h-37Z" transform="translate(${d.x} ${d.y})" fill="#9f745d" stroke="#705460" stroke-width="3"/>`;
  else layer += symbol(house, d.x, d.y - 7, 1.0);
  if (id === 'verse')
    layer += `<path d="M${d.x - 6} ${d.y - 62}v-16m-6 5h12" stroke="#ffdf8b" stroke-width="3.4"/>`;
  layer += starAt(d.x, d.y - 64, 0.72) + label(d.x, d.y + 14, d.name);
  return layer;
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
const noteTitle = {
  verse: '말씀 쪽지',
  gifts: '모은 예물',
  stars: '함께 가는 양',
  escape: '등불 길',
};
const mailboxes = [
  { x: 137, y: 153, name: '종탑', clue: '높은 탑에서 종소리가 들려요.' },
  { x: 581, y: 207, name: '별 우물', clue: '두레박을 내려 물을 길어요.' },
  {
    x: 296,
    y: 293,
    name: '빨간 다리',
    clue: '빨간 난간 사이로 시냇물을 건너요.',
  },
  {
    x: 103,
    y: 295,
    name: '눈사람',
    clue: '당근 코를 단 하얀 친구가 서 있어요.',
  },
  { x: 407, y: 196, name: '소나무', clue: '사계절 내내 초록 바늘잎이 자라요.' },
  { x: 610, y: 306, name: '풍차', clue: '바람이 불면 커다란 날개가 돌아가요.' },
];
const shelter = [
  { x: 160, y: 166, r: 32 },
  { x: 339, y: 278, r: 35 },
  { x: 524, y: 172, r: 34 },
  { x: 597, y: 280, r: 28 },
];
const seals = [
  { x: 253, y: 115 },
  { x: 550, y: 308 },
];
const inCover = (p) => shelter.some((s) => Math.hypot(p.x - s.x, (p.y - s.y) * 1.35) < s.r);
const mailboxArt = [
  '<path d="M-8 0v-26l8-6 9 6V0Z" fill="#bf9b81"/><path d="m-13-26 13-16 13 16Z" fill="#927281"/><path d="M-4-17q4-12 8 0v7h-8Z" fill="#715969"/><path d="m-4-13 4-7 4 7Z" fill="#f1c26c"/>',
  '<ellipse cy="-3" rx="14" ry="7" fill="#7e95a2"/><path d="M-14-4v11q14 8 28 0V-4q-13 8-28 0Z" fill="#98a9a8"/><path d="M-11-4v-21m23 20v-20" stroke="#886b5f" stroke-width="3"/><path d="m-16-24 15-11 18 11Z" fill="#b18a83"/>',
  '<path d="m-23-1 28-14 20 7L-3 8Z" fill="#a66b63"/><path d="M-21-1v-11m23-2v-11m21 18v-10m-45 7 24-15m0 12 20-12" fill="none" stroke="#a45851" stroke-width="3"/>',
  '<ellipse cy="-8" rx="12" ry="10" fill="#eff3ed"/><circle cy="-24" r="8" fill="#faf6e9"/><path d="m2-25 9 2-9 2Z" fill="#d38f5b"/><path d="M-10-30H8l-3-7H-4Z" fill="#67516a"/><path d="M-8-17 8-19l-3 5-11 1Z" fill="#bd6f6a"/>',
  symbol('tree', 0, 0, 0.61),
  '<path d="m-9 4 2-27 8-7 7 7 3 27Z" fill="#c7ab91"/><path d="m-11-22 10-13 10 13Z" fill="#ab7476"/><path d="m0-19 13-12 3 3L3-17l12 13-3 3L0-15l-12 12-4-3 13-12-12-12 3-3Z" fill="#e1d1b0"/>',
];
const score100 = (n) => clamp(Math.round(n), 0, 100);

export function openGame(options) {
  const { id, mode = 'practice', profile = {}, round = {}, onMove, onFinish, onClose } = options;
  const game = GAMES.find((g) => g.id === id);
  if (!game) throw new Error('알 수 없는 미니게임입니다.');
  const festivalStation =
    { verse: nativityQuestStation, preparation: packingRushStation, starlight: starFlightStation }[
      id
    ] ||
    partyArcadeStations[id] ||
    oneButtonActionStations[id] ||
    oneButtonFestivalStations[id] ||
    oneButtonStoryStations[id] ||
    classicActionStations[id] ||
    classicFieldStations[id] ||
    festivalStations[id] ||
    arcadeStations[id];
  let updateStation,
    stationPosition = {};
  const cooperative = id === 'verse';
  const official = mode === 'official',
    ranked = !cooperative && (official || mode === 'challenge' || mode === 'party'),
    previousFocus = document.activeElement;
  const timed = official && Number.isFinite(round.startsAt) && Number.isFinite(round.endsAt);
  const now = options.now || Date.now;
  let peers = Array.isArray(options.players) ? options.players : [],
    currentRound = round,
    closed = false,
    externallyPaused = false,
    stage = 'intro',
    frame = 0,
    lastTime = 0,
    elapsed = 0,
    walkingTime = 0,
    lastSent = 0,
    hasFinished = false,
    cleanups = [],
    pendingTimers = new Set();
  const selfId = profile.id,
    roundId = round?.id,
    roundSeed = seedFor(options.seed ?? (official ? roundId || id : Date.now()));
  const verses = [VERSES[0], ...shuffle(VERSES.slice(1), roundSeed).slice(0, 2)];
  const chosenRole = round?.roles?.[selfId];
  let role = official && chosenRole === 'soldier' ? 'soldier' : 'family';
  let char = { x: 70, y: 280 },
    dest = null,
    waypoints = [],
    face = 1,
    carried = 0,
    found = new Set(),
    quizIndex = 0,
    wrong = 0;
  const mailRoute = shuffle(mailboxes, roundSeed + 35).slice(0, 3);
  const hints = new Set(),
    failedMail = new Set(),
    stamped = new Set();
  const flock = objects.stars.map((p, i) => ({
    ...p,
    homeX: p.x,
    homeY: p.y,
    phase: i * 2,
  }));
  let stepsTaken = 0,
    cargoBumps = 0,
    retakes = 0,
    whistles = 0,
    alerted = 0,
    vigilance = 0,
    mapMood = '',
    closeView = window.matchMedia?.('(max-width: 540px)').matches ?? false;
  let mapFeatureLayer, familySight, mapGuide, navigation;
  const sightCones = new Map(),
    merchantSprites = [];
  const keys = new Set();
  let scene,
    entities,
    objectsLayer,
    status,
    foot,
    timerEl,
    progressEl,
    noticeEl,
    actionButton,
    quizPanel,
    fieldArea;
  const figureNodes = new Map();
  const spriteRefs = new Map();
  let selfDirection = 'front',
    spriteDefs = null;
  function playerSprite(p, direction = 'front', stride = 0, seated = false) {
    if (!p) return '';
    const key = [
      p.id,
      p.color,
      p.trim,
      p.species,
      p.fur,
      p.marking,
      p.hat,
      p.hair,
      p.hairStyle,
      p.coat,
      p.skin,
      p.accessory,
      direction,
      stride,
      seated,
    ].join('|');
    if (!spriteRefs.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = 146;
      canvas.height = 196;
      const context = canvas.getContext?.('2d');
      if (!context) {
        spriteRefs.set(key, '');
        return '';
      }
      drawAvatar(context, p, 73, 180, 2, {
        direction,
        step: stride,
        seated,
        shadow: false,
        detail: true,
      });
      if (!spriteDefs) {
        spriteDefs = svgNode('defs');
        scene.append(spriteDefs);
      }
      const ref = 'ctg-player-' + spriteRefs.size;
      spriteDefs.append(
        svgNode('image', {
          id: ref,
          href: canvas.toDataURL('image/png'),
          x: -36.5,
          y: -90,
          width: 73,
          height: 98,
        }),
      );
      spriteRefs.set(key, '<use href="#' + ref + '"/>');
    }
    return spriteRefs.get(key);
  }
  let figureOrder = '',
    targetMarker;
  let resultLines = [];
  let mapPoints = 0,
    mapChain = 0,
    mapBestChain = 0,
    mapLeg = 0,
    mapLegStart = 0,
    legDistance = 0,
    legStart = { x: 70, y: 280 },
    legAlerts = 0,
    pathEfficiency = [],
    dashCooldown = 0,
    dashTime = 0,
    dashVector = { x: 0, y: 0 },
    moveVX = 0,
    moveVY = 0,
    mapScoreEl,
    mapChainEl,
    mapStageEl,
    dashButton,
    skillLayer,
    mapEffects,
    stageBanner,
    effectSerial = 0,
    lastFootstep = 0,
    cameraX = null,
    cameraY = null;
  const mapTrinkets = [],
    mapParticles = [],
    escapedRisks = new Set();
  const chapterNames =
    id === 'verse'
      ? ['기쁜 소식의 골목', '구원의 약속을 따라', '믿음의 정원', '말씀을 마음에']
      : ['베들레헴 성문', '올리브 그늘길', '사막의 등불', '이집트로 가는 길'];
  let race = null,
    bellGame = null,
    audioCtx = null,
    grace = 0,
    botTime = 0,
    toastUntil = 0;
  const modal = element('dialog', 'ct-game-dialog');
  let effectsOn = true;
  try {
    effectsOn = localStorage.getItem('christmas-town:effects') !== 'off';
  } catch {}
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  modal.setAttribute('aria-label', game.title);
  document.body.append(modal);
  const shell = element('div', 'ctg-shell');
  modal.append(shell);
  const header = element('header', 'ctg-head'),
    heading = element('div', 'ctg-heading'),
    modeTag = element(
      'span',
      'ctg-tag',
      cooperative
        ? '협동 말씀 여정'
        : mode === 'party'
          ? '팀 대항전'
          : official
            ? '본경기'
            : ranked
              ? '개인 도전'
              : '연습 경기',
    );
  heading.append(modeTag, element('h2', '', game.title));
  header.append(heading);
  const closeButton = button('닫기', () => close(), 'ctg-close');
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
  let eventTimer;
  const pauseBanner = element(
    'p',
    'ctg-party-pause',
    '진행자가 잠깐 쉬는 시간을 열었어요. 게임은 그대로 기다립니다.',
  );
  pauseBanner.hidden = true;
  header.after(pauseBanner);
  if (options.onPauseToggle)
    headerActions.prepend(button('잠깐 쉬기 / 계속', options.onPauseToggle, 'ctg-audio-toggle'));
  for (const type of ['keydown', 'pointerdown', 'click'])
    listen(
      window,
      type,
      (e) => {
        if (
          externallyPaused &&
          (content.contains(e.target) || type === 'keydown') &&
          e.code !== 'Escape'
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
  modal.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  modal.showModal();

  function later(f, ms) {
    const t = setTimeout(() => {
      pendingTimers.delete(t);
      if (!closed) f();
    }, ms);
    pendingTimers.add(t);
    return t;
  }
  function clearTimers() {
    for (const t of pendingTimers) clearTimeout(t);
    pendingTimers.clear();
  }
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
    clearTimers();
    for (const f of cleanups) f();
    cleanups = [];
    if (audioCtx) audioCtx.close().catch(() => {});
    modal.close();
    modal.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    onClose?.();
  }
  function showIntro() {
    content.replaceChildren();
    const img = element('img', 'ctg-cover');
    img.src = game.image;
    img.alt = game.title + ' 이야기 풍경';
    content.append(img);
    const box = element('div', 'ctg-intro'),
      source = element('a', 'ctg-source', game.ref + '  ↗');
    source.href = game.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    box.append(
      source,
      element('p', 'ctg-story', game.story),
      element('p', 'ctg-how', game.description),
    );
    const skillRule =
      ONE_BUTTON_INFO[id]?.rule ||
      {
        verse: '단서·말씀 퀴즈 · 경로 보너스 · 책갈피 · 읽는 시간 제외',
        race: '15개 장애물 · 9개 별길 선택 · 연속 통과',
        gifts: '세 시장의 예물 · 별 조각 연속 수집 · 경로·정확도',
        stars: '세 우리 · 세 마리 돌보기 · 빗장·호루라기·이동 경로',
        escape: '등불 3곳 · 조용한 통과 · 물병 · 피난 경로',
        bells: '18음·4악절 · 연속 정답 · 박자·긴 음 정확도',
      }[id];
    if (skillRule && !cooperative)
      box.append(element('p', 'ctg-skill-rule', '점수 기준　' + skillRule));
    if (ARCADE_SCORE_TARGETS[id] && !cooperative)
      box.append(
        element(
          'p',
          'ctg-skill-rule',
          '종목 순위는 획득 점수로 경쟁해요. ' +
            formatRecord(ARCADE_SCORE_TARGETS[id], id) +
            ' = 종합 숙련점 100점. 그 이후에도 종목 최고 기록은 계속 올라가요.',
        ),
      );
    if (id === 'escape' && !ONE_BUTTON_INFO[id]) {
      if (official)
        box.append(
          element('p', 'ctg-role', '내 역할 · ' + (role === 'family' ? '예수님 가족' : '군사')),
        );
      else if (!ranked) {
        const group = element('fieldset', 'ctg-roles');
        group.append(element('legend', '', '연습할 역할'));
        for (const [r, t] of [
          ['family', '예수님 가족'],
          ['soldier', '군사'],
        ]) {
          const label = element('label', ''),
            selector = element('input');
          selector.type = 'radio';
          selector.name = 'ctg-role';
          selector.value = r;
          selector.checked = r === role;
          selector.addEventListener('change', () => {
            role = r;
          });
          label.append(selector, document.createTextNode(t));
          group.append(label);
        }
        box.append(group);
      }
    }
    if (!timed)
      box.append(
        button(
          cooperative
            ? '함께 말씀 여정 시작'
            : mode === 'party'
              ? '팀 대항전 시작'
              : official
                ? '본경기 시작'
                : ranked
                  ? '개인 도전 시작'
                  : '연습 시작',
          start,
          'ctg-primary',
        ),
      );
    if (timed) box.append(element('p', 'ctg-how', '카운트다운이 끝나면 모두 함께 시작해요.'));
    content.append(box);
  }
  function timeOut() {
    if (closed || hasFinished) return;
    if (stage === 'playing') sendGame({ status: 'left' });
    hasFinished = true;
    stage = 'finished';
    keys.clear();
    cancelAnimationFrame(frame);
    clearTimers();
    clearInterval(eventTimer);
    for (const cleanup of cleanups.splice(0)) cleanup();
    eventClock.textContent = '시간 종료';
    const box = element('div', 'ctg-intro');
    box.append(
      element('h3', 'ctg-result-title', '제한 시간이 끝났어요.'),
      element('p', 'ctg-how', '시간 안에 마친 경기의 기록이 실시간 랭킹에 반영돼요.'),
      button('마을로 돌아가기', close, 'ctg-primary'),
    );
    content.replaceChildren(box);
  }
  function updateEventClock() {
    if (closed || hasFinished) return;
    const stamp = now();
    if (stamp >= round.endsAt) return timeOut();
    if (stage === 'intro' && stamp < round.startsAt) {
      eventClock.textContent = '곧 시작 · ' + Math.ceil((round.startsAt - stamp) / 1000) + '초';
    } else {
      if (stage === 'intro') start();
      const seconds = Math.ceil((round.endsAt - Math.max(stamp, round.startsAt)) / 1000);
      eventClock.textContent =
        '남은 시간 ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }
  }
  function rankedTime() {
    const stationSeconds = updateStation?.rankSeconds?.();
    return Number.isFinite(stationSeconds)
      ? stationSeconds
      : id === 'verse'
        ? walkingTime
        : elapsed;
  }
  function showResult(award, summary, taggedPlayerId, recap, rankSecondsOverride, metrics = {}) {
    if (closed || hasFinished) return;
    if (timed && now() >= round.endsAt) return timeOut();
    clearInterval(eventTimer);
    if (eventClock) eventClock.textContent = '경기 완료';
    hasFinished = true;
    stage = 'finished';
    keys.clear();
    clearTimers();
    cue('win');
    const seconds = Math.max(
        0.1,
        Math.round(
          (Number.isFinite(rankSecondsOverride) ? rankSecondsOverride : rankedTime()) * 10,
        ) / 10,
      ),
      score = clamp(Math.round(award), 0, 100);
    const rawScore = Number.isFinite(metrics.rawScore) ? Math.round(metrics.rawScore) : undefined;
    if (official)
      sendGame({
        finished: true,
        caught: Boolean(taggedPlayerId),
        targetId: taggedPlayerId,
      });
    if (closed) return;
    content.replaceChildren();
    const img = element('img', 'ctg-result-art');
    img.src = game.image;
    img.alt = '';
    const box = element('div', 'ctg-intro');
    box.append(
      element('span', 'ctg-source', game.ref),
      element('h3', 'ctg-result-title', summary),
      element('p', 'ctg-story', game.story),
    );
    const summaryRow = element('div', 'ctg-result-grid');
    for (const [name, value] of [
      [
        id === 'starlight' ? '최종 거리' : ranked ? '획득 점수' : '연습 점수',
        formatRecord(rawScore ?? score, id),
      ],
      ...(rawScore === undefined ? [] : [['종합 숙련점', score + ' / 100점']]),
      [
        id === 'verse' ? '탐색 시간' : id === 'pairs' ? '카드 선택 시간' : '플레이 시간',
        seconds + '초',
      ],
      ...resultLines,
    ]) {
      const cell = element('div');
      cell.append(element('span', '', name), element('strong', '', value));
      summaryRow.append(cell);
    }
    box.append(summaryRow);
    if (recap) box.append(recap);
    const receipt = element(
      'p',
      'ctg-how',
      ranked ? '기록을 저장하고 있어요.' : '연습을 마쳤어요. 개인 도전에서 기록을 남겨 보세요.',
    );
    receipt.setAttribute('role', 'status');
    box.append(receipt, button('광장으로 돌아가기', close, 'ctg-primary'));
    let retryRun = null;
    if (!official && options.onRetry) {
      retryRun = button(
        '다시 도전하기',
        () => {
          close();
          options.onRetry();
        },
        'ctg-sub-button ctg-retry',
      );
      retryRun.disabled = ranked;
      box.append(retryRun);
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
            taggedPlayerId,
            ...(rawScore === undefined ? {} : { rawScore }),
            ...(ONE_BUTTON_INFO[id] ? { rulesVersion: gameRulesVersion(id) } : {}),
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
    if (!official || closed || !onMove) return;
    const xy =
      id === 'race' && race
        ? { x: clamp(race.x / race.finish, 0, 1), y: clamp(race.h / 130, 0, 1) }
        : { x: char.x / W, y: char.y / H };
    onMove({
      id,
      roundId,
      ...xy,
      role: id === 'escape' ? role : undefined,
      direction: selfDirection,
      progress: carried,
      ...stationPosition,
      ...extra,
    });
  }
  function activePeers() {
    if (!official) return [];
    return peers.filter(
      (p) =>
        p.id !== selfId &&
        p.game?.id === id &&
        (!roundId || !p.game.roundId || p.game.roundId === roundId) &&
        Number.isFinite(p.game.x) &&
        Number.isFinite(p.game.y) &&
        p.game.status !== 'left' &&
        !p.game.finished &&
        !currentRound?.finished?.includes(p.id),
    );
  }
  function start() {
    if (stage !== 'intro') return;
    stage = 'playing';
    lastTime = 0;
    initAudio();
    content.replaceChildren();
    const hud = element('div', 'ctg-hud');
    status = element('strong');
    progressEl = element('span');
    timerEl = element('span', 'ctg-clock', '0초');
    hud.append(status, progressEl, timerEl);
    if (cooperative) hud.hidden = true;
    content.append(hud);
    fieldArea = element('div', 'ctg-field');
    content.append(fieldArea);
    if (id !== 'bells' && !festivalStation) {
      scene = svgNode('svg', {
        viewBox: `0 0 ${W} ${H}`,
        role: 'img',
        'aria-label': game.title + ' 놀이 지도',
      });
      fieldArea.append(scene);
      scene.innerHTML = svgDefinitions;
    }
    noticeEl = element('div', 'ctg-notice');
    noticeEl.setAttribute('role', 'status');
    content.append(noticeEl);
    foot = element('div', 'ctg-controls');
    content.append(foot);
    if (festivalStation) {
      updateStation = festivalStation({
        field: fieldArea,
        footer: foot,
        seed: roundSeed,
        shuffle,
        element,
        button,
        later,
        announce,
        onCleanup: (fn) => cleanups.push(fn),
        musicEnabled: options.musicEnabled !== false,
        effectsEnabled: () => effectsOn,
        profile,
        verses: VERSES,
        rememberVerse,
        licensedTexts: NATIVITY_TEXTS,
        coop: options.coop,
        onMove: options.onMove,
        finishCoop: options.onComplete,
        eventMode: !!options.eventMode,
        mode,
        official,
        racePeers: () => activePeers(),
        raceMove: (position) => {
          stationPosition = { ...stationPosition, ...position };
          sendGame(position);
        },
        fieldPeers: () => activePeers(),
        fieldMove: (position) => {
          stationPosition = { ...stationPosition, ...position };
          sendGame(position);
        },
        finish: (award, summary, recap, rankSeconds, metrics) =>
          showResult(award, summary, undefined, recap, rankSeconds, metrics),
        progress(title, value, total) {
          carried = value;
          setHud(title, value + ' / ' + total);
          sendGame();
        },
      });
    } else if (id === 'bells') startBells();
    else if (id === 'race') startRace();
    else startMap();
    listen(window, 'keydown', keyDown, true);
    listen(
      window,
      'keyup',
      (e) => {
        keys.delete(e.code);
        if (race && ['Space', 'ArrowUp', 'KeyW'].includes(e.code)) race.held = false;
      },
      true,
    );
    listen(window, 'blur', () => {
      keys.clear();
      if (race) race.held = false;
    });
    if (document.addEventListener)
      listen(document, 'visibilitychange', () => {
        lastTime = 0;
        keys.clear();
        if (race) race.held = false;
      });
    sendGame();
    frame = requestAnimationFrame(tick);
  }
  function keyDown(e) {
    if (!modal.open || closed || stage !== 'playing' || festivalStation) return;
    const handled = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'Space',
      'KeyE',
      'Digit1',
      'Digit2',
      'Digit3',
      'Digit4',
      'ShiftLeft',
      'ShiftRight',
    ];
    if (!handled.includes(e.code)) return;
    if (
      e.code === 'Space' &&
      e.target?.closest?.('button, input, select, a') &&
      !e.target.classList?.contains?.('ctg-jump')
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      dash();
      return;
    }
    if (id === 'bells') {
      const k = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
      if (k >= 0) ringInput(k);
    } else if (id === 'race') {
      if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) jump(true);
    } else if (e.code === 'Space' || e.code === 'KeyE') act(true);
  }
  function setHud(title, progress) {
    status.textContent = title;
    progressEl.textContent = progress;
  }
  function mapBurst(x, y, text, tone = 'gold') {
    if (!mapEffects) return;
    const n = svgNode('g', {
      transform: `translate(${x} ${y})`,
      class: 'ctg-map-burst',
      'data-tone': tone,
      'data-effect': ++effectSerial,
    });
    if (!reducedMotion)
      for (let i = 0; i < 7; i++) {
        const a = i * 2.399,
          r = 10 + i * 2;
        n.append(
          svgNode('circle', {
            cx: Math.cos(a) * r,
            cy: Math.sin(a) * r,
            r: (i % 2) + 1.4,
            fill: tone === 'miss' ? '#efac9b' : '#ffe7a1',
          }),
        );
      }
    const caption = svgNode('text', {
      y: -20,
      'text-anchor': 'middle',
      fill: tone === 'miss' ? '#ffc3b3' : '#fff1b7',
      stroke: '#594450',
      'stroke-width': 3,
      'paint-order': 'stroke',
      'font-size': 13,
      'font-weight': 800,
    });
    caption.textContent = text;
    n.append(caption);
    mapEffects.append(n);
    mapParticles.push({ n, left: 0.85 });
  }
  function addMapScore(amount, reason, pos = char) {
    mapPoints += Math.round(amount);
    mapBurst(
      pos.x,
      pos.y,
      (amount >= 0 ? '+' : '−') + Math.abs(Math.round(amount)),
      amount < 0 ? 'miss' : 'gold',
    );
    if (mapScoreEl) mapScoreEl.textContent = mapPoints.toLocaleString('ko-KR') + '점';
    if (reason) announce(reason, 2.3);
  }
  function chapterBanner() {
    if (!stageBanner) return;
    const index = Math.min(3, mapLeg);
    stageBanner.textContent =
      (index < 3 ? 'STAGE ' + (index + 1) + ' · ' : 'FINALE · ') + chapterNames[index];
    stageBanner.setAttribute('data-chapter', index);
    mapStageEl.textContent = Math.min(mapLeg, 3) + ' / 3';
    fieldArea.setAttribute('data-map-chapter', index);
  }
  function dash() {
    if (!['verse', 'escape'].includes(id) || stage !== 'playing' || dashCooldown > 0) return;
    let x =
      Number(keys.has('ArrowRight') || keys.has('KeyD')) -
      Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    let y =
      Number(keys.has('ArrowDown') || keys.has('KeyS')) -
      Number(keys.has('ArrowUp') || keys.has('KeyW'));
    if (!x && !y && dest) {
      x = dest.x - char.x;
      y = dest.y - char.y;
    }
    if (!x && !y)
      [x, y] = { right: [1, 0], left: [-1, 0], front: [0, 1], back: [0, -1] }[selfDirection];
    const len = Math.hypot(x, y);
    dashVector = { x: x / len, y: y / len };
    dashTime = 0.19;
    dashCooldown = 2.1;
    cue('jump');
    mapBurst(char.x, char.y + 7, '쏙');
  }
  function setupMapArcade() {
    if (!['verse', 'escape'].includes(id)) return;
    fieldArea.classList.add('ctg-classic-map');
    const bar = element('div', 'ctg-map-scorebar');
    mapScoreEl = element('strong', '', '0점');
    mapChainEl = element('span', '', '연속 0');
    mapStageEl = element('span', '', '0 / 3');
    bar.append(mapScoreEl, mapChainEl, mapStageEl);
    content.insertBefore(bar, fieldArea);
    stageBanner = element('div', 'ctg-map-chapter');
    content.insertBefore(stageBanner, bar);
    chapterBanner();
    skillLayer = svgNode('g', { 'pointer-events': 'none' });
    mapEffects = svgNode('g', { 'pointer-events': 'none' });
    scene.insertBefore(skillLayer, entities);
    scene.append(mapEffects);
    dashButton = button('빠르게 걷기 · Shift', dash, 'ctg-action ctg-dash');
    dashButton.setAttribute('aria-label', '빠르게 걷기');
    foot.append(dashButton);
    const legend = element(
      'p',
      'ctg-map-legend',
      id === 'verse'
        ? '별빛 책갈피 +120 · 바람길은 타이밍을 보고 건너요 · 말씀 읽기는 시간 제외'
        : '등불 +1,500 · 물병 +400 · 발각 없이 다음 구간에 도착하면 보너스',
    );
    content.append(legend);
    seedMapTrinkets();
  }
  function seedMapTrinkets() {
    if (!skillLayer) return;
    for (const p of mapTrinkets) p.node.remove();
    mapTrinkets.length = 0;
    const positions =
      id === 'verse'
        ? (() => {
            if (carried >= 3) return [];
            const goal = mailRoute[carried],
              route = navigation.route(char, goal),
              points = [char, ...route];
            const segments = points.slice(1).map((p, i) => ({
              a: points[i],
              b: p,
              length: distance(points[i], p),
            }));
            const total = segments.reduce((sum, s) => sum + s.length, 0);
            return [0.24, 0.52, 0.78].map((f, i) => {
              let d = total * f;
              for (const s of segments) {
                if (d <= s.length)
                  return navigation.walkablePoint({
                    x: clamp(
                      s.a.x + ((s.b.x - s.a.x) * d) / s.length + (i % 2 ? 19 : -16),
                      22,
                      698,
                    ),
                    y: clamp(
                      s.a.y + ((s.b.y - s.a.y) * d) / s.length + (i % 2 ? -16 : 15),
                      89,
                      332,
                    ),
                  });
                d -= s.length;
              }
              return goal;
            });
          })()
        : [
            { x: 144, y: 239 },
            { x: 332, y: 117 },
            { x: 494, y: 319 },
            { x: 630, y: 269 },
          ];
    for (const p of positions) {
      const node = svgNode('g', {
        transform: `translate(${p.x} ${p.y})`,
        'data-collectible': id === 'verse' ? 'bookmark' : 'water',
      });
      node.innerHTML =
        '<ellipse cy="3" rx="11" ry="4" fill="#816e7a" opacity=".3"/>' +
        (id === 'verse'
          ? '<path d="M-6-19H7V1L0-3-6 1Z" fill="#efc981" stroke="#fff3ca" stroke-width="1.6"/>' +
            starAt(0, -12, 0.42)
          : '<path d="M-3-20h7v5q8 2 6 15-1 4-10 3-9-2-6-12l4-6Z" fill="#8fc4c9" stroke="#d9ece1" stroke-width="1.6"/><path d="M-4-20H5" stroke="#b98a64" stroke-width="4"/>');
      skillLayer.append(node);
      mapTrinkets.push({ ...p, node, found: false });
    }
  }
  function updateMapArcade(dt) {
    if (!skillLayer) return;
    dashCooldown = Math.max(0, dashCooldown - dt);
    dashTime = Math.max(0, dashTime - dt);
    dashButton.disabled = dashCooldown > 0;
    dashButton.textContent =
      dashCooldown > 0 ? '충전 ' + dashCooldown.toFixed(1) + '초' : '빠르게 걷기 · Shift';
    for (let i = mapParticles.length - 1; i >= 0; i--) {
      const p = mapParticles[i];
      p.left -= dt;
      if (p.left <= 0) {
        p.n.remove();
        mapParticles.splice(i, 1);
      } else p.n.setAttribute('opacity', Math.min(1, p.left * 2));
    }
    for (const p of mapTrinkets)
      if (!p.found && distance(char, p) < 20 && navigation.clear(char, p)) {
        p.found = true;
        p.node.setAttribute('visibility', 'hidden');
        mapChain++;
        mapBestChain = Math.max(mapBestChain, mapChain);
        addMapScore(
          id === 'verse' ? 120 : 400,
          id === 'verse' ? '별빛 책갈피를 모았어요.' : '여정의 물병을 챙겼어요.',
          p,
        );
        cue('collect');
      }
    mapChainEl.textContent = '연속 ' + mapChain;
    if (id === 'verse') {
      const gusts = [
        { x: 296, y: 260, w: 30, h: 57 },
        { x: 525, y: 207, w: 37, h: 57 },
      ];
      gusts.forEach((g, i) => {
        let node = skillLayer.querySelector?.('[data-gust="' + i + '"]');
        if (!node) {
          node = svgNode('g', { 'data-gust': i });
          node.innerHTML =
            '<rect x="' +
            g.x +
            '" y="' +
            g.y +
            '" width="' +
            g.w +
            '" height="' +
            g.h +
            '" rx="12" fill="#cae7e9" fill-opacity=".28" stroke="#e7f4ed" stroke-dasharray="3 5"/>' +
            label(g.x + g.w / 2, g.y - 6, '바람길');
          skillLayer.append(node);
        }
        const phase = (botTime + i * 1.1) % 4.8,
          active = phase > 2.7 && phase < 4.2;
        node.setAttribute('opacity', active ? '1' : '.35');
        if (
          active &&
          !grace &&
          char.x > g.x - 6 &&
          char.x < g.x + g.w + 6 &&
          char.y > g.y &&
          char.y < g.y + g.h
        ) {
          grace = 1.4;
          mapChain = 0;
          moveVX *= 0.2;
          moveVY *= 0.2;
          addMapScore(-180, '눈바람이 불어요! 잠잠해질 때 빠르게 건너세요.');
          cue('miss');
        }
      });
    }
    if (
      !reducedMotion &&
      Math.abs(moveVX) + Math.abs(moveVY) > 30 &&
      botTime - lastFootstep > 0.18
    ) {
      lastFootstep = botTime;
      const dust = svgNode('ellipse', {
        cx: char.x,
        cy: char.y + 2,
        rx: 4,
        ry: 1.7,
        fill: '#f4e8cc',
        'fill-opacity': 0.5,
      });
      mapEffects.append(dust);
      mapParticles.push({ n: dust, left: 0.3 });
    }
  }
  function controlsMap() {
    const controls = element('div', 'ctg-pad');
    controls.setAttribute('aria-label', '이동 방향');
    for (const [code, txt, key] of [
      ['ArrowLeft', '←', '왼쪽'],
      ['ArrowUp', '↑', '위'],
      ['ArrowDown', '↓', '아래'],
      ['ArrowRight', '→', '오른쪽'],
    ]) {
      const b = button(txt, () => {}, 'ctg-pad-key');
      b.setAttribute('aria-label', key + ' 이동');
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (stage !== 'playing') return;
        b.setPointerCapture(e.pointerId);
        keys.add(code);
        dest = null;
      });
      const release = () => keys.delete(code);
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      controls.append(b);
    }
    actionButton = button(
      id === 'stars' ? '호루라기' : id === 'escape' && role === 'soldier' ? '찾기' : '살펴보기',
      () => act(true),
      'ctg-action',
    );
    foot.append(controls, actionButton);
  }
  function startMap() {
    navigation = navigationFor(id);
    fieldArea.classList.add('ctg-map-field');
    mapGuide = element('div', 'ctg-map-guide');
    fieldArea.append(mapGuide);
    const zoom = button(
      closeView ? '전체 지도' : '가까이 보기',
      () => {
        closeView = !closeView;
        zoom.textContent = closeView ? '전체 지도' : '가까이 보기';
        updateCamera();
      },
      'ctg-map-zoom',
    );
    fieldArea.append(zoom);
    const base = svgNode('g');
    base.innerHTML = mapBase(id);
    if (id === 'escape') {
      base.innerHTML += shelter
        .map(
          (s) =>
            '<ellipse cx="' +
            s.x +
            '" cy="' +
            s.y +
            '" rx="' +
            s.r +
            '" ry="' +
            s.r / 1.35 +
            '" fill="#589a82" fill-opacity=".55" stroke="#cadbc6" stroke-width="2" stroke-dasharray="4 4"/>' +
            symbol('palm', s.x - 10, s.y - 2, 0.5) +
            label(s.x, s.y + 14, '그늘'),
        )
        .join('');
    }
    if (id === 'stars') {
      for (const s of grazingLawns)
        base.innerHTML +=
          '<ellipse cx="' +
          s.x +
          '" cy="' +
          s.y +
          '" rx="' +
          s.r +
          '" ry="' +
          s.r * 0.54 +
          '" fill="#8fae89" opacity=".78"/>' +
          label(s.x, s.y + 4, '클로버밭');
      const gate = destinations.stars;
      base.innerHTML +=
        '<path d="m' +
        (gate.x - 45) +
        ' ' +
        (gate.y + 6) +
        ' 0-18m0 10 18-8m-4-4v13m58-12 16 5m0-9v17m-16-23v14" fill="none" stroke="#9d785d" stroke-width="4"/>';
    }
    scene.append(base);
    objectsLayer = svgNode('g');
    entities = svgNode('g');
    targetMarker = svgNode('ellipse', {
      rx: 8,
      ry: 4,
      fill: 'none',
      stroke: '#ffefb3',
      'stroke-width': 2,
      visibility: 'hidden',
    });
    mapFeatureLayer = svgNode('g');
    familySight = svgNode('g');
    if (id === 'gifts')
      for (let i = 0; i < 2; i++) {
        const camel = svgNode('use', { href: '#ctg-camel' });
        merchantSprites.push(camel);
        mapFeatureLayer.append(camel);
      }
    scene.append(objectsLayer, familySight, targetMarker, mapFeatureLayer, entities);
    if (id === 'escape' && role === 'soldier') char = { x: 425, y: 155 };
    paintObjects();
    controlsMap();
    setupMapArcade();
    hudMap();
    if (id === 'verse') {
      const hint = button(
        '위치 힌트',
        () => {
          if (stage !== 'playing' || carried >= mailRoute.length) return;
          if (!hints.has(carried)) {
            hints.add(carried);
            mapChain = 0;
            addMapScore(-350, '위치 힌트 −350점');
          }
          paintObjects();
          announce('반짝이는 우편함이 이번 쪽지의 위치예요.', 4);
        },
        'ctg-sub-button',
      );
      foot.append(hint);
    }
    updateCamera();
    announce('땅이나 목적지를 누르면 걸어가요. 방향키와 WASD로도 이동해요.', 5);
    scene.addEventListener('pointerdown', (e) => {
      if (stage !== 'playing') return;
      const matrix = scene.getScreenCTM();
      if (!matrix) return;
      const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      waypoints = navigation.route(char, {
        x: clamp(local.x, 18, W - 18),
        y: clamp(local.y, 84, H - 12),
      });
      dest = waypoints.shift() || null;
    });
  }
  function paintObjects() {
    if (id === 'verse') {
      objectsLayer.innerHTML = mailboxes
        .map((box, i) => {
          const highlighted = hints.has(carried) && mailRoute[carried] === box;
          const visited = mailRoute.indexOf(box) >= 0 && mailRoute.indexOf(box) < carried;
          return (
            '<g transform="translate(' +
            box.x +
            ' ' +
            box.y +
            ')">' +
            (highlighted
              ? '<ellipse cy="2" rx="30" ry="12" stroke="#f0c577" fill="#fff3c2" fill-opacity=".7"/>'
              : '') +
            mailboxArt[i] +
            (visited ? '<circle cx="12" cy="-23" r="4" fill="#80c5a3"/>' : '') +
            label(0, 16, box.name) +
            '</g>'
          );
        })
        .join('');
      return;
    }
    if (id === 'stars') {
      objectsLayer.innerHTML = '';
      return;
    }
    const items = objects[id];
    let markup = '';
    for (let i = 0; i < items.length; i++) {
      if (found.has(i) && !(id === 'escape' && role === 'soldier')) continue;
      const p = items[i];
      markup += anchorMark(p.sprite, p.x, p.y, 20);
      if (id === 'escape') markup += label(p.x, p.y + 15, String(i + 1));
    }
    if (id === 'gifts') {
      seals.forEach((p, i) => {
        if (!stamped.has(i))
          markup +=
            '<g transform="translate(' +
            p.x +
            ' ' +
            p.y +
            ')"><ellipse cy="3" rx="14" ry="5" fill="#9b7963" opacity=".45"/><path d="m0-20 10 5 1 12-10 5-11-6 1-11Z" fill="#e6b766" stroke="#ffe3a0" stroke-width="2"/>' +
            starAt(0, -8, 0.65) +
            '</g>';
      });
    }
    objectsLayer.innerHTML = markup;
  }
  function hudMap() {
    const t =
      id === 'escape'
        ? role === 'soldier'
          ? '군사 · 가족을 찾아요'
          : '가족 · 이집트로 가요'
        : noteTitle[id];
    setHud(
      t,
      id === 'escape' && role === 'soldier'
        ? '가족 발견 0 / 1'
        : `${carried} / ${objects[id].length}`,
    );
    if (id === 'verse')
      mapGuide.textContent =
        carried < mailRoute.length
          ? '단서 · ' + mailRoute[carried].clue
          : '예배당으로 돌아가 말씀 퀴즈를 풀어요.';
    if (id === 'gifts')
      mapGuide.textContent = '황금 · 유향 · 몰약   |   인장 ' + stamped.size + '/2';
    if (id === 'stars')
      mapGuide.textContent =
        '흩어진 양 ' + (flock.length - carried) + '마리 · 클로버밭에서는 호루라기를 불어요.';
    if (id === 'escape')
      mapGuide.textContent =
        role === 'soldier'
          ? '그늘 밖 가족에게 다가가 찾아요.'
          : '등불을 순서대로 지나가요. 초록 그늘은 안전해요.';
  }
  function updateCamera() {
    if (!closeView) {
      scene.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      return;
    }
    const width = 450,
      height = 265;
    const targetX = clamp(char.x - width / 2, 0, W - width),
      targetY = clamp(char.y - height * 0.58, 0, H - height);
    if (cameraX === null || reducedMotion) {
      cameraX = targetX;
      cameraY = targetY;
    } else {
      cameraX += (targetX - cameraX) * 0.18;
      cameraY += (targetY - cameraY) * 0.18;
    }
    scene.setAttribute('viewBox', [cameraX, cameraY, width, height].join(' '));
  }
  const grazingLawns = [
    { x: 269, y: 200, r: 41 },
    { x: 467, y: 265, r: 44 },
  ];
  let flockBoost = 0;
  function merchants() {
    return [
      { id: 'market-one', x: 345 + Math.sin(botTime * 1.12) * 140, y: 185 },
      { id: 'market-two', x: 535 + Math.cos(botTime * 0.9) * 87, y: 237 },
    ];
  }
  function callFlock(explicit) {
    let near = false;
    flock.forEach((s, i) => {
      if (distance(char, s) > 65) return;
      near = true;
      if (!found.has(i)) {
        found.add(i);
        carried++;
        cue('whistle');
        announce(s.name + '이 따라오기 시작했어요.');
      }
      if (s.grazing) {
        s.grazing = false;
        announce('양이 고개를 들어 다시 따라와요.');
      }
    });
    if (near) {
      flockBoost = 2.6;
      hudMap();
    } else if (explicit) {
      whistles++;
      announce('조금 더 가까이 다가가서 불러 보세요.');
    }
  }
  function updateFlock(dt) {
    flockBoost = Math.max(0, flockBoost - dt);
    const gate = destinations.stars;
    flock.forEach((s, i) => {
      if (!found.has(i)) {
        s.x = s.homeX + Math.sin(botTime * 0.62 + s.phase) * 17;
        s.y = s.homeY + Math.cos(botTime * 0.46 + s.phase) * 10;
        return;
      }
      const nearFold = distance(char, gate) < 40;
      const requested = nearFold
        ? { x: gate.x + (i - 1) * 15, y: gate.y + 7 }
        : { x: char.x + (i - 1) * 13 - face * (18 + 7 * i), y: char.y + 9 };
      let target = navigation.walkablePoint(requested);
      if (!navigation.clear(s, target)) {
        if (
          !s.turn ||
          distance(s, s.turn) < 1 ||
          !navigation.clear(s, s.turn) ||
          !s.lastGoal ||
          distance(s.lastGoal, target) > 30
        ) {
          s.turn = navigation.route(s, target)[0];
          s.lastGoal = target;
        }
        if (!s.turn) return;
        target = s.turn;
      } else s.turn = null;
      const dist = distance(s, target);
      if (
        !nearFold &&
        !s.grazing &&
        flockBoost <= 0 &&
        distance(s, char) > 42 &&
        grazingLawns.some((p) => Math.hypot(s.x - p.x, (s.y - p.y) / 0.54) < p.r)
      ) {
        s.grazing = true;
        retakes++;
        announce('풀밭에서 양이 멈췄어요. 가까이서 호루라기를 불러요.', 4);
      }
      if (s.grazing || dist < 1) return;
      const pace = (flockBoost > 0 ? 161 : 113) + Math.min(16, dist * 0.11),
        step = Math.min(pace * dt, dist);
      s.x += ((target.x - s.x) * step) / dist;
      s.y += ((target.y - s.y) * step) / dist;
    });
    if (carried === 3 && distance(char, gate) < 39 && flock.every((s) => distance(s, gate) < 40)) {
      resultLines = [
        ['돌본 양', '3마리'],
        ['풀밭 멈춤', retakes + '회'],
        ['이동 거리', Math.round(stepsTaken / 10) + '걸음'],
      ];
      showResult(
        score100(100 - retakes * 7 - whistles * 2 - Math.max(0, stepsTaken - 1270) * 0.042),
        '양들이 구유 곁에 모였어요',
      );
    }
  }
  function botPositions() {
    if (id !== 'escape') return [];
    const live = activePeers().filter((v) => (v.game.role || round?.roles?.[v.id]) !== role);
    if (live.length) return [];
    // Give simultaneous official joins time to arrive before starting a local stand-in.
    if (official && elapsed < 6 && Object.keys(round?.roles || {}).length > 1) return [];
    if (role === 'family')
      return escapePatrols.map((path, index) => {
        const speed = 32 + index * 7,
          pauses = 0.65;
        const lengths = path.map(
          (a, i) => distance(a, path[(i + 1) % path.length]) / speed + pauses,
        );
        let phase = (botTime + index * 2.1) % lengths.reduce((s, n) => s + n, 0);
        let k = 0;
        while (phase > lengths[k] && k < lengths.length - 1) {
          phase -= lengths[k];
          k++;
        }
        const a = path[k],
          b = path[(k + 1) % path.length],
          travel = lengths[k] - pauses,
          f = clamp(phase / travel, 0, 1);
        return {
          id: ['bot-guard', 'bot-watch', 'bot-desert'][index],
          role: 'soldier',
          x: a.x + (b.x - a.x) * f,
          y: a.y + (b.y - a.y) * f,
          heading: Math.atan2(b.y - a.y, b.x - a.x),
        };
      });
    const way = [
      { x: 90, y: 270 },
      { x: 212, y: 204 },
      { x: 438, y: 271 },
      { x: 592, y: 218 },
      { x: 655, y: 91 },
    ];
    const t = Math.min(Math.max((botTime - 1) * 0.08, 0), 3.999),
      i = Math.floor(t),
      f = t - i;
    return [
      {
        id: 'bot-family',
        role: 'family',
        x: way[i].x + (way[i + 1].x - way[i].x) * f,
        y: way[i].y + (way[i + 1].y - way[i].y) * f,
      },
    ];
  }
  function opponentList() {
    return [
      ...activePeers().map((p) => ({
        id: p.id,
        name: p.name,
        role: p.game.role || round?.roles?.[p.id],
        heading: {
          front: Math.PI / 2,
          back: -Math.PI / 2,
          left: Math.PI,
          right: 0,
        }[p.game.direction || p.direction || 'front'],
        x: p.game.x * W,
        y: p.game.y * H,
      })),
      ...botPositions(),
    ].filter((p) => p.role !== role);
  }
  function act(explicit = false) {
    if (stage !== 'playing') return;
    if (id === 'escape' && role === 'soldier') {
      const other = opponentList().find((p) => !inCover(p) && distance(char, p) < 37);
      if (other) {
        resultLines = [['발견', '1회']];
        const rawScore = Math.round(7000 + Math.max(0, 3000 - elapsed * 55));
        showResult(
          arcadeMastery(id, rawScore),
          '가족의 발자국을 찾았어요',
          other.id,
          undefined,
          elapsed,
          { rawScore },
        );
      } else if (explicit) announce('발자국을 따라 가족 가까이로 가세요.');
      return;
    }
    if (id === 'verse' && carried < mailRoute.length) {
      const box = mailboxes.find((p) => distance(char, p) < 34);
      if (box) {
        if (box === mailRoute[carried]) {
          const directRoute = navigation.route(legStart, box),
            ideal = [legStart, ...directRoute].reduce(
              (sum, p, i, a) => (i ? sum + distance(a[i - 1], p) : 0),
              0,
            );
          const efficiency = clamp(
            Math.round(
              800 -
                Math.max(0, legDistance - ideal - 35) * 0.7 -
                Math.max(0, walkingTime - mapLegStart - (ideal / 128 + 7)) * 11,
            ),
            0,
            800,
          );
          pathEfficiency.push(efficiency);
          mapChain++;
          mapBestChain = Math.max(mapBestChain, mapChain);
          addMapScore(
            1000 + efficiency + Math.min(mapChain, 6) * 40,
            '단서를 풀었어요! 경로 보너스 +' + efficiency,
            box,
          );
          carried++;
          cue('collect');
          paintObjects();
          hudMap();
          readNote(verses[carried - 1]);
        } else {
          const key = carried + '/' + box.name;
          if (!failedMail.has(key)) {
            failedMail.add(key);
            mapChain = 0;
            addMapScore(-220, '다른 우편함이에요. 단서를 다시 확인하세요.');
            cue('miss');
          }
          announce(box.name + ' 우편함이에요. 지금 단서는 “' + mailRoute[carried].clue + '”', 4);
        }
        return;
      }
    }
    if (id === 'stars') {
      if (explicit || flock.some((s, i) => (!found.has(i) || s.grazing) && distance(s, char) < 48))
        callFlock(explicit);
      if (distance(char, destinations.stars) < 39 && carried === 3)
        announce('울타리 안에서 양들을 기다려요.');
      return;
    }
    if (id === 'gifts') {
      seals.forEach((p, i) => {
        if (!stamped.has(i) && distance(char, p) < 26) {
          stamped.add(i);
          paintObjects();
          hudMap();
          announce('별 인장을 모았어요! ' + stamped.size + ' / 2');
        }
      });
    }
    const items = objects[id];
    const i =
      id === 'verse' ? -1 : items.findIndex((o, i) => !found.has(i) && distance(char, o) < 34);
    if (i !== -1) {
      if (id === 'escape' && i !== carried) {
        if (explicit) announce('숫자 순서대로 등불을 지나가세요.');
        return;
      }
      found.add(i);
      carried++;
      if (id === 'escape') {
        const clean = alerted === legAlerts;
        mapChain = clean ? mapChain + 1 : 0;
        mapBestChain = Math.max(mapBestChain, mapChain);
        addMapScore(
          1500 + (clean ? 400 : 0),
          '등불 ' + carried + ' 통과' + (clean ? ' · 조용한 통과 +400' : ''),
          items[i],
        );
        legAlerts = alerted;
        mapLeg = carried;
        chapterBanner();
      }
      cue('collect');
      paintObjects();
      hudMap();
      dest = null;
      if (id === 'verse') readNote(verses[i]);
      else if (carried === items.length)
        announce(destinations[id].name + '의 별 표시로 가세요.', 5);
      else
        announce(
          id === 'stars'
            ? '양이 졸졸 따라와요.'
            : items[i].name + (id === 'escape' ? '을 지났어요.' : '을 모았어요.'),
        );
      return;
    }
    if (distance(char, destinations[id]) < 38) {
      if (carried < items.length) {
        if (explicit)
          announce(
            '지도에 남은 ' +
              (id === 'verse'
                ? '쪽지'
                : id === 'stars'
                  ? '양'
                  : id === 'escape'
                    ? '등불'
                    : '예물') +
              '을 먼저 찾아요.',
          );
        return;
      }
      if (id === 'verse') startQuiz();
      else if (id === 'gifts') {
        resultLines = [
          ['별 인장', stamped.size + ' / 2'],
          ['낙타와 마주침', cargoBumps + '회'],
          ['경로', Math.round(stepsTaken / 10) + '걸음'],
        ];
        showResult(
          score100(
            74 +
              13 * stamped.size -
              cargoBumps * 9 -
              Math.max(0, stepsTaken - (stamped.size === 2 ? 1330 : 1040)) * 0.045,
          ),
          '세 가지 예물을 드렸어요',
        );
      } else {
        const finishBonus = Math.round(
          2000 + Math.max(0, 1800 - (elapsed - 10) * 28) - Math.max(0, stepsTaken - 930) * 0.7,
        );
        addMapScore(Math.max(700, finishBonus), '안전한 길에 도착했어요.');
        resultLines = [
          ['군사에게 발견', alerted + '회'],
          ['경로', Math.round(stepsTaken / 10) + '걸음'],
          ['조용한 연속 통과', mapBestChain + '회'],
          ['여정의 물병', mapTrinkets.filter((p) => p.found).length + ' / 4'],
        ];
        showResult(
          arcadeMastery(id, mapPoints),
          '이집트 길에 도착했어요',
          undefined,
          undefined,
          elapsed,
          { rawScore: Math.max(0, mapPoints) },
        );
      }
    } else if (explicit) announce('반짝이는 물건이나 별 표시 곁에서 눌러요.');
  }
  function panelCard(title) {
    keys.clear();
    dest = null;
    quizPanel = element('section', 'ctg-panel');
    quizPanel.setAttribute('aria-label', title);
    const inner = element('div', 'ctg-paper');
    inner.append(element('h3', '', title));
    quizPanel.append(inner);
    fieldArea.append(quizPanel);
    return inner;
  }
  function readNote(verse) {
    stage = 'reading';
    const panel = panelCard(verse.ref);
    panel.append(element('p', 'ctg-verse', verse.text));
    const a = element('a', 'ctg-reference', 'WEB에서 직접 옮김 · 원문 보기');
    a.href = verse.source;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    panel.append(a);
    const proceed = button(
      '쪽지 담고 계속 걷기',
      () => {
        rememberVerse(verse);
        quizPanel.remove();
        stage = 'playing';
        mapLeg = carried;
        mapLegStart = walkingTime;
        legDistance = 0;
        legStart = { ...char };
        chapterBanner();
        seedMapTrinkets();
        announce(
          carried === 3 ? '세 장을 모았어요. 예배당으로 돌아가요.' : '다음 쪽지를 찾아보세요.',
          4,
        );
      },
      'ctg-primary',
    );
    panel.append(proceed);
    proceed.focus({ preventScroll: true });
  }
  function startQuiz() {
    stage = 'quiz';
    const v = verses[quizIndex],
      panel = panelCard('말씀 퀴즈 ' + (quizIndex + 1) + ' / ' + verses.length);
    panel.append(element('div', 'ctg-quizref', v.ref), element('p', 'ctg-question', v.question));
    const choices = element('div', 'ctg-choices'),
      feedback = element('p', 'ctg-feedback');
    feedback.setAttribute('aria-live', 'polite');
    panel.append(choices, feedback);
    for (const choice of shuffle(v.answers, roundSeed + 137 * (quizIndex + 1))) {
      const b = button(
        choice,
        () => {
          if (choice !== v.answers[0]) {
            b.disabled = true;
            wrong++;
            mapChain = 0;
            addMapScore(-350, '다시 읽고 생각해 보세요.');
            cue('miss');
            feedback.textContent = '쪽지를 다시 읽어 보세요. ' + v.text;
            return;
          }
          for (const sibling of choices.children) sibling.disabled = true;
          feedback.textContent = '맞았어요!';
          mapChain++;
          mapBestChain = Math.max(mapBestChain, mapChain);
          addMapScore(1750 + Math.min(mapChain, 5) * 60, '말씀의 뜻을 찾았어요!');
          cue('collect');
          later(() => {
            quizPanel.remove();
            quizIndex++;
            if (quizIndex === verses.length) {
              resultLines = [
                ['오답', wrong + '회'],
                ['다른 우편함', failedMail.size + '곳'],
                ['힌트', hints.size + '회'],
                ['탐색 경로 보너스', pathEfficiency.reduce((s, n) => s + n, 0) + '점'],
              ];
              showResult(
                arcadeMastery(id, mapPoints),
                '세 말씀의 뜻을 찾았어요',
                undefined,
                undefined,
                walkingTime,
                { rawScore: Math.max(0, mapPoints) },
              );
            } else startQuiz();
          }, 550);
        },
        'ctg-choice',
      );
      choices.append(b);
    }
    choices.firstElementChild?.focus({ preventScroll: true });
  }
  const seenTags = new Set();
  function mapTick(dt, t) {
    if (stage !== 'playing') return;
    let dx =
      Number(keys.has('ArrowRight') || keys.has('KeyD')) -
      Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    let dy =
      Number(keys.has('ArrowDown') || keys.has('KeyS')) -
      Number(keys.has('ArrowUp') || keys.has('KeyW'));
    if (dx || dy) {
      dest = null;
      waypoints = [];
    } else if (dest) {
      dx = dest.x - char.x;
      dy = dest.y - char.y;
    }
    const dist = Math.hypot(dx, dy),
      speed = id === 'escape' && role === 'soldier' ? 119 : 138;
    if (dist > 0.1 || dashTime > 0 || Math.hypot(moveVX, moveVY) > 1) {
      const tau = 0.065,
        decay = Math.exp(-dt / tau);
      const tx = dashTime > 0 ? dashVector.x * 338 : dist > 0.1 ? (dx / dist) * speed : 0;
      const ty = dashTime > 0 ? dashVector.y * 338 : dist > 0.1 ? (dy / dist) * speed : 0;
      let stepX = tx * dt + (moveVX - tx) * tau * (1 - decay),
        stepY = ty * dt + (moveVY - ty) * tau * (1 - decay);
      moveVX = tx + (moveVX - tx) * decay;
      moveVY = ty + (moveVY - ty) * decay;
      const stride = Math.hypot(stepX, stepY);
      if (dest && stride > dist) {
        stepX = dx;
        stepY = dy;
      }
      const beforeMove = { ...char };
      const nextX = clamp(char.x + stepX, 13, W - 13);
      const nextY = clamp(char.y + stepY, 80, H - 10);
      if (!navigation.blocked({ x: nextX, y: nextY })) {
        char.x = nextX;
        char.y = nextY;
      } else {
        if (!navigation.blocked({ x: nextX, y: char.y })) char.x = nextX;
        if (!navigation.blocked({ x: char.x, y: nextY })) char.y = nextY;
      }
      stepsTaken += distance(beforeMove, char);
      legDistance += distance(beforeMove, char);
      if (dx) face = dx < 0 ? -1 : 1;
      if (dist > 0.1)
        selfDirection =
          Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'front' : 'back';
      if (dest && distance(char, dest) < 1.4) {
        dest = waypoints.shift() || null;
        if (!dest) {
          moveVX = 0;
          moveVY = 0;
          act();
        }
      } else if (!dest) act();
    } else if (dest) {
      dest = waypoints.shift() || null;
      if (!dest) act();
    }
    if (stage !== 'playing') return;
    grace = Math.max(0, grace - dt);
    botTime += dt;
    updateMapArcade(dt);
    updateCamera();
    if (id === 'stars') {
      updateFlock(dt);
      if (hasFinished) return;
    }
    if (id === 'gifts') {
      const traffic = merchants();
      traffic.forEach((p, i) =>
        merchantSprites[i].setAttribute(
          'transform',
          `translate(${p.x.toFixed(1)} ${p.y}) scale(.76)`,
        ),
      );
      if (!grace && traffic.some((p) => distance(char, p) < 21)) {
        cargoBumps++;
        grace = 2.2;
        cue('miss');
        announce('장터 낙타가 지나가요. 다음 길목은 살펴 걸어요.', 3);
      }
    }
    if (id === 'escape') {
      const guards = role === 'family' ? opponentList() : [];
      let exposed = false;
      const visibleGuards = guards.filter((g) => Number.isFinite(g.heading));
      for (const [id, node] of sightCones)
        if (!visibleGuards.some((g) => g.id === id)) {
          node.remove();
          sightCones.delete(id);
        }
      for (const g of visibleGuards) {
        const angle = Math.atan2(char.y - g.y, char.x - g.x);
        if (
          distance(g, char) < 95 &&
          Math.cos(angle - g.heading) > 0.77 &&
          navigation.clear(char, g)
        )
          exposed = true;
        if (!sightCones.has(g.id)) {
          const cone = svgNode('path', {
            d: 'M0 0 75-54A93 93 0 0 1 75 54Z',
            fill: '#edb481',
            'fill-opacity': 0.26,
            stroke: '#d99e79',
            'stroke-opacity': 0.65,
          });
          familySight.append(cone);
          sightCones.set(g.id, cone);
        }
        sightCones
          .get(g.id)
          .setAttribute(
            'transform',
            `translate(${g.x.toFixed(1)} ${g.y.toFixed(1)}) rotate(${((g.heading * 180) / Math.PI).toFixed(1)})`,
          );
      }
      const safe = inCover(char);
      if (safe && vigilance > 0.16 && vigilance < 0.92 && !escapedRisks.has(mapLeg)) {
        escapedRisks.add(mapLeg);
        addMapScore(250, '아슬아슬! 그늘에 숨었어요.');
        cue('collect');
      }
      vigilance = clamp(vigilance + (exposed && !safe && !grace ? dt * 1.65 : -dt * 2.8), 0, 1);
      const mood =
        role === 'soldier'
          ? '대상 찾기'
          : safe
            ? '나무 그늘 · 숨었어요'
            : vigilance > 0.04
              ? '발견 위험 ' + Math.ceil((vigilance * 100) / 10) * 10 + '%'
              : '등불을 차례로 지나 이집트로';
      if (mood !== mapMood) {
        mapMood = mood;
        mapGuide.textContent = mood;
        mapGuide.setAttribute('data-warning', String(!safe && vigilance > 0.04));
      }
      const newTags = (currentRound?.tags || []).filter(
        (tag) => tag.family === selfId && !seenTags.has(tag.soldier),
      );
      newTags.forEach((tag) => seenTags.add(tag.soldier));
      if (
        role === 'family' &&
        grace === 0 &&
        (newTags.length ||
          (!safe && (vigilance >= 1 || guards.some((v) => distance(char, v) < 21))))
      ) {
        alerted++;
        mapChain = 0;
        addMapScore(-650, '발각 −650 · 등불에서 다시 출발해요.');
        vigilance = 0;
        cue('miss');
        const prev = carried ? objects.escape[carried - 1] : { x: 70, y: 280 };
        char = { x: prev.x, y: prev.y + 6 };
        dest = null;
        waypoints = [];
        moveVX = 0;
        moveVY = 0;
        dashTime = 0;
        cameraX = null;
        grace = 3;
        announce('군사를 만났어요. 등불에서 다시 출발해요!', 3);
      } else if (role === 'soldier') {
        if (botPositions().some((p) => distance(p, destinations.escape) < 18)) {
          showResult(0, '가족이 이집트에 도착했어요', undefined, undefined, elapsed, {
            rawScore: 0,
          });
          return;
        }
        const families = peers.filter((p) => p.id !== selfId && round?.roles?.[p.id] === 'family');
        if (
          families.length &&
          families.every(
            (p) =>
              (p.game?.id === id && p.game?.finished) || currentRound?.finished?.includes(p.id),
          )
        ) {
          showResult(0, '가족이 여정을 마쳤어요', undefined, undefined, elapsed, { rawScore: 0 });
          return;
        }
      }
    }
    const figures = [];
    if (id === 'stars')
      flock.forEach((s, i) =>
        figures.push({
          key: 'sheep-' + i,
          kind: 'sheep',
          x: s.x,
          y: s.y,
          name: s.grazing ? '풀 뜯는 중' : found.has(i) ? '따라가요' : s.name,
        }),
      );
    for (const p of activePeers())
      figures.push({
        key: 'peer-' + p.id,
        x: p.game.x * W,
        y: p.game.y * H,
        name: p.name,
        color: p.color,
        profile: p,
        direction: p.game.direction || p.direction || 'front',
        role: p.game.role,
      });
    for (const p of botPositions())
      figures.push({
        key: p.id,
        x: p.x,
        y: p.y,
        name: p.role === 'soldier' ? '마을 군사' : '마을 가족',
        role: p.role,
      });
    figures.push({
      key: 'self',
      x: char.x,
      y: char.y + (dist > 0.1 && !reducedMotion ? Math.sin(t / 105) * 1.3 : 0),
      name: profile.name || '나',
      color: profile.color,
      profile,
      direction: selfDirection,
      stride: dist > 0.1 && !reducedMotion ? (Math.sin(t / 100) > 0 ? 1.4 : 4.55) : 0,
      role: id === 'escape' ? role : null,
      opacity: grace && Math.floor(t / 160) % 2 ? 0.6 : 1,
    });
    paintFigures(figures);
    targetMarker.setAttribute('visibility', dest ? 'visible' : 'hidden');
    if (dest) {
      const goal = waypoints.at(-1) || dest;
      targetMarker.setAttribute('cx', goal.x);
      targetMarker.setAttribute('cy', goal.y);
    }
  }
  function paintFigures(figures) {
    // Reuse the avatar paths during movement. Only repaint a costume when the player changes it.
    const liveKeys = new Set(figures.map((f) => f.key));
    for (const [key, entry] of figureNodes)
      if (!liveKeys.has(key)) {
        entry.node.remove();
        figureNodes.delete(key);
      }
    figures.sort((a, b) => a.y - b.y);
    for (const f of figures) {
      let entry = figureNodes.get(f.key);
      if (!entry) {
        entry = { node: svgNode('g'), signature: null };
        figureNodes.set(f.key, entry);
      }
      const sprite = playerSprite(f.profile, f.direction, f.stride);
      const signature = JSON.stringify([f.kind, f.name, f.color, f.role, sprite]);
      if (signature !== entry.signature) {
        const ring =
          f.key === 'self'
            ? '<ellipse rx="14" ry="5" fill="#f9e69d" stroke="#fff5bf" stroke-width="1.2"/>'
            : '';
        entry.node.innerHTML =
          f.kind === 'sheep'
            ? symbol('sheep', 0, 0, 0.88) + label(0, 11, f.name)
            : ring +
              (sprite ? '<g transform="scale(.6)">' + sprite + '</g>' : avatar(f.color, f.role)) +
              label(
                0,
                11,
                (f.role === 'soldier' ? '군사 · ' : f.role === 'family' ? '가족 · ' : '') + f.name,
              );
        entry.signature = signature;
      }
      entry.node.setAttribute('transform', `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`);
      if (f.key === 'self') entry.node.setAttribute('opacity', f.opacity);
    }
    const order = JSON.stringify(figures.map((f) => f.key));
    if (order !== figureOrder) {
      for (const f of figures) entities.append(figureNodes.get(f.key).node);
      figureOrder = order;
    }
  }

  function startRace() {
    fieldArea.classList.add('ctg-race-field');
    const small = window.matchMedia?.('(max-width: 540px)');
    function applyRaceCamera() {
      scene.setAttribute('viewBox', small?.matches ? '49 4 421 327' : '0 0 720 350');
    }
    applyRaceCamera();
    if (small?.addEventListener) listen(small, 'change', applyRaceCamera);
    race = {
      x: 0,
      h: 0,
      vy: 0,
      finish: 2520,
      knocks: 0,
      waiting: 0,
      held: false,
      buffer: 0,
      coyote: 0.115,
      missed: new Set(),
      collected: new Set(),
      ground: 239,
      rocks: [330, 638, 1160, 1450, 2005, 2320],
      gaps: [
        [870, 921],
        [1735, 1795],
      ],
      pano: null,
      terrain: null,
      riders: null,
    };
    const sky = svgNode('g');
    let stars = '';
    for (let i = 0; i < 59; i++)
      stars += starAt((i * 111 + 37) % W, (i * 59 + 11) % 128, i % 9 === 0 ? 0.45 : 0.19);
    sky.innerHTML = `<rect width="720" height="350" fill="url(#ctg-sky)"/>${stars}<ellipse cx="560" cy="58" rx="45" ry="41" fill="url(#ctg-light)"/>${starAt(560, 58, 1.4)}<path d="M0 161 90 115 145 143 210 103 266 137 357 95 430 136 493 106 577 127 662 94 720 129V234H0Z" fill="#8e768d"/><path d="M0 188q100-62 190-34t199-11q73-20 138-4t193-4v99H0Z" fill="#b696a0"/>`;
    race.pano = svgNode('g');
    race.terrain = svgNode('g', { 'data-race-layer': 'terrain' });
    race.riders = svgNode('g');
    scene.append(sky, race.pano, race.terrain, race.riders);
    let backdrop = '';
    for (let i = 0; i < 26; i++) {
      backdrop += symbol(
        i % 3 === 0 ? 'flat' : 'palm',
        i * 93 - 30,
        182 + (i % 4) * 4,
        0.42 + (i % 3) * 0.14,
      );
    }
    race.pano.innerHTML = backdrop;
    let groundMarkup =
      '<rect x="-200" y="239" width="3300" height="118" fill="#ab8487"/><path d="M-200 238H3140v12H-200Z" fill="#e5c5a3"/>';
    for (let i = 0; i < 100; i++)
      groundMarkup += `<path d="m${i * 33 - 100} ${263 + ((i * 31) % 80)} 10-4 9 1-12 4Z" fill="${i % 2 ? '#bd9b95' : '#957a80'}" opacity=".76"/>`;
    for (const [a, b] of race.gaps)
      groundMarkup += `<path d="M${a} 237H${b}l-8 14-5 6-7 21-11 10-9 21-6-37-9-12-4-13Z" fill="#664f68"/><path d="m${a} 237 8 5 8 12-1 15-9-12Z" fill="#977887"/>`;
    for (const x of race.rocks) groundMarkup += symbol('rock', x, race.ground, 1.42);
    groundMarkup +=
      symbol('flat', race.finish + 23, 230, 1.24) +
      starAt(race.finish + 23, 154, 0.86) +
      label(race.finish + 23, 256, '별이 머문 집');
    race.terrain.innerHTML = groundMarkup;
    race.bonuses = [
      [330, 66],
      [616, 45],
      [890, 69],
      [1450, 63],
      [1766, 61],
      [2321, 54],
    ].map(([x, h], i) => {
      const node = svgNode('g', {
        transform: 'translate(' + x + ' ' + (race.ground - h) + ')',
      });
      node.innerHTML = '<circle r="12" fill="#fae0a5" opacity=".22"/>' + starAt(0, 0, 1.2);
      race.terrain.append(node);
      return { x, h, node, i };
    });
    const flags = svgNode('g');
    flags.innerHTML = [
      [125, '사막 초입'],
      [978, '야자수 고개'],
      [1840, '베들레헴 길'],
    ]
      .map(
        ([x, name]) =>
          '<path d="m' +
          x +
          ' 239v-38h38l-8 7 8 7h-38" stroke="#966d66" stroke-width="3" fill="#be776d"/>' +
          label(x + 17, 262, name),
      )
      .join('');
    race.terrain.append(flags);
    race.readout = element('div', 'ctg-map-guide');
    fieldArea.append(race.readout);
    setHud('별이 머문 집까지', '0%');
    const pad = button(
      '낙타 점프',
      (e) => {
        if (e.detail === 0) jump(false);
      },
      'ctg-action ctg-jump',
    );
    foot.append(element('span', 'ctg-control-hint', '짧게 누르면 낮게 · 길게 누르면 높게'), pad);
    for (const target of [scene, pad]) {
      listen(target, 'pointerdown', (e) => {
        e.preventDefault();
        target.setPointerCapture?.(e.pointerId);
        jump(true);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        listen(target, type, () => {
          race.held = false;
        });
    }
    announce('공중의 별 여섯 개를 노려요. 착지 직전에 눌러도 바로 다음 점프가 이어져요.', 6);
  }
  function jump(held) {
    if (stage !== 'playing' || !race) return;
    race.held = held;
    race.buffer = 0.15;
  }
  function raceTick(dt, t) {
    if (stage !== 'playing') return;
    const v = 159,
      r = race;
    r.waiting = Math.max(0, r.waiting - dt);
    if (!r.waiting) {
      r.x += v * dt;
      const gap = r.gaps.find(([a, b]) => r.x > a + 4 && r.x < b - 8);
      const grounded = !gap && r.h <= 0 && r.vy <= 0;
      r.coyote = grounded ? 0.115 : Math.max(0, r.coyote - dt);
      if (r.buffer > 0 && (grounded || r.coyote > 0)) {
        r.h = Math.max(0.2, r.h);
        r.vy = 362;
        r.buffer = 0;
        r.coyote = 0;
        cue('jump');
      }
      r.buffer = Math.max(0, r.buffer - dt);
      const gravity = r.held && r.vy > -70 && r.vy < 72 ? 645 : r.held && r.vy > 0 ? 760 : 1020;
      r.vy -= gravity * dt;
      r.h += r.vy * dt;
      if (!gap && r.h <= 0) {
        r.vy = 0;
        r.h = 0;
      }
      const obstacle =
        r.rocks.find((x) => Math.abs(x - r.x) < 12 && r.h < 19) ??
        (gap && r.h < -12 ? gap[0] : undefined);
      if (obstacle !== undefined) {
        r.knocks++;
        r.missed.add(obstacle);
        cue('miss');
        r.x = Math.max(0, obstacle - 108);
        r.vy = 0;
        r.h = 0;
        r.buffer = 0;
        r.coyote = 0.115;
        r.waiting = 0.43;
        announce('잠깐! 바로 다시 출발해요. 골짜기에서는 길게 누르세요.', 2);
      } else {
        for (const bonus of r.bonuses) {
          if (
            !r.collected.has(bonus.i) &&
            Math.abs(r.x - bonus.x) < 22 &&
            Math.abs(r.h + 13 - bonus.h) < 22
          ) {
            r.collected.add(bonus.i);
            bonus.node.setAttribute('visibility', 'hidden');
            cue('collect');
            announce('별을 모았어요! ' + r.collected.size + ' / 6', 1.4);
          }
        }
      }
    }
    if (r.x >= r.finish) {
      const clean = 8 - r.missed.size;
      resultLines = [
        ['모은 별', r.collected.size + ' / 6'],
        ['첫 시도 통과', clean + ' / 8'],
      ];
      showResult(
        score100(5 * clean + 7 * r.collected.size + Math.max(0, 18 - r.knocks * 3)),
        '별이 머문 집에 도착했어요',
      );
      return;
    }
    const offset = r.x - 132;
    r.terrain.setAttribute('transform', `translate(${-offset},0)`);
    if (!reducedMotion) r.pano.setAttribute('transform', `translate(${-r.x * 0.28},0)`);
    let riders = '';
    for (const p of activePeers()) {
      const x = p.game.x * r.finish - offset,
        y = r.ground - 13 - p.game.y * 130;
      if (x < -40 || x > W + 40) continue;
      riders +=
        '<g opacity=".76">' +
        symbol('camel', x, y, 0.81) +
        '<g transform="translate(' +
        (x - 2) +
        ' ' +
        (y - 17) +
        ') scale(.32)">' +
        playerSprite(p, 'right', 0, true) +
        '</g>' +
        label(x, y - 48, p.name) +
        '</g>';
    }
    const bob = r.h || r.waiting || reducedMotion ? 0 : Math.abs(Math.sin(t / 81)) * 2.2;
    const saddle = r.ground - r.h - bob;
    r.riders.innerHTML =
      riders +
      symbol('camel', 132, saddle, 1.2) +
      '<g transform="translate(128 ' +
      (saddle - 22) +
      ') scale(.48)">' +
      (playerSprite(profile, 'right', 0, true) || avatar(profile.color)) +
      '</g>' +
      label(132, saddle - 70, profile.name || '나');
    progressEl.textContent = Math.floor((r.x / r.finish) * 100) + '%';
    r.readout.textContent =
      (r.x < 930 ? '사막 초입' : r.x < 1810 ? '야자수 고개' : '베들레헴 길') +
      ' · 별 ' +
      r.collected.size +
      ' / 6';
  }

  const bellColors = ['#76b1b0', '#e1af70', '#b795c5', '#d58b8f'],
    bellNames = ['솔', '미', '도', '라'],
    tones = [392, 329.63, 261.63, 440];
  function tone(n) {
    if (!audioCtx || !effectsOn) return;
    try {
      const now = audioCtx.currentTime;
      for (const [factor, volume] of [
        [1, 0.11],
        [2.01, 0.035],
        [3.09, 0.013],
      ]) {
        const osc = audioCtx.createOscillator(),
          gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = tones[n] * factor;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72 / factor);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.8);
      }
    } catch {
      /* The light and labels remain playable with audio unavailable. */
    }
  }
  function bellIcon(color) {
    return `<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M34 18q-4-15 5-15t7 15" fill="none" stroke="#e7cd9d" stroke-width="4"/><circle cx="39" cy="73" r="8" fill="#f1d18e"/><path d="M10 69q8-8 10-14l4-23q2-15 16-16t17 15l4 24q2 7 10 14l-3 5H13Z" fill="${color}"/><path d="M39 17q13-1 17 16l5 23 9 12-12-2-7-8-7-33Z" fill="#452e47" opacity=".22"/><path d="M26 46q3-17 7-19" fill="none" stroke="#fff0c4" stroke-width="4" stroke-linecap="round"/><ellipse cx="40" cy="69" rx="30" ry="6" fill="#ffe0a0"/><ellipse cx="40" cy="70" rx="25" ry="3.5" fill="#a87b65"/><circle cx="39" cy="75" r="4" fill="#f5cd83"/></svg>`;
  }
  function startBells() {
    const seq = shuffle([0, 1, 2], roundSeed);
    bellGame = {
      level: 0,
      pos: 0,
      accept: false,
      misses: 0,
      replays: 0,
      streak: 0,
      longest: 0,
      responseSeconds: 0,
      buttons: [],
      seq: [
        [seq[0], seq[1], seq[2]],
        [seq[2], 3, seq[0], seq[1]],
        [seq[0], 3, seq[1], seq[0], seq[2]],
      ],
    };
    fieldArea.classList.add('ctg-bell-field');
    const music = element('div', 'ctg-bells');
    fieldArea.append(music);
    for (let i = 0; i < bellNames.length; i++) {
      const b = button('', () => ringInput(i), 'ctg-bell');
      b.setAttribute('aria-label', bellNames[i] + ' 종, 숫자 ' + (i + 1));
      b.innerHTML = bellIcon(bellColors[i]);
      b.append(element('span', '', bellNames[i]), element('small', '', String(i + 1)));
      bellGame.buttons.push(b);
      music.append(b);
    }
    const replay = button(
      '다시 듣기',
      () => {
        if (stage === 'playing' && bellGame.accept) {
          bellGame.replays++;
          bellGame.streak = 0;
          playSong();
        }
      },
      'ctg-action',
    );
    bellGame.rail = element('div', 'ctg-echo-rail');
    fieldArea.append(bellGame.rail);
    foot.append(element('span', 'ctg-control-hint', '종을 터치하거나 숫자 1–4'), replay);
    playSong();
  }
  function flashBell(n) {
    const b = bellGame.buttons[n];
    b.classList.remove('lit');
    void b.offsetWidth;
    b.classList.add('lit');
    tone(n);
    later(() => b.classList.remove('lit'), 410);
  }
  function playSong() {
    if (stage !== 'playing') return;
    const b = bellGame,
      seq = b.seq[b.level];
    b.accept = false;
    b.pos = 0;
    const reverse = b.level === 2;
    b.response = reverse ? seq.slice().reverse() : seq;
    b.rail.replaceChildren(element('strong', '', reverse ? '끝음부터 거꾸로' : '들은 순서대로'));
    b.marks = seq.map(() => element('span', 'ctg-echo-mark', '·'));
    b.rail.append(...b.marks);
    setHud('종소리를 보고 들어요', `악절 ${b.level + 1} / 3`);
    announce(
      reverse
        ? '마지막 악절이에요. 마지막에 들린 음부터 거꾸로 답해요.'
        : '반짝이는 종의 이름과 순서를 기억해요.',
      5,
    );
    const beat = 700 - b.level * 60;
    seq.forEach((n, i) =>
      later(
        () => {
          flashBell(n);
          noticeEl.textContent = i + 1 + '번째 · ' + bellNames[n];
        },
        430 + i * beat,
      ),
    );
    later(
      () => {
        b.accept = true;
        setHud(
          reverse ? '끝음부터 거꾸로 누르세요' : '들은 순서대로 누르세요',
          '악절 ' + (b.level + 1) + ' / 3',
        );
        announce(
          '이제 내 차례예요. ' +
            (reverse ? '끝음부터 거꾸로!' : '들은 순서대로!') +
            ' 탭 또는 숫자 1–4',
          15,
        );
      },
      410 + seq.length * beat,
    );
  }
  function ringInput(n) {
    const b = bellGame;
    if (!b || stage !== 'playing' || !b.accept) return;
    flashBell(n);
    if (b.response[b.pos] !== n) {
      b.misses++;
      b.streak = 0;
      b.accept = false;
      announce('함께 다시 들어 봐요.', 2);
      later(playSong, 1000);
      return;
    }
    b.marks[b.pos].textContent = bellNames[n];
    b.marks[b.pos].setAttribute('data-done', 'true');
    b.pos++;
    b.streak++;
    b.longest = Math.max(b.longest, b.streak);
    announce('맞았어요 · ' + b.streak + '음 연속', 2);
    if (b.pos === b.seq[b.level].length) {
      b.level++;
      b.accept = false;
      if (b.level === b.seq.length)
        later(() => {
          resultLines = [
            ['최고 연속 정답', b.longest + '음'],
            ['다시 듣기', b.replays + '회'],
            ['실수', b.misses + '회'],
          ];
          showResult(
            score100(
              76 +
                2 * b.longest -
                b.misses * 10 -
                b.replays * 5 -
                Math.max(0, b.responseSeconds - 15),
            ),
            '마을에 성탄 종소리가 울려요',
          );
        }, 500);
      else later(playSong, 780);
    }
  }
  function tick(t) {
    if (closed || hasFinished) return;
    if (timed && now() >= round.endsAt) return timeOut();
    const activeDelta =
      lastTime && !document.hidden && !externallyPaused ? clamp((t - lastTime) / 1000, 0, 0.25) : 0;
    lastTime = t;
    if (['playing', 'reading', 'quiz'].includes(stage)) elapsed += activeDelta;
    if (stage === 'playing') walkingTime += activeDelta;
    if (bellGame?.accept) bellGame.responseSeconds += activeDelta;
    timerEl.textContent = Math.floor(rankedTime()) + '초';
    if (festivalStation) {
      if (!externallyPaused) updateStation?.(activeDelta);
    } else if (id !== 'bells') {
      const count = Math.max(1, Math.ceil(activeDelta / 0.05));
      for (let i = 0; i < count && !hasFinished; i++) {
        if (id === 'race') raceTick(activeDelta / count, t);
        else mapTick(activeDelta / count, t);
      }
    }
    if (closed || hasFinished) return;
    if (nowNoticeExpired(t)) noticeEl.textContent = '';
    if (official && !festivalStation && stage === 'playing' && t - lastSent >= 170) {
      lastSent = t;
      sendGame();
    }
    frame = requestAnimationFrame(tick);
  }
  function nowNoticeExpired(t) {
    return noticeEl.textContent && toastUntil && t > toastUntil;
  }
  if (cooperative) start();
  else showIntro();
  if (timed) {
    eventTimer = setInterval(updateEventClock, 100);
    updateEventClock();
  }
  return {
    setPaused(value) {
      if (externallyPaused === !!value) return;
      externallyPaused = !!value;
      pauseBanner.hidden = !externallyPaused;
      content.inert = externallyPaused;
      if (externallyPaused) window.dispatchEvent(new Event('blur'));
      lastTime = 0;
    },
    update(state) {
      if (closed) return;
      if (Array.isArray(state?.players)) peers = state.players;
      if (state?.round?.id === roundId && state.round) currentRound = state.round;
      if (cooperative) {
        updateStation?.setCoopState?.(options.coop?.getState?.() ?? options.coop?.state);
        updateStation?.setPeers?.(options.coop?.getPeers?.() || []);
      }
    },
    close,
  };
}
