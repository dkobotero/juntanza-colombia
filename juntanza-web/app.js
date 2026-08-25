/* ============================================================
   Juntanza Solidaria por Colombia — lógica de la web
   Lee y guarda datos en Supabase. Si Supabase no está
   configurado (config.js vacío), usa los datos semilla de abajo
   y el panel de administrador funciona en modo demostración.
   ============================================================ */

/* ---------- Datos semilla (respaldo / primera carga) ---------- */
const SEED = {
  total: 9200,
  people: "~500",
  sources: [
    {label:"Taquilla inversa (efectivo)", val:5400, color:"#EE7A2E"},
    {label:"Venta de fotografías", val:1800, color:"#3E2C5A"},
    {label:"Barra solidaria", val:1400, color:"#0033A0"},
    {label:"Donaciones online", val:600, color:"#CE1126"}
  ],
  destinations: [
    {id:1, name:"Fundación Manos por el Chocó", zone:"San José del Palmar · Chocó", use:"Reconstrucción de viviendas en la zona del epicentro", amount:2800, lat:4.898, lng:-76.238, status:"En curso", epicenter:true},
    {id:2, name:"Asociación Reconstruir Risaralda", zone:"Pereira · Risaralda", use:"Apoyo económico a familias de víctimas", amount:2000, lat:4.814, lng:-75.694, status:"En curso", epicenter:false},
    {id:3, name:"Colectivo Salud para el Valle", zone:"Cali · Valle del Cauca", use:"Atención médica y material para heridos", amount:1900, lat:3.452, lng:-76.532, status:"En curso", epicenter:false},
    {id:4, name:"Red Solidaria de Caldas", zone:"Manizales · Caldas", use:"Kits de emergencia, alimentos y agua", amount:1300, lat:5.070, lng:-75.517, status:"Pendiente", epicenter:false},
    {id:5, name:"Fundación Semillas de Armenia", zone:"Armenia · Quindío", use:"Reparación de viviendas averiadas", amount:1200, lat:4.533, lng:-75.681, status:"Pendiente", epicenter:false}
  ]
};

let DATA = JSON.parse(JSON.stringify(SEED));

/* ---------- Cliente Supabase (si está configurado) ---------- */
let supa = null;
(function initSupabase(){
  try{
    const cfg = window.SUPABASE_CONFIG || {};
    if(cfg.url && cfg.anonKey && window.supabase){
      supa = window.supabase.createClient(cfg.url, cfg.anonKey);
    }
  }catch(e){ console.warn("Supabase no inicializado:", e); }
})();

