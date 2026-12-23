/* ══════════════════════════════════════════════════════════════════════════════════════
   SUBVENCIONES Y AYUDAS PÚBLICAS (V8)
   Ingresos de la actividad económica que no llevan factura: computan en el Modelo 130
   (casilla 01) y en la Renta (rendimiento de actividades económicas), se anotan en el libro
   registro de ventas e ingresos del IRPF y no se declaran en el 303 (no sujetas a IVA).
   ══════════════════════════════════════════════════════════════════════════════════════ */
const SUBV_CFG = {
  vigencia: '2026-01-01', revisado: '2026-12-14',
  norma: 'Art. 27.1, 28.1 y 14.1.b) LIRPF · art. 11.1 LIS · NRV 18ª PGC (RD 1514/2007) · art. 7.2 RIRPF (criterio de cobros y pagos) · art. 2.1 y 10 Orden HAC/773/2019 (libro de ventas e ingresos) · DGT V0380-25 y V0105-21',
  tipos: { corriente: 'Subvención corriente (explotación)', capital: 'Subvención de capital (financia un bien)' },
  modos: {
    unica: 'De una vez, en la fecha de imputación',
    prorrata: 'Repartida por meses (gastos que financia, p. ej. cuotas de autónomo)',
    amort: 'Según la amortización del bien financiado (subvención de capital)'
  },
  criterios: { devengo: 'Devengo: fecha de concesión', caja: 'Criterio de caja: fecha de cobro (solo si se optó, art. 7.2 RIRPF)' },
  organismoBoja: 'Junta de Andalucía · Consejería competente en trabajo autónomo',
  convocatoriaBoja: 'Orden de 29 de junio de 2023 (BOJA núm. 125) · fomento del trabajo autónomo'
};

