#!/usr/bin/env python3
"""parche_V8.py · appFactyGestión V7 → V8: subvenciones y ayudas como ingresos de la actividad.
Uso: python3 parche_V8.py entrada.html subvenciones.js salida.html"""
import sys

src, mod, dst = sys.argv[1:4]
h = open(src, encoding='utf-8').read()
js = open(mod, encoding='utf-8').read()
n_ok = 0


def rep(old, new, count=1):
    global h, n_ok
    c = h.count(old)
    if c != count:
        raise SystemExit(f'No encontrado ({c} veces, se esperaban {count}): {old[:90]!r}')
    h = h.replace(old, new)
    n_ok += 1


# 1 · Versión
rep("<title>appFactyGestión · PJLR V6</title>", "<title>appFactyGestión · PJLR V8</title>")
rep("version: 'V7', fecha: '14/12/2026'", "version: 'V8', fecha: '14/12/2026'")

# 2 · Nueva colección (estado, carpeta por titular y migraciones)
rep("const COLS = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes'];",
    "const COLS = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes', 'subvenciones'];")
rep("const COLECCIONES = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes'];",
    "const COLECCIONES = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes', 'subvenciones'];")

# 3 · Motor fiscal: gancho de ingresos sin factura (subvenciones) en el 130 y la Renta
rep("""  /* ── Modelo 130 (acumulado del ejercicio hasta el trimestre t) ── */
  function m130(S, tit, anio, t, opt) {
    opt = opt || {};
    const tid = tit.id, trims = [1, 2, 3, 4].filter(q => q <= t);
    const fx = de(S, 'facturas', tid).filter(f => enPeriodo(f.fecha, anio, trims));
    const gs = de(S, 'gastos', tid).filter(g => enPeriodo(g.fecha, anio, trims));
    const ingresos = r2(fx.reduce((a, f) => a + (+f.base || 0), 0));
    const gastos = r2(gs.reduce((a, g) => a + gastoIRPF(g), 0));
    const retenciones = r2(fx.reduce((a, f) => a + (+f.retIRPF || 0), 0));""",
    """  /* ── Ingresos de la actividad sin factura (subvenciones, V8): la aplicación registra la función ── */
  let ingresosExtra = null;
  const setIngresosExtra = fn => { ingresosExtra = typeof fn === 'function' ? fn : null; };
  const vacioExtra = { total: 0, corriente: 0, capital: 0, ret: 0, n: 0 };

  /* ── Modelo 130 (acumulado del ejercicio hasta el trimestre t) ── */
  function m130(S, tit, anio, t, opt) {
    opt = opt || {};
    const tid = tit.id, trims = [1, 2, 3, 4].filter(q => q <= t);
    const fx = de(S, 'facturas', tid).filter(f => enPeriodo(f.fecha, anio, trims));
    const gs = de(S, 'gastos', tid).filter(g => enPeriodo(g.fecha, anio, trims));
    // Subvenciones imputadas del 1 de enero al último día del trimestre (casilla 01: ingresos íntegros computables)
    const sub = ingresosExtra ? (ingresosExtra(S, tit, anio + '-01-01', iso(new Date(anio, t * 3, 0))) || vacioExtra) : vacioExtra;
    const ingresosFact = r2(fx.reduce((a, f) => a + (+f.base || 0), 0));
    const ingresos = r2(ingresosFact + (+sub.total || 0));
    const gastos = r2(gs.reduce((a, g) => a + gastoIRPF(g), 0));
    const retenciones = r2(fx.reduce((a, f) => a + (+f.retIRPF || 0), 0) + (+sub.ret || 0));""")
rep("""    return { anio, t, ingresos, gastos, rendPrevio, pctDificil, provisionDificil, rendimiento, cuotaIntegra, retenciones, pagosPrevios, detallePrevios,""",
    """    return { anio, t, ingresos, ingresosFact, subvenciones: r2(+sub.total || 0), subCorrientes: r2(+sub.corriente || 0), subCapital: r2(+sub.capital || 0), gastos, rendPrevio, pctDificil, provisionDificil, rendimiento, cuotaIntegra, retenciones, pagosPrevios, detallePrevios,""")
rep("""    m303, m130, rentaActividad, rentaInmuebles, diasArrendado, calendario };""",
    """    m303, m130, rentaActividad, rentaInmuebles, diasArrendado, calendario, setIngresosExtra };""")

# 4 · Módulo de subvenciones (tras Amortizaciones)
rep("/* ═══ MAESTROS: clientes, proveedores, inmuebles, contratos (CRUD genérico) ═══ */",
    js.strip() + "\n\n/* ═══ MAESTROS: clientes, proveedores, inmuebles, contratos (CRUD genérico) ═══ */")

