import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
assert(app.includes('function applyStoryPortfolioMarkerState(){'));
assert(app.includes("const terminal=['bankrupt','sold'].includes(g.userData.status);"));
assert(app.includes('if(parts.dot)parts.dot.material.opacity=focused?1:(terminal ? .35 : .72);'));
console.log('browser-parse-compat-smoke PASS');
