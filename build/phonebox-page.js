// Gera docs/phonebox-page-pixy-control.json (Configurações › Páginas › Importar, no PhoneBox)
// a partir de docs/phonebox/*.html. O PhoneBox guarda o HTML de cada widget como texto numa
// linha só: edite os .html e rode `npm run phonebox:page`, nunca o JSON.
//
// Grade 12×8:  [ preview 6×4 ][ joystick 6×4 ]
//              [ no ar (call) 12×2           ]
//              [ mic | privacidade | tracking | desfoque 12×1 ]
//              [ 1 | 2 | 3 | 4 | centro | zoom 12×1 ]
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const SRC = path.join(DOCS, "phonebox");
const PAGE = path.join(DOCS, "phonebox-page-pixy-control.json");

// _base.html (estilo e o leitor do push) vai na frente de cada widget: cada um roda isolado
const widgetHtml = (name) =>
  fs.readFileSync(path.join(SRC, "_base.html"), "utf8") + fs.readFileSync(path.join(SRC, `${name}.html`), "utf8").trimEnd();

const html = (id, name, x, y, w, h) => ({ id, type: "html", x, y, w, h, options: { html: widgetHtml(name), url: "", transparent: true } });

function page() {
  return {
    phonebox: "pages",
    version: 1,
    _fonte: "Gerado de docs/phonebox/*.html por npm run phonebox:page. Edite os .html, não este arquivo.",
    pages: [{
      id: "pixy-control",
      title: "PIXY Control",
      icon: "📷",
      enabled: true,
      widgets: [
        // preview por WebRTC (WHEP do mediamtx): __PIXY_WHEP_URL__ e __PIXY_WHEP_AUTH__ ficam para preencher
        // na instalação, a senha não vai para o repo (ver README)
        html("pixy-preview", "preview", 0, 0, 6, 4),
        html("pixy-joystick", "joystick", 6, 0, 6, 4),
        html("pixy-banner", "banner", 0, 4, 12, 2),
        html("pixy-toggles", "toggles", 0, 6, 12, 1),
        html("pixy-presets", "presets", 0, 7, 12, 1),
      ],
    }],
  };
}

const render = () => JSON.stringify(page(), null, 2) + "\n";

if (require.main === module) {
  fs.writeFileSync(PAGE, render());
  console.log(`gerado: ${path.relative(process.cwd(), PAGE)}`);
}

module.exports = { render, page, PAGE };
