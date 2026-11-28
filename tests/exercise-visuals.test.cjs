const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(process.env.BYFIT_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');
const start = html.indexOf('function exerciseVisual(id) {');
const end = html.indexOf('function renderExerciseFrame(', start);
assert(start >= 0 && end > start, 'The production illustration definitions must be present');
const visual = new Function(html.slice(start, end) + '\nreturn exerciseVisual;')();
const catalogue = [...JSON.parse(html.match(/const E=(.*?)\.map\(/s)[1]), ...JSON.parse(html.match(/E\.push\(\.\.\.(.*?)\.map\(/s)[1])];
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('Every catalogue entry has two complete, finite, bounded poses and instructions', () => {
  assert.equal(catalogue.length, 59);
  catalogue.forEach((e, id) => {
    const scene = visual(id);
    assert.equal(scene.poses.length, 2, e[0]);
    assert(scene.view && scene.detail && scene.cues.every(Boolean), e[0]);
    for (const p of scene.poses) {
      assert.equal(p.arms.length, 2, e[0]); assert.equal(p.legs.length, 2, e[0]);
      for (const xy of [p.s, p.h, ...p.arms.flat(), ...p.legs.flat(), ...p.toes]) {
        assert(xy.length === 2 && xy.every(Number.isFinite), e[0]);
        assert(xy[0] >= 0 && xy[0] <= 175 && xy[1] >= 0 && xy[1] <= 134, e[0]);
      }
    }
    const [a, b] = scene.poses;
    assert(Math.abs(length(a.s, a.h) - length(b.s, b.h)) < 1, e[0] + ': torso must not stretch');
    if (scene.hold) assert.deepEqual(a, b, e[0]);
    else assert.notDeepEqual(a, b, e[0] + ': dynamic exercise must change pose');
    // Frontal and oblique views intentionally foreshorten limbs in depth.
    if (scene.view === 'Lateral') for (const group of ['arms', 'legs']) for (let side = 0; side < 2; side++) for (let bone = 0; bone < 2; bone++) {
      const lengths = [a, b].map(p => length(p[group][side][bone], p[group][side][bone + 1]));
      assert(Math.max(...lengths) / Math.min(...lengths) <= 1.25, `${e[0]}: ${group} ${side}/${bone} stretches`);
    }
  });
  assert.throws(() => visual(999), /Missing exercise illustration/);
});

test('Bird dog and dead bug move opposite limbs and retain their other supports', () => {
  for (const id of [19, 20]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.arms[1], b.arms[1]); assert.deepEqual(a.legs[0], b.legs[0]);
    assert.notDeepEqual(a.arms[0], b.arms[0]); assert.notDeepEqual(a.legs[1], b.legs[1]);
    assert.deepEqual(a.s, b.s); assert.deepEqual(a.h, b.h);
  }
});

test('Low-impact jack, mountain climber and hip abduction preserve the stationary leg', () => {
  for (const id of [23, 31, 50]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.legs[1], b.legs[1]); assert.deepEqual(a.toes[1], b.toes[1]);
    assert.notDeepEqual(a.legs[0], b.legs[0]);
  }
  assert(visual(31).poses.every(p => p.front), 'Jack must be frontal');
});

test('Calf raises anchor the toes while the heels rise', () => {
  for (const id of [5, 57]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.toes, b.toes);
    for (let i = 0; i < 2; i++) assert(b.legs[i][2][1] < a.legs[i][2][1]);
  }
});

test('Bench, wall, step and machine contacts remain fixed between poses', () => {
  for (const id of [6, 7, 21, 22, 35, 45, 46, 47]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.arms[0][2], b.arms[0][2], `hand support: ${id}`);
  }
  for (const id of [24, 25, 34]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.legs[id === 25 ? 1 : 0][2], b.legs[id === 25 ? 1 : 0][2], `foot support: ${id}`);
  }
  assert.equal(visual(24).equipment, 'step'); assert.equal(visual(25).equipment, 'bulgarian');
  assert.equal(visual(26).equipment, 'hip-bench');
  assert.deepEqual(visual(26).poses[0].s, visual(26).poses[1].s);
  for (const id of [38, 39, 54, 55]) {
    const [a, b] = visual(id).poses;
    assert.deepEqual(a.h, b.h); assert.deepEqual(a.legs[0][1], b.legs[0][1]);
  }
});

test('Single-leg bridge contains only two legs, one elevated and one planted', () => {
  const [a, b] = visual(44).poses;
  assert.equal(a.legs.length, 2); assert.equal(b.legs.length, 2);
  assert.deepEqual(a.legs[0][2], b.legs[0][2]);
  for (const p of [a, b]) assert(p.legs[1][2][1] < p.h[1]);
});

test('Special views and equipment remain distinct', () => {
  for (const id of [10, 11, 17, 31, 42, 43, 52]) assert(visual(id).poses.every(p => p.front));
  for (const id of [21, 22, 47]) assert(visual(id).hold);
  assert.notEqual(visual(12).equipment, visual(13).equipment);
  assert.notEqual(visual(17).equipment, visual(52).equipment);
  assert.notEqual(visual(39).equipment, visual(40).equipment);
  assert(visual(9).poses.every(p => p.benchCorners.length === 4));
});

test('All production scripts parse and accessible manual frame controls are present', () => {
  for (const script of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)) new Function(script[1]);
  for (const id of ['poseStart', 'poseEnd', 'poseCue']) assert(html.includes(`id="${id}"`));
  assert(html.includes("prefers-reduced-motion: reduce"));
  assert(!html.includes('const deltas='), 'Remove the old shared delta rig');
});
