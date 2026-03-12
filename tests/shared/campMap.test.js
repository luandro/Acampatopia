import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OFFICIAL_SPACE_GEO,
  OFFICIAL_SPACE_PIXELS,
  imagePointToLatLng,
  latLngToImagePoint,
  resolveSpaceLatLng,
} from '../../shared/campMap.js';

test('official anchor pixels map back to their trusted coordinates', () => {
  for (const [name, pixel] of Object.entries(OFFICIAL_SPACE_PIXELS)) {
    const official = OFFICIAL_SPACE_GEO[name];
    const geo = imagePointToLatLng(pixel.x, pixel.y);
    assert.ok(geo, `${name} should resolve to geo coordinates`);
    assert.equal(geo.lat, official.lat, `${name} latitude should match the stored anchor`);
    assert.equal(geo.lng, official.lng, `${name} longitude should match the stored anchor`);

    const reverse = latLngToImagePoint(official.lat, official.lng);
    assert.ok(reverse, `${name} should map back to image coordinates`);
    if (name in {
      Comedoria: true,
      Quintal: true,
      'Tenda Casa': true,
      'Tenda Café': true,
      'Tenda Agrofloresta': true,
    }) {
      assert.equal(reverse.x, pixel.x, `${name} x should round-trip exactly`);
      assert.equal(reverse.y, pixel.y, `${name} y should round-trip exactly`);
      continue;
    }

    assert.ok(Math.abs(reverse.x - pixel.x) < 1e-6, `${name} x should remain numerically stable`);
    assert.ok(Math.abs(reverse.y - pixel.y) < 1e-6, `${name} y should remain numerically stable`);
  }
});

test('x/y-only spaces use the calibrated fallback instead of bounds interpolation', () => {
  const cozinha = OFFICIAL_SPACE_GEO.Cozinha;
  const resolved = resolveSpaceLatLng({ x: 77, y: 316 });
  assert.deepEqual(resolved, { lat: cozinha.lat, lng: cozinha.lng });
  assert.notEqual(resolved.lat, -23.082166951020408);
  assert.notEqual(resolved.lng, -45.82424602192551);
});
