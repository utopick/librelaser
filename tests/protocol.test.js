// Run: node --test tests/protocol.test.js  (tests script#proto from index.html)
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");

const html = fs.readFileSync(__dirname + "/../index.html", "utf8");
const src = html.match(/<script id="proto">([\s\S]*?)<\/script>/)[1];
const ctx = { module: {} };
vm.runInNewContext(src, ctx);
const P = ctx.module.exports;

test("encode builds opcode plus big-endian arguments", () => {
  assert.deepStrictEqual([...P.encode("END_GAME")], [0x42]);
  assert.deepStrictEqual([...P.encode("START_GAME", [5000])], [0x41, 0x13, 0x88]);
  // GAME_SETUP: 0x4a + 11 bytes, as BlasterController.GameSetup builds it
  assert.deepStrictEqual([...P.encode("GAME_SETUP", [1, 2, 255, 600, 0, 0, 0, 10000])],
    [0x4a, 1, 2, 255, 0x02, 0x58, 0, 0, 0, 0, 0x27, 0x10]);
  assert.strictEqual(P.encode("SET_BLASTER_ATTRIBUTES", Array(12).fill(1)).length, 13);
});

test("encode refuses bad values", () => {
  assert.throws(() => P.encode("SET_TEAM", [256]));
  assert.throws(() => P.encode("SET_TEAM", []));
  assert.throws(() => P.encode("START_GAME", [70000]));
  assert.throws(() => P.encode("SET_TEAM", ["x"]));
});

test("decode reads reports and survives short or unknown packets", () => {
  const hit = P.decode([0x30, 1, 3, 10, 90]);
  assert.strictEqual(hit.name, "HIT");
  assert.deepStrictEqual({ ...hit.f }, { team: 1, shooter: 3, damage: 10, hp: 90 });
  assert.deepStrictEqual({ ...P.decode([0x54, 0x01, 0x02, 4, 7]).f }, { hits: 258, knockouts: 4, player: 7 });
  assert.strictEqual(P.decode([0x20, 65, 66]).f.address, "AB");
  assert.deepStrictEqual({ ...P.decode([0x30, 1]).f }, { team: 1 });
  assert.strictEqual(P.decode([0x99]).name, "UNKNOWN_0x99");
  assert.strictEqual(P.decode([]).name, "UNKNOWN_0x0");
});

test("scoreboard adds up what every blaster reports", () => {
  // player 1 was hit 3 times by 2 and knocked out once; player 2 was hit twice by 1
  const stats = { 1: { 2: { hits: 3, knockouts: 1 } }, 2: { 1: { hits: 2, knockouts: 0 } } };
  const [first, second] = P.scoreboard([1, 2], stats, { 1: 40 });
  assert.deepStrictEqual({ ...first }, { player: 2, hits: 3, knockouts: 1, hitsTaken: 2, knockedOut: 0, shots: null });
  assert.deepStrictEqual({ ...second }, { player: 1, hits: 2, knockouts: 0, hitsTaken: 3, knockedOut: 1, shots: 40 });
});
