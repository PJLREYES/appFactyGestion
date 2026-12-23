/* ═══════════════════════════════════════════════════════════════════════════════════════
   AMORTIZACIONES · registro de bienes amortizables, cuadro y gasto del periodo (V5)
   - Actividad económica (EDS): tabla de amortización simplificada (Orden 27/03/1998, art. 30.1ª RIRPF),
     método lineal, coeficiente entre el mínimo (100 / periodo máximo) y el máximo de la tabla.
   - Arrendamiento (capital inmobiliario): muebles y enseres cedidos con el inmueble (art. 14.2.b RIRPF),
     misma tabla; el inmueble (3 %, art. 23.1.b LIRPF) se calcula aparte desde «Inmuebles» en la Renta.
   - Cálculo diario: cuota anual × días en uso / días del año; la acumulada nunca supera la base amortizable.
   - El gasto generado lleva g.amort = {bienId, y, p} (p = 0 anual, 1-4 trimestre) para no duplicarlo.
   ═══════════════════════════════════════════════════════════════════════════════════════ */
const AMORT = (() => {
  const G = () => CFG.amortizacion.grupos;
  const DIA = 864e5;
  const t0 = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const isoU = ms => new Date(ms).toISOString().slice(0, 10);
  const dAnio = y => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365;
  const base = b => r2(Math.max(0, (+b.valor || 0) - (+b.residual || 0)));
  const anual = b => r2(base(b) * (+b.coef || 0) / 100);
  const inicio = b => b.fechaAmort || b.fechaCompra || '';
  const coefMin = g => G()[g] ? r2(100 / G()[g].anios) : 0;
  const coefMax = g => G()[g] ? G()[g].coef : 0;
  // Amortización acumulada (sin tope) desde el inicio hasta la fecha f incluida
  function bruto(b, f) {
    const ini = inicio(b); if (!ini || !f || f < ini) return 0;
    const fin = b.fechaBaja && b.fechaBaja < f ? b.fechaBaja : f;
    let a = t0(ini); const z = t0(fin); if (z < a) return 0;
    let tot = 0; const cuota = base(b) * (+b.coef || 0) / 100;
    while (a <= z) {
      const y = new Date(a).getUTCFullYear(), finY = Math.min(z, Date.UTC(y, 11, 31));
      tot += cuota * (Math.round((finY - a) / DIA) + 1) / dAnio(y);
      a = Date.UTC(y + 1, 0, 1);
    }
    return tot;
  }
  const acum = (b, f) => r2(Math.min(base(b), bruto(b, f)));
  const diaAntes = f => isoU(t0(f) - DIA);
  const rango = (y, p) => p ? [y + '-' + pad2(p * 3 - 2) + '-01', isoU(Date.UTC(y, p * 3, 0))] : [y + '-01-01', y + '-12-31'];
  const cuota = (b, desde, hasta) => r2(acum(b, hasta) - acum(b, diaAntes(desde)));
  const cuotaPer = (b, y, p) => { const [a, z] = rango(y, p); return cuota(b, a, z); };
  const etiq = (y, p) => p ? p + 'T ' + y : 'Año ' + y;
  // Días en uso del bien dentro del rango
  function diasUso(b, a, z) { const ini = inicio(b); if (!ini) return 0; const x = Math.max(t0(a), t0(ini)), w = Math.min(t0(z), b.fechaBaja ? t0(b.fechaBaja) : Infinity); return w >= x ? Math.round((w - x) / DIA) + 1 : 0; }
  // Días arrendados del inmueble (contratos) dentro del rango
  function diasArr(localId, a, z) {
    const A = t0(a), Z = t0(z), set = new Set();
    S.contratos.filter(c => c.localId === localId).forEach(c => { const x = Math.max(A, c.inicio ? t0(c.inicio) : A), w = Math.min(Z, c.fin ? t0(c.fin) : Z); for (let d = x; d <= w; d += DIA) set.add(d); });
    return set.size;
  }
  // Cuota deducible del periodo: en arrendamiento, solo los días en que el inmueble estuvo arrendado (art. 14 RIRPF)
  function deducible(b, y, p, tit) {
    const [a, z] = rango(y, p), c = cuotaPer(b, y, p);
    const arr = tit && tit.actividades.arrendamiento && !tit.actividades.economica;
    if (!arr || !b.localId || !c) return { cuota: c, imp: c, factor: 1, nota: '' };
    const du = diasUso(b, a, z), da = Math.min(du, diasArr(b.localId, a, z)); const factor = du ? da / du : 0;
    return { cuota: c, imp: r2(c * factor), factor, nota: factor < 1 ? `arrendado ${da} de ${du} días` : '' };
  }
  const generados = b => S.gastos.filter(g => g.amort && g.amort.bienId === b.id);
  const gastoDe = (b, y, p) => generados(b).find(g => g.amort.y === y && (g.amort.p === p || g.amort.p === 0 || p === 0)) || null;
  function estado(b, f) {
    if (b.fechaBaja && b.fechaBaja <= f) return ['', 'baja ' + fdate(b.fechaBaja)];
    if (!inicio(b) || inicio(b) > f) return ['warn', 'sin iniciar'];
    return acum(b, f) >= base(b) - 0.005 ? ['ok', 'amortizado'] : ['info', 'en amortización'];
  }
  // Cuadro por ejercicios
  function cuadro(b) {
    const ini = inicio(b); if (!ini || !(+b.coef > 0)) return [];
    const out = []; let y = +ini.slice(0, 4); const tope = y + 120;
    while (y < tope) {
      const c = cuotaPer(b, y, 0), ac = acum(b, y + '-12-31');
      if (c > 0 || !out.length) out.push({ y, dias: diasUso(b, y + '-01-01', y + '-12-31'), cuota: c, acum: ac, pend: r2(base(b) - ac), gastos: generados(b).filter(g => g.amort.y === y) });
      if (ac >= base(b) - 0.005 || (b.fechaBaja && +b.fechaBaja.slice(0, 4) <= y)) break;
      y++;
    }
    return out;
  }
  const periodoDef = tit => (tit && tit.actividades.economica ? 'T' : 'A');
  // Último periodo terminado (para el aviso del menú)
  function ultimoPeriodo(tit) { const d = new Date(), y = d.getFullYear(), q = Math.floor(d.getMonth() / 3) + 1; if (periodoDef(tit) === 'T') return q === 1 ? [y - 1, 4] : [y, q - 1]; return [y - 1, 0]; }
  function pendientes(tit) { const [y, p] = ultimoPeriodo(tit); if (cerrado(rango(y, p)[1], tit)) return 0; return S.bienes.filter(b => b.titularId === tit.id && cuotaPer(b, y, p) > 0 && !gastoDe(b, y, p)).length; }
  return { base, anual, inicio, coefMin, coefMax, acum, cuota, cuotaPer, rango, etiq, deducible, generados, gastoDe, estado, cuadro, periodoDef, ultimoPeriodo, pendientes, diasUso };
})();

