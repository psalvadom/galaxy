import {hasAppModule} from './tools/asset-versions.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const app=fs.readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
function extract(name){
  const start=app.indexOf(`function ${name}(`); assert(start>=0,`${name} exists`);
  const brace=app.indexOf('{',start); let depth=0;
  for(let i=brace;i<app.length;i++){
    if(app[i]==='{')depth++;
    else if(app[i]==='}'&&--depth===0)return app.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}
const ctx={Math,Number}; vm.createContext(ctx);
vm.runInContext(extract('closeCashFlowTitle')+'\n'+extract('closeAssetFlowText')+'\nthis.api={closeCashFlowTitle,closeAssetFlowText};',ctx);
const money=n=>'$'+Math.round(Math.abs(Number(n)||0)).toLocaleString('es-MX');
assert.equal(ctx.api.closeCashFlowTitle(36240),'FLUJO DE CAJA +$36,240 HOY');
assert.equal(ctx.api.closeCashFlowTitle(-1250),'FLUJO DE CAJA −$1,250 HOY');
assert.equal(ctx.api.closeCashFlowTitle(0),'FLUJO DE CAJA SIN CAMBIO HOY');
assert.equal(ctx.api.closeAssetFlowText(-34000,money),'venta de activos +$34,000');
assert.equal(ctx.api.closeAssetFlowText(12000,money),'inversión −$12,000');
assert.equal(ctx.api.closeAssetFlowText(0,money),'');
assert(html.includes('± Compra/venta de activos'),'financial detail labels asset cash flow neutrally');
assert(hasAppModule(html),'app module cache guard');
assert(app.includes('resultado operativo ${signed(c.finance.operatingNet)}'),'compact close separates operating result');
assert(app.includes('caja final ${money(c.finance.cashAfter)}'),'compact close names ending cash explicitly');
console.log('close-finance-semantics-smoke PASS');