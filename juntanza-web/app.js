/* ============================================================
   Juntanza Solidaria por Colombia — lógica de la web
   Lee los datos desde Supabase. Si Supabase no está configurado
   (config.js vacío), usa los datos semilla de abajo como respaldo.
   ============================================================ */

/* ---------- Datos semilla (respaldo / primera carga) ---------- */
const SEED = {
  total: 10745.06,
  people: "~500",
  sources: [
    {label:"Taquilla inversa", val:3415.70, color:"#EE7A2E"},
    {label:"Bizum solidario", val:3167.04, color:"#3E2C5A"},
    {label:"Barra", val:2615, color:"#0033A0"},
    {label:"Mercadillo", val:938.60, color:"#159A6B"},
    {label:"Comida", val:895, color:"#CE1126"},
    {label:"Otros", val:826.04, color:"#6C3FA6"}
  ],
  destinations: [
    {id:1, name:"Red Nacional de Mujeres", zone:"Chocó (lugar por confirmar)", use:"Ayuda a mujeres y disidencias | @rmmcolombia", amount:2204.02, lat:5.6919, lng:-76.6583, status:"Enviado 21/08/2026", epicenter:false},
    {id:2, name:"Corporación Son de Fuego", zone:"Pereira, Risaralda", use:"Apoyo a la comunidad | @sonde.fuego", amount:1873.41, lat:4.8143, lng:-75.6946, status:"En curso", epicenter:false},
    {id:3, name:"Asociación Herrera Ashe", zone:"Quibdó (Chocó) y Buenaventura (Valle)", use:"Reconstrucción de viviendas en la Comunidad Dosboc | @asociacion_herrera", amount:1873.41, lat:5.722, lng:-76.625, status:"En curso", epicenter:false},
    {id:4, name:"Corporación Memoria y Paz - Cormepaz", zone:"Buenaventura, Valle del Cauca", use:"Ayuda a líderes, lideresas y familias | @casa_social_cultural_y_memoria", amount:1653.01, lat:3.8801, lng:-77.0313, status:"En curso", epicenter:false},
    {id:5, name:"Corporación Nacional de Reincorporación", zone:"Territorio por confirmar", use:"Ayuda a firmantes de paz | @cnr_comunitaria", amount:1653.01, lat:null, lng:null, status:"Por confirmar", epicenter:false},
    {id:6, name:"Cat Manía Colombia", zone:"Quibdó, Chocó", use:"Ayuda a animales | @catmaniacolombia", amount:661.20, lat:5.665, lng:-76.68, status:"En curso", epicenter:false},
    {id:7, name:"Familia de Claudia", zone:"Dagua, Valle del Cauca", use:"Apoyo directo a familia damnificada de la Juntanza | @claudiagirasol17", amount:206.75, lat:3.6585, lng:-76.6905, status:"En curso", epicenter:false},
    {id:8, name:"Familia de Daniela", zone:"Pereira, Risaralda", use:"Apoyo directo a familia damnificada de la Juntanza | @yosoydanielasantos", amount:206.75, lat:4.8050, lng:-75.7050, status:"En curso", epicenter:false},
    {id:9, name:"Familia de Maribel", zone:"Pereira, Risaralda", use:"Apoyo directo a familia damnificada de la Juntanza | @bel_mobu", amount:206.75, lat:4.8250, lng:-75.6850, status:"En curso", epicenter:false},
    {id:10, name:"Familia de Santi", zone:"El Águila, Valle del Cauca", use:"Apoyo directo a familia damnificada de la Juntanza | @dkobotero", amount:206.75, lat:4.9078, lng:-76.0447, status:"En curso", epicenter:false}
  ]
};

let DATA = JSON.parse(JSON.stringify(SEED));

