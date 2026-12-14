// UTF-8, RFC 4180 quoting. Imported answer keys never go into public state before reveal.
const header = 'round,type,question,A,B,C,D,answer';
const examples = [
  ['별을 바라보며 약속을 받은 사람은 누구일까요?', '아브라함', '다윗', '요나', 1],
  ['아브라함에게 주신 복은 한 가족에게만 한정되었어요.', 'X'],
  ['아브라함과 사라가 낳은 약속의 아들은 누구일까요?', '사무엘', '이삭', '모세', 2],
  ['왕이 되기 전 다윗은 무엇을 돌보았을까요?', '양', '낙타', '나귀', 1],
  ['하나님은 다윗에게 왕위가 견고할 것이라고 말씀하셨어요.', 'O'],
  ['다윗이 연주했던 악기는 무엇일까요?', '나팔', '소고', '수금', 3],
  ['이사야가 전한 아기의 이름 중 하나는 무엇일까요?', '애굽의 왕', '평강의 왕', '바다의 왕', 2],
  ['이사야는 선지자였어요.', 'O'],
  ['이사야 9장에 나오는 아기의 어깨에는 무엇이 있을까요?', '정사', '칼', '방패', 1],
  ['말라기는 어느 부분에 있는 책일까요?', '신약', '구약', 2],
  ['말라기에는 주의 길을 준비할 사자가 등장해요.', 'O'],
  ['성경에서 말라기 다음에 오는 책은 무엇일까요?', '창세기', '사도행전', '마태복음', 3],
  ['천사가 구주의 탄생을 전한 들판의 사람들은 누구일까요?', '목자들', '어부들', '상인들', 1],
  ['예수님은 베들레헴에서 태어나셨어요.', 'O'],
  ['아기 예수님이 누이신 곳은 어디일까요?', '배', '구유', '궁전', 2],
  ['바울은 그리스도께서 얼마 만에 살아나셨다고 전했을까요?', '하루', '이틀', '사흘', 3],
  ['고린도전서에서 바울은 예수님의 부활을 전했어요.', 'O'],
  ['빈 무덤이 생각나게 하는 기쁜 소식은 무엇일까요?', '성전 건축', '부활', '홍해를 건넘', 2],
];
export function sampleBank(per = 2) {
  return examples.flatMap((row, i) =>
    i % 3 >= per
      ? []
      : [
          {
            round: Math.floor(i / 3) + 1,
            prompt: row[0],
            choices: row.length === 2 ? ['O', 'X'] : row.slice(1, -1),
            answer: row.length === 2 ? Number(row[1] === 'X') : row.at(-1) - 1,
          },
        ],
  );
}
function readCSV(text) {
  const rows = [];
  let row = [],
    value = '',
    quoted = false,
    ended = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] ?? '\n';
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = false;
        ended = true;
      }
    } else if (ch === ',' || ch === '\n') {
      row.push(value.trim());
      value = '';
      ended = false;
      if (ch === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (ch === '"' && !value && !ended) quoted = true;
    else if (ended || ch === '"') throw Error('따옴표를 확인해 주세요.');
    else value += ch;
  }
  if (quoted) throw Error('닫히지 않은 따옴표가 있어요.');
  if (rows.shift()?.join(',') !== header) throw Error('첫 행은 내려받은 CSV 양식과 같아야 해요.');
  return rows.map((r, i) => {
    if (r.length !== 8 || !['OX', 'MC'].includes(r[1]))
      throw Error(i + 1 + '번 유형 또는 열 수를 확인해 주세요.');
    const ox = r[1] === 'OX',
      choices = r.slice(3, 7);
    while (choices.length && !choices.at(-1)) choices.pop();
    if (ox && choices.length && choices.join(',') !== 'O,X')
      throw Error('OX 선택지는 비우거나 O, X 순서로 넣어 주세요.');
    const key = r[7].toUpperCase();
    return {
      round: Number(r[0]),
      prompt: r[2],
      choices: ox ? ['O', 'X'] : choices,
      answer: key.length === 1 ? (ox ? 'OX' : 'ABCD').indexOf(key) : -1,
    };
  });
}
export function parseBank(source) {
  if (source.length > 128 * 1024) throw Error('128KB보다 작은 파일을 골라 주세요.');
  const text = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  let rows;
  if (text.startsWith('[')) {
    try {
      rows = JSON.parse(text);
    } catch {
      throw Error('JSON 배열 형식을 확인해 주세요.');
    }
  } else rows = readCSV(text);
  if (![12, 18].includes(rows.length))
    throw Error('6라운드에 2문제 또는 3문제씩 총 12·18문제를 준비해 주세요.');
  const clean = (x, n) =>
    typeof x === 'string' && x.trim() && x.length <= n && !/[\uFFFD\u0000]/.test(x);
  const list = rows.map((q, i) => {
    const { round, prompt, choices, answer } = q || {};
    if (
      !Number.isInteger(round) ||
      round < 1 ||
      round > 6 ||
      !clean(prompt, 180) ||
      !Array.isArray(choices) ||
      choices.length < 2 ||
      choices.length > 4 ||
      !choices.every((c) => clean(c, 64)) ||
      new Set(choices.map((c) => c.trim())).size !== choices.length ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= choices.length
    )
      throw Error(i + 1 + '번 문제의 라운드, 본문, 선택지와 정답을 확인해 주세요.');
    return { round, prompt: prompt.trim(), choices: choices.map((c) => c.trim()), answer };
  });
  for (let i = 1; i <= 6; i++)
    if (list.filter((q) => q.round === i).length !== list.length / 6)
      throw Error(i + '라운드의 문제 수가 맞지 않아요.');
  return list.sort((a, b) => a.round - b.round);
}
export const csv = (rows) =>
  '\uFEFF' +
  rows
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? '')
              .replace(/^[\s]*[=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
export function sampleCSV(per = 2) {
  return csv([
    header.split(','),
    ...sampleBank(per).map((q) => {
      const ox = q.choices.join(',') === 'O,X';
      return [
        q.round,
        ox ? 'OX' : 'MC',
        q.prompt,
        ...Array.from({ length: 4 }, (_, i) => q.choices[i] || ''),
        (ox ? 'OX' : 'ABCD')[q.answer],
      ];
    }),
  ]);
}