const grupoAm = k => (CFG.amortizacion.grupos[k] || { n: '—' }).n;
const opsGrupoAm = () => Object.entries(CFG.amortizacion.grupos).filter(([k]) => !(k === 'edif' && esArr() && !esEco())).map(([k, g]) => [k, `${g.n} · máx. ${g.coef} % / ${g.anios} años`]);

/* ── Vista ── */
V.amortizaciones = () => {
  const t = T(), y = anioSel('anioAm'), fin = y + '-12-31', q = (S.ui.amBuscar || '').toLowerCase(), est = S.ui.amEstado || 'activos';
  let bs = de('bienes');
  if (est === 'activos') bs = bs.filter(b => !(b.fechaBaja && b.fechaBaja < y + '-01-01') && (AMORT.cuotaPer(b, y, 0) > 0 || AMORT.estado(b, fin)[1] === 'en amortización' || AMORT.estado(b, fin)[1] === 'sin iniciar'));
  if (q) bs = bs.filter(b => [b.codigo, b.nombre, b.prov, b.numSerie, b.ref].join(' ').toLowerCase().includes(q));
  bs.sort((a, b) => String(a.codigo || '').localeCompare(String(b.codigo || ''), 'es', { numeric: true }) || (a.nombre || '').localeCompare(b.nombre || ''));
  const P = AMORT.periodoDef(t) === 'T' ? [1, 2, 3, 4] : [0];
  const cuotaY = r2(bs.reduce((a, b) => a + AMORT.cuotaPer(b, y, 0), 0));
  const genY = r2(de('gastos').filter(g => g.amort && g.amort.y === y).reduce((a, g) => a + (+g.base || 0), 0));
  const pend = r2(bs.reduce((a, b) => a + AMORT.base(b) - AMORT.acum(b, fin), 0));
  const arr = esArr() && !esEco();
  const chips = b => P.map(p => { const g = AMORT.gastoDe(b, y, p), c = AMORT.cuotaPer(b, y, p); if (!c && !g) return ''; return `<span class="bdg ${g ? 'ok' : 'warn'}" title="${g ? 'Gasto registrado: ' + eur(g.base) : 'Sin gasto: ' + eur(c)}">${p ? p + 'T' : y}${g ? ' ✓' : ''}</span>`; }).join(' ') || '<span class="muted xs">—</span>';
  return cab('Amortizaciones', 'Registro de bienes amortizables · cuadro de amortización · gasto del periodo',
    `<button class="btn" onclick="importarAmortizaciones()">⇪ Importar</button><button class="btn" onclick="csvBienes()">⬇ CSV</button><button class="btn" onclick="informeAmort()">🖨 Informe ${y}</button><button class="btn" onclick="generarGastosAmort()">⚙ Generar gastos</button><button class="btn pri" onclick="editarBien()">＋ Nuevo bien</button>`) +
    `<div class="aviso i" style="margin-bottom:14px">${arr
      ? 'Registra aquí los <b>muebles, electrodomésticos y enseres cedidos con el inmueble</b> (art. 14.2.b RIRPF, tabla simplificada). La amortización del propio inmueble (3 %, art. 23.1.b LIRPF) ya la calcula la Renta desde <b>Inmuebles</b>: no la des de alta aquí. El gasto se genera <b>por año</b> y solo por los días en que el inmueble estuvo arrendado.'
      : 'Tabla de amortización simplificada (Orden 27/03/1998, art. 30.1ª RIRPF): método lineal y coeficiente entre el mínimo y el máximo del grupo. El gasto se genera <b>por trimestre</b> y entra en el Modelo 130 y en la Renta. La compra del bien no es gasto de IRPF: solo su IVA es deducible en el 303.'}</div>
    <div class="grid g5" style="margin-bottom:14px">${kpi('Bienes', bs.length, est === 'activos' ? 'en amortización en ' + y : 'todos')}${kpi('Valor amortizable', eur(r2(bs.reduce((a, b) => a + AMORT.base(b), 0))))}${kpi('Cuota ' + y, eur(cuotaY), 'según cuadro', 't-info')}${kpi('Registrado como gasto', eur(genY), genY + 0.005 < cuotaY ? 'faltan ' + eur(r2(cuotaY - genY)) : 'al día', genY + 0.005 < cuotaY ? 't-bad' : 't-ok')}${kpi('Pendiente a 31/12/' + y, eur(pend))}</div>
    <div class="card"><div class="toolbar">${selAnio('anioAm', [])}<select class="inp" onchange="S.ui.amEstado=this.value;pintar()">${[['activos', 'Con amortización en el año'], ['todos', 'Todos los bienes']].map(([v, l]) => `<option value="${v}"${est === v ? ' selected' : ''}>${l}</option>`).join('')}</select><input class="inp search" placeholder="Buscar bien, código, proveedor…" value="${esc(S.ui.amBuscar || '')}" oninput="S.ui.amBuscar=this.value;clearTimeout(window._amq);window._amq=setTimeout(()=>{pintar();const i=$('.search');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},300)"></div>
    ${UI.tabla([
      { h: 'Código', v: b => `<span class="mono">${esc(b.codigo || '—')}</span>` },
      { h: 'Bien', v: b => `<b>${esc(b.nombre)}</b><div class="xs muted">${esc(grupoAm(b.grupo))}${arr && b.localId ? ' · ' + esc((porId('locales', b.localId) || {}).alias || '') : ''}</div>` },
      { h: 'Inicio', v: b => fdate(AMORT.inicio(b)) },
      { h: 'Valor', r: 1, v: b => eur(AMORT.base(b)) + (+b.residual ? `<div class="xs muted">residual ${eur(b.residual)}</div>` : ''), tot: () => eur(r2(bs.reduce((a, b) => a + AMORT.base(b), 0))) },
      { h: 'Coef.', r: 1, v: b => `<span style="white-space:nowrap">${num(b.coef, 2)} %</span>` },
      { h: 'Cuota ' + y, r: 1, v: b => eur(AMORT.cuotaPer(b, y, 0)), tot: () => eur(cuotaY) },
      { h: 'Acumulada', r: 1, v: b => eur(AMORT.acum(b, fin)), tot: () => eur(r2(bs.reduce((a, b) => a + AMORT.acum(b, fin), 0))) },
      { h: 'Pendiente', r: 1, v: b => eur(r2(AMORT.base(b) - AMORT.acum(b, fin))), tot: () => eur(pend) },
      { h: 'Estado', v: b => { const [c, l] = AMORT.estado(b, fin); return `<span class="bdg ${c}">${l}</span>`; } },
      { h: 'Gasto ' + y, v: chips },
      { h: 'Factura', v: b => b.adjunto ? UI.attHtml(b.adjunto) : '<span class="muted xs">—</span>' }
    ], bs, { pie: true, vacio: de('bienes').length ? 'Ningún bien con amortización en ' + y + '. Elige «Todos los bienes» para verlos todos.' : 'Aún no hay bienes. Pulsa «＋ Nuevo bien», da de alta uno desde un gasto (botón derecho → «Dar de alta como bien amortizable») o importa los de Amortizaciones PJLR.',
      acciones: b => `<button class="ib" title="Editar" onclick="editarBien('${b.id}')">✎</button><button class="ib" title="Cuadro de amortización" onclick="cuadroBien('${b.id}')">👁</button><button class="ib" title="Generar gasto de amortización" onclick="generarGastosAmort('${b.id}')">⚙</button><button class="ib" title="Duplicar" onclick="duplicarBien('${b.id}')">⧉</button><button class="ib del" title="Eliminar" onclick="borrarBien('${b.id}')">🗑</button>` })}</div>`;
};