/* ---------- Paleta: un color distinto por destino ---------- */
const COLORS = ['#CE1126','#EE7A2E','#0033A0','#E0A800','#D6336C','#12A5B8','#7A5230','#159A6B','#6C3FA6','#E8590C'];
const colorFor = i => COLORS[((i%COLORS.length)+COLORS.length)%COLORS.length];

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
  document.getElementById('traceCards').innerHTML = DATA.destinations.map((d,i)=>`
    <div class="tcard" style="border-top-color:${colorFor(i)}">
      <div class="zone" style="color:${colorFor(i)}">${d.zone||''}</div>
      <h4>${d.name||''}</h4>
      <div class="amt">${fmt(d.amount)} € <span class="amt-pct">(${pct(d.amount)})</span></div>
      <div class="use">${linkify(d.use)}</div>
      <span class="status ${d.status==='Pendiente'||/confirmar/i.test(d.status||'')?'pend':''}">${d.status||''}</span>
    </div>`).join('');
}
let map, layers=[];
function pin(color){
  return L.divIcon({className:'',
    html:`<div class="pin" style="--pc:${color}"><span></span></div>`,
    iconSize:[26,26],iconAnchor:[13,26],popupAnchor:[0,-24]});
}
function addMarker(d, i, lat, lng){
  const m = L.marker([lat,lng],{icon:pin(colorFor(i))}).addTo(map);
  m.bindPopup(`<div class="pop" style="border-left:5px solid ${colorFor(i)};padding-left:10px">
    <div class="zone">${d.zone||''}</div>
    <h4>${d.name||''}</h4>
    <div class="amt">${fmt(d.amount)} € <span style="font-size:.6em;color:#5b4780">(${pct(d.amount)})</span></div>
    <div class="use">${linkify(d.use)}</div>
    <span class="status-mini" style="color:${/confirmar|pend/i.test(d.status||'')?'#d8641a':'#2e8b57'}">${d.status||''}</span>
  </div>`);
  layers.push(m);
  return m;
}
function renderMap(){
  if(typeof L === 'undefined'){
    document.getElementById('map').innerHTML =
      '<div style="height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;color:#3E2C5A;background:#eef4f6">'+
      '<div><b>El mapa se está cargando…</b><br><span style="font-size:.9rem;opacity:.75">Si no aparece, revisa tu conexión a internet.</span></div></div>';
    return;
  }
  if(!map){
    map = L.map('map',{scrollWheelZoom:false}).setView([4.6,-76.2],7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:18}).addTo(map);
  }
  // limpiar capas previas (marcadores, líneas y puntos de centro)
  layers.forEach(l=>map.removeLayer(l)); layers=[];

  // solo destinos con coordenadas válidas
  const pts = DATA.destinations
    .map((d,i)=>({d,i}))
    .filter(o=> o.d.lat!=null && o.d.lng!=null && !isNaN(o.d.lat) && !isNaN(o.d.lng));

  // agrupar los que están muy cerca (misma ciudad / zona)
  const TH = 0.09; // umbral en grados (~10 km) para considerarlos "el mismo punto"
  const clusters = [];
  pts.forEach(o=>{
    let c = clusters.find(cl => Math.hypot(cl.lat-o.d.lat, cl.lng-o.d.lng) < TH);
    if(!c){ c = {items:[], lat:o.d.lat, lng:o.d.lng}; clusters.push(c); }
    c.items.push(o);
    c.lat = c.items.reduce((s,x)=>s+x.d.lat,0)/c.items.length;
    c.lng = c.items.reduce((s,x)=>s+x.d.lng,0)/c.items.length;
  });

  const bounds = [];
  clusters.forEach(cl=>{
    const n = cl.items.length;
    if(n === 1){
      const {d,i} = cl.items[0];
      addMarker(d, i, d.lat, d.lng);
      bounds.push([d.lat, d.lng]);
    } else {
      // abrir en abanico alrededor del centro de la zona
      const R = 0.16 + 0.03*n;                 // radio del abanico (grados)
      const latRad = cl.lat*Math.PI/180;
      // punto central de la zona
      const dot = L.circleMarker([cl.lat, cl.lng],
        {radius:4, color:'#3E2C5A', weight:2, fillColor:'#fff', fillOpacity:1}).addTo(map);
      layers.push(dot);
      cl.items.forEach((o,k)=>{
        const ang = (2*Math.PI/n)*k - Math.PI/2;
        const plat = cl.lat + R*Math.cos(ang);
        const plng = cl.lng + R*Math.sin(ang)/Math.cos(latRad);
        // línea que conecta el punto con el centro de su zona
        const leg = L.polyline([[cl.lat,cl.lng],[plat,plng]],
          {color:colorFor(o.i), weight:2, opacity:.55, dashArray:'2,5'}).addTo(map);
        layers.push(leg);
        addMarker(o.d, o.i, plat, plng);
        bounds.push([plat, plng]);
      });
    }
  });

  if(bounds.length){
    map.fitBounds(bounds, {padding:[55,55], maxZoom:9});
  }
}
function renderAll(){ renderStats(); renderSources(); renderTrace(); renderMap(); }

/* ---------- Arranque ---------- */
(async function init(){
  renderStats();        // pinta las cifras de inmediato
  renderSources();
  if(supa){ await loadData(); }   // con backend, espera los datos reales antes de pintar el mapa
  renderAll();
})();
