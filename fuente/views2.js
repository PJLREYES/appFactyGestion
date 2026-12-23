/* ═══════════════════════════════════════════════════════════════════════════════════════
   VISTAS (2/3) · liquidaciones, modelos y presentaciones, renta, libros, vencimientos,
   agenda y documentación
   ═══════════════════════════════════════════════════════════════════════════════════════ */

/* ═══ LIQUIDACIONES TRIMESTRALES ═══ */
V.liquidaciones = () => {
  const t = T(), y = +(S.ui.liqAnio || new Date().getFullYear()), q = +(S.ui.liqTrim || Math.floor(new Date().getMonth() / 3) + 1);
  const m3 = F.m303(S, t.id, y, q), m1 = esEco() ? F.m130(S, t, y, q) : null, c = (t.cierres || {})[y + '_T' + q];
  const anual = [1, 2, 3, 4].map(n => F.m303(S, t.id, y, n));
  const ret115 = esArr() ? r2(de('facturas').filter(f => F.anioDe(f.fecha) === y && F.trimDe(f.fecha) === q).reduce((a, f) => a + f.retIRPF, 0)) : 0;
  const pres = k => (t.presentaciones || {})[k] || {};
  const docsP = k => docsPresentacion(k);
  const k303 = '303_' + y + '_T' + q, k130 = '130_' + y + '_T' + q;
  const chipPres = (k, cod) => { const p = pres(k); return `<button class="btn sm ${p.presentado ? '' : 'pri'}" onclick="marcarPresentado('${k}','${cod}')">${p.presentado ? '✓ Presentado' + (p.fecha ? ' el ' + fdate(p.fecha) : '') : 'Marcar presentado'}</button>${docsP(k).map(d => UI.attHtml(d.adjunto)).join('')}`; };
  const manuales = (t.modelosManual || []).filter(m => +m.anio === y && +m.trimestre === q);
  const totalPagar = Math.max(0, m3.resultado) + (m1 ? m1.aIngresar : 0) + manuales.reduce((a, m) => a + (+m.importe || 0), 0);
  const anios = [...new Set([...aniosDe('facturas', 'gastos'), y])].sort((a, b) => b - a);
  return cab('Liquidaciones trimestrales', 'Modelo 303' + (esEco() ? ' · Modelo 130' : '') + (esArr() ? ' · información del 115' : ''),
    `<select class="inp" onchange="S.ui.liqAnio=this.value;pintar()">${anios.map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select><select class="inp" onchange="S.ui.liqTrim=this.value;pintar()">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === q ? ' selected' : ''}>${n}T</option>`).join('')}</select>`) +
    `<div class="aviso ${c ? 'o' : ''}" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><b>${c ? '🔒 ' + q + 'T ' + y + ' cerrado' + (c.fecha ? ' el ' + fdate(c.fecha) : '') : '🔓 ' + q + 'T ' + y + ' abierto'}</b><span class="small muted">${c ? 'No se pueden crear, modificar ni borrar facturas o gastos de este trimestre.' : 'Al cerrarlo se bloquean los registros de ese periodo (recomendado tras presentar los modelos).'}</span><span style="flex:1"></span>${[1, 2, 3, 4].map(n => `<button class="btn sm ${n === q ? 'pri' : ''}" onclick="S.ui.liqTrim=${n};pintar()">${(t.cierres || {})[y + '_T' + n] ? '🔒' : '🔓'} ${n}T</button>`).join('')}<button class="btn sm" onclick="${c ? 'reabrirTrim' : 'cerrarTrim'}(${y},${q})">${c ? 'Reabrir' : 'Cerrar trimestre'}</button></div>
    <div class="grid ${m1 ? 'g2' : 'g2'}">
    <div class="card"><h3><span><span class="bdg gold">Mod. 303</span> IVA · ${q}T ${y}</span><span class="h3a"><button class="btn sm" onclick="borrador303(${y},${q})">🖨 Borrador</button></span></h3>
      ${UI.tabla([{ h: 'Tipo', v: r => r[0] + ' %' }, { h: 'Base', r: 1, v: r => eur(r[1].base) }, { h: 'Cuota', r: 1, v: r => eur(r[1].cuota) }], Object.entries(m3.porTipo).sort((a, b) => +a[0] - +b[0]), { vacio: 'Sin facturas emitidas en el trimestre.' })}
      <div class="kv" style="margin-top:12px"><div>IVA devengado (${m3.nFacturas} facturas)</div><div class="num">${eur(m3.dev)}</div><div>IVA deducible (${m3.nGastos} gastos, base ${eur(m3.sopBase)})</div><div class="num">${eur(m3.sop)}</div>
      <div><b>Resultado</b></div><div class="num"><b class="${m3.resultado > 0 ? 'bad' : 'ok'}" style="font-size:17px">${eur(m3.resultado)}</b> ${m3.resultado > 0 ? '<span class="bdg bad">a ingresar</span>' : m3.resultado < 0 ? `<span class="bdg info">${q === 4 ? 'a compensar o devolver' : 'a compensar'}</span>` : ''}</div>
      <div>Plazo</div><div>${fdate(F.iso(m3.plazo))} ${badgeDias(diasHasta(F.iso(m3.plazo)))}</div></div>
      <div class="toolbar" style="margin:12px 0 0">${chipPres(k303, '303')}</div></div>
    ${m1 ? `<div class="card"><h3><span><span class="bdg info">Mod. 130</span> IRPF pago fraccionado · ${q}T ${y}</span><span class="h3a"><button class="btn sm" onclick="borrador130(${y},${q})">🖨 Borrador</button></span></h3>
      <div class="kv"><div>[01] Ingresos acumulados</div><div class="num">${eur(m1.ingresos)}</div><div>Gastos acumulados</div><div class="num">${eur(m1.gastos)}</div>
      <div>Provisión difícil justificación (${m1.pctDificil} %, máx. ${eur(CFG.eds.topeDificil)})</div><div class="num">${eur(m1.provisionDificil)}</div>
      <div>[03] Rendimiento neto acumulado</div><div class="num">${eur(m1.rendimiento)}</div><div>[04] 20 % del rendimiento</div><div class="num">${eur(m1.cuotaIntegra)}</div>
      <div>[05] Pagos de trimestres anteriores</div><div class="num">${eur(m1.pagosPrevios)}<div class="xs muted">${m1.detallePrevios.map(d => `${d.q}T: <a href="#" onclick="editarPago130(${y},${d.q});return false">${eur(d.v)}${d.manual ? ' ✎' : ''}</a>`).join(' · ') || '—'}</div></div>
      <div>[06] Retenciones acumuladas</div><div class="num">${eur(m1.retenciones)}</div><div>[13] Minoración art. 110.3.c) RIRPF</div><div class="num">${eur(m1.minoracion)}</div>
      <div><b>Resultado</b></div><div class="num"><b class="${m1.resultado > 0 ? 'bad' : 'ok'}" style="font-size:17px">${eur(m1.resultado)}</b> ${m1.resultado < 0 ? '<span class="bdg info">negativo: se declara 0 y se deduce en los siguientes</span>' : ''}</div>
      <div>Plazo</div><div>${fdate(F.iso(m1.plazo))} ${badgeDias(diasHasta(F.iso(m1.plazo)))}</div></div>
      <div class="toolbar" style="margin:12px 0 0">${chipPres(k130, '130')}<span class="sp"></span><button class="btn sm" onclick="ajustes130()">⚙ Ajustes 130</button></div></div>` :
      `<div class="card"><h3><span><span class="bdg teal">Mod. 115</span> Retenciones del arrendamiento · ${q}T ${y}</span></h3><p class="small">El Modelo 115 lo presenta el <b>arrendatario</b> (art. 101.8 LIRPF). Estas son las retenciones que te han practicado en el trimestre, deducibles en tu Renta:</p><div class="kv"><div>Retenciones soportadas</div><div class="num"><b>${eur(ret115)}</b></div><div>Facturas</div><div>${de('facturas').filter(f => F.anioDe(f.fecha) === y && F.trimDe(f.fecha) === q).length}</div></div><p class="hint">Conviene comprobar que el arrendatario las declara: el certificado anual (Mod. 180) debe coincidir con la suma del ejercicio.</p></div>`}
    </div>
    <div class="grid g2"><div class="card"><h3>Otros modelos del trimestre <button class="btn sm" onclick="nuevoModeloManual(${y},${q})">＋ Añadir</button></h3>${UI.tabla([{ h: 'Modelo', v: m => '<b>' + esc(m.numero) + '</b> · ' + esc(m.nombre) }, { h: 'Importe', r: 1, v: m => eur(m.importe) }, { h: 'Notas', v: m => esc(m.notas || '') }], manuales, { vacio: 'Ninguno.', acciones: m => `<button class="ib del" onclick="borrarModeloManual('${m.id}')">🗑</button>` })}
      <div class="kv" style="margin-top:12px"><div><b>Total a ingresar en el trimestre</b></div><div class="num"><b class="gold" style="font-size:17px">${eur(totalPagar)}</b></div></div></div>
    <div class="card"><h3>Mod. 303 · resumen ${y}</h3>${UI.tabla([{ h: 'Trim.', v: r => r.t + 'T' }, { h: 'Base dev.', r: 1, v: r => eur(r.baseDev), tot: rs => eur(rs.reduce((a, r) => a + r.baseDev, 0)) }, { h: 'Devengado', r: 1, v: r => eur(r.dev), tot: rs => eur(rs.reduce((a, r) => a + r.dev, 0)) }, { h: 'Deducible', r: 1, v: r => eur(r.sop), tot: rs => eur(rs.reduce((a, r) => a + r.sop, 0)) }, { h: 'Resultado', r: 1, v: r => `<b>${eur(r.resultado)}</b>`, tot: rs => eur(rs.reduce((a, r) => a + r.resultado, 0)) }, { h: '', v: r => pres('303_' + y + '_T' + r.t).presentado ? '<span class="bdg ok">✓</span>' : '' }], anual, { pie: true })}
      <p class="hint">${(t.modelos || []).some(m => m.codigo === '390' && m.activo) ? 'Modelo 390 activo: resumen anual en enero.' : 'Sin Modelo 390: la información anual se cumplimenta en el 303 del 4T (exoneración de la Orden HAP/2194/2013 para arrendadores urbanos sin otra actividad, entre otros supuestos).'}</p></div></div>`;
};
async function cerrarTrim(y, q) {
  const t = T(), m3 = F.m303(S, t.id, y, q), m1 = t.actividades.economica ? F.m130(S, t, y, q) : null;
  const fin = new Date(y, q * 3, 0), aviso = new Date() <= fin ? '\n\n⚠ El trimestre aún no ha terminado (finaliza el ' + fin.toLocaleDateString('es-ES') + ').' : '';
  if (!(await UI.confirmar('Cerrar ' + q + 'T ' + y, `Facturas: ${m3.nFacturas} · Mod. 303: ${eur(m3.resultado)}${m1 ? ' · Mod. 130: ' + eur(m1.resultado) : ''}\n\nUna vez cerrado no se podrán añadir, modificar ni eliminar registros de este trimestre.${aviso}`, 'Cerrar trimestre', 'pri'))) return;
  t.cierres[y + '_T' + q] = { fecha: hoy(), resumen: { facturas: m3.nFacturas, gastos: de('gastos').filter(g => F.anioDe(g.fecha) === y && F.trimDe(g.fecha) === q).length, r303: m3.resultado, r130: m1 ? m1.resultado : null }, por: AUTH.actual ? AUTH.actual.nombre : '' };
  Store.save(); pintar(); toast('🔒 ' + q + 'T ' + y + ' cerrado.');
}
async function reabrirTrim(y, q) { if (!(await UI.confirmar('Reabrir ' + q + 'T ' + y, 'Si los modelos ya están presentados, cualquier cambio exigirá una autoliquidación complementaria o una rectificación.', 'Reabrir'))) return; delete T().cierres[y + '_T' + q]; Store.save(); pintar(); }
function docsPresentacion(k, tit) { tit = tit || T(); return S.documentos.filter(d => d.titularId === tit.id && d.presentacion === k && d.adjunto); }
async function marcarPresentado(k, cod) {
  const t = T(), p = t.presentaciones[k] || { presentado: false, fecha: '', nota: '' };
  const vinc = docsPresentacion(k).map(d => ({ docId: d.id, ref: d.adjunto }));   // ya en Documentación
  const quitar = new Set(), nuevos = [];
  const libres = () => de('documentos').filter(d => !d.presentacion && d.adjunto && !vinc.some(v => v.docId === d.id));
  const r = await UI.form({ titulo: 'Presentación · ' + etiqPres(k), campos: [{ k: 'presentado', l: 'Presentado', t: 'chk', c: 4 }, { k: 'fecha', l: 'Fecha de presentación', t: 'date', c: 4 }, { k: 'csv', l: 'CSV / nº justificante', c: 4 }, { k: 'importe', l: 'Importe ingresado / a devolver', t: 'money', c: 6 }, { k: 'nota', l: 'Notas', c: 6 },
    { k: '_d', t: 'html', h: '<label class="small muted">Justificantes · se guardan también en «Documentación» (categoría AEAT) y lo que vincules allí aparece aquí</label><div data-docs></div>' }], datos: { ...p, presentado: p.presentado || !p.fecha, fecha: p.fecha || hoy() }, ancho: 'wide',
    onOpen: ov => { const cont = $('[data-docs]', ov); const pintarD = () => {
        const vis = vinc.filter(v => !quitar.has(v.docId)), lib = libres();
        cont.innerHTML = vis.map(v => `<span class="att">📁 <a data-v="${v.docId}">${esc(v.ref.nombre)}</a><button data-q="${v.docId}" title="Desvincular (el documento sigue en Documentación)">✕</button></span>`).join('') + nuevos.map((d, i) => `<span class="att">📎 <a data-n="${i}">${esc(d.nombre)}</a> <span class="xs muted">nuevo</span><button data-qn="${i}">✕</button></span>`).join('')
          + '<div class="drop" style="margin-top:6px">＋ Añadir justificante nuevo (arrastra o pulsa)</div><input type="file" multiple hidden>'
          + (lib.length ? `<div style="margin-top:8px;display:flex;gap:6px"><select class="inp" data-lib style="flex:1"><option value="">— Vincular un documento que ya está en Documentación —</option>${lib.map(d => `<option value="${d.id}">${esc(fdate(d.fecha) + ' · ' + d.titulo + ' (' + d.adjunto.nombre + ')')}</option>`).join('')}</select><button type="button" class="btn sm" data-vin>Vincular</button></div>` : '');
        const fi = $('input[type=file]', cont), dz = $('.drop', cont); dz.onclick = () => fi.click();
        const add = async fs => { for (const f of fs) nuevos.push({ ...(await ADJ.desdeArchivo(f)), fecha: hoy() }); pintarD(); };
        fi.onchange = () => add(fi.files); dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); }; dz.ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); };
        $$('[data-v]', cont).forEach(a => a.onclick = () => ADJ.abrir(vinc.find(v => v.docId === a.dataset.v).ref)); $$('[data-n]', cont).forEach(a => a.onclick = () => ADJ.abrir(nuevos[+a.dataset.n]));
        $$('[data-q]', cont).forEach(b => b.onclick = () => { quitar.add(b.dataset.q); pintarD(); }); $$('[data-qn]', cont).forEach(b => b.onclick = () => { nuevos.splice(+b.dataset.qn, 1); pintarD(); });
        const bv = $('[data-vin]', cont); if (bv) bv.onclick = () => { const id = $('[data-lib]', cont).value; const d = porId('documentos', id); if (d) { vinc.push({ docId: d.id, ref: d.adjunto, nuevo: true }); pintarD(); } };
      }; pintarD(); }
  });
  if (!r) return;
  t.presentaciones[k] = { presentado: !!r.presentado, fecha: r.fecha, csv: r.csv || '', importe: r.importe, nota: r.nota || '', docs: [] };
  vinc.forEach(v => { const d = porId('documentos', v.docId); if (!d) return; d.presentacion = quitar.has(v.docId) ? '' : k; });
  nuevos.forEach((ref, i) => S.documentos.push({ id: uid('dc'), titularId: t.id, fecha: r.fecha || hoy(), categoria: 'AEAT', titulo: etiqPres(k) + (nuevos.length > 1 ? ' (' + (i + 1) + ')' : '') + ' · justificante', notas: r.csv ? 'CSV ' + r.csv : '', entidadTipo: 'organismo', entidadId: 'AEAT — Agencia Estatal de Administración Tributaria', entidadNombre: 'AEAT — Agencia Estatal de Administración Tributaria', presentacion: k, adjunto: ref }));
  if (nuevos.length && !t.docCategorias.includes('AEAT')) t.docCategorias.push('AEAT');
  Store.save(); pintar(); if (nuevos.length) toast(nuevos.length + ' justificante(s) guardado(s) también en Documentación.');
}
async function editarPago130(y, q) { const t = T(), k = y + '_T' + q, v = t.pagos130[k]; const r = await UI.form({ titulo: 'Pago fraccionado ' + q + 'T ' + y, ancho: 'sm', campos: [{ k: 'v', l: 'Importe ingresado en el ' + q + 'T (vacío = el calculado)', t: 'money', c: 12, help: 'Anótalo si lo presentado difiere del cálculo (casilla 05 de los trimestres siguientes).' }], datos: { v: v ?? '' } }); if (!r) return; if (r.v === null || r.v === '') delete t.pagos130[k]; else t.pagos130[k] = r2(r.v); Store.save(); pintar(); }
async function ajustes130() {
  const t = T(), a = t.liqAjustes || {};
  const r = await UI.form({ titulo: 'Ajustes del Modelo 130', campos: [{ k: 'pctDificil', l: 'Gastos de difícil justificación (%)', t: 'sel', op: [[0, '0 % (no se aplica)'], [5, '5 % (art. 30.2.4ª LIRPF, máx. 2.000 €/año)']], c: 6 }, { k: 'rendNetoAnterior', l: 'Rendimientos netos del ejercicio anterior (€)', t: 'money', c: 6, help: 'Para la minoración del art. 110.3.c) RIRPF (≤ 12.000 €). Vacío = no aplica.' }], datos: a });
  if (!r) return; t.liqAjustes = { pctDificil: +r.pctDificil, rendNetoAnterior: r.rendNetoAnterior }; Store.save(); pintar();
}
async function nuevoModeloManual(y, q) { const r = await UI.form({ titulo: 'Otro modelo · ' + q + 'T ' + y, campos: [{ k: 'numero', l: 'Modelo', c: 3, req: 1 }, { k: 'nombre', l: 'Descripción', c: 9, req: 1 }, { k: 'importe', l: 'Importe (€)', t: 'money', c: 4 }, { k: 'notas', l: 'Notas', c: 8 }], datos: {} }); if (!r) return; const m = cerrado(y + '-' + pad2(q * 3) + '-01'); if (m) return UI.aviso('Periodo cerrado', esc(m)); T().modelosManual.push({ id: uid('lm'), ...r, anio: y, trimestre: q }); Store.save(); pintar(); }
async function borrarModeloManual(id) { const t = T(), m = t.modelosManual.find(x => x.id === id); if (!m) return; if (cerrado(m.anio + '-' + pad2(m.trimestre * 3) + '-01')) return UI.aviso('Periodo cerrado', 'Reabre el trimestre para eliminarlo.'); t.modelosManual = t.modelosManual.filter(x => x.id !== id); Store.save(); pintar(); }
function borrador303(y, q) {
  const t = T(), m = F.m303(S, t.id, y, q), P = m.porTipo, c = (tipo, i) => (P[tipo] || {})[i] || 0;
  const fila = (cas, txt, v) => `<tr><td><span class="cas">[${cas}]</span> ${txt}</td><td>${v === '' ? '' : eur(v)}</td></tr>`;
  const otros = Object.keys(P).filter(k => !['0', '4', '10', '21'].includes(k));
  const body = `<div class="wm">BORRADOR INFORMATIVO · no válido para su presentación · casillas orientativas (PENDIENTE DE VERIFICAR con el diseño vigente del modelo en la Sede de la AEAT)</div>
  <h2>Identificación</h2><table class="kv"><tbody><tr><td>NIF · Apellidos y nombre</td><td>${esc(t.nif)} · ${esc(t.nombre)}</td></tr><tr><td>Ejercicio · periodo</td><td>${y} · ${q}T</td></tr><tr><td>Régimen</td><td>General</td></tr></tbody></table>
  <h2>IVA devengado · régimen general</h2><table class="kv"><tbody>${fila('01', 'Base imponible 4 %', c('4', 'base'))}${fila('03', 'Cuota 4 %', c('4', 'cuota'))}${fila('04', 'Base imponible 10 %', c('10', 'base'))}${fila('06', 'Cuota 10 %', c('10', 'cuota'))}${fila('07', 'Base imponible 21 %', c('21', 'base'))}${fila('09', 'Cuota 21 %', c('21', 'cuota'))}${otros.map(k => fila('—', 'Base / cuota al ' + k + ' %', P[k].cuota)).join('')}${fila('27', '<b>Total cuota devengada</b>', m.dev)}</tbody></table>
  <h2>IVA deducible</h2><table class="kv"><tbody>${fila('28', 'Base · cuotas soportadas en operaciones interiores corrientes', m.sopBase)}${fila('29', 'Cuota deducible', m.sop)}${fila('45', '<b>Total a deducir</b>', m.sop)}</tbody></table>
  <h2>Resultado</h2><table class="kv"><tbody>${fila('46', 'Resultado régimen general (27 − 45)', m.resultado)}${fila('71', '<b>Resultado de la liquidación</b>', m.resultado)}</tbody></table>
  ${c('0', 'base') ? `<p class="sm">Operaciones a 0 % / exentas / no sujetas: ${eur(c('0', 'base'))} (revise su casilla específica según la causa).</p>` : ''}<p class="sm">Plazo: hasta el ${fdate(F.iso(m.plazo))} (art. 71.3 RIVA).</p>`;
  UI.visor('Borrador 303 ' + q + 'T ' + y, DOC.informe(t, 'Modelo 303 · IVA', q + 'T ' + y + ' · borrador', body));
}
function borrador130(y, q) {
  const t = T(), m = F.m130(S, t, y, q), c07 = r2(m.cuotaIntegra - m.pagosPrevios - m.retenciones), c12 = Math.max(c07, 0), c14 = r2(c12 - m.minoracion);
  const fila = (cas, txt, v) => `<tr><td><span class="cas">[${cas}]</span> ${txt}</td><td>${v === '' ? '' : eur(v)}</td></tr>`;
  const body = `<div class="wm">BORRADOR INFORMATIVO · no válido para su presentación</div><h2>Identificación</h2><table class="kv"><tbody><tr><td>NIF · Apellidos y nombre</td><td>${esc(t.nif)} · ${esc(t.nombre)}</td></tr><tr><td>Ejercicio · periodo</td><td>${y} · ${q}T</td></tr><tr><td>Actividad</td><td>${esc((t.iaes || []).map(i => i.epigrafe).join(' · '))}</td></tr></tbody></table>
  <h2>I. Actividades económicas en estimación directa (acumulado del año)</h2><table class="kv"><tbody>${fila('01', 'Ingresos computables', m.ingresos)}${fila('02', 'Gastos fiscalmente deducibles (registrados ' + eur(m.gastos) + ' + difícil justificación ' + m.pctDificil + ' % ' + eur(m.provisionDificil) + ')', r2(m.gastos + m.provisionDificil))}${fila('03', 'Rendimiento neto (01 − 02)', m.rendimiento)}${fila('04', '20 % de la casilla 03 (si es positiva)', m.cuotaIntegra)}${fila('05', 'Pagos fraccionados de trimestres anteriores', m.pagosPrevios)}${fila('06', 'Retenciones e ingresos a cuenta (acumulado)', m.retenciones)}${fila('07', '<b>Pago fraccionado previo (04 − 05 − 06)</b>', c07)}</tbody></table>
  <h2>III. Total liquidación</h2><table class="kv"><tbody>${fila('12', 'Suma de pagos fraccionados previos (si es negativa, cero)', c12)}${fila('13', 'Minoración art. 110.3.c) RIRPF', m.minoracion)}${fila('14', 'Diferencia (12 − 13)', c14)}${fila('15', 'Resultados negativos de trimestres anteriores (revisar)', '')}${fila('16', 'Deducción por préstamo vivienda habitual (no gestionada)', '')}${fila('19', '<b>Resultado de la autoliquidación</b>', c14)}</tbody></table>
  ${c07 < 0 ? '<p class="sm"><b>La casilla 07 es negativa:</b> se consigna cero en la 12 y el resultado negativo podrá deducirse en los siguientes trimestres del ejercicio.</p>' : ''}<p class="sm">Plazo: hasta el ${fdate(F.iso(m.plazo))} (art. 110.1 RIRPF).</p>`;
  UI.visor('Borrador 130 ' + q + 'T ' + y, DOC.informe(t, 'Modelo 130 · IRPF', q + 'T ' + y + ' · borrador', body));
}

/* ═══ MODELOS Y PRESENTACIONES (calendario fiscal del titular) ═══ */
V.modelos = () => {
  const t = T(), y = +(S.ui.modAnio || new Date().getFullYear()), fil = S.ui.modFiltro || 'todos';
  let cal = F.calendario(S, t, [y]);
  if (fil === 'pend') cal = cal.filter(c => !c.presentado); if (fil === 'pres') cal = cal.filter(c => c.presentado);
  const anios = [new Date().getFullYear() + 1, new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2];
  return cab('Modelos y presentaciones', 'Obligaciones activas del titular, plazos (trasladados al siguiente día hábil) y justificantes',
    `<select class="inp" onchange="S.ui.modAnio=this.value;pintar()">${anios.map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select><select class="inp" onchange="S.ui.modFiltro=this.value;pintar()">${[['todos', 'Todos'], ['pend', 'Sin presentar'], ['pres', 'Presentados']].map(([v, l]) => `<option value="${v}"${fil === v ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn" onclick="ir('titular')">⚙ Configurar modelos</button>`) +
    `<div class="card">${UI.tabla([{ h: 'Modelo', v: c => `<b>${c.codigo}</b> · ${esc(c.nombre)}` }, { h: 'Periodo', v: c => c.etiqueta }, { h: 'Plazo', v: c => fdate(F.iso(c.plazo)) },
      { h: 'Estado', v: c => c.presentado ? `<span class="bdg ok">✓ presentado${c.fechaPres ? ' ' + fdate(c.fechaPres) : ''}</span>` : c.abierto ? '<span class="bdg">periodo en curso</span>' : c.dias < 0 ? '<span class="bdg bad">plazo vencido</span>' : `<span class="bdg warn">${c.dias} días</span>` },
      { h: 'Justificantes', v: c => (c.docs || []).map(UI.attHtml).join('') || '<span class="muted xs">—</span>' }], cal, { vacio: 'No hay modelos activos para ' + y + '.', acciones: c => `<button class="btn sm" onclick="marcarPresentado('${c.clave}','${c.codigo}')">${c.presentado ? '✎' : '✓ Presentar'}</button>` })}
    <p class="hint">Plazos: 303 y 130 del 1 al 20 de abril, julio y octubre y hasta el 30 de enero el 4T (art. 71.3 RIVA, art. 110 RIRPF); 390 hasta el 30 de enero; 100 según la Orden anual de la campaña. Sólo se trasladan sábados, domingos y festivos nacionales.</p></div>`;
};

/* ═══ RENTA ANUAL ═══ */
V.renta = () => {
  const t = T(), y = +(S.ui.rentaAnio || new Date().getFullYear() - 1), anios = [...new Set([...aniosDe('facturas', 'gastos'), new Date().getFullYear() - 1])].sort((a, b) => b - a);
  let h = cab('Renta anual · Modelo 100', 'Ejercicio ' + y + ' · datos de partida para la declaración', `<select class="inp" onchange="S.ui.rentaAnio=this.value;pintar()">${anios.map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select><button class="btn" onclick="informeRenta(${y})">🖨 Informe</button>`);
  if (esEco()) {
    const r = F.rentaActividad(S, t, y), C = CFG.catGastoAct;
    h += `<div class="card"><h3>Rendimiento de actividad económica · estimación directa simplificada</h3><div class="grid g2"><div class="kv"><div>Ingresos íntegros</div><div class="num">${eur(r.ingresos)}</div><div>Gastos deducibles</div><div class="num">${eur(r.gastos)}</div><div>Rendimiento neto previo</div><div class="num">${eur(r.rendPrevio)}</div><div>Provisión difícil justificación (${r.pctDificil} %)</div><div class="num">−${eur(r.provisionDificil)}</div><div><b>Rendimiento neto</b></div><div class="num"><b class="gold">${eur(r.rendimiento)}</b></div><div>Retenciones soportadas</div><div class="num">${eur(r.retenciones)}</div><div>Pagos fraccionados (130) del ejercicio</div><div class="num">${eur([1, 2, 3, 4].reduce((a, q) => a + Math.max(0, F.m130(S, t, y, q).resultado), 0))}</div></div>
      <div>${UI.tabla([{ h: 'Categoría de gasto', v: r => esc((C[r[0]] || C.otro).n) }, { h: 'Importe', r: 1, v: r => eur(r[1]) }], Object.entries(r.porCat), { vacio: 'Sin gastos.' })}</div></div>
      <p class="hint">Compruebe en la Renta si procede la reducción por rendimientos de actividad del art. 32.2 LIRPF y el límite de la provisión (2.000 €).</p></div>`;
  }
  if (esArr()) {
    const rs = F.rentaInmuebles(S, t, y), CA = CFG.catGastoArr;
    h += rs.length ? rs.map(r => `<div class="card"><h3>🏢 ${r.l ? esc(r.l.alias) + (r.l.ref ? ` <span class="xs muted">Ref. ${esc(r.l.ref)}</span>` : '') : '⚠ Sin inmueble asignado'}${r.am.dias != null ? `<span class="bdg teal">${r.am.dias} días arrendado</span>` : ''}</h3><div class="kv">
      <div>Ingresos íntegros (${r.nFx} facturas, sin IVA)</div><div class="num">${eur(r.ingresos)}</div>
      ${Object.entries(r.porCat).map(([k, v]) => `<div style="padding-left:14px">${esc(CA[k].n)}${CA[k].limite ? ' <span class="xs muted">(con límite)</span>' : ''}</div><div class="num">${eur(v)}</div>`).join('')}
      ${r.exceso > 0 ? `<div class="gold">⚠ Exceso intereses + reparación sobre ingresos (deducible en los 4 años siguientes)</div><div class="num">−${eur(r.exceso)}</div>` : ''}
      <div>Gastos deducibles</div><div class="num">${eur(r.gastos)}</div>
      <div>Amortización ${CFG.renta.amortizacion} % (art. 23.1.b LIRPF)</div><div class="num">${r.l ? (r.am.falta ? '<span class="bdg warn">faltan valores catastrales</span>' : eur(r.am.importe) + `<div class="xs muted">sobre ${eur(r.am.base)} (${r.am.porCoste ? 'coste' : 'valor catastral'} × ${(r.am.pct * 100).toFixed(2)} % construcción)</div>`) : '—'}</div>
      <div><b>Rendimiento neto del capital inmobiliario</b></div><div class="num"><b class="gold">${eur(r.neto)}</b></div><div>Reducción art. 23.2 LIRPF</div><div class="muted small">No aplica a locales (solo vivienda).</div>
      <div>Retenciones soportadas (a deducir en la cuota)</div><div class="num">${eur(r.ret)}</div></div>
      ${r.l && r.am.falta ? `<div class="toolbar" style="margin:10px 0 0"><button class="btn sm" onclick="editarMaestro('locales','${r.l.id}')">Completar valores catastrales</button></div>` : ''}</div>`).join('') : '<div class="card"><div class="empty">Sin datos de arrendamiento en ' + y + '.</div></div>';
  }
  const pres = (t.presentaciones || {})['100_' + y];
  h += `<div class="card"><h3>Presentación del Modelo 100 · ejercicio ${y}</h3><div class="toolbar"><button class="btn ${pres && pres.presentado ? '' : 'pri'}" onclick="marcarPresentado('100_${y}','100')">${pres && pres.presentado ? '✓ Presentado' + (pres.fecha ? ' el ' + fdate(pres.fecha) : '') : 'Marcar presentado'}</button>${docsPresentacion('100_' + y).map(d => UI.attHtml(d.adjunto)).join('')}</div></div>`;
  return h;
};
function informeRenta(y) { const m = $('#main').cloneNode(true); $$('.acts,.toolbar button,select', m).forEach(e => e.remove()); UI.visor('Renta ' + y + ' · ' + T().alias, DOC.informe(T(), 'Datos para la Renta ' + y, T().alias, `<style>.card{border:1px solid #e5e7eb;border-radius:8px;padding:10px 14px;margin-bottom:10px}.kv{display:grid;grid-template-columns:1fr auto;gap:4px 18px}.kv>div:nth-child(even){text-align:right;font-variant-numeric:tabular-nums}.bdg{border:1px solid #ccc;border-radius:99px;padding:0 6px;font-size:10px}.top{display:none}h3{font:700 13px Arial;margin:0 0 8px}.xs,.hint{font-size:10px;color:#666}</style>` + m.innerHTML)); }

/* ═══ LIBROS REGISTRO (art. 62-64 RIVA) ═══ */
function libroExp(y) { const out = []; de('facturas').filter(f => F.anioDe(f.fecha) === y).sort((a, b) => a.fecha.localeCompare(b.fecha) || String(a.numero).localeCompare(String(b.numero), 'es', { numeric: true })).forEach(f => { const ti = {}; f.items.forEach(i => { const k = +i.iva || 0; ti[k] = ti[k] || { base: 0, cuota: 0, ret: 0 }; ti[k].base += +i.base || 0; ti[k].cuota += +i.cuotaIVA || 0; ti[k].ret += +i.retIRPF || 0; }); Object.entries(ti).forEach(([k, v]) => out.push({ f, tipo: +k, base: r2(v.base), cuota: r2(v.cuota), ret: r2(v.ret) })); }); return out; }
function libroRec(y) { return de('gastos').filter(g => F.anioDe(g.fecha) === y && (+g.iva || 0) > 0).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((g, i) => ({ g, n: y + '-' + String(i + 1).padStart(3, '0') })); }
V.libros = () => {
  const y = anioSel('anioLib'), ex = libroExp(y), re = libroRec(y), tab = S.ui.libTab || 'exp';
  const sinNif = re.filter(r => !r.g.provNif).length;
  return cab('Libros registro de IVA', 'Facturas expedidas y recibidas · ejercicio ' + y, selAnio('anioLib', ['facturas', 'gastos']) + `<button class="btn" onclick="csvLibro('${tab}',${y})">⬇ Exportar CSV</button>`) +
    `<div class="tabs"><button class="${tab === 'exp' ? 'on' : ''}" onclick="S.ui.libTab='exp';pintar()">Expedidas (${new Set(ex.map(e => e.f.id)).size})</button><button class="${tab === 'rec' ? 'on' : ''}" onclick="S.ui.libTab='rec';pintar()">Recibidas (${re.length})</button></div>
    ${tab === 'rec' && sinNif ? `<div class="aviso w">⚠ ${sinNif} factura(s) recibida(s) sin NIF del proveedor: el libro registro lo exige (art. 64.4 RIVA).</div>` : ''}
    <div class="card">${tab === 'exp' ? UI.tabla([{ h: 'Fecha', v: r => fdate(r.f.fecha) }, { h: 'Número', v: r => esc(r.f.numero) + (r.f.tipo === 'rectificativa' ? ' <span class="bdg bad">R</span>' : '') }, { h: 'Destinatario', v: r => esc(nomCli(r.f)) }, { h: 'NIF', v: r => esc((r.f.snap && r.f.snap.cliente.nif) || '') }, { h: 'Base', r: 1, v: r => eur(r.base), tot: rs => eur(rs.reduce((a, r) => a + r.base, 0)) }, { h: 'Tipo', r: 1, v: r => r.tipo + ' %' }, { h: 'Cuota', r: 1, v: r => eur(r.cuota), tot: rs => eur(rs.reduce((a, r) => a + r.cuota, 0)) }, { h: 'Retención', r: 1, v: r => eur(r.ret), tot: rs => eur(rs.reduce((a, r) => a + r.ret, 0)) }], ex, { pie: true })
      : UI.tabla([{ h: 'Nº recep.', v: r => r.n }, { h: 'Fecha', v: r => fdate(r.g.fecha) }, { h: 'Nº factura', v: r => esc(r.g.ref || '') }, { h: 'Proveedor', v: r => esc(r.g.prov) }, { h: 'NIF', v: r => esc(r.g.provNif || '') || '<span class="bdg warn">falta</span>' }, { h: 'Base', r: 1, v: r => eur(r.g.base), tot: rs => eur(rs.reduce((a, r) => a + r.g.base, 0)) }, { h: 'Tipo', r: 1, v: r => r.g.iva + ' %' }, { h: 'Cuota', r: 1, v: r => eur(F.cuotaGasto(r.g)), tot: rs => eur(rs.reduce((a, r) => a + F.cuotaGasto(r.g), 0)) }, { h: 'Deducible', r: 1, v: r => F.ivaDeducible(r.g) ? eur(F.cuotaGasto(r.g)) : '0,00 €' }], re, { pie: true, vacio: 'Sin facturas recibidas con IVA.' })}</div>`;
};
function csvLibro(tab, y) {
  const t = T();
  if (tab === 'exp') csv('libro_expedidas_' + slug(t.alias) + '_' + y + '.csv', ['Titular', 'NIF titular', 'Ejercicio', 'Periodo', 'Fecha expedición', 'Serie y número', 'Tipo', 'Rectificada', 'NIF destinatario', 'Destinatario', 'Concepto', 'Base', 'Tipo IVA', 'Cuota', 'Total', 'Retención'], libroExp(y).map(r => [t.nombre, t.nif, y, F.trimDe(r.f.fecha) + 'T', fdate(r.f.fecha), r.f.numero, r.f.tipo, r.f.rectificaNum || '', (r.f.snap && r.f.snap.cliente.nif) || '', nomCli(r.f), r.f.concepto, csvNum(r.base), r.tipo, csvNum(r.cuota), csvNum(r.base + r.cuota), csvNum(r.ret)]));
  else csv('libro_recibidas_' + slug(t.alias) + '_' + y + '.csv', ['Titular', 'NIF titular', 'Ejercicio', 'Periodo', 'Nº recepción', 'Fecha', 'Nº factura', 'NIF proveedor', 'Proveedor', 'Concepto', 'Base', 'Tipo IVA', 'Cuota', 'Cuota deducible', 'Total'], libroRec(y).map(r => [t.nombre, t.nif, y, F.trimDe(r.g.fecha) + 'T', r.n, fdate(r.g.fecha), r.g.ref, r.g.provNif, r.g.prov, r.g.concepto, csvNum(r.g.base), r.g.iva, csvNum(F.cuotaGasto(r.g)), csvNum(F.ivaDeducible(r.g) ? F.cuotaGasto(r.g) : 0), csvNum(r.g.total)]));
}

/* ═══ VENCIMIENTOS Y CALENDARIO ═══ */
const PERIOD = [['unica', 'Única'], ['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
function eventosMes(y, m) {
  const t = T(), ev = [], pref = y + '-' + pad2(m + 1);
  F.calendario(S, t, [y - 1, y]).forEach(c => { const f = F.iso(c.plazo); if (f.startsWith(pref)) ev.push({ f, t: 'Mod. ' + c.codigo + ' ' + c.etiqueta, cls: c.presentado ? 'ok' : c.dias < 0 ? 'bad' : '', fn: `marcarPresentado('${c.clave}','${c.codigo}')` }); });
  de('vencimientos').forEach(v => { if (v.fecha && v.fecha.startsWith(pref)) ev.push({ f: v.fecha, t: v.titulo, cls: v.cumplido ? 'ok' : 'm', fn: `editarVenc('${v.id}')` }); });
  de('facturas').forEach(x => { if (!x.cobrada && x.venc && x.venc.startsWith(pref)) ev.push({ f: x.venc, t: 'Cobro ' + x.numero, cls: diasHasta(x.venc) < 0 ? 'bad' : 'm', fn: `toggleCobro('${x.id}')` }); });
  de('gastos').forEach(g => { if (g.estado === 'pendiente' && g.vence && g.vence.startsWith(pref)) ev.push({ f: g.vence, t: 'Pago ' + g.concepto, cls: 'm', fn: `editarGasto('${g.id}')` }); });
  de('agenda').forEach(a => { if (a.fecha && a.fecha.startsWith(pref)) ev.push({ f: a.fecha, t: '✓ ' + a.titulo, cls: a.estado === 'hecha' ? 'ok' : '', fn: `editarTarea('${a.id}')` }); });
  return ev;
}
V.vencimientos = () => {
  const cur = S.ui.calMes || hoy().slice(0, 7), [y, mm] = cur.split('-').map(Number), m = mm - 1;
  const ev = eventosMes(y, m), primero = new Date(y, m, 1), desfase = (primero.getDay() + 6) % 7, dias = new Date(y, m + 1, 0).getDate();
  let celdas = ''; for (let i = 0; i < 42; i++) { const d = i - desfase + 1; if (i >= 35 && d > dias) break; const f = d >= 1 && d <= dias ? y + '-' + pad2(m + 1) + '-' + pad2(d) : ''; celdas += `<div class="d ${f ? '' : 'o'} ${f === hoy() ? 'h' : ''}">${f ? `<div class="n">${d}</div>` + ev.filter(e => e.f === f).map(e => `<span class="ev ${e.cls}" title="${esc(e.t)}" onclick="${e.fn}">${esc(e.t)}</span>`).join('') : ''}</div>`; }
  const vs = de('vencimientos').sort((a, b) => (a.cumplido - b.cumplido) || (a.fecha || '').localeCompare(b.fecha || ''));
  const venc = vs.filter(v => !v.cumplido && diasHasta(v.fecha) < 0).length, prox = vs.filter(v => !v.cumplido && diasHasta(v.fecha) >= 0 && diasHasta(v.fecha) <= 30).length;
  const mv = n => { const d = new Date(y, m + n, 1); return d.getFullYear() + '-' + pad2(d.getMonth() + 1); };
  return cab('Vencimientos y calendario', 'Modelos fiscales, cobros, pagos, tareas y recordatorios propios', `<button class="btn pri" onclick="editarVenc()">＋ Nuevo vencimiento</button>`) +
    `<div class="grid g4" style="margin-bottom:14px">${kpi('Vencidos sin cumplir', venc, '', venc ? 't-bad' : 't-ok')}${kpi('Próximos 30 días', prox, '', 't-info')}${kpi('Recordatorios', vs.length)}${kpi('Eventos en el mes', ev.length)}</div>
    <div class="card"><h3><span>${MESES[m][0].toUpperCase() + MESES[m].slice(1)} ${y}</span><span class="h3a"><button class="btn sm" onclick="S.ui.calMes='${mv(-1)}';pintar()">‹</button><button class="btn sm" onclick="S.ui.calMes='${hoy().slice(0, 7)}';pintar()">Hoy</button><button class="btn sm" onclick="S.ui.calMes='${mv(1)}';pintar()">›</button></span></h3>
    <div class="cal">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(d => `<div class="dh">${d}</div>`).join('')}${celdas}</div>
    <div class="toolbar small" style="margin:8px 0 0;gap:14px"><span class="cal"><span class="ev">modelo pendiente</span></span><span class="cal"><span class="ev ok">presentado / hecho</span></span><span class="cal"><span class="ev bad">vencido</span></span><span class="cal"><span class="ev m">cobro, pago o recordatorio</span></span></div></div>
    <div class="card"><h3>Recordatorios y vencimientos propios</h3>${UI.tabla([{ h: 'Fecha', v: v => fdate(v.fecha) }, { h: 'Vencimiento', v: v => `<b>${esc(v.titulo)}</b>${v.notas ? `<div class="xs muted">${esc(v.notas.slice(0, 120))}</div>` : ''}` }, { h: 'Categoría', v: v => esc(v.categoria || '') }, { h: 'Periodicidad', v: v => esc((PERIOD.find(p => p[0] === v.periodicidad) || ['', v.periodicidad])[1]) }, { h: 'Importe', r: 1, v: v => v.importe != null ? eur(v.importe) : '—' }, { h: 'Estado', v: v => v.cumplido ? '<span class="bdg ok">cumplido</span>' : badgeDias(diasHasta(v.fecha)) }, { h: '', v: v => UI.attHtml(v.adjunto) }], vs, { vacio: 'Sin recordatorios.', acciones: v => `${v.cumplido ? '' : `<button class="ib" title="Cumplido" onclick="cumplirVenc('${v.id}')">✓</button>`}<button class="ib" onclick="editarVenc('${v.id}')">✎</button><button class="ib del" onclick="borrarReg('vencimientos','${v.id}')">🗑</button>` })}</div>`;
};
async function editarVenc(id) {
  const prev = id ? porId('vencimientos', id) : null;
  const r = await UI.form({ titulo: prev ? 'Editar vencimiento' : 'Nuevo vencimiento', datos: prev || { fecha: hoy(), periodicidad: 'unica', aviso: 15 }, campos: [{ k: 'titulo', l: 'Descripción', c: 8, req: 1 }, { k: 'categoria', l: 'Categoría', c: 4, ph: 'AEAT, Seguridad Social, seguro…' }, { k: 'fecha', l: 'Fecha', t: 'date', c: 3, req: 1 }, { k: 'periodicidad', l: 'Periodicidad', t: 'sel', op: PERIOD, c: 3 }, { k: 'aviso', l: 'Avisar con (días)', t: 'num', c: 3 }, { k: 'importe', l: 'Importe (€)', t: 'money', c: 3 }, { k: 'cumplido', l: 'Cumplido', t: 'chk', c: 3 }, { k: 'adjunto', l: 'Documento', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }] });
  if (!r) return; if (prev) Object.assign(prev, r); else S.vencimientos.push({ ...r, id: uid('venc'), titularId: T().id }); Store.save(); pintar();
}
async function cumplirVenc(id) {
  const v = porId('vencimientos', id); if (!v) return; v.cumplido = true; v.fechaCumplido = hoy();
  const salto = { mensual: 1, trimestral: 3, semestral: 6, anual: 12 }[v.periodicidad];
  if (salto && (await UI.confirmar('Vencimiento periódico', '¿Crear el siguiente vencimiento (' + fdate(sumarMeses(v.fecha, salto)) + ')?', 'Crear siguiente', 'pri'))) S.vencimientos.push({ ...clone(v), id: uid('venc'), fecha: sumarMeses(v.fecha, salto), cumplido: false, fechaCumplido: '', adjunto: null });
  Store.save(); pintar();
}
async function borrarReg(k, id) { const x = porId(k, id); if (!x) return; if (!(await UI.confirmar('Eliminar', '¿Eliminar «' + (x.titulo || x.concepto || 'registro') + '»?', 'Eliminar'))) return; S[k] = S[k].filter(y => y.id !== id); Store.save(); pintar(); }

/* ═══ AGENDA ═══ */
V.agenda = () => {
  const fil = S.ui.agFil || 'pend'; let as = de('agenda'); if (fil === 'pend') as = as.filter(a => a.estado !== 'hecha'); if (fil === 'hecha') as = as.filter(a => a.estado === 'hecha');
  as.sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9') || (a.hora || '').localeCompare(b.hora || ''));
  return cab('Agenda y tareas', esEco() ? 'Visitas comerciales, llamadas y seguimientos' : 'Tareas y seguimientos', `<button class="btn pri" onclick="editarTarea()">＋ Nueva tarea</button>`) +
    `<div class="card"><div class="toolbar">${[['pend', 'Pendientes'], ['hecha', 'Hechas'], ['todas', 'Todas']].map(([v, l]) => `<button class="btn sm ${fil === v ? 'pri' : ''}" onclick="S.ui.agFil='${v}';pintar()">${l}</button>`).join('')}</div>
    ${UI.tabla([{ h: '', v: a => `<input type="checkbox" ${a.estado === 'hecha' ? 'checked' : ''} onchange="hechaTarea('${a.id}',this.checked)">` }, { h: 'Fecha', v: a => fdate(a.fecha) + (a.hora ? ' ' + esc(a.hora) : '') }, { h: 'Tarea', v: a => `<b style="${a.estado === 'hecha' ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(a.titulo)}</b>${a.notas ? `<div class="xs muted">${esc(a.notas.slice(0, 140))}</div>` : ''}` }, { h: 'Tipo', v: a => esc(a.tipo || '') }, { h: 'Cliente', v: a => esc((porId('clientes', a.clienteId) || {}).nombre || '') }, { h: '', v: a => a.estado !== 'hecha' && a.fecha && a.fecha < hoy() ? '<span class="bdg bad">atrasada</span>' : '' }], as, { vacio: 'Sin tareas.', acciones: a => `<button class="ib" onclick="editarTarea('${a.id}')">✎</button><button class="ib del" onclick="borrarReg('agenda','${a.id}')">🗑</button>` })}</div>`;
};
async function editarTarea(id) { const prev = id ? porId('agenda', id) : null; const r = await UI.form({ titulo: prev ? 'Editar tarea' : 'Nueva tarea', datos: prev || { fecha: hoy(), estado: 'pendiente' }, campos: [{ k: 'titulo', l: 'Tarea', c: 12, req: 1 }, { k: 'fecha', l: 'Fecha', t: 'date', c: 4 }, { k: 'hora', l: 'Hora', c: 2, ph: '10:30' }, { k: 'tipo', l: 'Tipo', t: 'sel', op: ['', 'Visita', 'Llamada', 'Correo', 'Reunión', 'Gestión', 'Otro'], c: 3 }, { k: 'estado', l: 'Estado', t: 'sel', op: [['pendiente', 'Pendiente'], ['hecha', 'Hecha']], c: 3 }, { k: 'clienteId', l: 'Cliente', t: 'sel', op: opsClientes, c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }] }); if (!r) return; if (prev) Object.assign(prev, r); else S.agenda.push({ ...r, id: uid('ag'), titularId: T().id }); Store.save(); pintar(); }
function hechaTarea(id, v) { const a = porId('agenda', id); if (a) { a.estado = v ? 'hecha' : 'pendiente'; Store.save(); pintar(); } }

/* ═══ DOCUMENTACIÓN ═══ */
V.documentos = () => {
  const t = T(), cat = S.ui.docCat || '', q = (S.ui.docQ || '').toLowerCase();
  const cats = [...new Set([...(t.docCategorias || []), ...de('documentos').map(d => d.categoria).filter(Boolean)])].sort();
  let ds = de('documentos'); if (cat === '⚖') ds = ds.filter(d => d.presentacion); else if (cat) ds = ds.filter(d => d.categoria === cat); if (q) ds = ds.filter(d => [d.titulo, d.notas, d.entidadNombre, d.adjunto && d.adjunto.nombre].join(' ').toLowerCase().includes(q));
  ds.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  return cab('Documentación', 'Archivo documental del titular', `<button class="btn" onclick="nuevaCategoriaDoc()">＋ Categoría</button><button class="btn pri" onclick="editarDoc()">＋ Nuevo documento</button>`) +
    `<div class="card"><div class="toolbar"><button class="btn sm ${!cat ? 'pri' : ''}" onclick="S.ui.docCat='';pintar()">Todas (${de('documentos').length})</button><button class="btn sm ${cat === '⚖' ? 'pri' : ''}" onclick="S.ui.docCat='⚖';pintar()">⚖ Modelos presentados (${de('documentos').filter(d => d.presentacion).length})</button>${cats.map(c => `<button class="btn sm ${cat === c ? 'pri' : ''}" onclick="S.ui.docCat='${esc(c).replace(/'/g, "\\'")}';pintar()">${esc(c)} (${de('documentos').filter(d => d.categoria === c).length})</button>`).join('')}<span class="sp"></span><input class="inp search" placeholder="Buscar…" value="${esc(S.ui.docQ || '')}" onchange="S.ui.docQ=this.value;pintar()"></div>
    ${UI.tabla([{ h: 'Fecha', v: d => fdate(d.fecha) }, { h: 'Documento', v: d => `<b>${esc(d.titulo)}</b>${d.notas ? `<div class="xs muted">${esc(d.notas)}</div>` : ''}` }, { h: 'Categoría', v: d => `<span class="bdg">${esc(d.categoria || '—')}</span>`+(d.presentacion ? ` <span class="bdg gold" title="Aparece en Modelos y presentaciones">⚖ ${esc(etiqPres(d.presentacion))}${(T().presentaciones[d.presentacion] || {}).presentado ? ' ✓' : ''}</span>` : '') }, { h: 'Entidad', v: d => esc(d.entidadNombre || '') }, { h: 'Archivo', v: d => d.adjunto ? UI.attHtml(d.adjunto) + `<span class="xs muted">${sizeTxt(d.adjunto.size)}</span>` : '—' }], ds, { vacio: 'Sin documentos.', acciones: d => `${d.adjunto ? `<button class="ib" title="Descargar" onclick="ADJ.descargar(porId('documentos','${d.id}').adjunto)">⬇</button>` : ''}<button class="ib" onclick="editarDoc('${d.id}')">✎</button><button class="ib del" onclick="borrarReg('documentos','${d.id}')">🗑</button>` })}</div>`;
};
async function editarDoc(id) {
  const t = T(), prev = id ? porId('documentos', id) : null, cats = [...new Set([...(t.docCategorias || []), ...de('documentos').map(d => d.categoria).filter(Boolean)])].sort();
  const ents = [['', '—'], ...de('clientes').map(c => ['cliente|' + c.id, 'Cliente: ' + c.nombre]), ...de('proveedores').map(p => ['proveedor|' + p.id, 'Proveedor: ' + p.nombre]), ...['AEAT — Agencia Estatal de Administración Tributaria', 'TGSS — Tesorería General de la Seguridad Social', 'Junta de Andalucía', 'ATRIAN — Agencia Tributaria de Andalucía', 'Ayuntamiento', ...(t.organismos || []).map(o => o.nombre || o)].map(o => ['organismo|' + o, 'Organismo: ' + o])];
  const d0 = prev ? { ...prev, ent: prev.entidadTipo ? prev.entidadTipo + '|' + prev.entidadId : '' } : { fecha: hoy(), categoria: S.ui.docCat === '⚖' ? 'AEAT' : (S.ui.docCat || '') };
  const y0 = new Date().getFullYear(), opsPres = [['', '— No es un modelo presentado —'], ...F.calendario(S, t, [y0 + 1, y0, y0 - 1, y0 - 2, y0 - 3]).sort((a, b) => b.plazo - a.plazo).map(c => [c.clave, etiqPres(c.clave) + ' · ' + c.nombre])];
  if (d0.presentacion && !opsPres.some(o => o[0] === d0.presentacion)) opsPres.push([d0.presentacion, etiqPres(d0.presentacion)]);
  const r = await UI.form({ titulo: prev ? 'Editar documento' : 'Nuevo documento', datos: d0, campos: [{ k: 'titulo', l: 'Título', c: 8, req: 1 }, { k: 'fecha', l: 'Fecha', t: 'date', c: 4 }, { k: 'categoria', l: 'Categoría', t: 'sel', op: ['', ...cats], c: 6 }, { k: 'ent', l: 'Relacionado con', t: 'sel', op: ents, c: 6 }, { k: 'presentacion', l: 'Justificante de presentación de modelo (aparece en «Modelos y presentaciones»)', t: 'sel', op: opsPres, c: 12, help: 'Al guardarlo, si el modelo no figuraba como presentado, se marca presentado con la fecha del documento.' }, { k: 'adjunto', l: 'Archivo', t: 'adj', c: 12 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }] });
  if (!r) return; const [et, ...eid] = (r.ent || '').split('|'); const eidS = eid.join('|');
  r.entidadTipo = et || ''; r.entidadId = eidS; r.entidadNombre = et === 'cliente' ? (porId('clientes', eidS) || {}).nombre : et === 'proveedor' ? (porId('proveedores', eidS) || {}).nombre : eidS; delete r.ent;
  if (prev) Object.assign(prev, r); else S.documentos.push({ ...r, id: uid('dc'), titularId: t.id });
  if (r.presentacion) { const p = t.presentaciones[r.presentacion] || {}; if (!p.presentado) { t.presentaciones[r.presentacion] = { ...p, presentado: true, fecha: p.fecha || r.fecha || hoy(), docs: [] }; toast(etiqPres(r.presentacion) + ' marcado como presentado (' + fdate(r.fecha) + ').'); } }
  Store.save(); pintar();
}
async function nuevaCategoriaDoc() { const v = await UI.pedir('Nueva categoría', 'Nombre de la categoría'); if (!v) return; const t = T(); if (!t.docCategorias.includes(v)) t.docCategorias.push(v); Store.save(); pintar(); }
