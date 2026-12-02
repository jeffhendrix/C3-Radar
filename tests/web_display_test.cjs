// Exercise the real web-preview coordinate conversions for both panel sizes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const page = fs.readFileSync(process.argv[2] || path.join(__dirname, '../src/services/web_page.h'), 'utf8');
const panKm = page.match(/function panKm\(\)\{[^\n]+/)[0];
const draw = page.slice(page.indexOf('function draw(){'), page.indexOf('function shot('));
for (const [size, ring] of [[240, 102], [360, 154]]) {
  const arcs = [];
  const context = {
    st: {screen_size: size, ring_px: ring, outer_km: 13.3},
    cv: {width: 360}, frame: {}, pan: {dx: 30, dy: -15},
    g: new Proxy({}, {get: (_, key) => (...args) => {if (key === 'arc') arcs.push(args)}}),
    themeColour: () => '#000', panLabel: () => '',
  };
  vm.createContext(context);
  vm.runInContext(panKm + '\n' + draw, context);
  const kmPerPixel = vm.runInContext('panKm()', context);
  // A drag spanning the displayed ring radius moves exactly one outer radius.
  assert.ok(Math.abs(kmPerPixel * (ring * 360 / size) - 13.3) < 1e-10);
  vm.runInContext('draw()', context);
  assert.equal(arcs[0][0], 180);
  assert.equal(arcs[0][1], 180);
  assert.equal(arcs[0][2], ring * 360 / size - 1);
  assert.equal(arcs[1][0], 210);
  assert.equal(arcs[1][1], 165);
  console.log(size + 'px web preview and map drag: passed');
}
