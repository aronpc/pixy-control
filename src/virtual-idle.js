// Câmera virtual ociosa: as partes puras (testáveis sem Electron).
//
// Sem nenhum app lendo a câmera virtual, o pipeline inteiro (PIXY aberta, segmentação,
// conversão na GPU) seguia rodando a 30 fps. Ociosa, a janela do blur fecha e o processo
// principal mantém o v4l2loopback com um quadro preto por segundo — o device continua
// com writer, então segue listado no Meet e afins.

// Quadro I420 preto (BT.601 faixa limitada: Y=16, U=V=128), reaproveitado por tamanho.
let black = null;
function blackI420(width, height) {
  const y = width * height;
  if (!black || black.width !== width || black.height !== height) {
    const buf = Buffer.alloc((y * 3) / 2, 128);
    buf.fill(16, 0, y);
    black = { width, height, buf };
  }
  return black.buf;
}

// Saída do `fuser <device>`: PIDs no stdout, às vezes com o tipo de acesso colado
// ("1236517m" = mmap). Devolve os leitores que não são do próprio app.
function readersFrom(stdout, mine = new Set()) {
  return String(stdout)
    .split(/\s+/)
    .map((s) => parseInt(s, 10))
    .filter((pid) => Number.isInteger(pid) && pid > 0 && !mine.has(pid));
}

// Decide a transição a cada checagem: "wake" (alguém abriu a câmera virtual), "sleep"
// (ninguém há mais de grace ms) ou "stay".
function nextIdleStep({ idle, watched, lastWatchedAt, now, graceMs }) {
  if (watched) return idle ? "wake" : "stay";
  if (!idle && now - lastWatchedAt > graceMs) return "sleep";
  return "stay";
}

// Privacidade que caiu logo depois de o app abrir a câmera: foi a abertura, não um gesto.
const WAKE_WINDOW_MS = 6000;
function wokenByUs({ real, mode, openedAt, now }) {
  return real === "privacy" && (mode === "standard" || mode === "tracking") && now - openedAt < WAKE_WINDOW_MS;
}

module.exports = { blackI420, readersFrom, nextIdleStep, wokenByUs };
