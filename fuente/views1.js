/* ═══════════════════════════════════════════════════════════════════════════════════════
   VISTAS (1/3) · navegación, titular activo, resumen, facturas, gastos, maestros
   ═══════════════════════════════════════════════════════════════════════════════════════ */
const F = FISCAL, CFG = FISCAL.CFG_FISCAL;
let VISTA = 'resumen';
const V = {};
const tits = () => S.titulares.filter(t => AUTH.puede(t.id));
function T() { let t = tits().find(x => x.id === S.ui.titular); if (!t) { t = tits()[0] || null; if (t) S.ui.titular = t.id; } return t; }
const de = k => { const t = T(); return t ? S[k].filter(x => x.titularId === t.id) : []; };
const porId = (k, id) => S[k].find(x => x.id === id) || null;
const esEco = () => !!(T() && T().actividades.economica), esArr = () => !!(T() && T().actividades.arrendamiento);
const anioSel = (k) => +(S.ui[k] || new Date().getFullYear());
function aniosDe(...ks) { const s = new Set([new Date().getFullYear()]); ks.forEach(k => de(k).forEach(x => { const y = F.anioDe(x.fecha); if (y) s.add(y); })); return [...s].sort((a, b) => b - a); }
const selAnio = (k, ks) => `<select class="inp" onchange="S.ui['${k}']=this.value;Store.save();pintar()">${aniosDe(...ks).map(y => `<option${y === anioSel(k) ? ' selected' : ''}>${y}</option>`).join('')}</select>`;

/* ── Cierre de trimestres: un periodo cerrado no admite cambios ── */
function cerrado(fecha, tit) { tit = tit || T(); const y = F.anioDe(fecha), q = F.trimDe(fecha); if (!y || !q || !tit) return ''; const c = (tit.cierres || {})[y + '_T' + q]; return c ? `El ${q}T ${y} está cerrado${c.fecha ? ' (desde el ' + fdate(c.fecha) + ')' : ''}. Reábrelo en «Liquidaciones» para modificar registros de ese periodo.` : ''; }
function bloqueo(fNueva, fAnterior) { for (const f of [fAnterior, fNueva]) { const m = cerrado(f); if (m) return m; } return ''; }

