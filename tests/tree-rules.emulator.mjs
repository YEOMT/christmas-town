// LOCAL database emulator only, on a separate namespace from other QA.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST || "127.0.0.1:9019";
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host))
  throw Error("Use loopback emulator only.");
const namespace = "demo-tree-placement-rules",
  room = "towns/CT-TREE-2345",
  uid = "tree-guest";
const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
const token = `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: `https://securetoken.google.com/${namespace}`, aud: namespace, auth_time: Math.floor(Date.now() / 1000), iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600, sub: uid, user_id: uid, firebase: { sign_in_provider: "anonymous", identities: {} } })}.`;
async function request(path, body, admin = false) {
  const r = await fetch(
    `http://${host}/${path}.json?ns=${namespace}${admin ? "" : "&auth=" + token}`,
    {
      method: body === undefined ? "GET" : "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(admin ? { Authorization: "Bearer owner" } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
  return { status: r.status, text: await r.text() };
}
const rules = JSON.parse(
  await readFile(new URL("../database.rules.json", import.meta.url), "utf8"),
);
assert.equal((await request(".settings/rules", rules, true)).status, 200);
assert.equal(
  (
    await request(
      room,
      {
        members: { [uid]: true },
        meta: { creatorId: uid, name: "Tree test", createdAt: Date.now() },
      },
      true,
    )
  ).status,
  200,
);
const base = {
  type: "star",
  playerId: uid,
  color: "#f3c45d",
  by: "별 친구",
  time: Date.now(),
};
let checks = 0;
for (const [id, position, allowed] of [
  ["legacy", {}, true],
  ["chosen", { x: 0.668, y: 0.3 }, true],
  ["lowbranch", { x: 0.72, y: 0.52 }, true],
  ["back", { x: 0.668, y: 0.3, face:4 }, true],
  ["invalidFace", { x:0.668,y:0.3,face:8 }, false],
  ["fraction", { x:0.668,y:0.3,face:1.4 }, false],
  ["noLocation", { face:2 }, false],
  ["outside", { x: 0.2, y: 0.3 }, false],
  ["tooHigh", { x: 0.668, y: 0.1 }, false],
  ["tooLow", { x: 0.668, y: 0.7 }, false],
  ["oneAxis", { x: 0.668 }, false],
  ["string", { x: ".668", y: 0.3 }, false],
]) {
  const r = await request(`${room}/ornaments/${id}`, {
    ...base,
    id,
    ...position,
  });
  assert.equal(r.status === 200, allowed, `${id}: ${r.status} ${r.text}`);
  checks++;
}
const read = await request(`${room}/ornaments/chosen`);
assert.deepEqual(JSON.parse(read.text), {
  ...base,
  id: "chosen",
  x: 0.668,
  y: 0.3,
});
checks++;
assert.notEqual(
  (
    await request(`${room}/ornaments/chosen`, {
      ...base,
      id: "chosen",
      x: 0.67,
      y: 0.31,
    })
  ).status,
  200,
);
checks++;
console.log(
  `Tree Firebase rules: ${checks} assertions passed (exact coordinates, legacy, malformed/off-tree rejection, immutable placement).`,
);
