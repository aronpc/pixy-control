// Controle remoto: comandos do socket, joystick num número só e valores para o PhoneBox.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { JOG_MAX, encodeJog, decodeJog, parseCommand, phoneboxValues, changedValues } = require("../src/remote");

test("joystick: ida e volta pelo número, com o centro em 220", () => {
  assert.equal(encodeJog(0, 0), 220);
  assert.deepEqual(decodeJog(220), { pan: 0, tilt: 0 });
  assert.deepEqual(decodeJog(encodeJog(1, -1)), { pan: 1, tilt: -1 });
  assert.deepEqual(decodeJog(encodeJog(-0.3, 0.7)), { pan: -0.3, tilt: 0.7 });
  assert.equal(encodeJog(5, -5), encodeJog(1, -1), "fora da faixa fica no limite");
  assert.equal(decodeJog(0).pan, -1);
  assert.equal(decodeJog(JOG_MAX).tilt, 1);
  assert.equal(decodeJog(JOG_MAX + 1), null);
  assert.equal(decodeJog(-1), null);
  assert.equal(decodeJog(1.5), null);
});

test("comandos do socket", () => {
  assert.deepEqual(parseCommand("privacy"), { cmd: "toggle", what: "privacy" });
  assert.deepEqual(parseCommand(" blur \n"), { cmd: "toggle", what: "blur" });
  assert.deepEqual(parseCommand("center"), { cmd: "center" });
  assert.deepEqual(parseCommand("jog 220"), { cmd: "stop" }, "centro = parar");
  assert.deepEqual(parseCommand("jog"), { cmd: "stop" }, "sem número = parar");
  assert.deepEqual(parseCommand("jog 440"), { cmd: "jog", pan: 1, tilt: 1 });
  assert.deepEqual(parseCommand("jog 440.0"), { cmd: "jog", pan: 1, tilt: 1 });
  assert.equal(parseCommand("jog 441"), null);
  assert.equal(parseCommand("jog abc"), null);
  assert.deepEqual(parseCommand("preset 3"), { cmd: "preset", n: "3" });
  assert.equal(parseCommand("preset 5"), null);
  assert.equal(parseCommand("preset"), null);
  assert.deepEqual(parseCommand("zoom 150"), { cmd: "zoom", value: 150 });
  assert.deepEqual(parseCommand("zoom 999"), { cmd: "zoom", value: 300 });
  assert.deepEqual(parseCommand("zoom 10"), { cmd: "zoom", value: 100 });
  assert.equal(parseCommand("privacy on"), null);
  assert.equal(parseCommand("rm -rf"), null);
  assert.equal(parseCommand(""), null);
});

test("PhoneBox: valores escalares por chave e só o que mudou", () => {
  const v = phoneboxValues({ online: true, mode: "privacy", tracking: false, blur: true, zoom: 150, preset: 2 });
  assert.deepEqual(v, {
    "pixy-online": true, "pixy-mode": "privacy", "pixy-privacy": true,
    "pixy-tracking": false, "pixy-blur": true, "pixy-zoom": 150, "pixy-preset": 2,
  });
  assert.equal(phoneboxValues({ mode: "standard", preset: 0 })["pixy-preset"], 0, "0 = fora de preset");
  assert.equal("pixy-zoom" in phoneboxValues({ mode: "standard" }), false);
  assert.deepEqual(changedValues(v, { ...v, "pixy-blur": false }), [["pixy-blur", true]]);
  assert.deepEqual(changedValues(v, v), []);
});