const SUBV = (() => {
  const finMes = (y, m) => isoLocal(new Date(y, m, 0));
  const finTrim = (y, q) => finMes(y, q * 3);
  const fechaBase = s => s.fechaImput || (s.criterio === 'caja' ? s.fechaCobro : s.fechaConcesion) || '';
  // Tramos de imputación: [{fecha, importe, nota}]
  function tramos(s) {
    const out = [], imp = r2(s.importe);
    if (s.exenta) return out;
    if (imp > 0) {
      if (s.imputacion === 'amort') {
        const b = porId('bienes', s.bienId), base = b ? AMORT.base(b) : 0;
        if (b && base > 0 && AMORT.inicio(b)) {
          const cum = f => r2(imp * AMORT.acum(b, f) / base);
          const cuadro = AMORT.cuadro(b); let prev = 0;
          cuadro.forEach(c => { for (let q = 1; q <= 4; q++) { const v = r2(cum(finTrim(c.y, q)) - prev); if (v > 0.004) { out.push({ fecha: finTrim(c.y, q), importe: v, nota: 'amortización ' + q + 'T ' + c.y }); prev = r2(prev + v); } } });
          if (b.fechaBaja && prev < imp - 0.004) out.push({ fecha: b.fechaBaja, importe: r2(imp - prev), nota: 'resto por baja del bien' });
        }
      } else if (s.imputacion === 'prorrata') {
        const n = Math.max(0, parseInt(s.meses, 10) || 0), m = /^(\d{4})-(\d{2})/.exec(s.desde || '');
        if (n && m) { const cuota = r2(imp / n); let acum = 0;
          for (let i = 0; i < n; i++) { const d = new Date(+m[1], +m[2] - 1 + i, 1), v = i === n - 1 ? r2(imp - acum) : cuota; acum = r2(acum + v); out.push({ fecha: finMes(d.getFullYear(), d.getMonth() + 1), importe: v, nota: MESES[d.getMonth()] + ' ' + d.getFullYear() }); } }
      } else { const f = fechaBase(s); if (f) out.push({ fecha: f, importe: imp, nota: s.fechaImput ? 'fecha de imputación' : s.criterio === 'caja' ? 'cobro' : 'concesión' }); }
    }
    if (+s.reintegroImporte > 0 && s.reintegroFecha) out.push({ fecha: s.reintegroFecha, importe: -r2(s.reintegroImporte), nota: 'reintegro', reintegro: true });
    return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
  }
  const pendiente = s => !s.exenta && r2(s.importe) > 0 && !tramos(s).some(t => !t.reintegro);
  const deTit = tid => (S.subvenciones || []).filter(s => s.titularId === tid);
  // Imputado en un rango de fechas (ambas incluidas)
  function imputado(tid, desde, hasta) {
    const o = { total: 0, corriente: 0, capital: 0, ret: 0, n: 0 };
    deTit(tid).forEach(s => {
      let v = 0; tramos(s).forEach(t => { if (t.fecha >= desde && t.fecha <= hasta) v += t.importe; });
      v = r2(v); if (v) { o.total += v; o[s.tipo === 'capital' ? 'capital' : 'corriente'] += v; o.n++; }
      const fr = s.fechaCobro || fechaBase(s); if (+s.retIRPF && fr >= desde && fr <= hasta) o.ret += +s.retIRPF;
    });
    ['total', 'corriente', 'capital', 'ret'].forEach(k => o[k] = r2(o[k])); return o;
  }
  // Importe por trimestre {'2026_T1': x}
  function porTrim(s) { const o = {}; tramos(s).forEach(t => { const k = F.anioDe(t.fecha) + '_T' + F.trimDe(t.fecha); o[k] = r2((o[k] || 0) + t.importe); }); return o; }
  // Mensaje si un cambio altera un trimestre cerrado
  function tocaCerrado(prev, nuevo, tit) {
    const a = prev ? porTrim(prev) : {}, b = nuevo ? porTrim(nuevo) : {}, ks = new Set([...Object.keys(a), ...Object.keys(b)]);
    const ret = x => x ? (x.fechaCobro || fechaBase(x)) + '|' + (+x.retIRPF || 0) : '';
    for (const k of ks) if (Math.abs((a[k] || 0) - (b[k] || 0)) > 0.004 && (tit.cierres || {})[k]) { const [y, q] = k.split('_T'); return `El ${q}T ${y} está cerrado y este cambio altera lo imputado en él (${eur(a[k] || 0)} → ${eur(b[k] || 0)}). Reabre el trimestre o registra el ajuste en un periodo abierto.`; }
    if (prev && nuevo && ret(prev) !== ret(nuevo)) for (const f of [prev.fechaCobro || fechaBase(prev), nuevo.fechaCobro || fechaBase(nuevo)]) { const m = f && cerrado(f, tit); if (m && (+prev.retIRPF || +nuevo.retIRPF)) return m; }
    return '';
  }
  function siguienteNumero(tid, y) {
    const pre = 'SUB/' + y + '/'; const n = deTit(tid).map(s => String(s.numero || '')).filter(x => x.startsWith(pre)).map(x => parseInt(x.slice(pre.length), 10)).filter(x => !isNaN(x));
    return pre + String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0');
  }
  function describir(s) {
    if (s.exenta) return 'Exenta / no computable' + (s.normaExencion ? ' · ' + s.normaExencion : '');
    if (s.imputacion === 'amort') { const b = porId('bienes', s.bienId); return b ? 'Según amortización de «' + b.nombre + '»' : '⚠ falta el bien'; }
    if (s.imputacion === 'prorrata') return s.desde && s.meses ? s.meses + ' meses desde ' + MESES[+s.desde.slice(5, 7) - 1] + ' ' + s.desde.slice(0, 4) : '⚠ faltan meses';
    const f = fechaBase(s); return f ? 'Única · ' + fdate(f) : '⚠ sin fecha (' + (s.criterio === 'caja' ? 'falta el cobro' : 'falta la concesión') + ')';
  }
  const ligadaBoja = tid => deTit(tid).find(s => s.origen === 'boja') || null;
  return { tramos, imputado, porTrim, tocaCerrado, siguienteNumero, describir, fechaBase, pendiente, deTit, ligadaBoja, finTrim };
})();
// El motor fiscal (130 y Renta) suma lo imputado de las subvenciones en el periodo
F.setIngresosExtra((Sx, tit, desde, hasta) => SUBV.imputado(tit.id, desde, hasta));

