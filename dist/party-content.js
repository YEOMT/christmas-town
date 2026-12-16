// UTF-8, RFC 4180 quoting. Imported answer keys never go into public state before reveal.
const header = 'round,type,question,A,B,C,D,answer';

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
    if (r.length !== 8 || r[1] !== 'MC') throw Error(i + 1 + '번은 MC 보기 네 개를 넣어 주세요.');
    const choices = r.slice(3, 7);
    const key = r[7].toUpperCase();
    return {
      round: Number(r[0]),
      prompt: r[2],
      choices: choices,
      answer: key.length === 1 ? 'ABCD'.indexOf(key) : -1,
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
  if (rows.length !== 20) throw Error('5장에 4문제씩 총 20문제를 준비해 주세요.');
  const clean = (x, n) =>
    typeof x === 'string' && x.trim() && x.length <= n && !/[\uFFFD\u0000]/.test(x);
  const list = rows.map((q, i) => {
    const { round, prompt, choices, answer } = q || {};
    if (
      !Number.isInteger(round) ||
      round < 1 ||
      round > 5 ||
      !clean(prompt, 180) ||
      !Array.isArray(choices) ||
      choices.length !== 4 ||
      !choices.every((c) => clean(c, 64)) ||
      new Set(choices.map((c) => c.trim())).size !== choices.length ||
      !Number.isInteger(answer) ||
      answer < 0 ||
      answer >= choices.length
    )
      throw Error(i + 1 + '번 문제의 장, 본문, 선택지와 정답을 확인해 주세요.');
    const result = { round, prompt: prompt.trim(), choices: choices.map((c) => c.trim()), answer };
    if (q.explanation) {
      const { art, reference, note, verse = '' } = q.explanation;
      if (
        !/^[a-z0-9-]{1,30}$/.test(art) ||
        !clean(reference, 100) ||
        (note !== '' && !clean(note, 240)) ||
        (verse !== '' && !clean(verse, 350))
      )
        throw Error('해설을 확인해 주세요.');
      result.explanation = { art, reference, note, verse };
    }
    return result;
  });
  for (let i = 1; i <= 5; i++)
    if (list.filter((q) => q.round === i).length !== 4)
      throw Error(i + '장의 문제 수가 맞지 않아요.');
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
