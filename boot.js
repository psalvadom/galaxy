window.__rpmxWorldReady = false;
window.__rpmxBootErrors = [];
function formatBootError(e) {
  const message = e?.message || String(e?.reason || 'error de carga');
  const file = e?.filename ? e.filename.split('/').pop() : '';
  const pos = e?.lineno ? `:${e.lineno}${e.colno ? ':' + e.colno : ''}` : '';
  return `${message}${file ? ` · ${file}${pos}` : ''}`;
}
function show3DError(message, label='Escena 3D no disponible') {
  if (document.getElementById('worldError')) return;
  const el = document.createElement('div');
  el.id = 'worldError';
  el.textContent = `${label} · ${message}`;
  Object.assign(el.style,{position:'fixed',left:'12px',right:'12px',top:'86px',zIndex:'99',padding:'10px 12px',border:'1px solid rgba(255,101,77,.5)',borderRadius:'10px',background:'rgba(35,8,8,.92)',color:'#ffd5cd',font:'600 12px system-ui'});
  document.body.appendChild(el);
}
window.addEventListener('error',e=>{window.__rpmxBootErrors.push(formatBootError(e));console.error('[RPMX BOOT]',formatBootError(e));});
window.addEventListener('unhandledrejection',e=>{window.__rpmxBootErrors.push(formatBootError(e));console.error('[RPMX BOOT]',formatBootError(e));});
setTimeout(()=>{
  if (window.__rpmxWorldReady) return;
  const detail=window.__rpmxBootErrors.at(-1)||'tiempo de carga excedido';
  show3DError(detail,window.__rpmxGeoReady?'Restaurante 3D no disponible':'Escena 3D no disponible');
},6000);
