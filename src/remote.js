// Controle remoto pelo socket (pixy-toggle, PhoneBox): as partes puras, testáveis sem Electron.
//
// Cada linha do socket é um comando: "privacy", "tracking", "blur", "jog N", "stop",
// "center", "preset N", "zoom N". O PhoneBox manda um número só por atalho, então o
// joystick vai num número: pan e tilt em passos de -JOG_STEPS a JOG_STEPS, codificados
// como (pan + JOG_STEPS) * JOG_SIDE + (tilt + JOG_STEPS). O centro (220) é parar: assim o
// soltar do joystick vai pela mesma fila dos movimentos e nunca chega antes do último.

const JOG_STEPS = 10;
const JOG_SIDE = 2 * JOG_STEPS + 1; // 21 posições por eixo
const JOG_MAX = JOG_SIDE * JOG_SIDE - 1; // 440
const ZOOM_MIN = 100;
const ZOOM_MAX = 300;

function encodeJog(pan, tilt) {
  const step = (v) => Math.max(-JOG_STEPS, Math.min(JOG_STEPS, Math.round(Number(v) * JOG_STEPS)));
  return (step(pan) + JOG_STEPS) * JOG_SIDE + (step(tilt) + JOG_STEPS);
}

function decodeJog(n) {
  if (n == null || n === "") return null; // Number(null) seria 0, um canto válido
  const v = Number(n);
  if (!Number.isInteger(v) || v < 0 || v > JOG_MAX) return null;
  return {
    pan: (Math.floor(v / JOG_SIDE) - JOG_STEPS) / JOG_STEPS,
    tilt: ((v % JOG_SIDE) - JOG_STEPS) / JOG_STEPS,
  };
}

// Número inteiro de um argumento ("12", "12.0"); o PhoneBox pode mandar decimais.
function intArg(s) {
  if (s == null || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Math.round(Number(s));
}

// Linha do socket -> comando, ou null quando não é um comando conhecido.
function parseCommand(line) {
  const [name, arg, ...rest] = String(line).trim().split(/\s+/);
  if (rest.length) return null;
  switch (name) {
    case "privacy":
    case "tracking":
    case "blur":
      return arg === undefined ? { cmd: "toggle", what: name } : null;
    case "stop":
    case "center":
      return arg === undefined ? { cmd: name } : null;
    case "jog": {
      if (arg === undefined) return { cmd: "stop" }; // tocado como botão, sem número
      const v = decodeJog(intArg(arg));
      if (!v) return null;
      return v.pan === 0 && v.tilt === 0 ? { cmd: "stop" } : { cmd: "jog", ...v };
    }
    case "preset": {
      const n = intArg(arg);
      return n >= 1 && n <= 4 ? { cmd: "preset", n: String(n) } : null;
    }
    case "zoom": {
      const v = intArg(arg);
      return v == null ? null : { cmd: "zoom", value: Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, v)) };
    }
    default:
      return null;
  }
}

// Valores enviados ao PhoneBox (POST /api/push/<chave>): um por chave, escalares, para
// servirem também de "estado" dos botões de alternar dele.
function phoneboxValues(s) {
  return {
    "pixy-online": Boolean(s.online),
    "pixy-mode": s.mode,
    "pixy-privacy": s.mode === "privacy",
    "pixy-tracking": Boolean(s.tracking),
    "pixy-blur": Boolean(s.blur),
    ...(Number.isFinite(s.zoom) ? { "pixy-zoom": s.zoom } : {}),
    ...(Number.isInteger(s.preset) ? { "pixy-preset": s.preset } : {}),
  };
}

// Só o que mudou desde o último envio (last: chave -> valor já aceito pelo PhoneBox).
function changedValues(values, last) {
  return Object.entries(values).filter(([k, v]) => last[k] !== v);
}

module.exports = { JOG_STEPS, JOG_SIDE, JOG_MAX, encodeJog, decodeJog, parseCommand, phoneboxValues, changedValues };
