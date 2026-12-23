/* ═══════════════════════════════════════════════════════════════════════════════════════
   CORE · utilidades, almacenamiento (IndexedDB), adjuntos, acceso, carpeta y copias
   ═══════════════════════════════════════════════════════════════════════════════════════ */
'use strict';
const APP = { nombre: 'appFactyGestión', id: 'appFactyGestion', version: 'V4', fecha: '07/11/2026', archivo: 'appFactyGestión.html' };
const PROGRAMA_HTML = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;   // copia del programa para las copias ZIP

/* ── utilidades ── */
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const uid = p => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad2 = n => String(n).padStart(2, '0');
const isoLocal = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const hoy = () => isoLocal(new Date());
const ahora = () => new Date().toISOString();
const r2 = n => Math.round((+n || 0) * 100) / 100;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = n => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(+n || 0);
const num = (n, d = 2) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }).format(+n || 0);
const fdate = s => { if (!s) return '—'; const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? m[3] + '/' + m[2] + '/' + m[1] : s; };
const fdt = s => { try { return new Date(s).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { return s || ''; } };
const clone = o => JSON.parse(JSON.stringify(o));
const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 80) || 'archivo';
const sizeTxt = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : b > 1024 ? Math.round(b / 1024) + ' KB' : (b || 0) + ' B';
const diasHasta = f => { if (!f) return null; const d = new Date(f + 'T12:00:00'), h = new Date(); h.setHours(12, 0, 0, 0); return Math.round((d - h) / 864e5); };
const sumarDias = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); };
const sumarMeses = (f, n, menos1) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || ''); if (!m) return ''; const d = new Date(+m[1], +m[2] - 1, +m[3], 12); const dia = d.getDate(); d.setMonth(d.getMonth() + n); if (d.getDate() < dia) d.setDate(0); if (menos1) d.setDate(d.getDate() - 1); return isoLocal(d); };
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mimeDe = n => { n = String(n || '').toLowerCase(); return /\.pdf$/.test(n) ? 'application/pdf' : /\.png$/.test(n) ? 'image/png' : /\.jpe?g$/.test(n) ? 'image/jpeg' : /\.webp$/.test(n) ? 'image/webp' : /\.html?$/.test(n) ? 'text/html' : /\.json$/.test(n) ? 'application/json' : /\.xml$/.test(n) ? 'application/xml' : /\.docx$/.test(n) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : /\.xlsx$/.test(n) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/octet-stream'; };
const validNif = v => {
  if (!v) return false; const c = String(v).toUpperCase().replace(/[\s.\-]/g, ''), L = 'TRWAGMYFPDXBNJZSQVHLCKE';
  if (/^\d{8}[A-Z]$/.test(c)) return L[+c.slice(0, 8) % 23] === c[8];
  if (/^[XYZ]\d{7}[A-Z]$/.test(c)) return L[+('XYZ'.indexOf(c[0]) + c.slice(1, 8)) % 23] === c[8];
  if (/^[ABCDEFGHJKLMNPQRSUVW]\d{7}[0-9A-J]$/.test(c)) {
    const d = c.slice(1, 8).split('').map(Number); let s = 0;
    d.forEach((x, i) => { if (i % 2 === 1) s += x; else { const y = x * 2; s += Math.floor(y / 10) + y % 10; } });
    const ctrl = (10 - s % 10) % 10; if ('KLM'.includes(c[0]) && L[+c.slice(1, 8) % 23] === c[8]) return true;
    return c[8] === String(ctrl) || c[8] === 'JABCDEFGHI'[ctrl];
  }
  return false;
};
const hex = a => [...a].map(b => b.toString(16).padStart(2, '0')).join('');
async function sha256(bytes) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))); }
function b64decode(s) { const bin = atob(s.replace(/\s/g, '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
const MIGR_ENV = { sha256, b64decode, mime: mimeDe, ahora };
function descargar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
const csvNum = n => (+n || 0).toFixed(2).replace('.', ',');
const csvTxt = s => { s = String(s ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function csv(nombre, cab, filas) { descargar(new Blob(['\ufeff' + [cab.join(';'), ...filas.map(r => r.map(csvTxt).join(';'))].join('\r\n')], { type: 'text/csv;charset=utf-8' }), nombre); }

/* ═══ IndexedDB ═══ */
const IDB = (() => {
  const NOMBRE = 'appFactyGestion', VERSION = 1; let dbp = null;
  const abrir = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(NOMBRE, VERSION);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); if (!db.objectStoreNames.contains('adj')) db.createObjectStore('adj'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, modo, fn) => { const db = await abrir(); return new Promise((res, rej) => { const t = db.transaction(store, modo), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  return {
    get: (store, k) => tx(store, 'readonly', s => s.get(k)),
    put: (store, k, v) => tx(store, 'readwrite', s => { s.put(v, k); }),
    del: (store, k) => tx(store, 'readwrite', s => { s.delete(k); }),
    keys: (store) => tx(store, 'readonly', s => s.getAllKeys()),
    clear: (store) => tx(store, 'readwrite', s => { s.clear(); })
  };
})();

/* ═══ Estado ═══ */
const COLS = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda'];
const baseState = () => ({ _app: APP.id, _v: 1, creado: ahora(), modificado: '', titulares: [], auth: { items: [], borrados: [], recuperacion: null }, ...Object.fromEntries(COLS.map(k => [k, []])), ui: {} });
let S = baseState();
const Store = {
  normalizar(d) {
    const b = baseState(), o = { ...b, ...(d || {}) };
    COLS.forEach(k => { if (!Array.isArray(o[k])) o[k] = []; });
    if (!Array.isArray(o.titulares)) o.titulares = [];
    if (!o.auth || !Array.isArray(o.auth.items)) o.auth = b.auth;
    if (!Array.isArray(o.auth.borrados)) o.auth.borrados = [];
    if (!o.ui || typeof o.ui !== 'object') o.ui = {};
    o.titulares.forEach(t => {
      t.actividades = t.actividades || { economica: false, arrendamiento: false };
      t.fact = { serie: 'F/{AAAA}/', serieRect: 'R/{AAAA}/', digits: 3, nextNum: 1, ivaDef: 21, irpfDef: 15, pieLegal: '', metodoPago: 'Transferencia bancaria', diaVenc: 0, ...(t.fact || {}) };
      ['presentaciones', 'cierres', 'pagos130', 'bonifAutonomo', 'cumplimientoBoja'].forEach(k => { if (!t[k] || typeof t[k] !== 'object') t[k] = {}; });
      ['modelos', 'iaes', 'docCategorias', 'organismos', 'modelosManual'].forEach(k => { if (!Array.isArray(t[k])) t[k] = []; });
      t.liqAjustes = t.liqAjustes || { pctDificil: 5, rendNetoAnterior: null };
    });
    try { vincularDocsModelos(o); } catch (e) { console.warn('Vinculación de documentos', e); }
    delete o._adjuntos; o.titulares.forEach(t => { if (t.carpeta === undefined) delete t.carpeta; });
    return o;
  },
  async cargar() { try { const d = await IDB.get('kv', 'state'); if (d) S = this.normalizar(d); } catch (e) { console.error(e); toast('No se pudo leer la base de datos del navegador: ' + e.message, 'err'); } return S; },
  _t: null, _pend: false,
  save(inmediato) {
    S.modificado = ahora(); this._pend = true;
    clearTimeout(this._t);
    const fn = async () => { try { await IDB.put('kv', 'state', S); this._pend = false; DISK.programar(); } catch (e) { toast('No se han podido guardar los cambios: ' + e.message + '. Haz una copia de seguridad.', 'err'); } };
    if (inmediato) return fn(); this._t = setTimeout(fn, 250);
  },
  async flush() { if (this._pend) { clearTimeout(this._t); await IDB.put('kv', 'state', S); this._pend = false; } },
  async reemplazar(nuevo) { S = this.normalizar(nuevo); await IDB.put('kv', 'state', S); }
};

/* ═══ Documentos ↔ presentaciones de modelos ═══
   Un justificante se guarda UNA vez, como documento de «Documentación» con el campo «presentacion»
   (p. ej. «303_2026_T2»). «Modelos y presentaciones» lo muestra leyendo esos documentos.          */
function etiqPres(k) { const m = /^(\w+?)_(\d{4})(?:_T(\d)|_M(\d\d))?$/.exec(k || ''); if (!m) return k || ''; return 'Mod. ' + m[1] + ' · ' + (m[3] ? m[3] + 'T ' + m[2] : m[4] ? m[4] + '/' + m[2] : 'Ejercicio ' + m[2]); }
function detectarPres(texto, fecha) {
  const t = String(texto || '');
  let m = /mod(?:elo)?\.?\s*(\d{3})\D{0,12}?([1-4])\s*[-ºª.]?\s*(?:t\b|tr\b|tr\.|trim|t\s|tri)/i.exec(t) || /mod(?:elo)?\.?\s*(\d{3})\D{0,6}?([1-4])\s*T\b/i.exec(t);
  const yF = +String(fecha || '').slice(0, 4), mF = +String(fecha || '').slice(5, 7);
  if (m) { const yy = (/(20\d\d)/.exec(t.replace(/\b\d{2}-\d{2}-20\d\d\b/g, '')) || [])[1]; const y = yy ? +yy : (m[2] === '4' && mF && mF <= 2 ? yF - 1 : yF); return y ? m[1] + '_' + y + '_T' + m[2] : ''; }
  m = /mod(?:elo)?\.?\s*(100|390|347|180|190)\D{0,25}(20\d\d)/i.exec(t); if (m) return m[1] + '_' + m[2];
  m = /mod(?:elo)?\.?\s*(100|390|347|180|190)\b/i.exec(t); if (m && yF) return m[1] + '_' + (mF <= 7 ? yF - 1 : yF);
  return '';
}
function vincularDocsModelos(o) {
  (o.titulares || []).forEach(t => {
    // a) justificantes guardados en la presentación (formato anterior) → documentos
    Object.entries(t.presentaciones || {}).forEach(([k, p]) => {
      (p.docs || []).forEach(ref => {
        if (!ref) return;
        if (!o.documentos.some(d => d.titularId === t.id && d.presentacion === k && d.adjunto && d.adjunto.adj === ref.adj && d.adjunto.nombre === ref.nombre))
          o.documentos.push({ id: 'dc_pres_' + k + '_' + String(ref.adj || ref.nombre).slice(-12), titularId: t.id, fecha: ref.fecha || p.fecha || '', categoria: 'AEAT', titulo: etiqPres(k) + ' · justificante', notas: '', entidadTipo: 'organismo', entidadId: 'AEAT — Agencia Estatal de Administración Tributaria', entidadNombre: 'AEAT — Agencia Estatal de Administración Tributaria', presentacion: k, adjunto: ref });
      });
      p.docs = [];
    });
    // b) documentos ya existentes que son modelos presentados (una sola vez por titular)
    if (!t._vincDocs) {
      o.documentos.filter(d => d.titularId === t.id && !d.presentacion).forEach(d => { const k = detectarPres(d.titulo + ' ' + ((d.adjunto && d.adjunto.nombre) || ''), d.fecha); if (k) d.presentacion = k; });
      t._vincDocs = true;
    }
    if (o.documentos.some(d => d.titularId === t.id && d.presentacion) && !(t.docCategorias || []).includes('AEAT')) (t.docCategorias = t.docCategorias || []).push('AEAT');
  });
}

/* ═══ Adjuntos (almacén aparte del estado) ═══ */
const ADJ = {
  async poner(bytes, nombre, tipo) {
    const h = await sha256(bytes), id = 'adj_' + h.slice(0, 20);
    const prev = await IDB.get('adj', id);
    if (!prev) await IDB.put('adj', id, { id, nombre, tipo: tipo || mimeDe(nombre), size: bytes.length, hash: h, blob: new Blob([bytes], { type: tipo || mimeDe(nombre) }), at: ahora() });
    DISK.programar();
    return { adj: id, nombre, tipo: tipo || mimeDe(nombre), size: bytes.length };
  },
  async desdeArchivo(file) { const b = new Uint8Array(await file.arrayBuffer()); return this.poner(b, file.name, file.type || mimeDe(file.name)); },
  get: id => IDB.get('adj', id),
  async abrir(ref) {
    if (!ref || !ref.adj) { toast(ref && ref.perdido ? 'Este adjunto no llegó en la migración (' + ref.perdido + ').' : 'Adjunto no disponible.', 'warn'); return; }
    const a = await this.get(ref.adj); if (!a) { toast('El adjunto no está en este equipo. Restaura una copia o sincroniza la carpeta.', 'warn'); return; }
    const url = URL.createObjectURL(a.blob);
    if (/pdf|image|text\/html/.test(a.tipo)) UI.visor(ref.nombre || a.nombre, null, url);
    else descargar(a.blob, ref.nombre || a.nombre);
  },
  async descargar(ref) { const a = ref && ref.adj && await this.get(ref.adj); if (a) descargar(a.blob, ref.nombre || a.nombre); },
  // Ids de adjuntos referenciados en el estado
  usados() {
    const set = new Set();
    const w = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(w); if (typeof o.adj === 'string' && o.adj.startsWith('adj_')) set.add(o.adj); Object.values(o).forEach(w); };
    w(S); return set;
  }
};

/* ═══ Acceso (usuario + contraseña, PBKDF2-SHA256 · 600.000 iteraciones; compatible con Arrendamientos V38+ y AppLucia) ═══ */
const AUTH = (() => {
  const ITER = 600000, MIN_PASS = 8, LIBRES = 5, K_INT = 'afg_intentos', K_SES = 'afg_sesion';
  const ALF_REC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const CONOCIDAS = ['12345678', '123456789', '1234567890', 'password', 'contraseña', 'contrasena', '00000000', '11111111', 'qwertyui', 'qwerty123', 'abcd1234', 'admin123', 'administrador'];
  let actual = null;
  const lista = () => S.auth.items;
  const hay = () => lista().some(u => u && u.passHash);
  async function hash(pass, saltHex, iter) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Este navegador no ofrece el cifrado necesario. Abre la aplicación como archivo local (file://) con Chrome o Edge.');
    const it = iter || ITER, salt = saltHex ? new Uint8Array(saltHex.match(/../g).map(h => parseInt(h, 16))) : crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pass)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, key, 256);
    return { salt: hex(salt), hash: hex(new Uint8Array(bits)), iter: it };
  }
  const verificar = async (u, pass) => { if (!u || !u.passHash || !u.salt) return false; try { return (await hash(pass || '', u.salt, u.iter || ITER)).hash === u.passHash; } catch (e) { return false; } };
  const normRec = t => String(t || '').toUpperCase().replace(/[\s\-_.]/g, '');
  const leerInt = () => { try { return JSON.parse(localStorage.getItem(K_INT)) || {}; } catch (e) { return {}; } };
  const espera = k => { const o = leerInt()[k]; return o && o.hasta ? Math.max(0, Math.ceil((o.hasta - Date.now()) / 1000)) : 0; };
  const fallo = k => { const all = leerInt(), o = all[k] || { n: 0 }; o.n++; if (o.n >= LIBRES) o.hasta = Date.now() + Math.min(900, 30 * Math.pow(2, o.n - LIBRES)) * 1000; all[k] = o; localStorage.setItem(K_INT, JSON.stringify(all)); };
  const exito = k => { const all = leerInt(); delete all[k]; localStorage.setItem(K_INT, JSON.stringify(all)); };
  const txtEsp = s => s >= 60 ? Math.ceil(s / 60) + ' min' : s + ' s';
  const debil = (p, u) => { p = String(p || ''); if (p.length < MIN_PASS) return 'Mínimo ' + MIN_PASS + ' caracteres.'; if (CONOCIDAS.includes(p.toLowerCase())) return 'Contraseña demasiado común.'; if (u && p.toLowerCase().includes(String(u).toLowerCase())) return 'No debe contener el nombre de usuario.'; if (/^(.)\1+$/.test(p)) return 'No repitas el mismo carácter.'; return ''; };
  async function entrar(login, pass) {
    const k = String(login || '').trim().toLowerCase(), w = espera(k);
    if (w) return 'Demasiados intentos. Espera ' + txtEsp(w) + '.';
    const u = lista().find(x => String(x.usuario).toLowerCase() === k && !x.baja);
    if (!u || !(await verificar(u, pass))) { fallo(k); const w2 = espera(k); return 'Usuario o contraseña incorrectos.' + (w2 ? ' Espera ' + txtEsp(w2) + '.' : ''); }
    exito(k); actual = u; sessionStorage.setItem(K_SES, u.id); u.ultimoAcceso = ahora(); Store.save(); return u;
  }
  async function fijarPass(u, pass) { const h = await hash(pass); u.salt = h.salt; u.passHash = h.hash; u.iter = h.iter; u.cambiarPass = false; u.updatedAt = ahora(); }
  function generarRec() { const out = [], rnd = new Uint8Array(64); let i = rnd.length; while (out.length < 24) { if (i >= rnd.length) { crypto.getRandomValues(rnd); i = 0; } const b = rnd[i++]; if (b < 248) out.push(ALF_REC[b % 31]); } return out.join('').replace(/(.{4})(?!$)/g, '$1-'); }
  async function fijarRec(texto) { const h = await hash(normRec(texto)); S.auth.recuperacion = { salt: h.salt, hash: h.hash, iter: h.iter, creadaAt: ahora(), creadaPor: actual ? actual.nombre : '' }; Store.save(); }
  async function comprobarRec(texto) { const k = '#rec', w = espera(k); if (w) return 'Demasiados intentos: espera ' + txtEsp(w) + '.'; const r = S.auth.recuperacion; if (!r) return 'No hay clave de recuperación configurada.'; const ok = await verificar({ salt: r.salt, passHash: r.hash, iter: r.iter }, normRec(texto)); if (!ok) { fallo(k); return 'La clave de recuperación no es correcta.'; } exito(k); return true; }
  const reanudar = () => { const id = sessionStorage.getItem(K_SES); actual = id ? lista().find(u => u.id === id && !u.baja) || null : null; return actual; };
  const salir = () => { actual = null; sessionStorage.removeItem(K_SES); };
  const puede = tid => !actual || actual.rol === 'admin' || actual.titulares === '*' || (Array.isArray(actual.titulares) && actual.titulares.includes(tid));
  return { hay, entrar, fijarPass, debil, generarRec, fijarRec, comprobarRec, reanudar, salir, puede, hash, verificar, normRec, get actual() { return actual; }, esAdmin: () => !actual || actual.rol === 'admin', MIN_PASS };
})();

/* ═══ Carpeta de trabajo (File System Access API) y copias ═══
   Estructura en la carpeta conectada (p. ej. C:\appFactyGestión):
     datos\appFactyGestion_estado.json      → estado completo (sin binarios), se actualiza solo
     datos\adjuntos\<id>                   → cada adjunto una sola vez (son inmutables)
     backups\appFactyGestion_backup_*.zip  → copias completas (manual / diaria / al cerrar)
     facturas\<titular>\<año>\Factura_*.html → copia de cada factura emitida                       */
const DISK = (() => {
  let dir = null, estado = 'sin', t = null, ultimo = '';
  const soporta = () => 'showDirectoryPicker' in window;
  async function sub(ruta, crear) { let d = dir; for (const p of ruta) d = await d.getDirectoryHandle(p, { create: !!crear }); return d; }
  async function escribir(ruta, nombre, datos) { const d = await sub(ruta, true); const fh = await d.getFileHandle(nombre, { create: true }); const w = await fh.createWritable(); await w.write(datos); await w.close(); }
  async function leer(ruta, nombre) { try { const d = await sub(ruta, false); const fh = await d.getFileHandle(nombre); return await fh.getFile(); } catch (e) { return null; } }
  async function existe(ruta, nombre) { return !!(await leer(ruta, nombre)); }
  async function permiso(pedir) { if (!dir) return false; const o = { mode: 'readwrite' }; if ((await dir.queryPermission(o)) === 'granted') return true; if (pedir && (await dir.requestPermission(o)) === 'granted') return true; return false; }
  async function iniciar() { if (!soporta()) { estado = 'nosoporta'; return chip(); } try { dir = await IDB.get('kv', 'dirHandle') || null; } catch (e) { dir = null; }
    if (ESCRITORIO) { const r = (dir && dir._ruta) || window.appFactyBridge.appFolder; dir = r ? new EscDirHandle(r) : null; } estado = dir ? ((await permiso(false)) ? 'ok' : 'permiso') : 'sin'; chip(); return estado; }
  async function conectar() {
    if (!soporta()) { toast('Este navegador no permite conectar carpetas. Usa Chrome o Edge.', 'warn'); return false; }
    try { dir = await window.showDirectoryPicker({ id: 'appFactyGestion', mode: 'readwrite', startIn: 'documents' }); } catch (e) { return false; }
    await IDB.put('kv', 'dirHandle', ESCRITORIO ? { _ruta: dir._ruta } : dir); estado = 'ok'; chip(); toast('Carpeta «' + dir.name + '» conectada.'); return true;
  }
  async function reconectar() { if (await permiso(true)) { estado = 'ok'; chip(); await volcar(); return true; } return false; }
  async function desconectar() { dir = null; estado = 'sin'; await IDB.del('kv', 'dirHandle'); chip(); }
  function chip() {
    const el = $('#chipDisk'); if (!el) return;
    const m = { ok: ['ok', '📁 ' + (dir ? dir.name : '') + ' · sincronizado' + (ultimo ? ' ' + ultimo : '')], permiso: ['warn', '📁 Pulsa para reconectar la carpeta'], sin: ['bad', '📁 Sin carpeta conectada'], nosoporta: ['bad', '📁 Navegador sin carpetas'], err: ['bad', '📁 Error al escribir en la carpeta'] }[estado] || ['', ''];
    el.className = 'chip ' + m[0]; el.innerHTML = '<span class="dot"></span>' + esc(m[1]);
  }
  function programar() { if (estado !== 'ok') return; clearTimeout(t); t = setTimeout(volcar, 1500); }
  async function volcar() {
    if (!dir || !(await permiso(false))) { if (dir) { estado = 'permiso'; chip(); } return false; }
    try {
      await Store.flush();
      const nuevas = S.titulares.some(t => !t.carpeta);
      const { config, porTitular } = MIGR.dividir(S, await adjMeta());
      for (const p of porTitular) {
        await escribir(['datos', p.carpeta], 'titular.json', JSON.stringify(p.datos));
        for (const id of p.ids) { if (!(await existe(['datos', p.carpeta, 'adjuntos'], id))) { const a = await ADJ.get(id); if (a) await escribir(['datos', p.carpeta, 'adjuntos'], id, a.blob); } }
      }
      await escribir(['datos'], 'config.json', JSON.stringify(config));
      if (nuevas) { S.modificado = S.modificado || ahora(); await IDB.put('kv', 'state', S); }   // guarda la carpeta asignada a cada titular (sin volver a programar el volcado)
      ultimo = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); estado = 'ok'; chip(); return true;
    } catch (e) { console.error(e); estado = 'err'; chip(); return false; }
  }
  async function adjMeta() { const out = []; for (const id of await IDB.keys('adj')) { const a = await ADJ.get(id); if (a) out.push({ id, nombre: a.nombre, tipo: a.tipo, size: a.size, hash: a.hash }); } return out; }
  // Lee el estado de la carpeta: config.json + un titular.json por titular (o el formato V1 de un solo archivo)
  async function leerEstado() {
    const fc = await leer(['datos'], 'config.json');
    if (fc) {
      try {
        const cfg = JSON.parse(await fc.text()), lista = [];
        for (const t of cfg.titulares || []) { const f = await leer(['datos', t.carpeta], 'titular.json'); if (f) lista.push({ carpeta: t.carpeta, datos: JSON.parse(await f.text()) }); else toast('Falta datos\\' + t.carpeta + '\\titular.json en la carpeta.', 'err'); }
        return MIGR.unir(cfg, lista);
      } catch (e) { console.error(e); return null; }
    }
    const f = await leer(['datos'], 'appFactyGestion_estado.json'); if (!f) return null; try { return JSON.parse(await f.text()); } catch (e) { return null; }
  }
  async function traerAdjuntos(meta) { let n = 0; for (const m of meta || []) { if (await IDB.get('adj', m.id)) continue; const f = await leer(m.ruta || ['datos', 'adjuntos'], m.id); if (f) { await IDB.put('adj', m.id, { ...m, blob: new Blob([await f.arrayBuffer()], { type: m.tipo }), at: ahora() }); n++; } } return n; }
  async function guardarFactura(tit, f, html) {
    if (estado !== 'ok') return false;
    try { await escribir(['facturas', slug(tit.alias || tit.nombre), String(f.fecha).slice(0, 4)], 'Factura_' + slug(f.numero.replace(/\//g, '-')) + '.html', html); return true; } catch (e) { return false; }
  }
  async function guardarBackup(blob, nombre) { if (estado !== 'ok') return false; try { await escribir(['backups'], nombre, blob); return true; } catch (e) { return false; } }
  async function listarBackups() { try { const d = await sub(['backups'], false); const out = []; for await (const [n, h] of d.entries()) if (h.kind === 'file' && /\.zip$/i.test(n)) { const f = await h.getFile(); out.push({ n, f }); } return out.sort((a, b) => b.f.lastModified - a.f.lastModified); } catch (e) { return []; } }
  return { iniciar, conectar, reconectar, desconectar, programar, volcar, leerEstado, traerAdjuntos, guardarFactura, guardarBackup, listarBackups, leer, escribir, permiso, soporta, get estado() { return estado; }, get nombre() { return dir ? dir.name : ''; } };
})();

/* ═══ Copias de seguridad ZIP e importación (propias y de las aplicaciones anteriores) ═══ */
const BACKUP = {
  nombre: () => { const d = new Date(); return 'appFactyGestion_backup_' + d.getFullYear() + '_' + pad2(d.getMonth() + 1) + '_' + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.zip'; },
  async crear(conPrograma = true) {
    await Store.flush();
    const zip = new JSZip(), meta = [];
    for (const id of await IDB.keys('adj')) { const a = await ADJ.get(id); if (!a) continue; zip.file('adjuntos/' + id + '/' + slug(a.nombre), a.blob, { compression: 'STORE' }); meta.push({ id, nombre: a.nombre, tipo: a.tipo, size: a.size, hash: a.hash, archivo: 'adjuntos/' + id + '/' + slug(a.nombre) }); }
    zip.file('datos/appFactyGestion.json', JSON.stringify({ ...S, exportedAt: ahora(), _adjuntos: meta }, null, 1));
    if (conPrograma) zip.file('programa/' + APP.archivo, PROGRAMA_HTML);
    zip.file('LEEME.txt', 'Copia de seguridad de ' + APP.nombre + ' ' + APP.version + '\r\nCreada: ' + new Date().toLocaleString('es-ES') + '\r\n\r\n- datos/appFactyGestion.json  -> todos los datos (titulares, facturas, gastos, usuarios…)\r\n- adjuntos/<id>/<nombre>      -> PDF e imágenes adjuntos\r\n- programa/                   -> copia del programa con el que se hizo la copia\r\n\r\nSe restaura desde «Copias y carpeta → Restaurar copia» de la propia aplicación.');
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  },
  async exportar() { const b = await this.crear(true), n = this.nombre(); const enCarpeta = await DISK.guardarBackup(b, n); if (!enCarpeta) descargar(b, n); S.ui.ultimoBackup = ahora(); Store.save(); toast('Copia creada' + (enCarpeta ? ' en la carpeta «backups»' : ' (descargada)') + ': ' + n); return n; },
  async diaria() { if (DISK.estado !== 'ok' || S.ui.autoBackup === false) return; const d = S.ui.ultimoBackup ? S.ui.ultimoBackup.slice(0, 10) : ''; if (d === hoy() || !S.titulares.length) return; const b = await this.crear(false); if (await DISK.guardarBackup(b, this.nombre())) { S.ui.ultimoBackup = ahora(); Store.save(); toast('Copia diaria guardada en la carpeta «backups».'); } },
  /* Lee un archivo (.zip o .json) y devuelve {tipo, datos, files} */
  async leerArchivo(file) {
    const files = {}; let json = null, tipo = '', nombreJson = '';
    if (/\.zip$/i.test(file.name) || file.type.includes('zip')) {
      const zip = await JSZip.loadAsync(file);
      const ents = Object.values(zip.files).filter(e => !e.dir);
      const cand = ents.filter(e => /^datos\/.*\.json$/i.test(e.name)).concat(ents.filter(e => /\.json$/i.test(e.name) && !/^datos\//.test(e.name)));
      for (const e of cand) { try { const j = JSON.parse(await e.async('string')); const t = MIGR.detectar(j); if (t) { json = j; tipo = t; nombreJson = e.name; break; } } catch (_) { } }
      for (const e of ents) if (!/\.json$/i.test(e.name) && !/^programa\//.test(e.name) && !/\.html?$/i.test(e.name)) files[e.name] = new Uint8Array(await e.async('uint8array'));
    } else { json = JSON.parse(await file.text()); tipo = MIGR.detectar(json); nombreJson = file.name; }
    if (!tipo) throw new Error('El archivo no es una copia reconocible (appFactyGestión, AppLucia o Facturación/Arrendamientos).');
    return { tipo, json, files, nombreJson };
  },
  /* Restaura una copia propia (sustituye todo) */
  async restaurarPropia(json, files) {
    const meta = json._adjuntos || []; let n = 0;
    for (const m of meta) { const b = files[m.archivo] || Object.entries(files).find(([k]) => k.startsWith('adjuntos/' + m.id + '/'))?.[1]; if (b) { await IDB.put('adj', m.id, { id: m.id, nombre: m.nombre, tipo: m.tipo, size: m.size, hash: m.hash, blob: new Blob([b], { type: m.tipo }), at: ahora() }); n++; } }
    await Store.reemplazar(json); return n;
  },
  /* Incorpora datos de AppLucia o de Arrendamientos como titular (sin tocar el resto) */
  async incorporarLegado(tipo, json, files) {
    const store = MIGR.almacenAdjuntos(MIGR_ENV);
    const res = tipo === 'applucia' ? await MIGR.desdeAppLucia(json, files, MIGR_ENV, { store, smiVigente: FISCAL.CFG_FISCAL.reta.smiAnual }) : await MIGR.desdeArrendamientos(json, files, MIGR_ENV, { store });
    for (const a of store.lista) await IDB.put('adj', a.id, { id: a.id, nombre: a.nombre, tipo: a.tipo, size: a.size, hash: a.hash, blob: new Blob([a.bytes], { type: a.tipo }), at: ahora() });
    const existia = S.titulares.some(t => t.id === res.titular.id);
    MIGR.incorporar(S, res); Store.save(true);
    return { log: res.log, existia, titular: res.titular, adjuntos: store.lista.length };
  }
};