/* ── Alta / edición ── */
function siguienteCodigoBien() { const n = de('bienes').map(b => parseInt(String(b.codigo || '').replace(/\D/g, ''), 10)).filter(x => !isNaN(x)); return String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0'); }
async function editarBien(id, plantilla) {
  const t = T(), prev = id ? porId('bienes', id) : null, arr = esArr() && !esEco();
  const b = prev ? clone(prev) : { codigo: siguienteCodigoBien(), grupo: arr ? 'inst' : 'info', coef: arr ? 10 : 26, residual: 0, fechaCompra: hoy(), fechaAmort: hoy(), ...(plantilla || {}) };
  if (!b.localId && arr && de('locales').length === 1) b.localId = de('locales')[0].id;
  const gastosCompra = [['', '— Ninguno —'], ...de('gastos').filter(g => !g.amort).sort((a, c) => (c.fecha || '').localeCompare(a.fecha || '')).slice(0, 300).map(g => [g.id, `${fdate(g.fecha)} · ${g.prov || ''} · ${g.concepto} · ${eur(g.base)}`])];
  const helpCoef = g => `Entre ${num(AMORT.coefMin(g), 2)} % (mínimo: 100 / ${CFG.amortizacion.grupos[g] ? CFG.amortizacion.grupos[g].anios : '—'} años) y ${AMORT.coefMax(g)} % (máximo de la tabla). Se mantiene constante.`;
  const r = await UI.form({
    titulo: prev ? 'Editar bien' : 'Nuevo bien amortizable', ancho: 'wide', datos: b,
    campos: [
      { k: 'codigo', l: 'Código', c: 2 }, { k: 'nombre', l: 'Descripción del bien', c: 7, req: 1 }, { k: 'numSerie', l: 'Nº de serie / matrícula', c: 3 },
      { k: 'grupo', l: 'Grupo de la tabla (Orden 27/03/1998)', t: 'sel', op: opsGrupoAm, c: 8, req: 1 }, { k: 'coef', l: 'Coeficiente anual (%)', t: 'num', step: '0.01', c: 4, req: 1, help: helpCoef(b.grupo) },
      { k: 'valor', l: 'Valor de adquisición (€)', t: 'money', c: 4, req: 1, help: 'Precio + gastos accesorios. Sin IVA si es deducible; con IVA si no lo es.' }, { k: 'residual', l: 'Valor residual (€)', t: 'money', c: 4, help: 'Normalmente 0.' }, { k: 'html', t: 'html', c: 4, h: '<div class="help" id="amCalc" style="margin-top:22px"></div>' },
      { k: 'fechaCompra', l: 'Fecha de adquisición', t: 'date', c: 4 }, { k: 'fechaAmort', l: 'Puesta en funcionamiento (inicio)', t: 'date', c: 4, req: 1, help: 'La amortización empieza aquí.' }, { k: 'fechaBaja', l: 'Fecha de baja (venta, desguace…)', t: 'date', c: 4 },
      { t: 'sep', l: 'Compra' },
      { k: 'prov', l: 'Proveedor', c: 5 }, { k: 'provNif', l: 'NIF proveedor', t: 'nif', c: 3 }, { k: 'ref', l: 'Nº factura', c: 4 },
      { k: 'gastoId', l: 'Gasto de compra registrado (opcional)', t: 'sel', op: gastosCompra, c: arr ? 6 : 12, help: 'Se marcará como no deducible en IRPF: la compra se deduce por la amortización, no de una vez.' },
      ...(arr ? [{ k: 'localId', l: 'Inmueble en el que está cedido', t: 'sel', op: opsLocales, c: 6, help: 'Para deducir solo los días arrendados.' }] : []),
      { k: 'adjunto', l: 'Factura de compra', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }
    ],
    onOpen: (ov, _c, adj) => {
      const g = $('[data-k=grupo]', ov), c = $('[data-k=coef]', ov), v = $('[data-k=valor]', ov), rs = $('[data-k=residual]', ov), out = $('#amCalc', ov), gs = $('[data-k=gastoId]', ov);
      const calc = () => { const bb = { valor: +v.value || 0, residual: +rs.value || 0, coef: +c.value || 0 }; const an = AMORT.anual(bb); out.innerHTML = an ? `Cuota anual: <b>${eur(an)}</b><br>Años: ${num(AMORT.base(bb) / an, 1)}` : ''; };
      g.onchange = () => { c.value = AMORT.coefMax(g.value); const h = c.closest('.fld').querySelector('.help'); if (h) h.textContent = helpCoef(g.value); calc(); };
      [c, v, rs].forEach(e => e.oninput = calc); calc();
      gs.onchange = () => { const x = porId('gastos', gs.value); if (!x) return; const set = (k, val) => { const e = $(`[data-k=${k}]`, ov); if (e && !e.value) e.value = val || ''; };
        set('prov', x.prov); set('provNif', x.provNif); set('ref', x.ref); set('nombre', x.concepto); set('fechaCompra', x.fecha); if (!+v.value) { v.value = F.gastoIRPF({ ...x, deducibleIRPF: true }); calc(); } };
    },
    validar: o => {
      if (!CFG.amortizacion.grupos[o.grupo]) return 'Elige el grupo de la tabla.';
      const mn = AMORT.coefMin(o.grupo), mx = AMORT.coefMax(o.grupo);
      if (!(o.coef > 0) || o.coef > mx + 1e-9) return `El coeficiente máximo del grupo es ${mx} %.`;
      if (o.coef < mn - 0.005) return `El coeficiente mínimo del grupo es ${num(mn, 2)} % (periodo máximo de ${CFG.amortizacion.grupos[o.grupo].anios} años).`;
      if (!(o.valor > 0)) return 'Indica el valor de adquisición.';
      if ((+o.residual || 0) >= o.valor) return 'El valor residual debe ser menor que el de adquisición.';
      if (o.fechaBaja && o.fechaBaja < o.fechaAmort) return 'La baja no puede ser anterior al inicio.';
      if (prev) { const afect = AMORT.generados(prev).find(g => cerrado(g.fecha) && (o.coef !== prev.coef || o.valor !== prev.valor || o.fechaAmort !== prev.fechaAmort)); if (afect) return 'Hay gastos de amortización en periodos cerrados (' + fdate(afect.fecha) + '): no se puede cambiar el valor, el coeficiente ni el inicio. Reabre el periodo en «Liquidaciones».'; }
      return '';
    }
  });
  if (!r) return;
  const o = { ...b, ...r, titularId: t.id, valor: r2(r.valor), residual: r2(r.residual || 0), coef: +r.coef };
  let aviso = '';
  const gc = o.gastoId && porId('gastos', o.gastoId);
  if (gc) {
    if (!o.adjunto && gc.adjunto) o.adjunto = gc.adjunto;
    if (gc.deducibleIRPF !== false) {
      if (cerrado(gc.fecha)) aviso = `El gasto de compra (${fdate(gc.fecha)}) está en un periodo cerrado y figura como deducible en IRPF. Si se dedujo en el 130, hay que regularizarlo: reabre el trimestre y desmarca «Gasto deducible en IRPF».`;
      else { gc.deducibleIRPF = false; gc.notas = ((gc.notas || '') + '\nCompra de inmovilizado: se deduce por amortización (bien ' + (o.codigo || '') + ').').trim(); aviso = 'El gasto de compra se ha marcado como no deducible en IRPF (su IVA sigue siendo deducible en el 303).'; }
    }
  }
  if (!prev) { o.id = uid('bi'); S.bienes.push(o); } else Object.assign(prev, o);
  Store.save(); pintar(); toast('Bien guardado.');
  if (aviso) UI.aviso('Gasto de compra', esc(aviso));
}
function bienDesdeGasto(gid) {
  const g = porId('gastos', gid); if (!g) return;
  ir('amortizaciones');
  editarBien(null, { nombre: g.concepto, valor: F.gastoIRPF({ ...g, deducibleIRPF: true }), fechaCompra: g.fecha, fechaAmort: g.fecha, prov: g.prov || (porId('proveedores', g.proveedorId) || {}).nombre || '', provNif: g.provNif || '', ref: g.ref || '', gastoId: g.id, adjunto: g.adjunto || null, localId: g.localId || '' });
}
function duplicarBien(id) { const b = porId('bienes', id); if (!b) return; editarBien(null, { ...clone(b), id: '', codigo: siguienteCodigoBien(), numSerie: '', gastoId: '', adjunto: null, fechaBaja: '' }); }
async function borrarBien(id) {
  const b = porId('bienes', id); if (!b) return;
  const gs = AMORT.generados(b), cer = gs.filter(g => cerrado(g.fecha)), abiertos = gs.filter(g => !cerrado(g.fecha));
  const msg = '¿Eliminar «' + b.nombre + '»?' + (abiertos.length ? '\n\nTambién se eliminarán sus ' + abiertos.length + ' gasto(s) de amortización de periodos abiertos.' : '') + (cer.length ? '\n\n' + cer.length + ' gasto(s) en periodos cerrados se conservan (ya declarados).' : '');
  if (!(await UI.confirmar('Eliminar bien', msg, 'Eliminar'))) return;
  const ids = new Set(abiertos.map(g => g.id)); S.gastos = S.gastos.filter(g => !ids.has(g.id));
  cer.forEach(g => { g.amort = { ...g.amort, bienBorrado: b.nombre }; });
  if (b.gastoId) { const gc = porId('gastos', b.gastoId); if (gc && gc.deducibleIRPF === false && !cerrado(gc.fecha)) toast('Revisa el gasto de compra: sigue marcado como no deducible en IRPF.', 'warn'); }
  S.bienes = S.bienes.filter(x => x.id !== id); Store.save(); pintar(); toast('Bien eliminado.');
}

/* ── Cuadro de amortización (imprimible) ── */
function htmlCuadroBien(b) {
  const t = T(), filas = AMORT.cuadro(b);
  const dat = [['Código', b.codigo], ['Bien', b.nombre], ['Nº de serie / matrícula', b.numSerie], ['Grupo', grupoAm(b.grupo)], ['Coeficiente', num(b.coef, 2) + ' % (tabla: ' + num(AMORT.coefMin(b.grupo), 2) + ' – ' + AMORT.coefMax(b.grupo) + ' %)'],
    ['Valor de adquisición', eur(b.valor)], ['Valor residual', eur(b.residual || 0)], ['Base amortizable', eur(AMORT.base(b))], ['Cuota anual', eur(AMORT.anual(b))], ['Adquisición', fdate(b.fechaCompra)], ['Puesta en funcionamiento', fdate(AMORT.inicio(b))],
    ['Baja', b.fechaBaja ? fdate(b.fechaBaja) : ''], ['Proveedor', [b.prov, b.provNif].filter(Boolean).join(' · ')], ['Factura', b.ref]].filter(x => x[1]);
  const cuerpo = `<h2>Datos del bien</h2><table class="kv">${dat.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>
  <h2>Cuadro de amortización (método lineal, prorrateo por días)</h2><table><thead><tr><th>Ejercicio</th><th class="r">Días</th><th class="r">Cuota</th><th class="r">Acumulada</th><th class="r">Pendiente</th><th>Gasto registrado</th></tr></thead><tbody>
  ${filas.map(f => `<tr><td>${f.y}</td><td class="r">${f.dias}</td><td class="r">${eur(f.cuota)}</td><td class="r">${eur(f.acum)}</td><td class="r">${eur(f.pend)}</td><td>${f.gastos.length ? f.gastos.map(g => AMORT.etiq(g.amort.y, g.amort.p) + ': ' + eur(g.base)).join('<br>') : '—'}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td>Total</td><td></td><td class="r">${eur(r2(filas.reduce((a, f) => a + f.cuota, 0)))}</td><td></td><td></td><td></td></tr></tfoot></table>`;
  return DOC.informe(t, 'Cuadro de amortización', b.codigo + ' · ' + b.nombre, cuerpo, esc(CFG.amortizacion.norma) + '. Cuota del periodo = cuota anual × días en uso / días del año; la amortización acumulada no supera la base amortizable.');
}
function cuadroBien(id) { const b = porId('bienes', id); if (b) UI.visor('Cuadro de amortización · ' + b.nombre, htmlCuadroBien(b)); }
function informeAmort() {
  const t = T(), y = anioSel('anioAm'), fin = y + '-12-31', bs = de('bienes').filter(b => AMORT.cuotaPer(b, y, 0) > 0 || (AMORT.inicio(b) && AMORT.inicio(b) <= fin && !(b.fechaBaja && b.fechaBaja < y + '-01-01')));
  bs.sort((a, b) => String(a.codigo || '').localeCompare(String(b.codigo || ''), 'es', { numeric: true }));
  const P = AMORT.periodoDef(t) === 'T' ? [1, 2, 3, 4] : [0];
  const tot = k => r2(bs.reduce((a, b) => a + k(b), 0));
  const cuerpo = `<table><thead><tr><th>Código</th><th>Bien</th><th>Grupo</th><th>Inicio</th><th class="r">Base</th><th class="r">Coef.</th><th class="r">Cuota ${y}</th><th class="r">Acumulada</th><th class="r">Pendiente</th>${P.map(p => `<th class="r">${p ? 'Gasto ' + p + 'T' : 'Gasto'}</th>`).join('')}</tr></thead><tbody>
  ${bs.map(b => `<tr><td>${esc(b.codigo || '')}</td><td>${esc(b.nombre)}</td><td>${esc(grupoAm(b.grupo))}</td><td>${fdate(AMORT.inicio(b))}</td><td class="r">${eur(AMORT.base(b))}</td><td class="r">${num(b.coef, 2)} %</td><td class="r">${eur(AMORT.cuotaPer(b, y, 0))}</td><td class="r">${eur(AMORT.acum(b, fin))}</td><td class="r">${eur(r2(AMORT.base(b) - AMORT.acum(b, fin)))}</td>${P.map(p => { const g = AMORT.gastoDe(b, y, p); return `<td class="r">${g ? eur(g.base) : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="4">Total (${bs.length} bienes)</td><td class="r">${eur(tot(AMORT.base))}</td><td></td><td class="r">${eur(tot(b => AMORT.cuotaPer(b, y, 0)))}</td><td class="r">${eur(tot(b => AMORT.acum(b, fin)))}</td><td class="r">${eur(tot(b => AMORT.base(b) - AMORT.acum(b, fin)))}</td>${P.map(p => `<td class="r">${eur(tot(b => { const g = AMORT.gastoDe(b, y, p); return g ? +g.base : 0; }))}</td>`).join('')}</tr></tfoot></table>`;
  UI.visor('Informe de amortizaciones ' + y, DOC.informe(t, 'Amortizaciones del ejercicio ' + y, t.alias, cuerpo, esc(CFG.amortizacion.norma)));
}
function csvBienes() {
  const y = anioSel('anioAm'), fin = y + '-12-31';
  csv('amortizaciones_' + slug(T().alias) + '_' + y + '.csv', ['Código', 'Bien', 'Nº serie', 'Grupo', 'Coeficiente %', 'Valor', 'Residual', 'Adquisición', 'Inicio', 'Baja', 'Cuota ' + y, 'Acumulada 31/12/' + y, 'Pendiente', 'Proveedor', 'NIF', 'Factura'],
    de('bienes').map(b => [b.codigo, b.nombre, b.numSerie, grupoAm(b.grupo), csvNum(b.coef), csvNum(b.valor), csvNum(b.residual || 0), fdate(b.fechaCompra), fdate(AMORT.inicio(b)), fdate(b.fechaBaja), csvNum(AMORT.cuotaPer(b, y, 0)), csvNum(AMORT.acum(b, fin)), csvNum(r2(AMORT.base(b) - AMORT.acum(b, fin))), b.prov, b.provNif, b.ref]));
}

/* ── Generar el gasto de amortización del periodo ── */
async function generarGastosAmort(soloId) {
  const t = T(); if (!t) return;
  const def = AMORT.ultimoPeriodo(t), modo = AMORT.periodoDef(t);
  let y = def[0], p = def[1];
  const cuerpo = document.createElement('div');
  const pintarLista = () => {
    const [a, z] = AMORT.rango(y, p), filas = de('bienes').filter(b => !soloId || b.id === soloId).map(b => ({ b, d: AMORT.deducible(b, y, p, t), g: AMORT.gastoDe(b, y, p) })).filter(x => x.d.cuota > 0 || x.g);
    const cer = cerrado(z), futuro = z > hoy();
    $('#amLista', cuerpo).innerHTML = (cer ? `<div class="aviso e">${esc(cer)}</div>` : '') + (futuro && !cer ? `<div class="aviso w">El periodo aún no ha terminado (${fdate(z)}). Puedes generarlo ya; la cuota es la del periodo completo.</div>` : '') +
      (filas.length ? `<div class="twrap"><table class="t"><thead><tr><th></th><th>Bien</th><th class="r">Cuota</th><th class="r">Gasto deducible</th><th>Estado</th></tr></thead><tbody>${filas.map((x, i) => `<tr><td>${x.g || !x.d.imp ? '' : `<input type="checkbox" data-i="${i}" checked${cer ? ' disabled' : ''}>`}</td><td><b>${esc(x.b.codigo ? x.b.codigo + ' · ' : '')}${esc(x.b.nombre)}</b><div class="xs muted">${esc(grupoAm(x.b.grupo))} · ${num(x.b.coef, 2)} %</div></td><td class="r num">${eur(x.d.cuota)}</td><td class="r num"><b>${eur(x.d.imp)}</b>${x.d.nota ? `<div class="xs muted">${esc(x.d.nota)}</div>` : ''}</td><td>${x.g ? `<span class="bdg ok">ya registrado · ${esc(AMORT.etiq(x.g.amort.y, x.g.amort.p))}</span>` : !x.d.imp ? '<span class="bdg">sin días arrendados</span>' : '<span class="bdg warn">pendiente</span>'}</td></tr>`).join('')}</tbody></table></div>
        <p class="hint">Se crea un gasto por bien con fecha ${fdate(z)}, sin IVA, deducible en IRPF, categoría «Amortización»${esArr() && !esEco() ? ' y asignado a su inmueble' : ''}. Si lo borras desde «Gastos y pagos», podrás volver a generarlo.</p>`
        : '<div class="empty">No hay cuota de amortización en este periodo.</div>');
    cuerpo._filas = filas; cuerpo._z = z; cuerpo._cer = cer;
  };
  cuerpo.innerHTML = `<div class="toolbar"><select class="inp" id="amY">${[y + 1, y, y - 1, y - 2, y - 3].map(v => `<option${v === y ? ' selected' : ''}>${v}</option>`).join('')}</select><select class="inp" id="amP">${[[0, 'Año completo'], [1, '1T'], [2, '2T'], [3, '3T'], [4, '4T']].map(([v, l]) => `<option value="${v}"${v === p ? ' selected' : ''}>${l}</option>`).join('')}</select><span class="muted small">${modo === 'T' ? 'Actividad económica: lo normal es por trimestre (Modelo 130).' : 'Arrendamiento: lo normal es por año (Renta).'}</span></div><div id="amLista"></div>`;
  const r = await UI.modal({
    titulo: 'Generar gastos de amortización', ancho: 'wide', cuerpo,
    onOpen: ov => { $('#amY', ov).onchange = e => { y = +e.target.value; pintarLista(); }; $('#amP', ov).onchange = e => { p = +e.target.value; pintarLista(); }; pintarLista(); },
    botones: [{ t: 'Cancelar', v: null }, { t: 'Generar gastos', cls: 'pri', fn: ov => { if (cuerpo._cer) { toast('El periodo está cerrado.', 'warn'); return false; } const sel = $$('input[data-i]:checked', ov).map(e => cuerpo._filas[+e.dataset.i]); if (!sel.length) { toast('No hay gastos pendientes que generar.', 'warn'); return false; } return sel; } }]
  });
  if (!r) return;
  const z = cuerpo._z, et = AMORT.etiq(y, p);
  r.forEach(({ b, d }) => {
    S.gastos.push({ id: uid('ga'), titularId: t.id, fecha: z, prov: 'Amortización', provNif: '', ref: '', concepto: 'Amortización ' + et + ' · ' + (b.codigo ? b.codigo + ' ' : '') + b.nombre, base: d.imp, iva: 0, cuotaIVA: 0, total: d.imp,
      cat: 'amort', deducibleIVA: false, deducibleIRPF: true, estado: 'pagado', fechaPago: z, localId: b.localId || '', adjunto: null,
      notas: `${grupoAm(b.grupo)} · ${num(b.coef, 2)} % sobre ${eur(AMORT.base(b))}${d.nota ? ' · ' + d.nota : ''}. ${CFG.amortizacion.norma}.`, amort: { bienId: b.id, y, p } });
  });
  Store.save(); pintar(); toast(r.length + ' gasto(s) de amortización de ' + et + ' por ' + eur(r2(r.reduce((a, x) => a + x.d.imp, 0))) + '.');
}

/* ── Importar bienes de Amortizaciones PJLR (empresa_*.json, copia .zip o bienes.json) ── */
const AM_CAT = [[/veh[ií]c|transp|furgo|coche|moto|cami[oó]n/i, 'trans'], [/inform|ordenad|port[aá]til|pc\b|software|programa|impres|pantalla/i, 'info'], [/maquin/i, 'maq'], [/herram|[uú]til/i, 'util'], [/edific|construc|local|nave/i, 'edif']];
const grupoDeCategoria = c => (AM_CAT.find(([re]) => re.test(c || '')) || [0, 'inst'])[1];
async function leerAmortizacionesPJLR(file) {
  const num2 = v => { if (typeof v === 'number') return v; const s = String(v ?? '').trim(); if (!s) return 0; return +(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s) || 0; };
  let bienes = null, empresa = null; const fact = {};
  if (/\.zip$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file), ents = Object.values(zip.files).filter(e => !e.dir);
    const eb = ents.find(e => /(^|\/)bienes\.json$/i.test(e.name)), ee = ents.find(e => /(^|\/)empresa\.json$/i.test(e.name)), emp = ents.filter(e => /empresa_.*\.json$/i.test(e.name));
    if (eb) { bienes = JSON.parse(await eb.async('string')); if (ee) empresa = JSON.parse(await ee.async('string')); }
    else if (emp.length) { const j = JSON.parse(await emp[0].async('string')); bienes = j.bienes; empresa = j.empresa; }
    for (const e of ents.filter(e => /^facturas\//i.test(e.name))) fact[e.name.replace(/^facturas\//i, '')] = new Uint8Array(await e.async('uint8array'));
  } else { const j = JSON.parse(await file.text()); if (Array.isArray(j)) bienes = j; else { bienes = j.bienes; empresa = j.empresa || null; } }
  if (!Array.isArray(bienes)) throw new Error('El archivo no contiene bienes de Amortizaciones PJLR.');
  const out = bienes.map((b, i) => {
    const grupo = grupoDeCategoria(b.categoria), g = CFG.amortizacion.grupos[grupo], vida = parseInt(b.vida, 10) || 0, avisos = [];
    let coef = vida ? r2(100 / vida) : g.coef;
    if (coef > g.coef) { avisos.push(`vida útil ${vida} años = ${num(coef, 2)} %: supera el máximo del grupo; se aplica ${g.coef} %`); coef = g.coef; }
    if (coef < r2(100 / g.anios)) { avisos.push(`vida útil ${vida} años supera el periodo máximo (${g.anios}); se aplica ${num(r2(100 / g.anios), 2)} %`); coef = r2(100 / g.anios); }
    const v = typeof b.vendedor === 'object' && b.vendedor ? b.vendedor : { nombre: b.vendedor || '' };
    const f = b.factura && b.factura.name ? b.factura : null;
    let bytes = null;
    if (f && f.dataUrl) { const m = /base64,(.*)$/.exec(f.dataUrl); if (m) bytes = Uint8Array.from(atob(m[1]), ch => ch.charCodeAt(0)); }
    if (f && !bytes) { const k = Object.keys(fact).find(n => n.endsWith('_' + f.name) && n.includes('_' + (b.codigo || '') + '_')) || Object.keys(fact).find(n => n.endsWith(f.name)); if (k) bytes = fact[k]; }
    return { bien: { codigo: String(b.codigo || String(i + 1).padStart(3, '0')), nombre: String(b.nombre || '').trim(), numSerie: b.numeroserie || b.numeroSerie || '', grupo, coef, valor: r2(num2(b.valor)), residual: r2(num2(b.valorResidual)),
      fechaCompra: b.fecha || '', fechaAmort: b.fechaAmort || b.fecha || '', fechaBaja: '', prov: v.nombre || '', provNif: (v.cif || '').toUpperCase(), ref: '', notas: 'Importado de Amortizaciones PJLR (categoría «' + (b.categoria || '—') + '», vida útil ' + (vida || '—') + ' años).' },
      factura: f && bytes ? { bytes, nombre: f.name, tipo: f.type } : null, avisos };
  });
  return { lista: out, empresa };
}
async function importarAmortizaciones() {
  const t = T(), fi = document.createElement('input'); fi.type = 'file'; fi.accept = '.json,.zip';
  fi.onchange = async () => {
    const file = fi.files[0]; if (!file) return;
    let res; try { res = await leerAmortizacionesPJLR(file); } catch (e) { return UI.aviso('No se puede importar', esc(e.message)); }
    const yaHay = x => de('bienes').some(b => b.nombre === x.bien.nombre && b.valor === x.bien.valor && b.fechaAmort === x.bien.fechaAmort);
    const nifE = res.empresa && (res.empresa.cif || res.empresa.nif) ? String(res.empresa.cif || res.empresa.nif).toUpperCase() : '';
    const otro = nifE && nifE !== String(t.nif || '').toUpperCase();
    const cuerpo = `${otro ? `<div class="aviso e">Los bienes son de <b>${esc(res.empresa.nombre || '')}</b> (${esc(nifE)}), no de ${esc(t.nombre)} (${esc(t.nif)}). Comprueba que quieres importarlos en este titular.</div>` : ''}
      <div class="twrap"><table class="t"><thead><tr><th></th><th>Bien</th><th>Grupo</th><th class="r">Valor</th><th class="r">Coef.</th><th>Inicio</th><th>Avisos</th></tr></thead><tbody>${res.lista.map((x, i) => `<tr><td><input type="checkbox" data-i="${i}"${yaHay(x) ? '' : ' checked'}></td><td><b>${esc(x.bien.codigo)} · ${esc(x.bien.nombre)}</b>${x.factura ? '<div class="xs muted">📎 ' + esc(x.factura.nombre) + '</div>' : ''}</td><td class="small">${esc(grupoAm(x.bien.grupo))}</td><td class="r num">${eur(x.bien.valor)}</td><td class="r num">${num(x.bien.coef, 2)} %</td><td>${fdate(x.bien.fechaAmort)}</td><td class="xs">${yaHay(x) ? '<span class="bdg">ya existe</span> ' : ''}${x.avisos.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">Revisa el grupo de cada bien después de importarlo: se deduce de la categoría de la aplicación anterior. No se crean gastos: genéralos después con «⚙ Generar gastos» para los periodos que aún no hayas declarado.</p>`;
    const ok = await UI.modal({ titulo: 'Importar bienes en ' + t.alias, ancho: 'wide', cuerpo, botones: [{ t: 'Cancelar', v: null }, { t: 'Importar seleccionados', cls: 'pri', fn: ov => $$('input[data-i]:checked', ov).map(e => +e.dataset.i) }] });
    if (!ok || !ok.length) return;
    for (const i of ok) { const x = res.lista[i], b = { ...x.bien, id: uid('bi'), titularId: t.id, adjunto: null }; if (x.factura) b.adjunto = await ADJ.poner(x.factura.bytes, x.factura.nombre, x.factura.tipo); S.bienes.push(b); }
    Store.save(); ir('amortizaciones'); toast(ok.length + ' bien(es) importado(s).');
  };
  fi.click();
}
