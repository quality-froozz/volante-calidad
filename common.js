// Funciones comunes del portal del volante y del panel de la responsable.
const VC = (() => {
const C = window.VOLANTE || {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const hoy = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const ahora = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fecha = s => { if (!s) return ''; const [y,m,d] = String(s).slice(0,10).split('-'); return `${d}/${m}/${y}`; };
const fechaHora = s => { if (!s) return ''; const d = new Date(s); return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${ahora(d)}`; };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now() + Math.random().toString(16).slice(2));
const regTxt = k => { const r = (C.registros || {})[k]; if (!r) return ''; if (!r.codigo) return r.titulo; return `${r.codigo}${r.rev ? ' · Rev. ' + r.rev : ''}${r.fecha ? ' · ' + r.fecha : ''}`; };
const configurado = () => !!(window.SUPABASE_URL && window.SUPABASE_KEY && !/PEGAR/.test(SUPABASE_URL + SUPABASE_KEY));
const cliente = () => configurado() && window.supabase ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

let tt = 0;
function toast(m) { const t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3500); }

// ---------------------------------------------------------------------
// Maestro de artículos (F-1_TRA) → estructura compacta
//   art[codigo] = { c, t, d, e, cli, fru, fmt, ean, dun, prov:[{p,cp}], comp:[{f, items:[{c,d,q,u}]}] }
// ---------------------------------------------------------------------
const K = v => (v === null || v === undefined) ? '' : String(v).trim().toUpperCase().replace(/\s+/g, ' ');
const T = v => (v === null || v === undefined) ? '' : String(v).trim().replace(/\s+/g, ' ');
const N = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? Math.round(n * 10000) / 10000 : null; };
const findSheet = (wb, name) => wb.SheetNames.find(s => K(s) === K(name));

function leerMaestro(wb, archivo) {
  const rows = name => { const s = findSheet(wb, name); return s ? XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, raw: true, defval: null }) : null; };
  const headerIdx = (R, word) => R.findIndex(r => r && r.some(v => K(v).includes(word)));
  const art = {}, faltan = [];
  const put = (code, o) => { const c = K(code); if (!c || c === 'N/A' || c === '-') return null; art[c] = Object.assign(art[c] || { c, comp: [] }, o); return art[c]; };
  const comps = (r, from, n, unit) => { const items = []; for (let i = 0; i < n; i++) { const c = K(r[from + i*3]); if (!c || c === '-' || c === 'N/A') continue; items.push({ c, d: T(r[from + i*3 + 1]), q: N(r[from + i*3 + 2]), u: typeof unit === 'function' ? unit(i) : unit }); } return items; };

  // Productos finales: A código, B fórmula, C estado, D fruta, E formato, F descripción, I EAN, J DUN, L cliente, N.. componentes
  const PF = rows('PRODUCTOS FINALES');
  if (!PF) faltan.push('PRODUCTOS FINALES');
  else {
    const h = headerIdx(PF, 'CODIGO RECETA');
    PF.slice(h + 1).forEach(r => {
      if (!r || r[0] === null || K(r[0]) === '') return;
      const a = put(r[0], { t: 'Producto final', e: T(r[2]), fru: T(r[3]), fmt: T(r[4]), d: T(r[5]), ean: T(r[8]), dun: T(r[9]), cli: T(r[11]) });
      if (!a) return;
      const items = comps(r, 13, 6, i => i === 0 ? 'g' : 'ud');
      if (items.length) a.comp.push({ f: T(r[1]) || String(a.comp.length + 1), items });
    });
  }
  // Semielaborados: A estado, B tipo, C código, D descripción, E.. componentes (por 100 kg)
  [['SEMIELABORADOS AREA BAÑADO', 'Semielaborado bañado'], ['SEMIELABORADOS AREA CHOCOLATES', 'Chocolate']].forEach(([name, tipo]) => {
    const R = rows(name); if (!R) { faltan.push(name); return; }
    const h = headerIdx(R, 'CODIGO');
    R.slice(h + 1).forEach(r => {
      if (!r || !K(r[2])) return;
      const tp = K(r[1]) === 'FRUTA' ? 'Fruta tamizada' : tipo;
      const a = put(r[2], { t: tp, e: T(r[0]), d: T(r[3]) }); if (!a) return;
      const items = comps(r, 4, 4, 'kg/100 kg');
      if (items.length) a.comp = [{ f: '1', items }];
    });
  });
  // Materias primas: A estado, B tipo, C código, D descripción, E proveedor, F código proveedor
  const MP = rows('MMPP PRODUCCION');
  if (!MP) faltan.push('MMPP PRODUCCION');
  else {
    const h = headerIdx(MP, 'CODIGO');
    MP.slice(h + 1).forEach(r => {
      if (!r || !K(r[2])) return;
      const a = put(r[2], { t: 'Materia prima', e: T(r[0]) || (art[K(r[2])] || {}).e, d: T(r[3]) || (art[K(r[2])] || {}).d });
      if (!a) return;
      a.prov = a.prov || [];
      if (T(r[4])) a.prov.push({ p: T(r[4]), cp: T(r[5]), e: T(r[0]) });
    });
  }
  // Envases y embalajes: A código, B estado, C descripción, D formato, E fruta, I proveedor, K sustituto
  const EN = rows('ENVASES Y EMBALAJES');
  if (!EN) faltan.push('ENVASES Y EMBALAJES');
  else {
    const h = headerIdx(EN, 'CODIGO');
    EN.slice(h + 1).forEach(r => {
      if (!r || !K(r[0])) return;
      put(r[0], { t: 'Envase / embalaje', e: T(r[1]), d: T(r[2]), fmt: T(r[3]), fru: T(r[4]), prov: T(r[8]) ? [{ p: T(r[8]), cp: '' }] : [], sus: T(r[10]) });
    });
  }
  // Cajas mixtas: A código, B estado, C formato, D descripción, E DUN, F cliente, G.. referencias (código, descripción, cantidad)
  const CM = rows('CAJAS MIXTAS');
  if (CM) {
    const h = headerIdx(CM, 'CODIGO RECETA');
    CM.slice(h + 1).forEach(r => {
      if (!r || !K(r[0]) || !K(r[3])) return;
      put(r[0], { t: 'Caja mixta', e: T(r[1]), fmt: T(r[2]), d: T(r[3]), dun: T(r[4]), cli: T(r[5]), comp: [{ f: '1', items: comps(r, 6, 2, 'ud') }] });
    });
  }
  const n = {}; Object.values(art).forEach(a => n[a.t] = (n[a.t] || 0) + 1);
  return { archivo: archivo || '', cargado: new Date().toISOString(), art, n, faltan };
}

// Búsqueda en el maestro
let M = null, usos = null;
function setMaestro(m) { M = m; usos = null; }
const maestro = () => M;
const art = code => (M && M.art) ? M.art[K(code)] || null : null;
function dondeSeUsa(code) {
  if (!M) return [];
  if (!usos) { usos = {}; Object.values(M.art).forEach(a => (a.comp || []).forEach(f => f.items.forEach(i => { (usos[i.c] = usos[i.c] || new Set()).add(a.c); }))); }
  return [...(usos[K(code)] || [])].map(c => M.art[c]).filter(Boolean).sort((a, b) => a.c.localeCompare(b.c, 'es', { numeric: true }));
}
function buscar(q, max = 30) {
  if (!M) return [];
  const t = K(q); if (!t) return [];
  const L = Object.values(M.art), out = [];
  const exact = M.art[t]; if (exact) out.push(exact);
  L.forEach(a => { if (a !== exact && a.c.startsWith(t)) out.push(a); });
  const words = t.split(' ');
  L.forEach(a => { if (out.includes(a)) return; const s = K(a.c + ' ' + a.d + ' ' + (a.cli || '') + ' ' + (a.fru || '')); if (words.every(w => s.includes(w))) out.push(a); });
  return out.slice(0, max);
}
// Datos del producto que se guardan con cada registro (foto fija del maestro en ese momento)
const snap = a => a ? { codigo: a.c, tipo: a.t, descripcion: a.d, estado: a.e || '', cliente: a.cli || '', fruta: a.fru || '', formato: a.fmt || '', maestro: (M && M.archivo) || '' } : null;
const estadoClase = e => { const k = K(e); return k === 'ACTIVO' ? 'ok' : k === 'OBSOLETO' ? 'no' : k ? 'warn' : ''; };
const estadoPill = e => e ? `<span class="pill ${estadoClase(e)}">${esc(e)}</span>` : '';

// ---------------------------------------------------------------------
// Fotos: se reducen en el móvil antes de subirlas (máx. 1600 px, JPEG)
// ---------------------------------------------------------------------
function reducirFoto(file, max = 1600, q = 0.72) {
  return new Promise((ok, ko) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      cv.toBlob(b => b ? ok(b) : ko(new Error('foto')), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('No se ha podido leer la foto')); };
    img.src = url;
  });
}

// Texto de las acciones correctivas (para el Excel R-2_NC)
const accionesTxt = r => r.sin_accion ? 'No se ha realizado ninguna acción' : (r.acciones || []).map(a => `${a.hora || ''} ${a.que || ''}${a.quien ? ' (' + a.quien + ')' : ''}`.trim()).join('\n');
const responsablesTxt = r => [...new Set((r.acciones || []).map(a => a.quien).filter(Boolean))].join(', ');
const dateCell = s => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };

// Excel en el mismo orden de columnas que la hoja INFORME del R-2_NC
const R2_COLS = ['#', 'Fecha Notificación', 'Hora Notificación', 'Area No Conformidad', 'Tipo de No Conformidad', 'Nombre Producto ', 'Marca', 'Código interno producto ', 'Lote', 'Cantidad afectada', 'Descripción', 'Origen (Causa Raiz)', 'Magnitud', 'Acción Correctiva', 'Plazo Acción Correctiva', 'Estado Acción Correctiva', 'Evidencia Accion Correctiva', 'Responsable  Acción Correctiva', '¿Liberación producto/ máquina?', 'Fecha Cierre Accion Correctiva', 'Evaluación \nAcción Correctiva ', 'Acción Preventiva ', 'Plazo Acción Preventiva', 'Estado Acción Preventiva', 'Evidencia Acción Preventiva', 'Responsable Acción Preventiva ', 'Fecha Cierre Accion Preventiva ', 'Evaluación - Fecha 2'];
const prodNombre = r => (r.producto && r.producto.descripcion) || '';
const prodMarca = r => (r.producto && r.producto.cliente) || '';
const cantTxt = r => r.cantidad == null ? '' : `${String(r.cantidad).replace('.', ',')} ${r.unidad || ''}`.trim();
function filaR2(r) {
  const f = new Array(R2_COLS.length).fill('');
  f[0] = r.numero; f[1] = dateCell(r.fecha); f[2] = r.hora || ''; f[3] = r.area || ''; f[4] = r.tipo || '';
  f[5] = prodNombre(r); f[6] = prodMarca(r); f[7] = r.codigo || ''; f[8] = r.lote || ''; f[9] = cantTxt(r);
  f[10] = r.descripcion || ''; f[11] = r.origen || ''; f[12] = r.magnitud || '';
  f[13] = accionesTxt(r); f[15] = r.estado === 'Cerrada' ? 'Cerrada' : ''; f[16] = (r.fotos || []).length ? `Fotos en el portal del volante (${r.fotos.length})` : '';
  f[17] = responsablesTxt(r); f[18] = r.bloqueo ? (r.liberacion ? r.liberacion : 'Mercancía bloqueada · pendiente') : '-';
  return f;
}
function hoja(rows, widths) {
  const ws = XLSX.utils.aoa_to_sheet(rows, { cellDates: true, dateNF: 'dd/mm/yyyy' });
  if (widths) ws['!cols'] = widths.map(w => ({ wch: w }));
  if (rows.length > 1) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length - 1, c: rows[0].length - 1 } }) };
  return ws;
}
function descargarExcel(nombre, hojas) {
  const wb = XLSX.utils.book_new();
  hojas.forEach(h => XLSX.utils.book_append_sheet(wb, hoja(h.rows, h.widths), h.name.slice(0, 31)));
  XLSX.writeFile(wb, nombre, { compression: true });
}

return { C, esc, hoy, ahora, fecha, fechaHora, uid, regTxt, configurado, cliente, toast, K, leerMaestro, setMaestro, maestro, art, dondeSeUsa, buscar, snap, estadoPill, estadoClase, reducirFoto, accionesTxt, responsablesTxt, dateCell, R2_COLS, filaR2, prodNombre, prodMarca, cantTxt, descargarExcel };
})();