# 5 · Menú y contadores
rep("{ g: 'Facturación', it: [['facturas', '◻', 'Facturas emitidas'], ['gastos', '◁', 'Gastos y pagos'],",
    "{ g: 'Facturación', it: [['facturas', '◻', 'Facturas emitidas'], ['subvenciones', '✚', 'Subvenciones y ayudas', esEco], ['gastos', '◁', 'Gastos y pagos'],")
rep("['libros', '≡', 'Libros registro IVA']", "['libros', '≡', 'Libros registro']")
rep("return { modelos: modPend, vencimientos: venc + modPend, facturas: fxVenc, agenda: ag, amortizaciones: AMORT.pendientes(t) };",
    "return { modelos: modPend, vencimientos: venc + modPend, facturas: fxVenc, agenda: ag, amortizaciones: AMORT.pendientes(t), subvenciones: t.actividades.economica ? de('subvenciones').filter(SUBV.pendiente).length : 0 };")

# 6 · Subvención BOJA: botón para registrarla como ingreso y sincronización
rep("""'<button class="btn pri" onclick="editarBoja()">✎ Datos del expediente</button>') +""",
    """(() => { const l = SUBV.ligadaBoja(t.id); return cb.linea && cb.importe ? `<button class="btn" onclick="subvDesdeBoja()">${l ? '✚ Ver ingreso ' + esc(l.numero) : '✚ Registrar como ingreso'}</button>` : ''; })() + '<button class="btn pri" onclick="editarBoja()">✎ Datos del expediente</button>') +
    (() => { const l = SUBV.ligadaBoja(t.id); return cb.linea && cb.importe && !l ? `<div class="aviso w">⚠ La subvención aún no está registrada como <b>ingreso de la actividad</b>: debe computar en el Modelo 130 y en la Renta (art. 27.1 LIRPF; DGT V0380-25). <a href="#" onclick="subvDesdeBoja();return false">Registrarla →</a></div>` : l ? `<div class="aviso o">✚ Registrada como ingreso <b>${esc(l.numero)}</b> · ${esc(SUBV.describir(l))}. Los cambios de importe y fechas del expediente se trasladan solos.</div>` : ''; })() +""")
rep("if (!r) return; t.cumplimientoBoja = { ...cb, ...r }; Store.save(); pintar();",
    "if (!r) return; t.cumplimientoBoja = { ...cb, ...r }; sincronizarBoja(); Store.save(); pintar();")

# 7 · Liquidaciones: desglose de la casilla 01
rep("""<div class="kv"><div>[01] Ingresos acumulados</div><div class="num">${eur(m1.ingresos)}</div>""",
    """<div class="kv"><div>[01] Ingresos acumulados${m1.subvenciones ? `<div class="xs muted">facturas ${eur(m1.ingresosFact)} + <a href="#" onclick="S.ui.anioSub=${y};ir('subvenciones');return false">subvenciones ${eur(m1.subvenciones)}</a></div>` : ''}</div><div class="num">${eur(m1.ingresos)}</div>""")
rep("""${fila('01', 'Ingresos computables', m.ingresos)}""",
    """${fila('01', 'Ingresos computables' + (m.subvenciones ? ' (facturas ' + eur(m.ingresosFact) + ' + subvenciones ' + eur(m.subvenciones) + ')' : ''), m.ingresos)}""")

# 8 · Renta: subvenciones corrientes y de capital
rep("""<div class="kv"><div>Ingresos íntegros</div><div class="num">${eur(r.ingresos)}</div><div>Gastos deducibles</div>""",
    """<div class="kv">${r.subvenciones ? `<div style="padding-left:14px">Ingresos de explotación (facturas)</div><div class="num">${eur(r.ingresosFact)}</div>${r.subCorrientes ? `<div style="padding-left:14px">Subvenciones corrientes</div><div class="num">${eur(r.subCorrientes)}</div>` : ''}${r.subCapital ? `<div style="padding-left:14px">Subvenciones de capital</div><div class="num">${eur(r.subCapital)}</div>` : ''}` : ''}<div>Ingresos íntegros</div><div class="num">${eur(r.ingresos)}</div><div>Gastos deducibles</div>""")

# 9 · Resumen: el rendimiento incluye las subvenciones imputadas
rep("""  const meses = MESES.map(m => m.slice(0, 3));
  const ing = meses.map((_, i) => r2(fx.filter(f => +f.fecha.slice(5, 7) === i + 1).reduce((a, f) => a + f.base, 0)));""",
    """  const meses = MESES.map(m => m.slice(0, 3)), subY = esEco() ? SUBV.imputado(t.id, y + '-01-01', y + '-12-31') : { total: 0 };
  const ing = meses.map((_, i) => r2(fx.filter(f => +f.fecha.slice(5, 7) === i + 1).reduce((a, f) => a + f.base, 0)));
  const subM = meses.map((_, i) => esEco() ? SUBV.imputado(t.id, y + '-' + pad2(i + 1) + '-01', isoLocal(new Date(y, i + 1, 0))).total : 0);""")