/* ── Menú ── */
const MENU = [
  { g: 'General', it: [['resumen', '◉', 'Resumen'], ['global', '◎', 'Todos los titulares', () => tits().length > 1], ['vencimientos', '⏰', 'Vencimientos y calendario'], ['agenda', '✓', 'Agenda y tareas']] },
  { g: 'Facturación', it: [['facturas', '◻', 'Facturas emitidas'], ['gastos', '◁', 'Gastos y pagos'], ['clientes', '◈', () => esArr() && !esEco() ? 'Arrendatarios' : 'Clientes'], ['proveedores', '◆', 'Proveedores / acreedores']] },
  { g: 'Inmuebles', c: esArr, it: [['inmuebles', '▣', 'Inmuebles'], ['contratos', '▤', 'Contratos']] },
  { g: 'Fiscal', it: [['liquidaciones', '▦', 'Liquidaciones trimestrales'], ['modelos', '⚖', 'Modelos y presentaciones'], ['renta', '◆', 'Renta anual'], ['libros', '≡', 'Libros registro IVA']] },
  { g: 'Autónomo', c: esEco, it: [['bonif', '★', 'Bonificación RETA'], ['boja', '⚑', 'Subvención Junta (BOJA)']] },
  { g: 'Archivo', it: [['documentos', '◫', 'Documentación']] },
  { g: 'Sistema', it: [['titular', '⚙', 'Datos del titular'], ['titulares', '⊕', 'Titulares', AUTH.esAdmin], ['usuarios', '👤', 'Usuarios y acceso'], ['copias', '💾', 'Copias y carpeta'], ['apariencia', '◑', 'Apariencia'], ['acerca', 'ℹ', 'Novedades y ayuda']] }
];
function contadores() {
  const t = T(); if (!t) return {};
  const cal = F.calendario(S, t, [new Date().getFullYear() - 1, new Date().getFullYear()]);
  const modPend = cal.filter(c => !c.presentado && !c.abierto && c.dias <= 15).length;
  const venc = de('vencimientos').filter(v => !v.cumplido && v.fecha && diasHasta(v.fecha) <= (v.aviso ?? 15)).length;
  const fxVenc = de('facturas').filter(f => !f.cobrada && f.venc && diasHasta(f.venc) < 0).length;
  const ag = de('agenda').filter(a => a.estado !== 'hecha' && a.fecha && a.fecha <= hoy()).length;
  return { modelos: modPend, vencimientos: venc + modPend, facturas: fxVenc, agenda: ag };
}
function pintarNav() {
  const t = T(), c = contadores();
  $('#tsel').innerHTML = tits().length ? tits().map(x => `<option value="${x.id}"${t && x.id === t.id ? ' selected' : ''}>${esc(x.alias || x.nombre)}</option>`).join('') : '<option>— sin titulares —</option>';
  $('#tinfo').innerHTML = t ? `${esc(t.nombre)} · ${esc(t.nif)}<br>${[t.actividades.economica ? 'Actividad económica' : '', t.actividades.arrendamiento ? 'Arrendamiento' : ''].filter(Boolean).join(' + ')}` : '';
  $('#nav').innerHTML = MENU.filter(g => !g.c || g.c()).map(g => `<div class="grp">${g.g}</div>` + g.it.filter(i => !i[3] || i[3]()).map(([id, ic, tx]) => {
    const b = c[id] ? `<span class="bdg">${c[id]}</span>` : '';
    return `<button class="${VISTA === id ? 'on' : ''}" onclick="ir('${id}')"><span class="ic">${ic}</span>${esc(typeof tx === 'function' ? tx() : tx)}${b}</button>`;
  }).join('')).join('');
  const u = AUTH.actual; $('#chipUser').innerHTML = `<span class="dot" style="background:${u ? u.color || 'var(--gold)' : '#777'}"></span>${u ? esc(u.nombre) + ' · ' + (u.rol === 'admin' ? 'administrador' : 'usuario') + ' · 🔒 bloquear' : 'sin usuarios'}`;
}
function ir(v) { VISTA = v; S.ui.vista = v; Store.save(); pintar(); window.scrollTo(0, 0); }
function cambiarTitular(id) { S.ui.titular = id; Store.save(); pintar(); }
function pintar() {
  UI._refs = []; UI._acts = []; UI.cerrarMenu();
  pintarNav();
  const t = T(), m = $('#main');
  if (!t && !['titulares', 'copias', 'apariencia', 'acerca', 'usuarios'].includes(VISTA)) { m.innerHTML = vSinTitular(); return; }
  const fn = V[VISTA] || V.resumen;
  try { m.innerHTML = fn(); if (fn.after) fn.after(); } catch (e) { console.error(e); m.innerHTML = `<div class="aviso e">Error al mostrar esta sección: ${esc(e.message)}</div>`; }
}
const cab = (titulo, sub, acts) => `<div class="top"><div><h1>${titulo}${T() ? `<span class="tbadge" style="background:${T().color}22;color:${T().color}">● ${esc(T().alias)}</span>` : ''}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="acts">${acts || ''}</div></div>`;
const kpi = (l, v, s, cls) => `<div class="kpi ${cls || ''}"><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
function vSinTitular() { return `<div class="top"><div><h1>Bienvenido a ${APP.nombre}</h1><div class="sub">No hay ningún titular al que tengas acceso.</div></div></div><div class="card"><p>Crea un titular o importa los datos de tus aplicaciones anteriores desde <b>Copias y carpeta</b>.</p><div class="toolbar"><button class="btn pri" onclick="ir('copias')">💾 Copias y carpeta</button>${AUTH.esAdmin() ? '<button class="btn" onclick="editarTitular()">⊕ Nuevo titular</button>' : ''}</div></div>`; }

/* ═══ RESUMEN del titular ═══ */
V.resumen = () => {
  const t = T(), y = anioSel('anioRes'), fx = de('facturas').filter(f => F.anioDe(f.fecha) === y), gs = de('gastos').filter(g => F.anioDe(g.fecha) === y);
  const base = r2(fx.reduce((a, f) => a + f.base, 0)), cobrado = r2(fx.filter(f => f.cobrada).reduce((a, f) => a + f.total, 0)), pend = r2(fx.filter(f => !f.cobrada).reduce((a, f) => a + f.total, 0));
  const gIRPF = r2(gs.reduce((a, g) => a + F.gastoIRPF(g), 0)), q = Math.floor(new Date().getMonth() / 3) + 1, yq = new Date().getFullYear();
  const m3 = F.m303(S, t.id, yq, q), m1 = esEco() ? F.m130(S, t, yq, q) : null;
  const meses = MESES.map(m => m.slice(0, 3));
  const ing = meses.map((_, i) => r2(fx.filter(f => +f.fecha.slice(5, 7) === i + 1).reduce((a, f) => a + f.base, 0)));
  const gas = meses.map((_, i) => r2(gs.filter(g => +g.fecha.slice(5, 7) === i + 1).reduce((a, g) => a + F.gastoIRPF(g), 0)));
  const cal = F.calendario(S, t, [yq - 1, yq]).filter(c => !c.presentado && !c.abierto).slice(0, 6);
  const venc = de('vencimientos').filter(v => !v.cumplido && v.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 5);
  const pendCobro = de('facturas').filter(f => !f.cobrada).sort((a, b) => (a.venc || a.fecha).localeCompare(b.venc || b.fecha)).slice(0, 6);
  return cab('Resumen', esc(t.nombre) + ' · ejercicio ' + y, selAnio('anioRes', ['facturas', 'gastos']) + '<button class="btn pri" onclick="editarFactura()">＋ Factura</button><button class="btn" onclick="editarGasto()">＋ Gasto</button>') +
    `<div class="grid g5" style="margin-bottom:16px">${kpi('Facturado (base)', eur(base), fx.length + ' facturas')}${kpi('Cobrado', eur(cobrado), 'total con IVA y retención', 't-ok')}${kpi('Pendiente de cobro', eur(pend), fx.filter(f => !f.cobrada).length + ' facturas', pend ? 't-bad' : 't-ok')}${kpi('Gastos deducibles', eur(gIRPF), gs.length + ' registros', 't-info')}${kpi('Rendimiento', eur(base - gIRPF), 'ingresos − gastos (sin amortización)')}</div>
    <div class="grid g2"><div class="card"><h3>Evolución mensual ${y}</h3>${UI.barras(meses, [{ n: 'Ingresos (base)', c: 'var(--gold)', d: ing }, { n: 'Gastos', c: 'var(--teal)', d: gas }])}</div>
    <div class="card"><h3>Trimestre en curso · ${q}T ${yq}</h3><div class="kv">
      <div>Mod. 303 · IVA devengado</div><div class="num">${eur(m3.dev)}</div><div>Mod. 303 · IVA deducible</div><div class="num">${eur(m3.sop)}</div>
      <div><b>Resultado 303</b></div><div class="num"><b class="${m3.resultado > 0 ? 'bad' : 'ok'}">${eur(m3.resultado)}</b> ${m3.resultado < 0 ? '<span class="bdg info">a compensar</span>' : ''}</div>
      ${m1 ? `<div>Mod. 130 · rendimiento acumulado</div><div class="num">${eur(m1.rendimiento)}</div><div><b>Resultado 130</b></div><div class="num"><b class="${m1.resultado > 0 ? 'bad' : 'ok'}">${eur(m1.resultado)}</b></div>` : ''}
      ${esArr() ? `<div>Retenciones soportadas (115 del arrendatario)</div><div class="num">${eur(de('facturas').filter(f => F.anioDe(f.fecha) === yq && F.trimDe(f.fecha) === q).reduce((a, f) => a + f.retIRPF, 0))}</div>` : ''}
      <div>Plazo de presentación</div><div>${fdate(F.iso(m3.plazo))}</div></div>
      <div class="toolbar" style="margin:12px 0 0"><button class="btn sm" onclick="ir('liquidaciones')">Ver liquidación →</button></div></div></div>
    <div class="grid g3"><div class="card"><h3>Modelos pendientes</h3>${cal.length ? `<div class="list">${cal.map(c => `<div class="li"><div class="ic2">⚖</div><div class="main2"><div class="tt">Mod. ${c.codigo} · ${c.etiqueta}</div><div class="ss">${esc(c.nombre)}</div></div><div class="r"><div class="small">${fdate(F.iso(c.plazo))}</div>${c.dias < 0 ? '<span class="bdg bad">vencido</span>' : c.dias <= 15 ? `<span class="bdg warn">${c.dias} días</span>` : `<span class="bdg">${c.dias} días</span>`}</div></div>`).join('')}</div>` : '<div class="empty">Sin modelos pendientes de periodos cerrados. ✓</div>'}</div>
    <div class="card"><h3>Pendiente de cobro</h3>${pendCobro.length ? `<div class="list">${pendCobro.map(f => `<div class="li"><div class="ic2">◻</div><div class="main2"><div class="tt">${esc(f.numero)} · ${esc(nomCli(f))}</div><div class="ss">${fdate(f.fecha)}${f.venc ? ' · vence ' + fdate(f.venc) : ''}</div></div><div class="r num">${eur(f.total)}<br>${f.venc && diasHasta(f.venc) < 0 ? '<span class="bdg bad">vencida</span>' : ''}</div></div>`).join('')}</div>` : '<div class="empty">Todo cobrado. ✓</div>'}</div>
    <div class="card"><h3>Próximos vencimientos</h3>${venc.length ? `<div class="list">${venc.map(v => `<div class="li"><div class="ic2">⏰</div><div class="main2"><div class="tt">${esc(v.titulo)}</div><div class="ss">${esc(v.categoria || '')}</div></div><div class="r small">${fdate(v.fecha)}<br>${badgeDias(diasHasta(v.fecha))}</div></div>`).join('')}</div>` : '<div class="empty">Sin vencimientos anotados.</div>'}</div></div>`;
};
const badgeDias = d => d == null ? '' : d < 0 ? `<span class="bdg bad">hace ${-d} d</span>` : d === 0 ? '<span class="bdg warn">hoy</span>' : d <= 15 ? `<span class="bdg warn">en ${d} d</span>` : `<span class="bdg">en ${d} d</span>`;
const nomCli = f => (f.snap && f.snap.cliente && f.snap.cliente.nombre) || (porId('clientes', f.clienteId) || {}).nombre || '—';

/* ═══ TODOS LOS TITULARES ═══ */
V.global = () => {
  const yq = new Date().getFullYear(), q = Math.floor(new Date().getMonth() / 3) + 1;
  const filas = tits().map(t => {
    const fx = S.facturas.filter(f => f.titularId === t.id && F.anioDe(f.fecha) === yq);
    const m3 = F.m303(S, t.id, yq, q), m1 = t.actividades.economica ? F.m130(S, t, yq, q) : null;
    const pend = F.calendario(S, t, [yq - 1, yq]).filter(c => !c.presentado && !c.abierto);
    return { t, base: r2(fx.reduce((a, f) => a + f.base, 0)), pendCobro: r2(fx.filter(f => !f.cobrada).reduce((a, f) => a + f.total, 0)), m3, m1, pend };
  });
  const prox = tits().flatMap(t => F.calendario(S, t, [yq - 1, yq, yq + 1]).filter(c => !c.presentado && c.dias >= -60 && c.dias <= 90).map(c => ({ ...c, t }))).sort((a, b) => a.plazo - b.plazo);
  return `<div class="top"><div><h1>Todos los titulares</h1><div class="sub">Visión conjunta · ejercicio ${yq} · ${q}T en curso</div></div></div>
  <div class="card">${UI.tabla([
    { h: 'Titular', v: r => `<b style="color:${r.t.color}">● ${esc(r.t.alias)}</b><div class="xs muted">${esc(r.t.nombre)} · ${esc(r.t.nif)}</div>` },
    { h: 'Facturado ' + yq, r: 1, v: r => eur(r.base) }, { h: 'Pendiente de cobro', r: 1, v: r => eur(r.pendCobro) },
    { h: '303 · ' + q + 'T', r: 1, v: r => eur(r.m3.resultado) }, { h: '130 · ' + q + 'T', r: 1, v: r => r.m1 ? eur(r.m1.resultado) : '<span class="muted">—</span>' },
    { h: 'Modelos sin presentar', v: r => r.pend.length ? `<span class="bdg bad">${r.pend.length}</span> ${r.pend.slice(0, 3).map(c => c.codigo + ' ' + c.etiqueta).join(', ')}` : '<span class="bdg ok">al día</span>' }
  ], filas, { acciones: r => `<button class="btn sm" onclick="cambiarTitular('${r.t.id}');ir('resumen')">Abrir →</button>` })}</div>
  <div class="card"><h3>Calendario fiscal conjunto (−60 / +90 días)</h3>${UI.tabla([
    { h: 'Plazo', v: c => fdate(F.iso(c.plazo)) }, { h: 'Titular', v: c => `<span style="color:${c.t.color}">● ${esc(c.t.alias)}</span>` },
    { h: 'Modelo', v: c => `<b>${c.codigo}</b> · ${esc(c.nombre)}` }, { h: 'Periodo', v: c => c.etiqueta }, { h: 'Estado', v: c => c.dias < 0 ? '<span class="bdg bad">vencido sin marcar</span>' : badgeDias(c.dias) }
  ], prox, { vacio: 'Nada pendiente en este intervalo.' })}</div>`;
};

/* ═══ SERIES DE FACTURACIÓN (plantilla con {AAAA}/{AA}) ═══ */
const SERIE = {
  prefijo(t, fecha, rect) { const y = String(fecha || hoy()).slice(0, 4); return (rect ? t.fact.serieRect : t.fact.serie).replace(/\{AAAA\}/g, y).replace(/\{AA\}/g, y.slice(2)); },
  n(numero, pref) { numero = String(numero || ''); if (!numero.startsWith(pref)) return null; const r = numero.slice(pref.length); return /^\d+$/.test(r) ? parseInt(r, 10) : null; },
  siguiente(t, fecha, rect) {
    const p = this.prefijo(t, fecha, rect), us = S.facturas.filter(f => f.titularId === t.id).map(f => this.n(f.numero, p)).filter(x => x !== null);
    const n = us.length ? Math.max(...us) + 1 : (rect ? 1 : +t.fact.nextNum || 1);
    return p + String(n).padStart(+t.fact.digits || 2, '0');
  },
  norm: n => String(n || '').trim().toUpperCase().replace(/(\d+)$/, m => String(parseInt(m, 10))),
  huecos(t) {
    const g = {}; S.facturas.filter(f => f.titularId === t.id).forEach(f => { const m = /^(.*?)(\d+)$/.exec(f.numero || ''); if (m) (g[m[1]] = g[m[1]] || []).push(+m[2]); });
    const out = []; Object.entries(g).forEach(([p, ns]) => { ns.sort((a, b) => a - b); for (let i = 1; i < ns.length; i++) for (let k = ns[i - 1] + 1; k < ns[i]; k++) out.push(p + k); }); return out;
  }
};

/* ═══ FACTURAS ═══ */
function totalesItems(items) { const o = { base: 0, cuotaIVA: 0, retIRPF: 0, total: 0 }; items.forEach(i => { o.base += +i.base || 0; o.cuotaIVA += +i.cuotaIVA || 0; o.retIRPF += +i.retIRPF || 0; }); Object.keys(o).forEach(k => o[k] = r2(o[k])); o.total = r2(o.base + o.cuotaIVA - o.retIRPF); return o; }
function snapFactura(t, clienteId, localId) {
  const c = porId('clientes', clienteId) || {}, l = porId('locales', localId);
  return { emisor: { nombre: t.nombre, nif: t.nif, dir: t.dir, loc: t.loc, iban: t.iban, tel: t.tel, email: t.email, pieLegal: t.fact.pieLegal || '' },
    cliente: { nombre: c.nombre || '', nif: c.nif || '', dir: c.dir || '', email: c.email || '' }, local: l ? { alias: l.alias, dir: l.dir, ref: l.ref || '' } : null, fecha: ahora() };
}
function condicionesArr(localId, clienteId, fecha) {
  const t = T(), l = porId('locales', localId), c = porId('clientes', clienteId);
  const ct = S.contratos.filter(x => x.localId === localId && (!x.inicio || x.inicio <= fecha) && (!x.fin || x.fin >= fecha)).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''))[0];
  const pick = (...v) => v.find(x => x !== undefined && x !== null && x !== '');
  return { ct, renta: +pick(ct && ct.renta, l && l.renta, 0), iva: +pick(ct && ct.iva, l && l.iva, t.fact.ivaDef, 21), irpf: +pick(ct && ct.irpf, c && c.irpf, l && l.irpf, t.fact.irpfDef, 19) };
}
V.facturas = () => {
  const t = T(), y = anioSel('anioFx'), est = S.ui.fxEstado || 'todas', q = (S.ui.fxBuscar || '').toLowerCase();
  let fx = de('facturas').filter(f => F.anioDe(f.fecha) === y);
  if (est === 'pend') fx = fx.filter(f => !f.cobrada); if (est === 'cob') fx = fx.filter(f => f.cobrada); if (est === 'venc') fx = fx.filter(f => !f.cobrada && f.venc && diasHasta(f.venc) < 0);
  if (q) fx = fx.filter(f => [f.numero, f.concepto, nomCli(f)].join(' ').toLowerCase().includes(q));
  fx.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || String(b.numero).localeCompare(String(a.numero), 'es', { numeric: true }));
  const tt = totalesItems(fx.map(f => ({ base: f.base, cuotaIVA: f.cuotaIVA, retIRPF: f.retIRPF })));
  const huecos = SERIE.huecos(t).filter(h => h.includes(String(y)));
  return cab('Facturas emitidas', 'Serie ' + esc(t.fact.serie) + ' · rectificativas ' + esc(t.fact.serieRect),
    `${esArr() ? '<button class="btn" onclick="loteRentas()">⚡ Emitir rentas del mes</button>' : ''}<button class="btn" onclick="csvFacturas()">⬇ CSV</button><button class="btn pri" onclick="editarFactura()">＋ Nueva factura</button>`) +
    `<div class="grid g5" style="margin-bottom:14px">${kpi('Facturas ' + y, fx.length)}${kpi('Base imponible', eur(tt.base))}${kpi('IVA repercutido', eur(tt.cuotaIVA))}${kpi('Retenciones IRPF', eur(tt.retIRPF), 'a cuenta de la Renta', 't-info')}${kpi('Total', eur(tt.total), eur(fx.filter(f => !f.cobrada).reduce((a, f) => a + f.total, 0)) + ' pendiente', fx.some(f => !f.cobrada) ? 't-bad' : 't-ok')}</div>
    ${huecos.length ? `<div class="aviso w">⚠ Huecos en la numeración: ${huecos.map(esc).join(', ')}. La numeración debe ser correlativa (art. 6.1.a RD 1619/2012).</div>` : ''}
    <div class="card"><div class="toolbar">${selAnio('anioFx', ['facturas'])}<select class="inp" onchange="S.ui.fxEstado=this.value;pintar()">${[['todas', 'Todas'], ['pend', 'Pendientes de cobro'], ['venc', 'Vencidas'], ['cob', 'Cobradas']].map(([v, l]) => `<option value="${v}"${est === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input class="inp search" placeholder="Buscar nº, cliente, concepto…" value="${esc(S.ui.fxBuscar || '')}" onchange="S.ui.fxBuscar=this.value;pintar()"><span class="sp"></span></div>
    ${UI.tabla([
      { h: 'Número', v: f => `<b class="mono">${esc(f.numero)}</b>${f.tipo === 'rectificativa' ? ' <span class="bdg bad">R</span>' : ''}` }, { h: 'Fecha', v: f => fdate(f.fecha) },
      { h: esArr() && !esEco() ? 'Arrendatario' : 'Cliente', v: f => esc(nomCli(f)) }, { h: 'Concepto', v: f => `<span class="small">${esc((f.concepto || (f.items[0] || {}).concepto || '').slice(0, 70))}</span>` },
      { h: 'Base', r: 1, v: f => eur(f.base), tot: () => eur(tt.base) }, { h: 'IVA', r: 1, v: f => eur(f.cuotaIVA), tot: () => eur(tt.cuotaIVA) }, { h: 'Ret.', r: 1, v: f => f.retIRPF ? '−' + eur(f.retIRPF) : '—', tot: () => '−' + eur(tt.retIRPF) },
      { h: 'Total', r: 1, v: f => `<b>${eur(f.total)}</b>`, tot: () => eur(tt.total) },
      { h: 'Cobro', v: f => `<button class="ib" title="Cambiar estado de cobro" onclick="toggleCobro('${f.id}')">${f.cobrada ? `<span class="bdg ok">✓ ${f.fechaCobro ? fdate(f.fechaCobro) : 'cobrada'}</span>` : f.venc && diasHasta(f.venc) < 0 ? '<span class="bdg bad">vencida</span>' : '<span class="bdg warn">pendiente</span>'}</button>` }
    ], fx, { pie: true, vacio: 'No hay facturas en ' + y + '.', acciones: f => `<button class="ib" title="Ver / imprimir" onclick="verFactura('${f.id}')">👁</button><button class="ib" title="Editar" onclick="editarFactura('${f.id}')">✎</button><button class="ib" title="Duplicar" onclick="duplicarFactura('${f.id}')">⧉</button>${f.tipo !== 'rectificativa' ? `<button class="ib" title="Rectificar" onclick="rectificarFactura('${f.id}')">↺</button>` : ''}<button class="ib del" title="Eliminar" onclick="borrarFactura('${f.id}')">🗑</button>` })}</div>`;
};
async function toggleCobro(id) {
  const f = porId('facturas', id); if (!f) return;
  if (!f.cobrada) { const d = await UI.form({ titulo: 'Marcar como cobrada · ' + f.numero, ancho: 'sm', campos: [{ k: 'fechaCobro', l: 'Fecha de cobro', t: 'date', c: 12, req: 1 }, { k: 'metodoPago', l: 'Forma de cobro', c: 12 }], datos: { fechaCobro: hoy(), metodoPago: f.metodoPago } }); if (!d) return; f.cobrada = true; f.fechaCobro = d.fechaCobro; f.metodoPago = d.metodoPago; }
  else { if (!(await UI.confirmar('Cobro', '¿Marcar ' + f.numero + ' como pendiente de cobro?', 'Marcar pendiente', ''))) return; f.cobrada = false; f.fechaCobro = ''; }
  Store.save(); pintar();
}
function opsClientes() { return [['', '— Selecciona —'], ...de('clientes').sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => [c.id, c.nombre + (c.nif ? ' · ' + c.nif : '')])]; }
function opsLocales() { return [['', '— Ninguno —'], ...de('locales').map(l => [l.id, l.alias])]; }
const opsIVA = () => CFG.tiposIVA.map(v => [v, v + ' %']);
const opsIRPF = () => [...new Set([...CFG.retenciones.map(r => r.v), +T().fact.irpfDef || 0])].map(v => [v, v + ' %']);
async function editarFactura(id, plantilla) {
  const t = T(); const prev = id ? porId('facturas', id) : null;
  if (prev && cerrado(prev.fecha)) return UI.aviso('Periodo cerrado', esc(cerrado(prev.fecha)));
  const f = prev ? clone(prev) : { id: '', tipo: 'ordinaria', fecha: hoy(), venc: '', clienteId: '', localId: '', concepto: '', metodoPago: t.fact.metodoPago, notas: '', items: [{ concepto: '', base: 0, iva: t.fact.ivaDef, irpf: t.fact.irpfDef }], ...(plantilla || {}) };
  if (!prev && !f.numero) f.numero = SERIE.siguiente(t, f.fecha, f.tipo === 'rectificativa');
  if (!prev && !f.venc && t.fact.diaVenc) { const d = new Date(f.fecha + 'T12:00:00'); d.setDate(+t.fact.diaVenc); if (isoLocal(d) < f.fecha) d.setMonth(d.getMonth() + 1); f.venc = isoLocal(d); }
  const lineasHtml = () => `<table class="t"><thead><tr><th>Concepto</th><th style="width:120px" class="r">Base (€)</th><th style="width:90px">IVA</th><th style="width:90px">Retención</th><th style="width:110px" class="r">Total</th><th></th></tr></thead><tbody data-lineas></tbody></table><div class="toolbar" style="margin:8px 0 0"><button type="button" class="btn sm" data-add>＋ Añadir línea</button><span class="sp"></span><div class="small" data-tot></div></div>`;
  const campos = [
    { k: 'numero', l: f.tipo === 'rectificativa' ? 'Nº factura rectificativa' : 'Número de factura', c: 4, req: 1, help: 'Se propone el siguiente de la serie.' },
    { k: 'fecha', l: 'Fecha de expedición', t: 'date', c: 4, req: 1 }, { k: 'venc', l: 'Vencimiento', t: 'date', c: 4 },
    { k: 'clienteId', l: esArr() && !esEco() ? 'Arrendatario' : 'Cliente', t: 'sel', op: opsClientes, c: esArr() ? 6 : 12, req: 1 },
    ...(esArr() ? [{ k: 'localId', l: 'Inmueble', t: 'sel', op: opsLocales, c: 6 }] : []),
    { k: 'concepto', l: 'Concepto general (opcional)', c: 12, ph: 'Si se deja vacío se usa el de la primera línea' },
    ...(f.tipo === 'rectificativa' ? [{ k: 'rectificaNum', l: 'Factura que se rectifica', c: 4, req: 1 }, { k: 'motivo', l: 'Motivo de la rectificación (art. 15 RD 1619/2012)', c: 8, req: 1 }] : []),
    { k: '_l', t: 'html', h: lineasHtml }, { k: 'metodoPago', l: 'Forma de pago', c: 6 }, { k: 'cobrada', l: 'Cobrada', t: 'chk', c: 2 }, { k: 'fechaCobro', l: 'Fecha de cobro', t: 'date', c: 4 },
    { k: 'notas', l: 'Notas (aparecen en la factura)', t: 'area', c: 12 }
  ];
  let items = clone(f.items || []);
  const r = await UI.form({
    titulo: prev ? 'Editar factura ' + prev.numero : f.tipo === 'rectificativa' ? 'Nueva factura rectificativa' : 'Nueva factura', campos, datos: f, ancho: 'wide',
    onOpen: ov => {
      const tb = $('[data-lineas]', ov);
      const recalc = () => { items.forEach(i => { i.base = r2(i.base); i.cuotaIVA = r2(i.base * (+i.iva || 0) / 100); i.retIRPF = r2(i.base * (+i.irpf || 0) / 100); i.total = r2(i.base + i.cuotaIVA - i.retIRPF); }); const s = totalesItems(items); $('[data-tot]', ov).innerHTML = `Base <b>${eur(s.base)}</b> · IVA <b>${eur(s.cuotaIVA)}</b> · Retención <b>−${eur(s.retIRPF)}</b> · Total <b class="gold">${eur(s.total)}</b>`; $$('[data-lt]', ov).forEach((el, i) => el.textContent = eur(items[i].total)); };
      const fila = (it, i) => `<tr><td><input class="inp" data-i="${i}" data-c="concepto" value="${esc(it.concepto)}"></td><td><input class="inp num r" type="number" step="0.01" data-i="${i}" data-c="base" value="${it.base}"></td><td><select class="inp" data-i="${i}" data-c="iva">${opsIVA().map(([v, l]) => `<option value="${v}"${+v === +it.iva ? ' selected' : ''}>${l}</option>`).join('')}</select></td><td><select class="inp" data-i="${i}" data-c="irpf">${opsIRPF().map(([v, l]) => `<option value="${v}"${+v === +it.irpf ? ' selected' : ''}>${l}</option>`).join('')}</select></td><td class="r num" data-lt></td><td><button type="button" class="ib del" data-del="${i}">✕</button></td></tr>`;
      const pintarL = () => { tb.innerHTML = items.map(fila).join(''); recalc(); };
      tb.addEventListener('input', e => { const el = e.target; if (el.dataset.i == null) return; const it = items[+el.dataset.i]; it[el.dataset.c] = el.dataset.c === 'concepto' ? el.value : +el.value || 0; recalc(); });
      tb.addEventListener('change', e => { const el = e.target; if (el.tagName === 'SELECT') { items[+el.dataset.i][el.dataset.c] = +el.value; recalc(); } });
      tb.addEventListener('click', e => { const d = e.target.dataset.del; if (d != null) { items.splice(+d, 1); if (!items.length) items.push({ concepto: '', base: 0, iva: t.fact.ivaDef, irpf: t.fact.irpfDef }); pintarL(); } });
      $('[data-add]', ov).onclick = () => { const u = items[items.length - 1] || {}; items.push({ concepto: '', base: 0, iva: u.iva ?? t.fact.ivaDef, irpf: u.irpf ?? t.fact.irpfDef }); pintarL(); };
      // al elegir inmueble se proponen renta, IVA y retención del contrato vigente
      const selL = $('[data-k="localId"]', ov);
      if (selL) selL.onchange = () => { const c = condicionesArr(selL.value, $('[data-k="clienteId"]', ov).value, $('[data-k="fecha"]', ov).value || hoy()); const l = porId('locales', selL.value); if (l && c.ct && !$('[data-k="clienteId"]', ov).value) $('[data-k="clienteId"]', ov).value = c.ct.inquilinoId || l.inquilinoId || ''; if (l && items.length === 1 && !items[0].base) { const d = new Date(($('[data-k="fecha"]', ov).value || hoy()) + 'T12:00:00'); items[0] = { concepto: 'Renta ' + MESES[d.getMonth()] + ' de ' + d.getFullYear() + ' – ' + l.alias, base: c.renta, iva: c.iva, irpf: c.irpf }; pintarL(); } };
      const fe = $('[data-k="fecha"]', ov); if (!prev) fe.addEventListener('change', () => { $('[data-k="numero"]', ov).value = SERIE.siguiente(t, fe.value, f.tipo === 'rectificativa'); });
      pintarL();
    },
    validar: o => {
      if (!items.some(i => i.concepto && i.base)) return 'Añade al menos una línea con concepto e importe.';
      const dup = S.facturas.find(x => x.titularId === t.id && x.id !== f.id && SERIE.norm(x.numero) === SERIE.norm(o.numero)); if (dup) return 'Ya existe la factura ' + dup.numero + '.';
      const b = bloqueo(o.fecha, prev && prev.fecha); if (b) return b;
      const cli = porId('clientes', o.clienteId); if (cli && cli.nif && !validNif(cli.nif)) toast('Aviso: el NIF del destinatario (' + cli.nif + ') no supera la validación.', 'warn');
      if (o.venc && o.venc < o.fecha) return 'El vencimiento no puede ser anterior a la fecha de expedición.';
      return '';
    }
  });
  if (!r) return;
  items = items.filter(i => i.concepto || i.base);
  const tot = totalesItems(items);
  const nuevo = { ...f, ...r, items, ...tot, titularId: t.id, cobrada: !!r.cobrada, fechaCobro: r.cobrada ? (r.fechaCobro || hoy()) : '' };
  delete nuevo._l;
  if (!nuevo.concepto) nuevo.concepto = items[0].concepto;
  // foto fija de emisor y destinatario (se actualiza solo si cambian los datos relevantes de la factura)
  if (!prev || prev.clienteId !== nuevo.clienteId || prev.localId !== nuevo.localId || !prev.snap) nuevo.snap = snapFactura(t, nuevo.clienteId, nuevo.localId);
  if (!prev) { nuevo.id = uid('fa'); nuevo.createdAt = ahora(); S.facturas.push(nuevo); } else Object.assign(prev, nuevo);
  Store.save(); pintar(); toast('Factura ' + nuevo.numero + ' guardada.');
  if (S.ui.autoFacturaDisco !== false) { const ok = await DISK.guardarFactura(t, nuevo, htmlFactura(nuevo)); if (ok) toast('Copia guardada en la carpeta «facturas».'); }
}
function duplicarFactura(id) { const f = porId('facturas', id); if (!f) return; const t = T(); editarFactura(null, { ...clone(f), id: '', numero: SERIE.siguiente(t, hoy(), f.tipo === 'rectificativa'), fecha: hoy(), venc: '', cobrada: false, fechaCobro: '', snap: null, createdAt: '' }); }
function rectificarFactura(id) {
  const f = porId('facturas', id); if (!f) return;
  editarFactura(null, { tipo: 'rectificativa', rectificaId: f.id, rectificaNum: f.numero, motivo: '', clienteId: f.clienteId, localId: f.localId, fecha: hoy(), concepto: 'Rectificación de la factura ' + f.numero,
    items: f.items.map(i => ({ concepto: 'Anulación / corrección: ' + i.concepto, base: -i.base, iva: i.iva, irpf: i.irpf })), metodoPago: f.metodoPago, notas: '' });
}
async function borrarFactura(id) {
  const f = porId('facturas', id); if (!f) return; const b = cerrado(f.fecha); if (b) return UI.aviso('Periodo cerrado', esc(b));
  const m = /^(.*?)(\d+)$/.exec(f.numero || ''); const ult = !m || !S.facturas.some(x => x.titularId === f.titularId && x.id !== f.id && (x.numero || '').startsWith(m[1]) && +(/(\d+)$/.exec(x.numero) || [0, 0])[1] > +m[2]);
  if (!(await UI.confirmar('Eliminar factura', 'Se eliminará la factura ' + f.numero + '.' + (ult ? '' : '\n\n⚠ No es la última de su serie: quedará un hueco en la numeración. Lo correcto suele ser emitir una factura rectificativa.'), 'Eliminar'))) return;
  S.facturas = S.facturas.filter(x => x.id !== id); Store.save(); pintar(); toast('Factura eliminada.');
}
function htmlFactura(f) {
  const sn = f.snap || snapFactura(T(), f.clienteId, f.localId), e = sn.emisor || {}, c = sn.cliente || {}, l = sn.local, t = S.titulares.find(x => x.id === f.titularId) || T();
  const rect = f.tipo === 'rectificativa';
  const ivas = {}; f.items.forEach(i => { const k = +i.iva || 0; ivas[k] = ivas[k] || { base: 0, cuota: 0 }; ivas[k].base += +i.base || 0; ivas[k].cuota += +i.cuotaIVA || 0; });
  const exenta = Object.keys(ivas).some(k => +k === 0);
  return DOC.envolver('Factura ' + f.numero, `<div class="hd"><div><div class="tt ${rect ? 'rect' : ''}">${rect ? 'FACTURA RECTIFICATIVA' : 'FACTURA'}</div><div class="nn">Nº ${esc(f.numero)}</div><div class="sm">Fecha de expedición: ${fdate(f.fecha)}${f.venc ? ' · Vencimiento: ' + fdate(f.venc) : ''}</div></div>${DOC.emisor(e)}</div>
  ${rect ? `<div class="rb"><b>Rectifica a la factura nº ${esc(f.rectificaNum)}</b>${f.motivo ? ' · Motivo: ' + esc(f.motivo) : ''} (art. 15 RD 1619/2012)</div>` : ''}
  <div class="box"><div class="l">Destinatario${l ? ' (arrendatario)' : ''}</div><div class="n">${esc(c.nombre)}</div>${c.nif ? `<div>NIF/CIF: ${esc(c.nif)}</div>` : ''}${c.dir ? `<div>${esc(c.dir)}</div>` : ''}</div>
  ${l ? `<div class="sm" style="margin-bottom:12px"><b>Inmueble arrendado:</b> ${esc(l.alias)}${l.dir ? ' · ' + esc(l.dir) : ''}${l.ref ? ' · Ref. catastral ' + esc(l.ref) : ''}</div>` : ''}
  <table><thead><tr><th style="width:42%">Concepto</th><th class="r">Base imponible</th><th class="r">Cuota IVA</th><th class="r">Retención IRPF</th><th class="r">Total</th></tr></thead><tbody>
  ${f.items.map(i => `<tr><td>${esc(i.concepto)}</td><td class="r">${eur(i.base)}</td><td class="r">${eur(i.cuotaIVA)} <span class="pc">(${num(i.iva, 0)}%)</span></td><td class="r">${i.retIRPF ? '−' + eur(i.retIRPF) + ` <span class="pc">(${num(i.irpf, 0)}%)</span>` : '—'}</td><td class="r"><b>${eur(i.total)}</b></td></tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="4" class="r">Base imponible total</td><td class="r">${eur(f.base)}</td></tr>${Object.entries(ivas).map(([k, v]) => `<tr><td colspan="4" class="r">Cuota IVA (${num(k, 0)} % sobre ${eur(v.base)})</td><td class="r">${eur(v.cuota)}</td></tr>`).join('')}
  ${f.retIRPF ? `<tr><td colspan="4" class="r">Retención IRPF</td><td class="r">−${eur(f.retIRPF)}</td></tr>` : ''}<tr class="tot"><td colspan="4" class="r"><b>TOTAL A PAGAR</b></td><td class="r"><b>${eur(f.total)}</b></td></tr></tfoot></table>
  <div class="ft"><div><b>Forma de pago:</b> ${esc(f.metodoPago || 'Transferencia bancaria')}${e.iban ? ' · IBAN ' + esc(e.iban) : ''}</div>${exenta ? '<div>Operación exenta o no sujeta a IVA: indique la causa legal en las notas (art. 6.1.j RD 1619/2012).</div>' : ''}${f.notas ? `<div style="white-space:pre-wrap">${esc(f.notas)}</div>` : ''}${e.pieLegal ? `<div>${esc(e.pieLegal)}</div>` : ''}${t && t.cabecera ? `<div>${esc(t.cabecera)}</div>` : ''}</div>`);
}
function verFactura(id) { const f = porId('facturas', id); if (!f) return; const html = htmlFactura(f); UI.visor('Factura ' + f.numero, html, null, [{ t: '📁 Guardar en carpeta', fn: async () => { toast((await DISK.guardarFactura(T(), f, html)) ? 'Guardada en la carpeta «facturas».' : 'Conecta antes la carpeta de trabajo.', 'warn'); return false; } }]); }
function csvFacturas() { const y = anioSel('anioFx'), fx = de('facturas').filter(f => F.anioDe(f.fecha) === y).sort((a, b) => a.fecha.localeCompare(b.fecha)); csv('facturas_' + slug(T().alias) + '_' + y + '.csv', ['Número', 'Tipo', 'Fecha', 'Vencimiento', 'Cliente', 'NIF', 'Concepto', 'Base', 'IVA', 'Retención', 'Total', 'Cobrada', 'Fecha cobro'], fx.map(f => [f.numero, f.tipo, fdate(f.fecha), fdate(f.venc), nomCli(f), (f.snap && f.snap.cliente.nif) || '', f.concepto, csvNum(f.base), csvNum(f.cuotaIVA), csvNum(f.retIRPF), csvNum(f.total), f.cobrada ? 'Sí' : 'No', fdate(f.fechaCobro)])); }

/* ── Emitir las rentas del mes en un clic (arrendamiento) ── */
async function loteRentas() {
  const t = T(), mesRef = S.ui.loteMes || hoy().slice(0, 7);
  const m = await UI.form({ titulo: 'Emitir rentas del mes', ancho: 'sm', campos: [{ k: 'mes', l: 'Mes de la renta (AAAA-MM)', c: 12, req: 1, help: 'Se propone una factura por cada inmueble con contrato vigente que aún no tenga la de ese mes.' }, { k: 'fecha', l: 'Fecha de expedición', t: 'date', c: 12, req: 1 }], datos: { mes: mesRef, fecha: hoy() } });
  if (!m || !/^\d{4}-\d{2}$/.test(m.mes)) return;
  const [y, mm] = m.mes.split('-').map(Number), ini = m.mes + '-01', fin = isoLocal(new Date(y, mm, 0));
  const props = [];
  de('locales').forEach(l => {
    const c = condicionesArr(l.id, l.inquilinoId, fin); if (!c.ct && !l.inquilinoId) return; if (c.ct && c.ct.inicio && c.ct.inicio > fin) return;
    const ya = de('facturas').find(f => f.localId === l.id && f.tipo !== 'rectificativa' && (f.concepto || '').toLowerCase().includes(MESES[mm - 1] + ' de ' + y));
    const cli = (c.ct && c.ct.inquilinoId) || l.inquilinoId;
    props.push({ l, c, cli, ya, concepto: 'Renta ' + MESES[mm - 1] + ' de ' + y + ' – ' + l.alias });
  });
  if (!props.length) return UI.aviso('Sin inmuebles', 'No hay inmuebles con contrato o arrendatario para ese mes.');
  const html = `<p class="small muted">Fecha de expedición ${fdate(m.fecha)}. Se usa la renta, el IVA y la retención del contrato vigente.</p>` + UI.tabla([{ h: '', v: (p, i) => p.ya ? '' : `<input type="checkbox" data-lote="${i}" checked>` }, { h: 'Inmueble', v: p => esc(p.l.alias) }, { h: 'Arrendatario', v: p => esc((porId('clientes', p.cli) || {}).nombre || '—') }, { h: 'Base', r: 1, v: p => eur(p.c.renta) }, { h: 'IVA / Ret.', v: p => p.c.iva + ' % / ' + p.c.irpf + ' %' }, { h: 'Estado', v: p => p.ya ? `<span class="bdg ok">ya emitida: ${esc(p.ya.numero)}</span>` : '<span class="bdg warn">pendiente</span>' }], props);
  const ok = await UI.modal({ titulo: 'Rentas de ' + MESES[mm - 1] + ' de ' + y, ancho: 'wide', cuerpo: html, botones: [{ t: 'Cancelar', v: null }, { t: 'Emitir seleccionadas', cls: 'pri', fn: ov => $$('[data-lote]:checked', ov).map(x => +x.dataset.lote) }] });
  if (!ok || !ok.length) return;
  const b = bloqueo(m.fecha); if (b) return UI.aviso('Periodo cerrado', esc(b));
  S.ui.loteMes = m.mes; let n = 0;
  for (const i of ok) {
    const p = props[i], numero = SERIE.siguiente(t, m.fecha, false);
    const it = { concepto: p.concepto, base: r2(p.c.renta), iva: p.c.iva, irpf: p.c.irpf }; it.cuotaIVA = r2(it.base * it.iva / 100); it.retIRPF = r2(it.base * it.irpf / 100); it.total = r2(it.base + it.cuotaIVA - it.retIRPF);
    let venc = ''; if (t.fact.diaVenc) { const d = new Date(m.fecha + 'T12:00:00'); d.setDate(+t.fact.diaVenc); if (isoLocal(d) < m.fecha) d.setMonth(d.getMonth() + 1); venc = isoLocal(d); }
    const f = { id: uid('fa'), titularId: t.id, numero, tipo: 'ordinaria', fecha: m.fecha, venc, clienteId: p.cli, localId: p.l.id, concepto: p.concepto, items: [it], ...totalesItems([it]), cobrada: false, fechaCobro: '', metodoPago: t.fact.metodoPago, notas: '', snap: snapFactura(t, p.cli, p.l.id), createdAt: ahora() };
    S.facturas.push(f); n++; DISK.guardarFactura(t, f, htmlFactura(f));
  }
  Store.save(); pintar(); toast(n + ' factura(s) emitida(s).');
}

/* ═══ GASTOS ═══ */
const catsGasto = () => esArr() && !esEco() ? CFG.catGastoArr : CFG.catGastoAct;
V.gastos = () => {
  const y = anioSel('anioGa'), est = S.ui.gaEstado || 'todos', q = (S.ui.gaBuscar || '').toLowerCase(), trim = +(S.ui.gaTrim || 0);
  let gs = de('gastos').filter(g => F.anioDe(g.fecha) === y && (!trim || F.trimDe(g.fecha) === trim));
  if (est !== 'todos') gs = gs.filter(g => g.estado === est);
  if (q) gs = gs.filter(g => [g.prov, g.concepto, g.ref].join(' ').toLowerCase().includes(q));
  gs.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const sum = k => r2(gs.reduce((a, g) => a + (+g[k] || 0), 0)), ded = r2(gs.filter(F.ivaDeducible).reduce((a, g) => a + F.cuotaGasto(g), 0)), irpf = r2(gs.reduce((a, g) => a + F.gastoIRPF(g), 0));
  const C = catsGasto();
  return cab('Gastos y pagos', 'Facturas recibidas, cuotas y pagos', `<button class="btn" onclick="csvGastos()">⬇ CSV</button><button class="btn pri" onclick="editarGasto()">＋ Nuevo gasto</button>`) +
    `<div class="grid g4" style="margin-bottom:14px">${kpi('Registros', gs.length, trim ? trim + 'T ' + y : 'ejercicio ' + y)}${kpi('Base', eur(sum('base')))}${kpi('IVA deducible', eur(ded), '303', 't-info')}${kpi('Gasto deducible IRPF', eur(irpf), gs.filter(g => g.estado === 'pendiente').length + ' pendientes de pago', 't-ok')}</div>
    <div class="card"><div class="toolbar">${selAnio('anioGa', ['gastos'])}<select class="inp" onchange="S.ui.gaTrim=this.value;pintar()">${[[0, 'Todo el año'], [1, '1T'], [2, '2T'], [3, '3T'], [4, '4T']].map(([v, l]) => `<option value="${v}"${trim === v ? ' selected' : ''}>${l}</option>`).join('')}</select><select class="inp" onchange="S.ui.gaEstado=this.value;pintar()">${[['todos', 'Todos'], ['pendiente', 'Pendientes de pago'], ['pagado', 'Pagados']].map(([v, l]) => `<option value="${v}"${est === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input class="inp search" placeholder="Buscar proveedor, concepto, nº…" value="${esc(S.ui.gaBuscar || '')}" onchange="S.ui.gaBuscar=this.value;pintar()"></div>
    ${UI.tabla([
      { h: 'Fecha', v: g => fdate(g.fecha) }, { h: 'Proveedor', v: g => `${esc(g.prov || (porId('proveedores', g.proveedorId) || {}).nombre || '—')}${g.ref ? `<div class="xs muted">Fra. ${esc(g.ref)}</div>` : ''}` },
      { h: 'Concepto', v: g => `${esc(g.concepto)}${g.cat && C[g.cat] ? `<div class="xs muted">${esc(C[g.cat].n)}</div>` : ''}` },
      { h: 'Base', r: 1, v: g => eur(g.base), tot: () => eur(sum('base')) }, { h: 'IVA', r: 1, v: g => (+g.iva ? eur(F.cuotaGasto(g)) + `<div class="xs muted">${g.iva} %${F.ivaDeducible(g) ? '' : ' · no deducible'}</div>` : '—'), tot: () => eur(sum('cuotaIVA')) },
      { h: 'Total', r: 1, v: g => `<b>${eur(g.total)}</b>`, tot: () => eur(sum('total')) },
      { h: 'Estado', v: g => g.estado === 'pendiente' ? `<span class="bdg ${g.vence && diasHasta(g.vence) < 0 ? 'bad' : 'warn'}">pendiente${g.vence ? ' · ' + fdate(g.vence) : ''}</span>` : '<span class="bdg ok">pagado</span>' },
      { h: 'Justif.', v: g => g.adjunto ? UI.attHtml(g.adjunto) : '<span class="muted xs">—</span>' }
    ], gs, { pie: true, vacio: 'Sin gastos en el periodo.', acciones: g => `<button class="ib" title="Editar" onclick="editarGasto('${g.id}')">✎</button><button class="ib" title="Duplicar (p. ej. cuota mensual)" onclick="duplicarGasto('${g.id}')">⧉</button><button class="ib del" title="Eliminar" onclick="borrarGasto('${g.id}')">🗑</button>` })}</div>`;
};
async function editarGasto(id, plantilla) {
  const t = T(), prev = id ? porId('gastos', id) : null;
  if (prev && cerrado(prev.fecha)) return UI.aviso('Periodo cerrado', esc(cerrado(prev.fecha)));
  const g = prev ? clone(prev) : { fecha: hoy(), estado: 'pagado', iva: 21, base: null, deducibleIVA: true, deducibleIRPF: true, cat: '', ...(plantilla || {}) };
  const provs = [['', '— Escribir a mano —'], ...de('proveedores').sort((a, b) => a.nombre.localeCompare(b.nombre)).map(p => [p.id, p.nombre])];
  const C = catsGasto();
  const r = await UI.form({
    titulo: prev ? 'Editar gasto' : 'Nuevo gasto', ancho: 'wide', datos: g,
    campos: [
      { k: 'fecha', l: 'Fecha de la factura / cargo', t: 'date', c: 3, req: 1 }, { k: 'proveedorId', l: 'Proveedor', t: 'sel', op: provs, c: 5 }, { k: 'prov', l: 'Nombre (si no está en la lista)', c: 4 },
      { k: 'provNif', l: 'NIF proveedor', t: 'nif', c: 3 }, { k: 'ref', l: 'Nº factura proveedor', c: 3 }, { k: 'concepto', l: 'Concepto', c: 6, req: 1 },
      { k: 'base', l: 'Base imponible (€)', t: 'money', c: 3, req: 1 }, { k: 'iva', l: 'IVA', t: 'sel', op: opsIVA, c: 2 }, { k: 'cuotaIVA', l: 'Cuota IVA', t: 'money', c: 2, help: 'Se calcula; puedes ajustarla.' }, { k: 'total', l: 'Total', t: 'money', c: 2 },
      { k: 'cat', l: 'Categoría', t: 'sel', op: [['', '—'], ...Object.entries(C).map(([k, v]) => [k, v.n])], c: 3 },
      { k: 'deducibleIVA', l: 'IVA deducible (303)', t: 'chk', c: 3 }, { k: 'deducibleIRPF', l: 'Gasto deducible en IRPF', t: 'chk', c: 3 },
      ...(esArr() ? [{ k: 'localId', l: 'Inmueble', t: 'sel', op: opsLocales, c: 6 }] : []),
      { k: 'estado', l: 'Estado', t: 'sel', op: [['pagado', 'Pagado'], ['pendiente', 'Pendiente de pago']], c: 3 }, { k: 'vence', l: 'Vencimiento', t: 'date', c: 3 }, { k: 'fechaPago', l: 'Fecha de pago', t: 'date', c: 3 },
      { k: 'adjunto', l: 'Justificante (factura, recibo…)', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }
    ],
    onOpen: ov => {
      const b = $('[data-k=base]', ov), i = $('[data-k=iva]', ov), c = $('[data-k=cuotaIVA]', ov), tt = $('[data-k=total]', ov), p = $('[data-k=proveedorId]', ov);
      const calc = () => { const cu = r2((+b.value || 0) * (+i.value || 0) / 100); c.value = cu; tt.value = r2((+b.value || 0) + cu); };
      b.oninput = calc; i.onchange = calc; c.oninput = () => { tt.value = r2((+b.value || 0) + (+c.value || 0)); };
      p.onchange = () => { const pr = porId('proveedores', p.value); if (pr) { $('[data-k=prov]', ov).value = pr.nombre; $('[data-k=provNif]', ov).value = pr.nif || ''; } };
      if (!prev) calc();
    },
    validar: o => bloqueo(o.fecha, prev && prev.fecha)
  });
  if (!r) return;
  const pr = porId('proveedores', r.proveedorId); if (pr && !r.prov) r.prov = pr.nombre;
  const o = { ...g, ...r, titularId: t.id, base: r2(r.base), cuotaIVA: r2(r.cuotaIVA ?? (r.base * r.iva / 100)), total: r2(r.total ?? (r.base + (r.cuotaIVA || 0))) };
  if (!prev) { o.id = uid('ga'); S.gastos.push(o); } else Object.assign(prev, o);
  Store.save(); pintar(); toast('Gasto guardado.');
}
function duplicarGasto(id) { const g = porId('gastos', id); if (!g) return; const n = sumarMeses(g.fecha, 1); editarGasto(null, { ...clone(g), id: '', fecha: n, vence: g.vence ? sumarMeses(g.vence, 1) : '', estado: 'pendiente', fechaPago: '', adjunto: null }); }
async function borrarGasto(id) { const g = porId('gastos', id); if (!g) return; const b = cerrado(g.fecha); if (b) return UI.aviso('Periodo cerrado', esc(b)); if (!(await UI.confirmar('Eliminar gasto', '¿Eliminar «' + g.concepto + '» de ' + eur(g.total) + '?', 'Eliminar'))) return; S.gastos = S.gastos.filter(x => x.id !== id); Store.save(); pintar(); }
function csvGastos() { const y = anioSel('anioGa'), gs = de('gastos').filter(g => F.anioDe(g.fecha) === y).sort((a, b) => a.fecha.localeCompare(b.fecha)), C = catsGasto(); csv('gastos_' + slug(T().alias) + '_' + y + '.csv', ['Fecha', 'Proveedor', 'NIF', 'Nº factura', 'Concepto', 'Categoría', 'Base', 'IVA %', 'Cuota IVA', 'IVA deducible', 'Total', 'Estado'], gs.map(g => [fdate(g.fecha), g.prov, g.provNif, g.ref, g.concepto, (C[g.cat] || {}).n || '', csvNum(g.base), g.iva, csvNum(F.cuotaGasto(g)), F.ivaDeducible(g) ? 'Sí' : 'No', csvNum(g.total), g.estado])); }

/* ═══ MAESTROS: clientes, proveedores, inmuebles, contratos (CRUD genérico) ═══ */
const MAESTRO = {
  clientes: { tit: () => esArr() && !esEco() ? 'Arrendatarios' : 'Clientes', pref: 'cl', campos: () => [
    { k: 'nombre', l: 'Nombre o razón social', c: 8, req: 1 }, { k: 'nif', l: 'NIF / CIF', t: 'nif', c: 4 }, { k: 'dir', l: 'Domicilio', c: 8 }, { k: 'tel', l: 'Teléfono', c: 4 },
    { k: 'email', l: 'Correo electrónico', t: 'email', c: 6 }, { k: 'contacto', l: 'Persona de contacto', c: 6 }, { k: 'iban', l: 'IBAN', c: 6 },
    ...(esEco() ? [{ k: 'comision', l: 'Comisión habitual (%)', t: 'num', c: 3 }, { k: 'cobro', l: 'Forma de cobro', c: 3 }] : []),
    ...(esArr() ? [{ k: 'irpf', l: 'Retención específica (%)', t: 'num', c: 3, help: 'Vacío = la del contrato o la general' }] : []),
    { k: 'estado', l: 'Estado', t: 'sel', op: ['Activo', 'Inactivo', 'Potencial'], c: 3 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }],
    cols: () => [{ h: 'Nombre', v: x => `<b>${esc(x.nombre)}</b>${x.contacto ? `<div class="xs muted">${esc(x.contacto)}</div>` : ''}` }, { h: 'NIF', v: x => esc(x.nif) + (x.nif && !validNif(x.nif) ? ' <span class="bdg bad">revisar</span>' : '') }, { h: 'Contacto', v: x => esc([x.tel, x.email].filter(Boolean).join(' · ')) },
      { h: 'Facturado', r: 1, v: x => eur(S.facturas.filter(f => f.clienteId === x.id).reduce((a, f) => a + f.base, 0)) }, { h: 'Pendiente', r: 1, v: x => { const p = S.facturas.filter(f => f.clienteId === x.id && !f.cobrada).reduce((a, f) => a + f.total, 0); return p ? `<span class="bad">${eur(p)}</span>` : '—'; } }, { h: 'Estado', v: x => `<span class="bdg ${x.estado === 'Activo' ? 'ok' : ''}">${esc(x.estado || 'Activo')}</span>` }],
    enUso: x => S.facturas.some(f => f.clienteId === x.id) || S.contratos.some(c => c.inquilinoId === x.id) },
  proveedores: { tit: () => 'Proveedores / acreedores', pref: 'pr', campos: () => [
    { k: 'nombre', l: 'Nombre o razón social', c: 8, req: 1 }, { k: 'nif', l: 'NIF / CIF', t: 'nif', c: 4 }, { k: 'tipo', l: 'Tipo', t: 'sel', op: [['proveedor', 'Proveedor'], ['acreedor', 'Acreedor'], ['organismo', 'Organismo público']], c: 4 },
    { k: 'contacto', l: 'Contacto', c: 4 }, { k: 'tel', l: 'Teléfono', c: 4 }, { k: 'email', l: 'Correo', t: 'email', c: 6 }, { k: 'dir', l: 'Domicilio', c: 6 }, { k: 'iban', l: 'IBAN', c: 6 },
    { k: 'pago', l: 'Forma de pago', c: 3 }, { k: 'diasPago', l: 'Días de pago', t: 'num', c: 3 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }],
    cols: () => [{ h: 'Nombre', v: x => `<b>${esc(x.nombre)}</b>` }, { h: 'NIF', v: x => esc(x.nif) }, { h: 'Tipo', v: x => `<span class="bdg">${esc(x.tipo || 'proveedor')}</span>` }, { h: 'Contacto', v: x => esc([x.contacto, x.tel, x.email].filter(Boolean).join(' · ')) },
      { h: 'Gasto acumulado', r: 1, v: x => eur(S.gastos.filter(g => g.proveedorId === x.id).reduce((a, g) => a + (+g.total || 0), 0)) }],
    enUso: x => S.gastos.some(g => g.proveedorId === x.id) },
  locales: { tit: () => 'Inmuebles', pref: 'lo', campos: () => [
    { k: 'alias', l: 'Denominación', c: 8, req: 1 }, { k: 'ref', l: 'Referencia catastral', c: 4 }, { k: 'dir', l: 'Dirección', c: 8 }, { k: 'inquilinoId', l: 'Arrendatario actual', t: 'sel', op: opsClientes, c: 4 },
    { k: 'renta', l: 'Renta mensual (€)', t: 'money', c: 3 }, { k: 'fianza', l: 'Fianza (€)', t: 'money', c: 3 }, { k: 'iva', l: 'IVA (%)', t: 'num', c: 3, help: 'Vacío = general' }, { k: 'irpf', l: 'Retención (%)', t: 'num', c: 3 },
    { t: 'sep', l: 'Datos para la amortización (Renta · art. 23.1.b LIRPF)' }, { k: 'vcTotal', l: 'Valor catastral total (€)', t: 'money', c: 4 }, { k: 'vcConst', l: 'Valor catastral construcción (€)', t: 'money', c: 4 }, { k: 'coste', l: 'Coste de adquisición + gastos (€)', t: 'money', c: 4 },
    { k: 'notas', l: 'Notas', t: 'area', c: 12 }],
    cols: () => [{ h: 'Inmueble', v: x => `<b>${esc(x.alias)}</b><div class="xs muted">${esc(x.dir || '')}</div>` }, { h: 'Arrendatario', v: x => esc((porId('clientes', x.inquilinoId) || {}).nombre || '—') }, { h: 'Renta', r: 1, v: x => eur(x.renta) }, { h: 'Fianza', r: 1, v: x => eur(x.fianza) },
      { h: 'Amortización', v: x => x.vcConst ? '<span class="bdg ok">datos completos</span>' : '<span class="bdg warn">faltan valores catastrales</span>' }],
    enUso: x => S.facturas.some(f => f.localId === x.id) || S.contratos.some(c => c.localId === x.id) },
  contratos: { tit: () => 'Contratos de arrendamiento', pref: 'ct', campos: () => [
    { k: 'localId', l: 'Inmueble', t: 'sel', op: opsLocales, c: 6, req: 1 }, { k: 'inquilinoId', l: 'Arrendatario', t: 'sel', op: opsClientes, c: 6, req: 1 },
    { k: 'inicio', l: 'Inicio', t: 'date', c: 3, req: 1 }, { k: 'fin', l: 'Fin (vacío = indefinido / prórroga)', t: 'date', c: 3 }, { k: 'renta', l: 'Renta mensual (€)', t: 'money', c: 3 }, { k: 'fianza', l: 'Fianza (€)', t: 'money', c: 3 },
    { k: 'iva', l: 'IVA (%)', t: 'num', c: 3 }, { k: 'irpf', l: 'Retención (%)', t: 'num', c: 3 }, { k: 'actualizacion', l: 'Actualización de renta', c: 6, ph: 'p. ej. IPC anual / índice de referencia' },
    { k: 'adjunto', l: 'Contrato firmado', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }],
    cols: () => [{ h: 'Inmueble', v: x => esc((porId('locales', x.localId) || {}).alias || '—') }, { h: 'Arrendatario', v: x => esc((porId('clientes', x.inquilinoId) || {}).nombre || '—') }, { h: 'Inicio', v: x => fdate(x.inicio) }, { h: 'Fin', v: x => x.fin ? fdate(x.fin) : '<span class="bdg teal">indefinido</span>' },
      { h: 'Renta', r: 1, v: x => eur(x.renta) }, { h: 'IVA / Ret.', v: x => (x.iva ?? '—') + ' % / ' + (x.irpf ?? '—') + ' %' }, { h: 'Estado', v: x => { if (!x.fin) return '<span class="bdg ok">vigente</span>'; const d = diasHasta(x.fin); return d < 0 ? '<span class="bdg bad">finalizado</span>' : d < 90 ? `<span class="bdg warn">vence en ${d} d</span>` : '<span class="bdg ok">vigente</span>'; } }, { h: '', v: x => UI.attHtml(x.adjunto) }],
    enUso: () => false }
};
function vMaestro(k) {
  const M = MAESTRO[k], q = (S.ui['bq_' + k] || '').toLowerCase();
  let rows = de(k); if (q) rows = rows.filter(x => JSON.stringify(x).toLowerCase().includes(q));
  rows.sort((a, b) => String(a.nombre || a.alias || a.inicio || '').localeCompare(String(b.nombre || b.alias || b.inicio || '')));
  return cab(M.tit(), rows.length + ' registros', `<button class="btn pri" onclick="editarMaestro('${k}')">＋ Nuevo</button>`) +
    `<div class="card"><div class="toolbar"><input class="inp search" placeholder="Buscar…" value="${esc(S.ui['bq_' + k] || '')}" onchange="S.ui['bq_${k}']=this.value;pintar()"></div>${UI.tabla(M.cols(), rows, { acciones: x => `${k === 'clientes' || k === 'proveedores' ? `<button class="ib" title="Ficha" onclick="fichaMaestro('${k}','${x.id}')">👁</button>` : ''}<button class="ib" onclick="editarMaestro('${k}','${x.id}')">✎</button><button class="ib del" onclick="borrarMaestro('${k}','${x.id}')">🗑</button>` })}</div>`;
}
V.clientes = () => vMaestro('clientes'); V.proveedores = () => vMaestro('proveedores'); V.inmuebles = () => vMaestro('locales'); V.contratos = () => vMaestro('contratos');
async function editarMaestro(k, id) {
  const M = MAESTRO[k], prev = id ? porId(k, id) : null;
  const r = await UI.form({ titulo: (prev ? 'Editar · ' : 'Nuevo · ') + M.tit(), campos: M.campos(), datos: prev || (k === 'clientes' ? { estado: 'Activo' } : k === 'proveedores' ? { tipo: 'proveedor' } : {}), ancho: 'wide',
    validar: o => { if (o.nif && !validNif(o.nif)) toast('Aviso: el NIF/CIF «' + o.nif + '» no supera la validación del dígito de control.', 'warn'); if (o.inicio && o.fin && o.fin < o.inicio) return 'La fecha de fin es anterior a la de inicio.'; return ''; } });
  if (!r) return null;
  if (prev) Object.assign(prev, r); else { r.id = uid(M.pref); r.titularId = T().id; S[k].push(r); }
  Store.save(); pintar(); toast('Guardado.'); return r;
}
async function borrarMaestro(k, id) {
  const M = MAESTRO[k], x = porId(k, id); if (!x) return;
  if (M.enUso(x)) return UI.aviso('No se puede eliminar', 'Este registro está vinculado a facturas, gastos o contratos. Puedes marcarlo como inactivo.');
  if (!(await UI.confirmar('Eliminar', '¿Eliminar «' + (x.nombre || x.alias || 'registro') + '»?', 'Eliminar'))) return;
  S[k] = S[k].filter(y => y.id !== id); Store.save(); pintar();
}
function fichaMaestro(k, id) {
  const x = porId(k, id); if (!x) return;
  const mov = k === 'clientes' ? S.facturas.filter(f => f.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha)) : S.gastos.filter(g => g.proveedorId === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const docs = S.documentos.filter(d => d.entidadId === id);
  UI.modal({ titulo: x.nombre, ancho: 'wide', cuerpo: `<div class="kv" style="margin-bottom:14px">${[['NIF', x.nif], ['Domicilio', x.dir], ['Teléfono', x.tel], ['Correo', x.email], ['Contacto', x.contacto], ['IBAN', x.iban], ['Notas', x.notas]].filter(r => r[1]).map(([a, b]) => `<div>${a}</div><div>${esc(b)}</div>`).join('')}</div>
    <h3 style="font-family:var(--f-head);font-size:14px">${k === 'clientes' ? 'Facturas' : 'Gastos'} (${mov.length})</h3>${UI.tabla(k === 'clientes' ? [{ h: 'Número', v: f => esc(f.numero) }, { h: 'Fecha', v: f => fdate(f.fecha) }, { h: 'Concepto', v: f => esc(f.concepto) }, { h: 'Total', r: 1, v: f => eur(f.total) }, { h: 'Cobro', v: f => f.cobrada ? '<span class="bdg ok">cobrada</span>' : '<span class="bdg warn">pendiente</span>' }]
      : [{ h: 'Fecha', v: g => fdate(g.fecha) }, { h: 'Concepto', v: g => esc(g.concepto) }, { h: 'Total', r: 1, v: g => eur(g.total) }, { h: 'Estado', v: g => esc(g.estado) }], mov)}
    ${docs.length ? `<h3 style="font-family:var(--f-head);font-size:14px;margin-top:14px">Documentos</h3>${docs.map(d => UI.attHtml(d.adjunto) + ' ' + esc(d.titulo)).join('<br>')}` : ''}` });
}
