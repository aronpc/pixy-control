// O JSON da página do PhoneBox é gerado do .html: os dois não podem divergir.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { render, PAGE } = require("../build/phonebox-page");

test("docs/phonebox-page-pixy-control.json está em dia com o .html (npm run phonebox:page)", () => {
  assert.equal(fs.readFileSync(PAGE, "utf8"), render());
});