const aniosSubv = () => { const s = new Set(aniosDe('facturas', 'gastos')); de('subvenciones').forEach(x => { [x.fechaConcesion, x.fechaCobro, SUBV.fechaBase(x)].forEach(f => { const y = F.anioDe(f); if (y) s.add(y); }); SUBV.tramos(x).forEach(t => s.add(F.anioDe(t.fecha))); }); return [...s].sort((a, b) => b - a); };
const opsBienes = () => [['', '— Selecciona el bien —'], ...de('bienes').map(b => [b.id, (b.codigo ? b.codigo + ' · ' : '') + b.nombre + ' · ' + eur(AMORT.base(b))])];

/* ── Vista ── */
V.subvenciones = () => {
  const t = T(), y = +(S.ui.anioSub || new Date().getFullYear()), anios = [...new Set([...aniosSubv(), y])].sort((a, b) => b - a);
  const todas = de('subvenciones'), ini = y + '-01-01', fin = y + '-12-31';
  const enAnio = s => SUBV.tramos(s).some(x => F.anioDe(x.fecha) === y) || [s.fechaConcesion, s.fechaCobro].some(f => F.anioDe(f) === y) || SUBV.pendiente(s) || (!s.fechaCobro && !s.exenta);
  const ls = todas.filter(enAnio).sort((a, b) => String(b.fechaConcesion || b.creado || '').localeCompare(String(a.fechaConcesion || a.creado || '')));
  const imp = SUBV.imputado(t.id, ini, fin), conc = r2(todas.filter(s => F.anioDe(s.fechaConcesion) === y).reduce((a, s) => a + (+s.importe || 0), 0));
  const cob = r2(todas.filter(s => F.anioDe(s.fechaCobro) === y).reduce((a, s) => a + (+s.importe || 0), 0)), pendCob = todas.filter(s => !s.fechaCobro && +s.importe > 0);
  const sinFecha = todas.filter(SUBV.pendiente), cb = t.cumplimientoBoja || {}, lig = SUBV.ligadaBoja(t.id);
  const trims = [1, 2, 3, 4].map(q => { const a = SUBV.imputado(t.id, y + '-' + pad2(q * 3 - 2) + '-01', SUBV.finTrim(y, q)); return { q, ...a, m130: F.m130(S, t, y, q) }; });
  const imputadoEn = s => r2(SUBV.tramos(s).filter(x => F.anioDe(x.fecha) === y).reduce((a, x) => a + x.importe, 0));
  return cab('Subvenciones y ayudas', 'Ingresos de la actividad sin factura · Modelo 130 (casilla 01), Renta y libro registro de ventas e ingresos · no sujetas a IVA',
    `<select class="inp" onchange="S.ui.anioSub=this.value;pintar()">${anios.map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select><button class="btn" onclick="csvSubv(${y})">⬇ CSV</button>${cb.linea && cb.importe && !lig ? '<button class="btn" onclick="subvDesdeBoja()">⚑ Desde el expediente BOJA</button>' : ''}<button class="btn pri" onclick="editarSubv()">＋ Nueva subvención</button>`) +
    `<div class="grid g4" style="margin-bottom:14px">${kpi('Concedido en ' + y, eur(conc), todas.filter(s => F.anioDe(s.fechaConcesion) === y).length + ' resoluciones')}${kpi('Imputado como ingreso ' + y, eur(imp.total), 'corrientes ' + eur(imp.corriente) + ' · capital ' + eur(imp.capital), 't-ok')}${kpi('Cobrado en ' + y, eur(cob), '', 't-info')}${kpi('Pendiente de cobro', eur(pendCob.reduce((a, s) => a + (+s.importe || 0), 0)), pendCob.length + ' subvenciones', pendCob.length ? 't-bad' : 't-ok')}</div>
    ${sinFecha.length ? `<div class="aviso w">⚠ ${sinFecha.length} subvención(es) sin fecha de imputación (${sinFecha.map(s => esc(s.numero)).join(', ')}): todavía no computan en el 130 ni en la Renta. Indica la fecha de concesión (o la de cobro si aplicas el criterio de caja).</div>` : ''}
    ${cb.linea && cb.importe && !lig ? `<div class="aviso">⚑ El expediente de la <b>subvención de la Junta (BOJA)</b> ${esc(cb.expediente || '')} por ${eur(cb.importe)} aún no está registrado como ingreso. <a href="#" onclick="subvDesdeBoja();return false">Registrarlo ahora →</a></div>` : ''}
    <div class="card"><div class="toolbar"><span class="small muted">Se muestran las subvenciones con concesión, cobro o imputación en ${y} y las pendientes.</span></div>
    ${UI.tabla([
      { h: 'Nº', v: s => `<b class="mono">${esc(s.numero)}</b>${s.origen === 'boja' ? ' <span class="bdg gold" title="Vinculada al expediente BOJA">BOJA</span>' : ''}` },
      { h: 'Organismo · convocatoria', v: s => `${esc(s.organismo || '—')}${s.organismoNif ? ` <span class="xs muted">${esc(s.organismoNif)}</span>` : ''}<div class="xs muted">${esc(s.convocatoria || '')}${s.expediente ? ' · exp. ' + esc(s.expediente) : ''}</div>` },
      { h: 'Concepto', v: s => `<span class="small">${esc((s.concepto || '').slice(0, 70))}</span><div class="xs muted">${esc(SUBV.describir(s))}</div>` },
      { h: 'Tipo', v: s => s.exenta ? '<span class="bdg">exenta</span>' : s.tipo === 'capital' ? '<span class="bdg teal">capital</span>' : '<span class="bdg info">corriente</span>' },
      { h: 'Concesión', v: s => s.fechaConcesion ? fdate(s.fechaConcesion) : '<span class="bdg warn">pendiente</span>' },
      { h: 'Importe', r: 1, v: s => `<b>${eur(s.importe)}</b>${+s.reintegroImporte ? `<div class="xs bad">reintegro −${eur(s.reintegroImporte)}</div>` : ''}`, tot: rs => eur(rs.reduce((a, s) => a + (+s.importe || 0), 0)) },
      { h: 'Imputado ' + y, r: 1, v: s => eur(imputadoEn(s)), tot: rs => eur(rs.reduce((a, s) => a + imputadoEn(s), 0)) },
      { h: 'Cobro', v: s => `<button class="ib" title="Anotar el cobro" onclick="cobroSubv('${s.id}')">${s.fechaCobro ? `<span class="bdg ok">✓ ${fdate(s.fechaCobro)}</span>` : '<span class="bdg warn">pendiente</span>'}</button>` },
      { h: 'Justif.', v: s => s.adjunto ? UI.attHtml(s.adjunto) : '<span class="muted xs">—</span>' }
    ], ls, { pie: true, vacio: 'No hay subvenciones en ' + y + '. Registra aquí las ayudas públicas cobradas por la actividad (p. ej. la subvención de la Junta al trabajo autónomo).', acciones: s => `<button class="ib" title="Editar" onclick="editarSubv('${s.id}')">✎</button><button class="ib" title="Plan de imputación por periodos" onclick="planSubv('${s.id}')">👁</button><button class="ib" title="Anotar el cobro" onclick="cobroSubv('${s.id}')">✓</button><button class="ib" title="Duplicar" onclick="duplicarSubv('${s.id}')">⧉</button>${s.origen === 'boja' ? `<button class="ib" title="Ver el expediente BOJA" onclick="ir('boja')">⚑</button>` : ''}<button class="ib del" title="Eliminar" onclick="borrarSubv('${s.id}')">🗑</button>` })}</div>
    <div class="grid g2"><div class="card"><h3>Imputación por trimestres · ${y}</h3>${UI.tabla([{ h: 'Trim.', v: r => r.q + 'T' + ((t.cierres || {})[y + '_T' + r.q] ? ' 🔒' : '') }, { h: 'Corrientes', r: 1, v: r => eur(r.corriente), tot: rs => eur(rs.reduce((a, r) => a + r.corriente, 0)) }, { h: 'Capital', r: 1, v: r => eur(r.capital), tot: rs => eur(rs.reduce((a, r) => a + r.capital, 0)) }, { h: 'Total trimestre', r: 1, v: r => `<b>${eur(r.total)}</b>`, tot: rs => eur(rs.reduce((a, r) => a + r.total, 0)) }, { h: '130 · [01] acumulado', r: 1, v: r => `${eur(r.m130.ingresos)}<div class="xs muted">de ello subv. ${eur(r.m130.subvenciones)}</div>` }], trims, { pie: true, acciones: r => `<button class="btn sm" onclick="S.ui.liqAnio=${y};S.ui.liqTrim=${r.q};ir('liquidaciones')">Ver liquidación →</button>` })}</div>
    <div class="card"><h3>Tratamiento fiscal</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.7">
      <li><b>IRPF:</b> la subvención ligada a la actividad es rendimiento de actividades económicas (art. 27.1 LIRPF) salvo que una norma la declare exenta; entra en la casilla 01 del <b>Modelo 130</b> del trimestre en que se imputa y en los ingresos íntegros de la <b>Renta</b> (subvenciones corrientes o de capital).</li>
      <li><b>Imputación</b> (art. 14.1.b LIRPF, art. 11.1 LIS y NRV 18ª PGC): si financia gastos concretos (p. ej. la cuota de autónomos), en los periodos en que se devengan esos gastos (DGT V0380-25); sin finalidad específica, en el ejercicio en que se reconoce (concesión); la de capital, en proporción a la amortización del bien. Con criterio de cobros y pagos (art. 7.2 RIRPF), al cobro.</li>
      <li><b>IVA:</b> no forma parte de la base imponible si no está vinculada al precio (art. 78.Dos.3º LIVA): no va al 303 ni al libro de facturas expedidas.</li>
      <li><b>Libro registro de ventas e ingresos</b> (art. 2.1 Orden HAC/773/2019): sin factura, numeración correlativa propia (SUB/año/nº); anotación antes de que termine el plazo del pago fraccionado (art. 10).</li>
      <li><b>Reintegro:</b> se anota como ingreso negativo en su fecha. Criterio de imputación del reintegro e intereses de demora: PENDIENTE DE VERIFICAR en cada caso.</li></ul></div></div>`;
};

