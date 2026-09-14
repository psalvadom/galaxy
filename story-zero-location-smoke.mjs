import assert from 'node:assert/strict';import {geoToLocalMetric,localMetricToGeo,locationWithinBounds} from './story-zero-location-engine.js';
const center={lat:20.8525,lng:-86.8890},bounds={south:20.822,north:20.883,west:-86.918,east:-86.860};
for(const original of [{lat:20.8525,lng:-86.8890},{lat:20.86541,lng:-86.87522},{lat:20.83012,lng:-86.91011}]){const metric=geoToLocalMetric(original.lat,original.lng,center),round=localMetricToGeo(metric.eastKm,metric.northKm,center);assert(Math.abs(round.lat-original.lat)<1e-10);assert(Math.abs(round.lng-original.lng)<1e-10);assert.equal(locationWithinBounds(round,bounds),true)}
assert.equal(locationWithinBounds({lat:20.90,lng:-86.889},bounds),false);assert.equal(locationWithinBounds({lat:20.85,lng:-86.84},bounds),false);
console.log('story-zero-location-smoke PASS',JSON.stringify({roundTrip:true,bounds:true,center:geoToLocalMetric(center.lat,center.lng,center)}));