/* ---------- Utilidades ---------- */
const fmt = n => Math.round(Number(n)||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// Porcentaje que representa un importe sobre el total recaudado
const pct = n => {
  const t = Number(DATA.total)||0;
  if(!t) return '';
  return (Math.round(Number(n)/t*1000)/10).toString().replace('.',',') + '%';
};
// Convierte @usuario en enlace directo a Instagram
const linkify = s => (s||'').replace(/@([A-Za-z0-9._]+)/g,
  '<a href="https://instagram.com/$1" target="_blank" rel="noopener" style="color:var(--orange-dark);text-decoration:none;font-weight:600">@$1</a>');

/* ---------- Carga de datos desde Supabase ---------- */
async function loadData(){
  if(!supa) return; // sin backend: usa SEED
  try{
    const [{data:cfg}, {data:dst}] = await Promise.all([
      supa.from('config').select('*').eq('id',1).maybeSingle(),
      supa.from('destinos').select('*').order('orden', {ascending:true})
    ]);
    if(cfg){
      if(cfg.total!=null) DATA.total = Number(cfg.total);
      if(cfg.people!=null) DATA.people = cfg.people;
      if(Array.isArray(cfg.sources) && cfg.sources.length) DATA.sources = cfg.sources;
    }
    if(Array.isArray(dst) && dst.length){
      DATA.destinations = dst.map(d=>({
        id:d.id, name:d.name, zone:d.zone, use:d.use,
        amount:Number(d.amount)||0, lat:Number(d.lat), lng:Number(d.lng),
        status:d.status||'En curso', epicenter:!!d.epicenter
      }));
    }
  }catch(e){ console.warn("No se pudieron cargar datos de Supabase:", e); }
}

/* ---------- Render ---------- */
function renderStats(){
  document.getElementById('heroTotal').textContent = fmt(DATA.total);
  document.getElementById('statTotal').textContent = fmt(DATA.total)+' €';
  document.getElementById('statPeople').textContent = DATA.people;
  document.getElementById('statZones').textContent = DATA.destinations.length;
}
function renderSources(){
  const max = Math.max(1, ...DATA.sources.map(s=>Number(s.val)||0));
  document.getElementById('sourceBars').innerHTML = DATA.sources.map(s=>`
    <div class="bar-row">
      <div class="bar-top"><span>${s.label}</span><span>${fmt(s.val)} €</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${((Number(s.val)||0)/max*100).toFixed(0)}%;background:${s.color||'#EE7A2E'}"></div></div>
    </div>`).join('');
}
function renderTrace(){
  document.getElementById('traceCards').innerHTML = DATA.destinations.map(d=>`
    <div class="tcard">
      <div class="zone">${d.zone||''}</div>
      <h4>${d.name||''}</h4>
      <div class="amt">${fmt(d.amount)} € <span class="amt-pct">(${pct(d.amount)})</span></div>
      <div class="use">${linkify(d.use)}</div>
      <span class="status ${d.status==='Pendiente'?'pend':''}">${d.status||''}</span>
    </div>`).join('');
}
let map, markers=[];
function renderMap(){
  if(typeof L === 'undefined'){
    document.getElementById('map').innerHTML =
      '<div style="height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;color:#3E2C5A;background:#eef4f6">'+
      '<div><b>El mapa se está cargando…</b><br><span style="font-size:.9rem;opacity:.75">Si no aparece, revisa tu conexión a internet.</span></div></div>';
    return;
  }
  if(!map){
    map = L.map('map',{scrollWheelZoom:false}).setView([4.6,-75.9],7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:18}).addTo(map);
  }
  markers.forEach(m=>map.removeLayer(m)); markers=[];
  DATA.destinations.forEach(d=>{
    if(isNaN(d.lat)||isNaN(d.lng)) return;
    const color = d.epicenter ? '#CE1126' : '#EE7A2E';
    const icon = L.divIcon({className:'',
      html:`<div style="background:${color};width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(0,0,0,.35);border:2px solid #fff"></div>`,
      iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-26]});
    const m = L.marker([d.lat,d.lng],{icon}).addTo(map);
    m.bindPopup(`<div class="pop"><div class="zone">${d.zone||''}</div><h4>${d.name||''}</h4><div class="amt">${fmt(d.amount)} € <span style="font-size:.7em;color:#5b4780">(${pct(d.amount)})</span></div><div class="use">${linkify(d.use)}</div>${d.epicenter?'<span class="epi">Zona del epicentro</span>':''}</div>`);
    markers.push(m);
  });
}
function renderAll(){ renderStats(); renderSources(); renderTrace(); renderMap(); }

/* ---------- Administración ---------- */
function openAdmin(){ document.getElementById('overlay').classList.add('on'); refreshAuthView(); }
function closeAdmin(){ document.getElementById('overlay').classList.remove('on'); }

async function refreshAuthView(){
  const note = document.getElementById('loginNote');
  if(!supa){
    note.className='note warn';
    note.innerHTML='⚙️ Modo demostración (sin base de datos configurada). Contraseña de prueba: <b>demo</b>. Los cambios no se guardan al recargar.';
    document.getElementById('admEmail').style.display='none';
    return;
  }
  const {data:{session}} = await supa.auth.getSession();
  if(session){ showEditForm(); }
}

async function doLogin(){
  const email = document.getElementById('admEmail').value.trim();
  const pass = document.getElementById('admPass').value;
  const btn = document.getElementById('loginBtn');
  if(!supa){
    if(pass.toLowerCase()==='demo'){ showEditForm(); }
    else { alert('Contraseña incorrecta. En la demo escribe: demo'); }
    return;
  }
  btn.disabled = true; btn.textContent='Entrando…';
  const {error} = await supa.auth.signInWithPassword({email, password:pass});
  btn.disabled = false; btn.textContent='Entrar';
  if(error){ alert('No se pudo iniciar sesión: '+error.message); return; }
  showEditForm();
}
async function doLogout(){
  if(supa) await supa.auth.signOut();
  document.getElementById('editView').style.display='none';
  document.getElementById('loginView').style.display='block';
  document.getElementById('admPass').value='';
}