/* ── Formulario ── */
async function editarSubv(id, plantilla) {
  const t = T(), prev = id ? porId('subvenciones', id) : null;
  const s = prev ? clone(prev) : { tipo: 'corriente', imputacion: 'unica', criterio: 'devengo', importe: null, meses: 12, retIRPF: 0, ...(plantilla || {}) };
  const campos = [
    { t: 'sep', l: 'Concesión' },
    { k: 'organismo', l: 'Organismo concedente', c: 6, req: 1 }, { k: 'organismoNif', l: 'NIF del organismo', t: 'nif', c: 3, help: 'El libro registro pide el NIF de la contraparte.' }, { k: 'expediente', l: 'Nº de expediente', c: 3 },
    { k: 'convocatoria', l: 'Convocatoria / norma reguladora', c: 7 }, { k: 'concepto', l: 'Concepto (finalidad)', c: 5, req: 1 },
    { k: 'importe', l: 'Importe concedido (€)', t: 'money', c: 3, req: 1 }, { k: 'fechaConcesion', l: 'Fecha de concesión (resolución)', t: 'date', c: 3 }, { k: 'fechaCobro', l: 'Fecha de cobro', t: 'date', c: 3 }, { k: 'retIRPF', l: 'Retención practicada (€)', t: 'money', c: 3, help: 'Normalmente 0.' },
    { t: 'sep', l: 'Tratamiento fiscal e imputación' },
    { k: 'tipo', l: 'Clase', t: 'sel', op: Object.entries(SUBV_CFG.tipos), c: 5 }, { k: 'imputacion', l: 'Imputación temporal', t: 'sel', op: Object.entries(SUBV_CFG.modos), c: 7 },
    { k: 'criterio', l: 'Criterio (imputación única)', t: 'sel', op: Object.entries(SUBV_CFG.criterios), c: 6 }, { k: 'fechaImput', l: 'Fecha de imputación (manual)', t: 'date', c: 6, help: 'Vacía: concesión (devengo) o cobro (caja).' },
    { k: 'desde', l: 'Primer mes que financia', t: 'date', c: 4, help: 'Cualquier día del mes.' }, { k: 'meses', l: 'Nº de meses', t: 'num', step: 1, c: 2 },
    { k: 'bienId', l: 'Bien financiado (subvención de capital)', t: 'sel', op: opsBienes, c: 6 },
    { k: 'exenta', l: 'Exenta o no computable en IRPF', t: 'chk', c: 4 }, { k: 'normaExencion', l: 'Norma que la declara exenta', c: 8 },
    { t: 'html', h: '<div data-prev class="small"></div>' },
    { t: 'sep', l: 'Reintegro (solo si hay que devolverla)' },
    { k: 'reintegroFecha', l: 'Fecha del acuerdo de reintegro', t: 'date', c: 4 }, { k: 'reintegroImporte', l: 'Importe a reintegrar (€)', t: 'money', c: 4 },
    { k: 'adjunto', l: 'Resolución de concesión / justificante de cobro', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }
  ];
  const leer = ov => ({ ...s, ...UI.leerCampos(ov, campos, {}) });
  const r = await UI.form({
    titulo: prev ? 'Editar subvención · ' + prev.numero : 'Nueva subvención o ayuda', ancho: 'wide', datos: s, campos,
    onOpen: ov => {
      const prevw = $('[data-prev]', ov);
      const vis = () => {
        const o = leer(ov), m = o.imputacion, show = (k, v) => { const el = $(`[data-k="${k}"]`, ov); if (el) el.closest('.fld').style.display = v ? '' : 'none'; };
        show('criterio', m === 'unica'); show('fechaImput', m === 'unica'); show('desde', m === 'prorrata'); show('meses', m === 'prorrata'); show('bienId', m === 'amort'); show('normaExencion', o.exenta);
        const tr = SUBV.tramos(o), tot = r2(tr.reduce((a, x) => a + x.importe, 0)), pt = SUBV.porTrim(o);
        prevw.innerHTML = o.exenta ? '<div class="aviso">Marcada como exenta: no computa en el 130 ni en la Renta. Indica la norma que lo establece.</div>' : tr.length
          ? `<div class="aviso o"><b>Imputación como ingreso:</b> ${Object.entries(pt).map(([k, v]) => { const [yy, q] = k.split('_T'); return `${q}T ${yy}: <b>${eur(v)}</b>${(t.cierres || {})[k] ? ' 🔒' : ''}`; }).join(' · ')} <span class="muted">(total ${eur(tot)})</span></div>`
          : '<div class="aviso w">Sin fecha o datos de imputación: todavía no computará en el 130 ni en la Renta.</div>';
      };
      $$('input,select,textarea', ov).forEach(el => { el.addEventListener('input', vis); el.addEventListener('change', vis); });
      $('[data-k="imputacion"]', ov).addEventListener('change', () => { if ($('[data-k="imputacion"]', ov).value === 'amort') $('[data-k="tipo"]', ov).value = 'capital'; vis(); });
      vis();
    },
    validar: o => {
      const n = { ...s, ...o };
      if (!(+n.importe > 0)) return 'El importe debe ser mayor que cero.';
      if (n.imputacion === 'prorrata' && (!n.desde || !(+n.meses >= 1))) return 'Indica el primer mes y el número de meses que financia.';
      if (n.imputacion === 'amort' && !n.bienId) return 'Elige el bien financiado (Facturación → Amortizaciones).';
      if (+n.reintegroImporte > +n.importe) return 'El reintegro no puede superar el importe concedido.';
      if (+n.reintegroImporte > 0 && !n.reintegroFecha) return 'Indica la fecha del acuerdo de reintegro.';
      return SUBV.tocaCerrado(prev, n, t);
    }
  });
  if (!r) return;
  const o = { ...s, ...r, titularId: t.id, importe: r2(r.importe), retIRPF: r2(r.retIRPF || 0), meses: r.meses == null ? null : parseInt(r.meses, 10), modificado: ahora() };
  if (!prev) { o.id = uid('sub'); o.creado = ahora(); o.numero = SUBV.siguienteNumero(t.id, F.anioDe(o.fechaConcesion || SUBV.fechaBase(o)) || new Date().getFullYear()); S.subvenciones.push(o); }
  else Object.assign(prev, o);
  // La vinculada al expediente BOJA devuelve al expediente sus datos (sincronización en los dos sentidos)
  if (o.origen === 'boja' && t.cumplimientoBoja) Object.assign(t.cumplimientoBoja, { importe: o.importe, fechaConcesion: o.fechaConcesion || '', fechaPago: o.fechaCobro || '', expediente: o.expediente || t.cumplimientoBoja.expediente || '' });
  Store.save(); if (VISTA !== 'subvenciones') ir('subvenciones'); else pintar(); toast('Subvención ' + o.numero + ' guardada.' + (SUBV.pendiente(o) ? ' Aún sin fecha de imputación.' : ''));
}
async function cobroSubv(id) {
  const s = porId('subvenciones', id); if (!s) return; const t = T();
  const d = await UI.form({ titulo: 'Cobro · ' + s.numero, ancho: 'sm', datos: { fechaCobro: s.fechaCobro || hoy() }, campos: [{ k: 'fechaCobro', l: 'Fecha de cobro (vacía = pendiente)', t: 'date', c: 12 }], validar: o => SUBV.tocaCerrado(s, { ...s, ...o }, t) });
  if (!d) return; s.fechaCobro = d.fechaCobro; s.modificado = ahora();
  if (s.origen === 'boja' && t.cumplimientoBoja) t.cumplimientoBoja.fechaPago = d.fechaCobro;
  Store.save(); pintar();
}
function duplicarSubv(id) { const s = porId('subvenciones', id); if (!s) return; const c = clone(s); ['id', 'numero', 'origen', 'adjunto', 'fechaCobro', 'reintegroFecha', 'reintegroImporte', 'creado'].forEach(k => delete c[k]); editarSubv(null, c); }
async function borrarSubv(id) {
  const s = porId('subvenciones', id); if (!s) return; const m = SUBV.tocaCerrado(s, null, T()); if (m) return UI.aviso('Periodo cerrado', esc(m));
  if (!(await UI.confirmar('Eliminar subvención', '¿Eliminar ' + s.numero + ' · ' + (s.concepto || '') + ' de ' + eur(s.importe) + '?\nDejará de computar en el 130 y en la Renta.', 'Eliminar'))) return;
  S.subvenciones = S.subvenciones.filter(x => x.id !== id); Store.save(); pintar();
}
function planSubv(id) {
  const s = porId('subvenciones', id); if (!s) return; const t = T(), tr = SUBV.tramos(s);
  const body = `<h2>${esc(s.numero)} · ${esc(s.concepto || '')}</h2><table class="kv"><tbody>${[['Organismo', (s.organismo || '') + (s.organismoNif ? ' · ' + s.organismoNif : '')], ['Convocatoria', s.convocatoria], ['Expediente', s.expediente], ['Clase', SUBV_CFG.tipos[s.tipo] || ''], ['Importe concedido', eur(s.importe)], ['Concesión', fdate(s.fechaConcesion)], ['Cobro', s.fechaCobro ? fdate(s.fechaCobro) : 'pendiente'], ['Imputación', SUBV.describir(s)]].map(([a, b]) => `<tr><td>${a}</td><td>${esc(b || '—')}</td></tr>`).join('')}</tbody></table>
  <h2>Imputación como ingreso de la actividad</h2>${tr.length ? `<table class="kv"><thead><tr><th>Fecha</th><th>Periodo</th><th>Detalle</th><th>Importe</th></tr></thead><tbody>${tr.map(x => `<tr><td>${fdate(x.fecha)}</td><td>${F.trimDe(x.fecha)}T ${F.anioDe(x.fecha)}${(t.cierres || {})[F.anioDe(x.fecha) + '_T' + F.trimDe(x.fecha)] ? ' (cerrado)' : ''}</td><td>${esc(x.nota)}</td><td>${eur(x.importe)}</td></tr>`).join('')}<tr><td colspan="3"><b>Total imputado</b></td><td><b>${eur(tr.reduce((a, x) => a + x.importe, 0))}</b></td></tr></tbody></table>` : '<p>Sin imputación (falta la fecha o es exenta).</p>'}
  <p class="sm">${esc(SUBV_CFG.norma)}</p>`;
  UI.visor('Imputación ' + s.numero, DOC.informe(t, 'Subvención · plan de imputación', s.numero, body));
}
function csvSubv(y) {
  const t = T(), rows = [];
  de('subvenciones').forEach(s => SUBV.tramos(s).filter(x => F.anioDe(x.fecha) === y).forEach(x => rows.push([t.nombre, t.nif, y, F.trimDe(x.fecha) + 'T', fdate(x.fecha), s.numero, s.organismoNif || '', s.organismo || '', s.tipo === 'capital' ? 'Subvenciones de capital' : 'Subvenciones corrientes', s.concepto || '', s.convocatoria || '', s.expediente || '', csvNum(s.importe), csvNum(x.importe), x.nota, fdate(s.fechaConcesion), fdate(s.fechaCobro)])));
  rows.sort((a, b) => a[4].split('/').reverse().join('').localeCompare(b[4].split('/').reverse().join('')));
  csv('subvenciones_' + slug(t.alias) + '_' + y + '.csv', ['Titular', 'NIF titular', 'Ejercicio', 'Periodo', 'Fecha imputación', 'Número', 'NIF organismo', 'Organismo', 'Concepto IRPF', 'Finalidad', 'Convocatoria', 'Expediente', 'Importe concedido', 'Importe imputado', 'Detalle', 'Concesión', 'Cobro'], rows);
}

