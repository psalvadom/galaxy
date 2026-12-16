import {GEO_SCRIPT} from './tools/asset-versions.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const geo = fs.readFileSync('./geo.js', 'utf8');
const cesium = fs.readFileSync('./vendor/cesium/Cesium.js', 'utf8');
const index = fs.readFileSync('./index.html', 'utf8');
const app = fs.readFileSync('./app.js', 'utf8');
const htaccess = fs.readFileSync('./.htaccess', 'utf8');

const guardAt = geo.indexOf("params.get('storyzero') === '1' && params.get('storyqa') === '1'");
const viewerAt = geo.indexOf('new Cesium.Viewer');
assert.ok(guardAt >= 0 && viewerAt > guardAt, 'Story QA must exit before Cesium Viewer/WebGL creation');
assert.match(geo, /__rpmxGeoDisabled = 'story-zero-qa-three-only'/);
assert.doesNotMatch(cesium, /\(0,eval\)\("this"\)/, 'Cesium must not use eval for global object detection');
assert.match(cesium, /this\|\|globalThis/);
assert.match(index, /Cesium\.js\?v=1146/);assert.ok(index.includes(GEO_SCRIPT));
assert.ok(index.includes('data-cesium-src="./vendor/cesium/Cesium.js?v=1146"'));
assert.ok(!index.includes('<script src="./vendor/cesium/Cesium.js'));
assert.ok(geo.includes('viewer.useDefaultRenderLoop = false') && geo.includes('viewer.useDefaultRenderLoop = true'));
assert.match(app, /function startStoryZeroLocationPicker/);assert.match(app, /projectGeoToPlanet\(saved\.lat,saved\.lng\)/);
assert.match(htaccess, /script-src 'self' 'wasm-unsafe-eval' blob:/, 'Cesium classic workers import blob scripts');
assert.match(htaccess, /style-src-elem 'self' 'sha256-gM2CWYHXIHTu7Ts6ncwv0GMWZ9LXGrz2qqqjyuDojl8='/, 'Cesium injected style element must be hash-scoped');
assert.match(htaccess, /style-src-attr 'unsafe-inline'/, 'Cesium runtime positions widgets with style attributes');
assert.match(htaccess, /worker-src 'self' blob:/, 'Cesium workers require blob: worker-src');
console.log('STORY_ZERO_WEBGL_CSP_SMOKE_PASS');