function showEditForm(){
  document.getElementById('loginView').style.display='none';
  document.getElementById('editView').style.display='block';
  const note=document.getElementById('editNote');
  if(!supa){ note.className='note warn'; note.textContent='Modo demostración: los cambios se ven al instante pero no se guardan al recargar.'; }
  document.getElementById('e_total').value = DATA.total;
  document.getElementById('e_people').value = DATA.people;
  document.getElementById('admDestinations').innerHTML = DATA.destinations.map((d,i)=>`
    <div style="background:#f7fafb;border-radius:12px;padding:14px;margin-bottom:12px">
      <div class="field" style="margin-bottom:8px"><label>Asociación</label><input type="text" data-i="${i}" data-k="name" value="${(d.name||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Zona</label><input type="text" data-i="${i}" data-k="zone" value="${(d.zone||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Uso de los fondos</label><input type="text" data-i="${i}" data-k="use" value="${(d.use||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Monto (€)</label><input type="number" data-i="${i}" data-k="amount" value="${d.amount}"></div>
      <div class="field" style="margin-bottom:0"><label>Estado</label><input type="text" data-i="${i}" data-k="status" value="${(d.status||'').replace(/"/g,'&quot;')}"></div>
    </div>`).join('');
}

async function applyEdits(){
  DATA.total = parseInt(document.getElementById('e_total').value)||0;
  DATA.people = document.getElementById('e_people').value;
  document.querySelectorAll('#admDestinations input').forEach(inp=>{
    const i=+inp.dataset.i, k=inp.dataset.k;
    DATA.destinations[i][k] = (k==='amount') ? (parseInt(inp.value)||0) : inp.value;
  });

  if(supa){
    const btn=document.getElementById('saveBtn');
    btn.disabled=true; btn.textContent='Guardando…';
    try{
      const {error:e1} = await supa.from('config').upsert({
        id:1, total:DATA.total, people:DATA.people, sources:DATA.sources, updated_at:new Date().toISOString()
      });
      if(e1) throw e1;
      for(const d of DATA.destinations){
        const {error:e2} = await supa.from('destinos').update({
          name:d.name, zone:d.zone, use:d.use, amount:d.amount, status:d.status
        }).eq('id', d.id);
        if(e2) throw e2;
      }
      btn.disabled=false; btn.textContent='Guardar cambios';
      alert('¡Guardado! Los cambios ya están publicados.');
    }catch(err){
      btn.disabled=false; btn.textContent='Guardar cambios';
      alert('Error al guardar: '+err.message);
      return;
    }
  }
  renderAll();
  closeAdmin();
}

document.getElementById('overlay').addEventListener('click', e=>{ if(e.target.id==='overlay') closeAdmin(); });

/* ---------- Arranque ---------- */
(async function init(){
  renderAll();          // pinta con SEED de inmediato
  await loadData();     // si hay Supabase, refresca con datos reales
  renderAll();
})();
/* ============================================================
   Juntanza Solidaria por Colombia — lógica de la web
   Lee y guarda datos en Supabase. Si Supabase no está
   configurado (config.js vacío), usa los datos semilla de abajo
   y el panel de administrador funciona en modo demostración.
   ============================================================ */

/* ---------- Datos semilla (respaldo / primera carga) ---------- */
const SEED = {
  total: 9200,
  people: "~500",
  sources: [
    {label:"Taquilla inversa (efectivo)", val:5400, color:"#EE7A2E"},
    {label:"Venta de fotografías", val:1800, color:"#3E2C5A"},
    {label:"Barra solidaria", val:1400, color:"#0033A0"},
    {label:"Donaciones online", val:600, color:"#CE1126"}
  ],
  destinations: [
    {id:1, name:"Fundación Manos por el Chocó", zone:"San José del Palmar · Chocó", use:"Reconstrucción de viviendas en la zona del epicentro", amount:2800, lat:4.898, lng:-76.238, status:"En curso", epicenter:true},
    {id:2, name:"Asociación Reconstruir Risaralda", zone:"Pereira · Risaralda", use:"Apoyo económico a familias de víctimas", amount:2000, lat:4.814, lng:-75.694, status:"En curso", epicenter:false},
    {id:3, name:"Colectivo Salud para el Valle", zone:"Cali · Valle del Cauca", use:"Atención médica y material para heridos", amount:1900, lat:3.452, lng:-76.532, status:"En curso", epicenter:false},
    {id:4, name:"Red Solidaria de Caldas", zone:"Manizales · Caldas", use:"Kits de emergencia, alimentos y agua", amount:1300, lat:5.070, lng:-75.517, status:"Pendiente", epicenter:false},
    {id:5, name:"Fundación Semillas de Armenia", zone:"Armenia · Quindío", use:"Reparación de viviendas averiadas", amount:1200, lat:4.533, lng:-75.681, status:"Pendiente", epicenter:false}
  ]
};