rep("""${kpi('Rendimiento', eur(base - gIRPF), 'ingresos − gastos (sin amortización)')}""",
    """${kpi('Rendimiento', eur(base + subY.total - gIRPF), subY.total ? 'incluye ' + eur(subY.total) + ' de subvenciones' : 'ingresos − gastos')}""")
rep("""${UI.barras(meses, [{ n: 'Ingresos (base)', c: 'var(--gold)', d: ing }, { n: 'Gastos', c: 'var(--teal)', d: gas }])}""",
    """${UI.barras(meses, [{ n: 'Ingresos (base)', c: 'var(--gold)', d: ing }, ...(subY.total ? [{ n: 'Subvenciones', c: 'var(--info)', d: subM }] : []), { n: 'Gastos', c: 'var(--teal)', d: gas }])}""")

# 10 · Libros registro: libro de ventas e ingresos del IRPF (facturas + subvenciones)
rep("""V.libros = () => {
  const y = anioSel('anioLib'), ex = libroExp(y), re = libroRec(y), tab = S.ui.libTab || 'exp';""",
    """// Libro registro de ventas e ingresos (IRPF · art. 2.1 Orden HAC/773/2019): facturas y subvenciones, en orden de fecha
function libroIng(y) {
  const out = [];
  de('facturas').filter(f => F.anioDe(f.fecha) === y).forEach(f => out.push({ fecha: f.fecha, numero: f.numero, nif: (f.snap && f.snap.cliente && f.snap.cliente.nif) || '', nombre: nomCli(f), concepto: 'Ingresos de explotación', detalle: f.concepto || ((f.items || [])[0] || {}).concepto || '', base: r2(f.base), cuota: r2(f.cuotaIVA), ret: r2(f.retIRPF), ingreso: r2(f.base), f }));
  de('subvenciones').forEach(s => { const tr = SUBV.tramos(s); tr.forEach((x, i) => { if (F.anioDe(x.fecha) !== y) return; out.push({ fecha: x.fecha, numero: s.numero + (tr.length > 1 ? '·' + (i + 1) : ''), nif: s.organismoNif || '', nombre: s.organismo || '', concepto: s.tipo === 'capital' ? 'Subvenciones de capital' : 'Subvenciones corrientes', detalle: (s.concepto || '') + (tr.length > 1 || x.reintegro ? ' · ' + x.nota : ''), base: 0, cuota: 0, ret: i === 0 ? r2(s.retIRPF || 0) : 0, ingreso: x.importe, s }); }); });
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || String(a.numero).localeCompare(String(b.numero), 'es', { numeric: true })).map((r, i) => ({ ...r, orden: i + 1 }));
}
V.libros = () => {
  const y = anioSel('anioLib'), ex = libroExp(y), re = libroRec(y), tab = (S.ui.libTab === 'ing' && !esEco()) ? 'exp' : (S.ui.libTab || 'exp'), li = esEco() ? libroIng(y) : [];""")
rep("""  return cab('Libros registro de IVA', 'Facturas expedidas y recibidas · ejercicio ' + y, selAnio('anioLib', ['facturas', 'gastos']) + `<button class="btn" onclick="csvLibro('${tab}',${y})">⬇ Exportar CSV</button>`) +
    `<div class="tabs"><button class="${tab === 'exp' ? 'on' : ''}" onclick="S.ui.libTab='exp';pintar()">Expedidas (${new Set(ex.map(e => e.f.id)).size})</button><button class="${tab === 'rec' ? 'on' : ''}" onclick="S.ui.libTab='rec';pintar()">Recibidas (${re.length})</button></div>""",
    """  return cab('Libros registro', 'IVA: facturas expedidas y recibidas (art. 62-64 RIVA)' + (esEco() ? ' · IRPF: ventas e ingresos (art. 2.1 Orden HAC/773/2019)' : '') + ' · ejercicio ' + y, selAnio('anioLib', ['facturas', 'gastos']) + `<button class="btn" onclick="csvLibro('${tab}',${y})">⬇ Exportar CSV</button>`) +
    `<div class="tabs"><button class="${tab === 'exp' ? 'on' : ''}" onclick="S.ui.libTab='exp';pintar()">IVA · Expedidas (${new Set(ex.map(e => e.f.id)).size})</button><button class="${tab === 'rec' ? 'on' : ''}" onclick="S.ui.libTab='rec';pintar()">IVA · Recibidas (${re.length})</button>${esEco() ? `<button class="${tab === 'ing' ? 'on' : ''}" onclick="S.ui.libTab='ing';pintar()">IRPF · Ventas e ingresos (${li.length})</button>` : ''}</div>
    ${tab === 'ing' ? `<div class="aviso">Incluye las facturas emitidas y las <b>subvenciones</b> imputadas en ${y} (sin factura: numeración correlativa SUB/año/nº). Las subvenciones no figuran en el libro de IVA porque no están sujetas. ${li.filter(r => r.s && !r.nif).length ? `<b class="bad">⚠ ${li.filter(r => r.s && !r.nif).length} anotación(es) de subvenciones sin NIF del organismo.</b>` : ''}</div>` : ''}""")
