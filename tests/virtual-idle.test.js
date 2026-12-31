// Câmera virtual ociosa: quadro preto, leitura do fuser e a decisão de dormir/acordar.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { blackI420, readersFrom, nextIdleStep, wokenByUs } = require("../src/virtual-idle");

test("quadro preto I420 tem Y=16 e croma 128 no tamanho certo", () => {
  const b = blackI420(8, 4);
  assert.equal(b.length, 48);
  assert.ok(b.subarray(0, 32).every((v) => v === 16));
  assert.ok(b.subarray(32).every((v) => v === 128));
  assert.equal(blackI420(8, 4), b, "reaproveita o buffer do mesmo tamanho");
  assert.equal(blackI420(4, 4).length, 24);
});

test("fuser: tira o tipo de acesso e os PIDs do próprio app", () => {
  assert.deepEqual(readersFrom(" 19517 1236517m  42", new Set([19517])), [1236517, 42]);
  assert.deepEqual(readersFrom("", new Set()), []);
});

test("dorme só depois do prazo sem leitor e acorda com leitor", () => {
  const base = { lastWatchedAt: 0, graceMs: 15000 };
  assert.equal(nextIdleStep({ ...base, idle: false, watched: false, now: 10000 }), "stay");
  assert.equal(nextIdleStep({ ...base, idle: false, watched: false, now: 16000 }), "sleep");
  assert.equal(nextIdleStep({ ...base, idle: true, watched: false, now: 99000 }), "stay");
  assert.equal(nextIdleStep({ ...base, idle: true, watched: true, now: 99000 }), "wake");
  assert.equal(nextIdleStep({ ...base, idle: false, watched: true, now: 99000 }), "stay");
});

test("privacidade que cai logo depois de o app abrir a câmera é religada; gesto não", () => {
  const base = { real: "privacy", mode: "standard", openedAt: 10000 };
  assert.equal(wokenByUs({ ...base, now: 12000 }), true);
  assert.equal(wokenByUs({ ...base, now: 60000 }), false);
  assert.equal(wokenByUs({ ...base, mode: "privacy", now: 12000 }), false);
  assert.equal(wokenByUs({ ...base, real: "standby", now: 12000 }), false);
});