/* ── Enlace con el expediente de la subvención de la Junta (BOJA) ── */
function plantillaBoja() {
  const t = T(), cb = t.cumplimientoBoja || {}, L = cb.linea, med = (CB_MEDIDAS[L] || []).find(m => m.v === cb.medida);
  const p = { origen: 'boja', organismo: SUBV_CFG.organismoBoja, convocatoria: SUBV_CFG.convocatoriaBoja + (L ? ' · ' + (L === 'L1' ? 'Línea 1' : 'Línea 2') + (cb.medida ? ' · medida ' + cb.medida : '') : '') + (cb.fseplus === 'si' ? ' · cofinanciada FSE+' : ''),
    expediente: cb.expediente || '', importe: +cb.importe || null, fechaConcesion: cb.fechaConcesion || '', fechaCobro: cb.fechaPago || '', tipo: 'corriente', criterio: 'devengo', imputacion: 'unica',
    concepto: 'Subvención al trabajo autónomo · ' + (L === 'L1' ? 'Línea 1' : 'Línea 2') + (med ? ' · ' + med.t.replace(/^[a-d]\)\s*/, '') : '') };
  const res = ((cb.adjuntos || {}).doc || {}).d_resolucion; if (res && res[0]) p.adjunto = res[0];
  if (L === 'L1') {   // financia cuotas de autónomo: se imputa en los meses de las cuotas (DGT V0380-25)
    const alta = (t.bonifAutonomo || {}).fechaAltaReta; p.imputacion = 'prorrata'; p.meses = 12;
    if (alta && ['a', 'b', 'c'].includes(cb.medida)) p.desde = cb.medida === 'a' ? alta : sumarMeses(alta, 12);
  }
  return p;
}
function subvDesdeBoja() { const t = T(), l = SUBV.ligadaBoja(t.id); if (l) return editarSubv(l.id); if (!(t.cumplimientoBoja || {}).linea) return UI.aviso('Subvención BOJA', 'Completa primero los «Datos del expediente» en Autónomo → Subvención Junta (BOJA).'); editarSubv(null, plantillaBoja()); }
// Al cambiar los datos del expediente, se actualiza la subvención vinculada (importe, fechas, expediente)
function sincronizarBoja() {
  const t = T(), s = SUBV.ligadaBoja(t.id), cb = t.cumplimientoBoja || {}; if (!s) return;
  const n = { ...s, importe: +cb.importe || s.importe, fechaConcesion: cb.fechaConcesion || '', fechaCobro: cb.fechaPago || '', expediente: cb.expediente || s.expediente };
  const m = SUBV.tocaCerrado(s, n, t); if (m) { toast('No se ha actualizado ' + s.numero + ': ' + m, 'warn', 8000); return; }
  if (['importe', 'fechaConcesion', 'fechaCobro', 'expediente'].some(k => String(s[k] ?? '') !== String(n[k] ?? ''))) { Object.assign(s, n, { modificado: ahora() }); toast('Actualizada la subvención ' + s.numero + ' (ingreso de la actividad).'); }
}