rep("""    <div class="card">${tab === 'exp' ? UI.tabla(""",
    """    <div class="card">${tab === 'ing' ? UI.tabla([{ h: 'Nº orden', v: r => r.orden }, { h: 'Fecha', v: r => fdate(r.fecha) }, { h: 'Nº factura / registro', v: r => `<span class="mono">${esc(r.numero)}</span>` }, { h: 'Contraparte', v: r => esc(r.nombre) }, { h: 'NIF', v: r => esc(r.nif) || (r.s ? '<span class="bdg warn">falta</span>' : '') }, { h: 'Concepto (Mod. 100)', v: r => `${r.s ? '<span class="bdg info">' + esc(r.concepto) + '</span>' : esc(r.concepto)}<div class="xs muted">${esc(String(r.detalle).slice(0, 60))}</div>` }, { h: 'Base IVA', r: 1, v: r => r.s ? '<span class="muted xs">no sujeta</span>' : eur(r.base), tot: rs => eur(rs.reduce((a, r) => a + r.base, 0)) }, { h: 'Cuota IVA', r: 1, v: r => r.s ? '—' : eur(r.cuota), tot: rs => eur(rs.reduce((a, r) => a + r.cuota, 0)) }, { h: 'Retención', r: 1, v: r => eur(r.ret), tot: rs => eur(rs.reduce((a, r) => a + r.ret, 0)) }, { h: 'Ingreso computable', r: 1, v: r => `<b>${eur(r.ingreso)}</b>`, tot: rs => eur(rs.reduce((a, r) => a + r.ingreso, 0)) }], li, { pie: true, vacio: 'Sin ingresos en ' + y + '.' }) : tab === 'exp' ? UI.tabla(""")
rep("""  if (tab === 'exp') csv('libro_expedidas_""",
    """  if (tab === 'ing') return csv('libro_ventas_ingresos_IRPF_' + slug(t.alias) + '_' + y + '.csv', ['Titular', 'NIF titular', 'Ejercicio', 'Periodo', 'Nº orden', 'Fecha', 'Nº factura / registro', 'NIF contraparte', 'Contraparte', 'Concepto de ingreso', 'Detalle', 'Base IVA', 'Cuota IVA', 'Retención', 'Ingreso computable IRPF'], libroIng(y).map(r => [t.nombre, t.nif, y, F.trimDe(r.fecha) + 'T', r.orden, fdate(r.fecha), r.numero, r.nif, r.nombre, r.concepto, r.detalle, csvNum(r.base), csvNum(r.cuota), csvNum(r.ret), csvNum(r.ingreso)]));
  if (tab === 'exp') csv('libro_expedidas_""")

# 11 · Novedades
rep("""  <div class="card"><h3>Novedades de la V5 · Amortizaciones</h3>""",
    """  <div class="card"><h3>Novedades de la V8 · Subvenciones y ayudas</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Nueva sección <b>Facturación → Subvenciones y ayudas</b> (titulares con actividad económica): organismo, convocatoria, expediente, importe, concesión, cobro, resolución adjunta y reintegro.</li>
  <li>Se imputan como <b>ingreso de la actividad</b> y entran solas en la casilla 01 del <b>Modelo 130</b>, en la <b>Renta</b> (subvenciones corrientes / de capital) y en el resumen. No van al 303 (no sujetas a IVA).</li>
  <li>Imputación temporal: de una vez (concesión o, con criterio de caja, cobro), repartida por meses (p. ej. cuotas de autónomo financiadas, DGT V0380-25) o según la amortización del bien (capital). Vista previa por trimestres y bloqueo de trimestres cerrados.</li>
  <li>Nuevo <b>libro registro de ventas e ingresos del IRPF</b> (Libros registro → IRPF) con facturas y subvenciones, numeración correlativa SUB/año/nº y exportación CSV.</li>
  <li>La <b>subvención de la Junta (BOJA)</b> se registra como ingreso con un clic desde su expediente y se mantiene sincronizada.</li></ul></div>
  <div class="card"><h3>Novedades de la V5 · Amortizaciones</h3>""")

open(dst, 'w', encoding='utf-8').write(h)
print(f'V8 generada: {n_ok} cambios aplicados → {dst} ({len(h):,} bytes)')