let DATA = JSON.parse(JSON.stringify(SEED));

/* ---------- Cliente Supabase (si está configurado) ---------- */
let supa = null;
(function initSupabase(){
  try{
    const cfg = window.SUPABASE_CONFIG || {};
    if(cfg.url && cfg.anonKey && window.supabase){
      supa = window.supabase.createClient(cfg.url, cfg.anonKey);
    }
  }catch(e){ console.warn("Supabase no inicializado:", e); }
})();

/* ---------- Utilidades ---------- */
const fmt = n => Math.round(Number(n)||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ---------- Carga de datos desde Supabase ---------- */
async function loadData(){
  if(!supa) return; // sin backend: usa SEED
  try{
    const [{data:cfg}, {data:dst}] = await Promise.all([
      supa.from('config').select('*').eq('id',1).maybeSingle(),
      supa.from('destinos').select('*').order('orden', {ascending:true})
    ]);
    if(cfg){
      if(cfg.total!=null) DATA.total = Number(cfg.total);
      if(cfg.people!=null) DATA.people = cfg.people;
      if(Array.isArray(cfg.sources) && cfg.sources.length) DATA.sources = cfg.sources;
    }
    if(Array.isArray(dst) && dst.length){
      DATA.destinations = dst.map(d=>({
        id:d.id, name:d.name, zone:d.zone, use:d.use,
        amount:Number(d.amount)||0, lat:Number(d.lat), lng:Number(d.lng),
        status:d.status||'En curso', epicenter:!!d.epicenter
      }));
    }
  }catch(e){ console.warn("No se pudieron cargar datos de Supabase:", e); }
}

/* ---------- Render ---------- */
function renderStats(){
  document.getElementById('heroTotal').textContent = fmt(DATA.total);
  document.getElementById('statTotal').textContent = fmt(DATA.total)+' €';
  document.getElementById('statPeople').textContent = DATA.people;
  document.getElementById('statZones').textContent = DATA.destinations.length;
}
function renderSources(){
  const max = Math.max(1, ...DATA.sources.map(s=>Number(s.val)||0));
  document.getElementById('sourceBars').innerHTML = DATA.sources.map(s=>`
    <div class="bar-row">
      <div class="bar-top"><span>${s.label}</span><span>${fmt(s.val)} €</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${((Number(s.val)||0)/max*100).toFixed(0)}%;background:${s.color||'#EE7A2E'}"></div></div>
    </div>`).join('');
}
function renderTrace(){
  document.getElementById('traceCards').innerHTML = DATA.destinations.map(d=>`
    <div class="tcard">
      <div class="zone">${d.zone||''}</div>
      <h4>${d.name||''}</h4>
      <div class="amt">${fmt(d.amount)} €</div>
      <div class="use">${d.use||''}</div>
      <span class="status ${d.status==='Pendiente'?'pend':''}">${d.status||''}</span>
    </div>`).join('');
}
let map, markers=[];
function renderMap(){
  if(typeof L === 'undefined'){
    document.getElementById('map').innerHTML =
      '<div style="height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;color:#3E2C5A;background:#eef4f6">'+
      '<div><b>El mapa se está cargando…</b><br><span style="font-size:.9rem;opacity:.75">Si no aparece, revisa tu conexión a internet.</span></div></div>';
    return;
  }
  if(!map){
    map = L.map('map',{scrollWheelZoom:false}).setView([4.6,-75.9],7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:18}).addTo(map);
  }
  markers.forEach(m=>map.removeLayer(m)); markers=[];
  DATA.destinations.forEach(d=>{
    if(isNaN(d.lat)||isNaN(d.lng)) return;
    const color = d.epicenter ? '#CE1126' : '#EE7A2E';
    const icon = L.divIcon({className:'',
      html:`<div style="background:${color};width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 3px 8px rgba(0,0,0,.35);border:2px solid #fff"></div>`,
      iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-26]});
    const m = L.marker([d.lat,d.lng],{icon}).addTo(map);
    m.bindPopup(`<div class="pop"><div class="zone">${d.zone||''}</div><h4>${d.name||''}</h4><div class="amt">${fmt(d.amount)} €</div><div class="use">${d.use||''}</div>${d.epicenter?'<span class="epi">Zona del epicentro</span>':''}</div>`);
    markers.push(m);
  });
}
function renderAll(){ renderStats(); renderSources(); renderTrace(); renderMap(); }

/* ---------- Administración ---------- */
function openAdmin(){ document.getElementById('overlay').classList.add('on'); refreshAuthView(); }
function closeAdmin(){ document.getElementById('overlay').classList.remove('on'); }

async function refreshAuthView(){
  const note = document.getElementById('loginNote');
  if(!supa){
    note.className='note warn';
    note.innerHTML='⚙️ Modo demostración (sin base de datos configurada). Contraseña de prueba: <b>demo</b>. Los cambios no se guardan al recargar.';
    document.getElementById('admEmail').style.display='none';
    return;
  }
  const {data:{session}} = await supa.auth.getSession();
  if(session){ showEditForm(); }
}

async function doLogin(){
  const email = document.getElementById('admEmail').value.trim();
  const pass = document.getElementById('admPass').value;
  const btn = document.getElementById('loginBtn');
  if(!supa){
    if(pass.toLowerCase()==='demo'){ showEditForm(); }
    else { alert('Contraseña incorrecta. En la demo escribe: demo'); }
    return;
  }
  btn.disabled = true; btn.textContent='Entrando…';
  const {error} = await supa.auth.signInWithPassword({email, password:pass});
  btn.disabled = false; btn.textContent='Entrar';
  if(error){ alert('No se pudo iniciar sesión: '+error.message); return; }
  showEditForm();
}
async function doLogout(){
  if(supa) await supa.auth.signOut();
  document.getElementById('editView').style.display='none';
  document.getElementById('loginView').style.display='block';
  document.getElementById('admPass').value='';
}

function showEditForm(){
  document.getElementById('loginView').style.display='none';
  document.getElementById('editView').style.display='block';
  const note=document.getElementById('editNote');
  if(!supa){ note.className='note warn'; note.textContent='Modo demostración: los cambios se ven al instante pero no se guardan al recargar.'; }
  document.getElementById('e_total').value = DATA.total;
  document.getElementById('e_people').value = DATA.people;
  document.getElementById('admDestinations').innerHTML = DATA.destinations.map((d,i)=>`
    <div style="background:#f7fafb;border-radius:12px;padding:14px;margin-bottom:12px">
      <div class="field" style="margin-bottom:8px"><label>Asociación</label><input type="text" data-i="${i}" data-k="name" value="${(d.name||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Zona</label><input type="text" data-i="${i}" data-k="zone" value="${(d.zone||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Uso de los fondos</label><input type="text" data-i="${i}" data-k="use" value="${(d.use||'').replace(/"/g,'&quot;')}"></div>
      <div class="field" style="margin-bottom:8px"><label>Monto (€)</label><input type="number" data-i="${i}" data-k="amount" value="${d.amount}"></div>
      <div class="field" style="margin-bottom:0"><label>Estado</label><input type="text" data-i="${i}" data-k="status" value="${(d.status||'').replace(/"/g,'&quot;')}"></div>
    </div>`).join('');
}

async function applyEdits(){
  DATA.total = parseInt(document.getElementById('e_total').value)||0;
  DATA.people = document.getElementById('e_people').value;
  document.querySelectorAll('#admDestinations input').forEach(inp=>{
    const i=+inp.dataset.i, k=inp.dataset.k;
    DATA.destinations[i][k] = (k==='amount') ? (parseInt(inp.value)||0) : inp.value;
  });

  if(supa){
    const btn=document.getElementById('saveBtn');
    btn.disabled=true; btn.textContent='Guardando…';
    try{
      const {error:e1} = await supa.from('config').upsert({
        id:1, total:DATA.total, people:DATA.people, sources:DATA.sources, updated_at:new Date().toISOString()
      });
      if(e1) throw e1;
      for(const d of DATA.destinations){
        const {error:e2} = await supa.from('destinos').update({
          name:d.name, zone:d.zone, use:d.use, amount:d.amount, status:d.status
        }).eq('id', d.id);
        if(e2) throw e2;
      }
      btn.disabled=false; btn.textContent='Guardar cambios';
      alert('¡Guardado! Los cambios ya están publicados.');
    }catch(err){
      btn.disabled=false; btn.textContent='Guardar cambios';
      alert('Error al guardar: '+err.message);
      return;
    }
  }
  renderAll();
  closeAdmin();
}

document.getElementById('overlay').addEventListener('click', e=>{ if(e.target.id==='overlay') closeAdmin(); });

/* ---------- Arranque ---------- */
(async function init(){
  renderAll();          // pinta con SEED de inmediato
  await loadData();     // si hay Supabase, refresca con datos reales
  renderAll();
})();
