/* ═══════════════════════════════════════════════════════════════════════════════════════
   VISTAS (3/3) · bonificación RETA, subvención BOJA, titular, titulares, usuarios,
   copias y carpeta, apariencia, novedades
   ═══════════════════════════════════════════════════════════════════════════════════════ */

/* ═══ BONIFICACIÓN RETA ═══ */
function cronogramaBonif(b) {
  const pl = (CFG.bonificaciones[b.tipoBonificacion] || []); if (!b.fechaAltaReta || !pl.length) return [];
  const smi = +b.smiAnualReferencia || CFG.reta.smiAnual, rend = parseFloat(b.rendimientosNetosPrevistos);
  const fs = pl.filter(f => !(f.condicional && !isNaN(rend) && rend >= smi)); let cur = b.fechaAltaReta;
  return fs.map(f => { const ini = cur, fin = f.meses ? sumarMeses(ini, f.meses, true) : ''; cur = f.meses ? sumarMeses(ini, f.meses) : ini; const h = hoy(); return { ...f, ini, fin, actual: ini <= h && (!fin || fin >= h), pasada: fin && fin < h }; });
}
V.bonif = () => {
  const t = T(), b = t.bonifAutonomo || {}, fs = cronogramaBonif(b), act = fs.find(f => f.actual), smi = +b.smiAnualReferencia || CFG.reta.smiAnual;
  const y = new Date().getFullYear(), rend = esEco() ? F.rentaActividad(S, t, y).rendimiento : 0;
  const f1 = fs[0], dFin1 = f1 && f1.fin ? diasHasta(f1.fin) : null;
  return cab('Bonificación de la cuota de autónomo (RETA)', 'Cronograma de la cuota reducida y control del requisito de rendimientos', '<button class="btn pri" onclick="editarBonif()">✎ Configurar</button>') +
    (+b.smiAnualReferencia && +b.smiAnualReferencia !== CFG.reta.smiAnual ? `<div class="aviso w">⚠ El SMI de referencia guardado (${eur(b.smiAnualReferencia)}) no coincide con el vigente en ${y}: ${eur(CFG.reta.smiAnual)} (${CFG.reta.smiNorma}). <button class="btn sm" onclick="T().bonifAutonomo.smiAnualReferencia=${CFG.reta.smiAnual};Store.save();pintar()">Actualizar a ${eur(CFG.reta.smiAnual)}</button></div>` : '') +
    (dFin1 != null && dFin1 >= 0 && dFin1 <= 60 && !b.prorrogaSolicitada && b.tipoBonificacion === 'tarifa_plana' ? `<div class="aviso e">⚠ Quedan <b>${dFin1} días</b> para el fin del primer periodo (${fdate(f1.fin)}). La prórroga se solicita en Import@ss <b>antes</b> de esa fecha.</div>` : '') +
    `<div class="grid g4" style="margin-bottom:14px">${kpi('Tipo', esc(CFG.nombresBonif[b.tipoBonificacion] || '—'))}${kpi('Alta en RETA', fdate(b.fechaAltaReta))}${kpi('Fase actual', act ? esc(act.nombre) : '—', act && act.fin ? 'hasta ' + fdate(act.fin) + ' · ' + diasHasta(act.fin) + ' días' : '')}${kpi('Cuota de la fase', act ? (act.cuota != null ? eur(act.cuota) + '/mes' : '−' + act.reduccion + ' %') : '—', act ? CFG.reta.meiNota : '')}</div>
    <div class="card"><h3>Cronograma</h3>${UI.tabla([{ h: 'Fase', v: f => `<b>${esc(f.nombre)}</b>${f.condicional ? ' <span class="bdg info">condicionada</span>' : ''}` }, { h: 'Desde', v: f => fdate(f.ini) }, { h: 'Hasta', v: f => f.fin ? fdate(f.fin) : 'sin plazo' }, { h: 'Cuota / reducción', v: f => f.cuota != null ? eur(f.cuota) + '/mes' : '−' + f.reduccion + ' %' }, { h: 'Estado', v: f => f.actual ? '<span class="bdg gold">en curso</span>' : f.pasada ? '<span class="bdg">finalizada</span>' : '<span class="bdg info">futura</span>' }, { h: 'Descripción', v: f => `<span class="small">${esc(f.descripcion)}</span>` }], fs, { vacio: 'Configura la fecha de alta y el tipo de bonificación.' })}</div>
    ${b.tipoBonificacion === 'tarifa_plana' ? `<div class="card"><h3>Requisito de la prórroga · rendimientos netos inferiores al SMI</h3><div class="kv"><div>SMI anual de referencia</div><div class="num">${eur(smi)}</div><div>Rendimientos netos previstos (declarados)</div><div class="num">${b.rendimientosNetosPrevistos != null ? eur(b.rendimientosNetosPrevistos) : '—'}</div><div>Rendimiento neto acumulado ${y} (según la aplicación)</div><div class="num">${eur(rend)}</div><div>Prórroga solicitada</div><div>${b.prorrogaSolicitada ? '<span class="bdg ok">sí</span>' : '<span class="bdg warn">no</span>'}</div></div>
      <p class="hint">${!isNaN(parseFloat(b.rendimientosNetosPrevistos)) ? (parseFloat(b.rendimientosNetosPrevistos) < smi ? '✓ Cumple el requisito: puede solicitar la prórroga de 12 meses a 80 €/mes.' : '✗ No cumple el requisito: al terminar el primer año pasará a cotizar por tramos de rendimientos.') : 'Indica los rendimientos previstos para comprobar el requisito.'} Si la prórroga abarca dos años naturales, el requisito se cumple en cada uno.</p></div>` : ''}
    ${b.notas ? `<div class="card"><h3>Notas</h3><div style="white-space:pre-wrap">${esc(b.notas)}</div></div>` : ''}`;
};
async function editarBonif() {
  const t = T(), b = t.bonifAutonomo || {};
  const r = await UI.form({ titulo: 'Bonificación de la cuota RETA', datos: { primeraVez: true, smiAnualReferencia: CFG.reta.smiAnual, ...b }, campos: [{ k: 'fechaAltaReta', l: 'Fecha de alta en RETA', t: 'date', c: 4, req: 1 }, { k: 'tipoBonificacion', l: 'Tipo de bonificación', t: 'sel', op: Object.entries(CFG.nombresBonif), c: 8 }, { k: 'primeraVez', l: 'Primera alta (o sin alta en los 2 años anteriores; 3 si ya disfrutó la reducción)', t: 'chk', c: 12 }, { k: 'fechaUltimaBaja', l: 'Fecha de la última baja', t: 'date', c: 4 }, { k: 'gradoDiscapacidad', l: 'Grado de discapacidad (%)', c: 4 }, { k: 'smiAnualReferencia', l: 'SMI anual de referencia (€)', t: 'money', c: 4, help: 'Vigente: ' + eur(CFG.reta.smiAnual) + ' · ' + CFG.reta.smiNorma }, { k: 'rendimientosNetosPrevistos', l: 'Rendimientos netos previstos (€)', t: 'money', c: 6 }, { k: 'prorrogaSolicitada', l: 'Prórroga solicitada', t: 'chk', c: 6 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }] });
  if (!r) return; t.bonifAutonomo = r; Store.save(); pintar();
}

/* ═══ SUBVENCIÓN JUNTA DE ANDALUCÍA (Orden 29/06/2023 · BOJA 125) ═══ */
function cbPlazos(cb) { const ini = cb.fechaSolicitud ? sumarDias(cb.fechaSolicitud, 1) : ''; return { ini, fin12: ini ? sumarMeses(ini, 12) : '', u75: ini ? sumarMeses(ini, 9) : '' }; }
V.boja = () => {
  const t = T(), cb = t.cumplimientoBoja || {}, L = cb.linea || '', adj = cb.adjuntos || { req: {}, obl: {}, esp: {}, doc: {} };
  const req = L === 'L1' ? CB_REQUISITOS_L1 : L === 'L2' ? CB_REQUISITOS_L2 : [], p = cbPlazos(cb), med = (CB_MEDIDAS[L] || []).find(m => m.v === cb.medida);
  const cnt = (items, m) => items.filter(i => (m || {})[i.k]).length;
  const lista = (titulo, items, grp, marc) => `<div class="card"><h3>${titulo} <span class="bdg ${cnt(items, marc) === items.length ? 'ok' : 'warn'}">${cnt(items, marc)} / ${items.length}</span></h3><div class="checks">${items.map(i => `<div class="chkrow ${(marc || {})[i.k] ? 'on' : ''}"><input type="checkbox" ${(marc || {})[i.k] ? 'checked' : ''} onchange="cbMarcar('${grp}','${i.k}',this.checked)"><div><div>${esc(i.t)} ${i.ref ? `<span class="ref">${esc(i.ref)}</span>` : ''}</div>${i.e ? `<details><summary>Explicación</summary>${esc(i.e)}</details>` : ''}<div>${((adj[grp] || {})[i.k] || []).map(a => UI.attHtml(a)).join('')}</div></div><button class="btn sm" onclick="cbAdjuntar('${grp}','${i.k}')">📎</button></div>`).join('')}</div></div>`;
  const prog = p.ini ? Math.min(100, Math.max(0, Math.round((Date.now() - new Date(p.ini + 'T00:00')) / (new Date(p.fin12 + 'T00:00') - new Date(p.ini + 'T00:00')) * 100))) : 0;
  return cab('Subvención de la Junta de Andalucía', 'Programa de apoyo al trabajo autónomo · Orden de 29 de junio de 2023 (BOJA núm. 125)', '<button class="btn pri" onclick="editarBoja()">✎ Datos del expediente</button>') +
    `<div class="grid g4" style="margin-bottom:14px">${kpi('Línea / medida', L ? esc(L + (cb.medida ? ' · ' + cb.medida : '')) : '—', med ? esc(med.t) : '')}${kpi('Expediente', esc(cb.expediente || '—'), cb.fechaSolicitud ? 'solicitada el ' + fdate(cb.fechaSolicitud) : '')}${kpi('Importe', cb.importe ? eur(cb.importe) : '—', cb.fechaConcesion ? 'concedida el ' + fdate(cb.fechaConcesion) : 'pendiente de resolución')}${kpi('Pago', cb.fechaPago ? fdate(cb.fechaPago) : 'pendiente', cb.fseplus === 'si' ? 'cofinanciada FSE+' : '')}</div>
    ${L === 'L2' && p.ini ? `<div class="card"><h3>Mantenimiento de 12 meses (art. 21.1)</h3><div class="kv"><div>Inicio del cómputo</div><div>${fdate(p.ini)}</div><div>Umbral del 75 % (reintegro total si se causa baja antes)</div><div>${fdate(p.u75)} ${badgeDias(diasHasta(p.u75))}</div><div>Fin de la obligación</div><div>${fdate(p.fin12)} ${badgeDias(diasHasta(p.fin12))}</div></div><div class="bar" style="margin-top:10px"><i style="width:${prog}%"></i></div><div class="hint">${prog} % del periodo transcurrido</div></div>` : ''}
    ${L ? lista('Requisitos de la ' + (L === 'L1' ? 'Línea 1' : 'Línea 2'), req, 'req', cb.requisitos) + lista('Obligaciones de la persona beneficiaria (art. 20)', CB_OBLIGACIONES, 'obl', cb.obligaciones) + (L === 'L2' ? lista('Obligaciones específicas de la Línea 2', CB_ESPECIFICAS_L2, 'esp', cb.especificas) : '') + lista('Documentación del expediente', CB_DOCS, 'doc', cb.docs) : '<div class="card"><div class="empty">Indica la línea de la subvención en «Datos del expediente».</div></div>'}
    ${cb.notas ? `<div class="card"><h3>Notas</h3><div style="white-space:pre-wrap">${esc(cb.notas)}</div></div>` : ''}`;
};
function cbMarcar(grp, k, v) { const cb = T().cumplimientoBoja; const map = { req: 'requisitos', obl: 'obligaciones', esp: 'especificas', doc: 'docs' }[grp]; cb[map] = cb[map] || {}; cb[map][k] = v; Store.save(); pintar(); }
async function cbAdjuntar(grp, k) {
  const cb = T().cumplimientoBoja; cb.adjuntos = cb.adjuntos || { req: {}, obl: {}, esp: {}, doc: {} }; cb.adjuntos[grp] = cb.adjuntos[grp] || {}; const lst = cb.adjuntos[grp][k] = cb.adjuntos[grp][k] || [];
  await UI.modal({ titulo: 'Adjuntos', ancho: 'sm', cuerpo: '<div data-l></div>', botones: [{ t: 'Cerrar', cls: 'pri' }], onOpen: ov => {
    const c = $('[data-l]', ov); const p = () => { c.innerHTML = lst.map((a, i) => `<div class="att">📎 <a data-v="${i}">${esc(a.nombre)}</a><button data-q="${i}">✕</button></div>`).join('') + '<div class="drop" style="margin-top:8px">＋ Añadir archivo</div><input type="file" multiple hidden>'; const fi = $('input', c), dz = $('.drop', c); dz.onclick = () => fi.click(); const add = async fs => { for (const f of fs) lst.push({ ...(await ADJ.desdeArchivo(f)), id: uid('cbadj'), fecha: hoy() }); Store.save(); p(); }; fi.onchange = () => add(fi.files); dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); }; dz.ondrop = e => { e.preventDefault(); add(e.dataTransfer.files); }; $$('[data-v]', c).forEach(a => a.onclick = () => ADJ.abrir(lst[+a.dataset.v])); $$('[data-q]', c).forEach(b => b.onclick = () => { lst.splice(+b.dataset.q, 1); Store.save(); p(); }); }; p();
  } });
  pintar();
}
async function editarBoja() {
  const t = T(), cb = t.cumplimientoBoja || {};
  const r = await UI.form({ titulo: 'Expediente de la subvención', datos: { fseplus: 'si', ...cb }, campos: [{ k: 'linea', l: 'Línea', t: 'sel', op: [['', '—'], ['L1', 'Línea 1 · mantenimiento (cuota reducida)'], ['L2', 'Línea 2 · consolidación']], c: 6, on: (el, ov) => { const s = $('[data-k=medida]', ov); s.innerHTML = '<option value="">—</option>' + (CB_MEDIDAS[el.value] || []).map(m => `<option value="${m.v}">${esc(m.t)}</option>`).join(''); } }, { k: 'medida', l: 'Medida', t: 'sel', op: () => [['', '—'], ...(CB_MEDIDAS[cb.linea] || []).map(m => [m.v, m.t])], c: 6 }, { k: 'expediente', l: 'Nº expediente', c: 4 }, { k: 'fechaSolicitud', l: 'Fecha de solicitud', t: 'date', c: 4 }, { k: 'fechaConcesion', l: 'Fecha de concesión', t: 'date', c: 4 }, { k: 'importe', l: 'Importe (€)', t: 'money', c: 4 }, { k: 'fechaPago', l: 'Fecha de pago', t: 'date', c: 4 }, { k: 'fseplus', l: 'Cofinanciada FSE+', t: 'sel', op: [['si', 'Sí'], ['no', 'No']], c: 4 }, { k: 'notas', l: 'Notas', t: 'area', c: 12 }] });
  if (!r) return; t.cumplimientoBoja = { ...cb, ...r }; Store.save(); pintar();
}

/* ═══ DATOS DEL TITULAR ═══ */
V.titular = () => {
  const t = T(), mods = t.modelos || [];
  return cab('Datos del titular', 'Emisor de las facturas, actividad, serie y obligaciones fiscales', `<button class="btn pri" onclick="editarTitular('${t.id}')">✎ Editar datos</button>`) +
    `<div class="grid g2"><div class="card"><h3>Identificación</h3><div class="kv">${[['Denominación interna', t.alias], ['Nombre / razón social', t.nombre], ['NIF', t.nif + (t.nif && !validNif(t.nif) ? ' ⚠' : '')], ['Domicilio', t.dir], ['CP · Municipio', t.loc], ['Teléfono', t.tel], ['Correo', t.email], ['IBAN', t.iban]].map(([a, b]) => `<div>${a}</div><div>${esc(b || '—')}</div>`).join('')}</div></div>
    <div class="card"><h3>Actividad y facturación</h3><div class="kv"><div>Actividades</div><div>${t.actividades.economica ? '<span class="bdg gold">Actividad económica (estimación directa)</span> ' : ''}${t.actividades.arrendamiento ? '<span class="bdg teal">Arrendamiento de inmuebles</span>' : ''}</div>
      <div>Epígrafes IAE</div><div>${(t.iaes || []).map(i => esc(i.epigrafe) + (i.fechaInicio ? ' · desde ' + fdate(i.fechaInicio) : '')).join('<br>') || '—'}</div>
      <div>Serie ordinaria</div><div class="mono">${esc(t.fact.serie)} · ${t.fact.digits} dígitos · próxima: ${esc(SERIE.siguiente(t, hoy(), false))}</div><div>Serie rectificativa</div><div class="mono">${esc(t.fact.serieRect)}</div>
      <div>IVA / retención por defecto</div><div>${t.fact.ivaDef} % / ${t.fact.irpfDef} %</div><div>Día de vencimiento</div><div>${t.fact.diaVenc || 'sin vencimiento automático'}</div><div>Pie legal</div><div>${esc(t.fact.pieLegal || '—')}</div></div></div></div>
    <div class="card"><h3>Obligaciones fiscales (modelos) <button class="btn sm" onclick="nuevoModeloTit()">＋ Añadir modelo</button></h3>${UI.tabla([{ h: 'Activo', v: (m, i) => `<input type="checkbox" ${m.activo ? 'checked' : ''} onchange="T().modelos[${i}].activo=this.checked;Store.save();pintar()">` }, { h: 'Modelo', v: m => `<b>${esc(m.codigo)}</b>` }, { h: 'Descripción', v: m => esc(m.nombre) }, { h: 'Periodicidad', v: m => ({ T: 'Trimestral', A: 'Anual', M: 'Mensual' })[m.periodicidad] }, { h: 'Desde', v: (m, i) => `<input class="inp" type="date" value="${esc(m.desde || '')}" onchange="T().modelos[${i}].desde=this.value;Store.save()">` }], mods, { acciones: (m, i) => `<button class="ib del" onclick="T().modelos.splice(${i},1);Store.save();pintar()">🗑</button>` })}
    <p class="hint">«Desde» limita el calendario a los periodos posteriores al alta. Si se deja vacío se toma la fecha de inicio del epígrafe IAE.</p></div>`;
};
async function editarTitular(id) {
  const prev = id ? S.titulares.find(t => t.id === id) : null;
  const d = prev ? { ...prev, ...Object.fromEntries(Object.entries(prev.fact).map(([k, v]) => ['f_' + k, v])), eco: prev.actividades.economica, arr: prev.actividades.arrendamiento, iaesTxt: (prev.iaes || []).map(i => i.epigrafe + (i.fechaInicio ? ' | ' + i.fechaInicio : '')).join('\n') } : { color: '#E0A43B', eco: true, f_serie: 'F/{AAAA}/', f_serieRect: 'R/{AAAA}/', f_digits: 3, f_nextNum: 1, f_ivaDef: 21, f_irpfDef: 15, f_metodoPago: 'Transferencia bancaria', f_diaVenc: 0 };
  const r = await UI.form({ titulo: prev ? 'Editar titular' : 'Nuevo titular', ancho: 'wide', datos: d, campos: [
    { k: 'alias', l: 'Denominación interna (menú)', c: 4, req: 1 }, { k: 'nombre', l: 'Nombre o razón social', c: 5, req: 1 }, { k: 'nif', l: 'NIF', t: 'nif', c: 3, req: 1 },
    { k: 'dir', l: 'Domicilio fiscal', c: 6 }, { k: 'loc', l: 'CP · Municipio (Provincia)', c: 6 }, { k: 'tel', l: 'Teléfono', c: 3 }, { k: 'email', l: 'Correo', t: 'email', c: 5 }, { k: 'iban', l: 'IBAN para cobros', c: 4 },
    { t: 'sep', l: 'Actividad' }, { k: 'eco', l: 'Actividad económica (estimación directa · 303 + 130)', t: 'chk', c: 6 }, { k: 'arr', l: 'Arrendamiento de inmuebles (303 + Renta capital inmobiliario)', t: 'chk', c: 6 },
    { k: 'iaesTxt', l: 'Epígrafes IAE (uno por línea: «epígrafe | AAAA-MM-DD de inicio»)', t: 'area', c: 8 }, { k: 'color', l: 'Color identificativo', c: 4, help: 'Hex, p. ej. #E0A43B' },
    { t: 'sep', l: 'Facturación' }, { k: 'f_serie', l: 'Serie ordinaria', c: 3, help: '{AAAA} = año' }, { k: 'f_serieRect', l: 'Serie rectificativa', c: 3 }, { k: 'f_digits', l: 'Dígitos', t: 'num', c: 2 }, { k: 'f_nextNum', l: 'Nº inicial serie vacía', t: 'num', c: 2 }, { k: 'f_diaVenc', l: 'Día vencimiento', t: 'num', c: 2 },
    { k: 'f_ivaDef', l: 'IVA por defecto', t: 'sel', op: opsIVA, c: 3 }, { k: 'f_irpfDef', l: 'Retención por defecto', t: 'sel', op: () => CFG.retenciones.map(x => [x.v, x.t]), c: 5 }, { k: 'f_metodoPago', l: 'Forma de pago', c: 4 },
    { k: 'f_pieLegal', l: 'Pie legal de las facturas', t: 'area', c: 12 }], validar: o => (o.nif && !validNif(o.nif) ? (toast('Aviso: NIF con dígito de control no válido.', 'warn'), '') : '') });
  if (!r) return;
  const fact = {}; Object.keys(r).filter(k => k.startsWith('f_')).forEach(k => { fact[k.slice(2)] = r[k]; delete r[k]; });
  const iaes = String(r.iaesTxt || '').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const [e, f] = l.split('|').map(x => x.trim()); return { id: 'iae_' + i, epigrafe: e, fechaInicio: f || '' }; });
  const act = { economica: !!r.eco, arrendamiento: !!r.arr }; delete r.eco; delete r.arr; delete r.iaesTxt;
  if (prev) { Object.assign(prev, r, { iaes, actividades: act }); prev.fact = { ...prev.fact, ...fact }; }
  else {
    const mods = []; const add = c => mods.push({ codigo: c, ...MIGR.MODELOS_BASE[c], activo: true, desde: '' });
    add('303'); if (act.economica) add('130'); if (act.economica) add('390'); add('100');
    const nt = Store.normalizar({ titulares: [{ ...r, id: uid('tit'), iaes, actividades: act, fact, modelos: mods, docCategorias: ['AEAT', 'Seguridad Social', 'Contratos'] }] }).titulares[0];
    S.titulares.push(nt); S.ui.titular = nt.id;
    if (AUTH.actual && AUTH.actual.titulares !== '*' && Array.isArray(AUTH.actual.titulares)) AUTH.actual.titulares.push(nt.id);
  }
  Store.save(); pintar(); toast('Titular guardado.');
}
async function nuevoModeloTit() { const r = await UI.form({ titulo: 'Añadir modelo', ancho: 'sm', campos: [{ k: 'codigo', l: 'Modelo', t: 'sel', op: [...Object.entries(MIGR.MODELOS_BASE).map(([k, v]) => [k, k + ' · ' + v.nombre]), ['otro', 'Otro…']], c: 12 }, { k: 'otro', l: 'Código (si es otro)', c: 4 }, { k: 'nombre', l: 'Descripción (si es otro)', c: 8 }, { k: 'periodicidad', l: 'Periodicidad (si es otro)', t: 'sel', op: [['T', 'Trimestral'], ['A', 'Anual'], ['M', 'Mensual']], c: 12 }] }); if (!r) return; const b = MIGR.MODELOS_BASE[r.codigo]; T().modelos.push(b ? { codigo: r.codigo, ...b, activo: true, desde: '' } : { codigo: r.otro, nombre: r.nombre, periodicidad: r.periodicidad, activo: true, desde: '' }); Store.save(); pintar(); }

/* ═══ TITULARES (administración) ═══ */
V.titulares = () => cab('Titulares', 'Cada titular tiene sus propios clientes, facturas, gastos, modelos y documentación', '<button class="btn pri" onclick="editarTitular()">＋ Nuevo titular</button>') +
  `<div class="card">${UI.tabla([{ h: 'Titular', v: t => `<b style="color:${t.color}">● ${esc(t.alias)}</b><div class="xs muted">${esc(t.nombre)} · ${esc(t.nif)}</div>` }, { h: 'Actividad', v: t => (t.actividades.economica ? '<span class="bdg gold">económica</span> ' : '') + (t.actividades.arrendamiento ? '<span class="bdg teal">arrendamiento</span>' : '') },
    { h: 'Datos', v: t => ['facturas', 'gastos', 'clientes', 'documentos'].map(k => S[k].filter(x => x.titularId === t.id).length + ' ' + k).join(' · ') }, { h: 'Origen', v: t => t.origen ? esc(t.origen.app + ' · ' + fdt(t.origen.importado)) : 'creado aquí' }],
    S.titulares, { acciones: t => `<button class="ib" onclick="editarTitular('${t.id}')">✎</button><button class="ib del" onclick="borrarTitular('${t.id}')">🗑</button>` })}</div>`;
async function borrarTitular(id) {
  const t = S.titulares.find(x => x.id === id); if (!t) return;
  const n = COLS.reduce((a, k) => a + S[k].filter(x => x.titularId === id).length, 0);
  const v = await UI.pedir('Eliminar titular', 'Se eliminarán «' + t.alias + '» y sus ' + n + ' registros. Escribe ELIMINAR para confirmar (haz antes una copia).'); if (v !== 'ELIMINAR') return;
  S.titulares = S.titulares.filter(x => x.id !== id); COLS.forEach(k => { S[k] = S[k].filter(x => x.titularId !== id); }); S.auth.items.forEach(u => { if (Array.isArray(u.titulares)) u.titulares = u.titulares.filter(x => x !== id); });
  Store.save(); pintar(); toast('Titular eliminado.');
}

/* ═══ USUARIOS Y ACCESO ═══ */
V.usuarios = () => {
  const adm = AUTH.esAdmin(), us = S.auth.items.filter(u => !u.baja), rec = S.auth.recuperacion;
  return `<div class="top"><div><h1>Usuarios y acceso</h1><div class="sub">Contraseñas cifradas con PBKDF2-SHA256 (600.000 iteraciones): nunca se guardan ni pueden verse.</div></div><div class="acts"><button class="btn" onclick="cambiarMiPass()">🔑 Cambiar mi contraseña</button>${adm ? '<button class="btn pri" onclick="editarUsuario()">＋ Nuevo usuario</button>' : ''}</div></div>
  ${!us.length ? '<div class="aviso w">No hay usuarios: la aplicación se abre sin contraseña. Crea al menos un administrador.</div>' : ''}
  <div class="card">${UI.tabla([{ h: 'Usuario', v: u => `<b><span style="color:${u.color || 'var(--gold)'}">●</span> ${esc(u.nombre)}</b><div class="xs muted mono">${esc(u.usuario)}</div>` }, { h: 'Rol', v: u => u.rol === 'admin' ? '<span class="bdg gold">administrador</span>' : '<span class="bdg">usuario</span>' },
    { h: 'Titulares', v: u => u.titulares === '*' || u.rol === 'admin' ? 'todos' : (u.titulares || []).map(id => esc((S.titulares.find(t => t.id === id) || {}).alias || '?')).join(', ') || '<span class="bdg warn">ninguno</span>' },
    { h: 'Último acceso', v: u => u.ultimoAcceso ? fdt(u.ultimoAcceso) : '—' }, { h: '', v: u => u.cambiarPass ? '<span class="bdg warn">contraseña temporal</span>' : '' }], us, { acciones: u => adm ? `<button class="ib" onclick="editarUsuario('${u.id}')">✎</button><button class="ib" title="Restablecer contraseña" onclick="resetPass('${u.id}')">🔑</button><button class="ib del" onclick="bajaUsuario('${u.id}')">🗑</button>` : '' })}</div>
  <div class="card"><h3>Clave de recuperación</h3><p class="small">Permite poner una contraseña nueva desde la pantalla de acceso si se olvida. Se conserva la de Facturación/Arrendamientos si existía.</p><div class="toolbar"><span class="bdg ${rec ? 'ok' : 'warn'}">${rec ? 'configurada' + (rec.creadaAt ? ' el ' + fdate(rec.creadaAt.slice(0, 10)) : '') : 'sin configurar'}</span>${adm ? '<button class="btn sm" onclick="nuevaClaveRec()">Generar nueva clave</button>' : ''}</div></div>`;
};
async function editarUsuario(id) {
  const prev = id ? S.auth.items.find(u => u.id === id) : null;
  const ops = S.titulares.map(t => `<label style="display:flex;gap:6px;align-items:center;margin:3px 0"><input type="checkbox" data-tit="${t.id}" ${prev && (prev.titulares === '*' || (prev.titulares || []).includes(t.id)) ? 'checked' : ''}> ${esc(t.alias)} <span class="xs muted">${esc(t.nombre)}</span></label>`).join('');
  let sel = [];
  const r = await UI.form({ titulo: prev ? 'Editar usuario' : 'Nuevo usuario', datos: prev || { rol: 'usuario', color: '#10B981' }, campos: [{ k: 'nombre', l: 'Nombre', c: 6, req: 1 }, { k: 'usuario', l: 'Usuario (para entrar)', c: 6, req: 1, dis: !!prev }, { k: 'rol', l: 'Rol', t: 'sel', op: [['usuario', 'Usuario'], ['admin', 'Administrador (todo)']], c: 6 }, { k: 'color', l: 'Color', c: 6 },
    ...(prev ? [] : [{ k: 'pass', l: 'Contraseña temporal (deberá cambiarla al entrar)', t: 'pass', c: 12, req: 1 }]), { k: '_t', t: 'html', h: `<label class="small muted">Titulares a los que tiene acceso (si es usuario)</label>${ops}` }],
    validar: (o, ov) => { sel = $$('[data-tit]:checked', ov).map(x => x.dataset.tit); if (!prev && S.auth.items.some(u => u.usuario.toLowerCase() === String(o.usuario).toLowerCase())) return 'Ese usuario ya existe.'; if (!prev) { const d = AUTH.debil(o.pass, o.usuario); if (d) return d; } return ''; } });
  if (!r) return;
  const u = prev || { id: uid('user'), usuario: r.usuario.toLowerCase(), createdAt: ahora(), cambiarPass: true };
  u.nombre = r.nombre; u.rol = r.rol; u.color = r.color; u.titulares = r.rol === 'admin' ? '*' : sel;
  if (!prev) { await AUTH.fijarPass(u, r.pass); u.cambiarPass = true; S.auth.items.push(u); }
  Store.save(); pintar(); toast('Usuario guardado.');
}
async function resetPass(id) { const u = S.auth.items.find(x => x.id === id); const p = await UI.pedir('Restablecer contraseña · ' + u.nombre, 'Contraseña temporal (deberá cambiarla al entrar)', '', 'pass'); if (!p) return; const d = AUTH.debil(p, u.usuario); if (d) return toast(d, 'warn'); await AUTH.fijarPass(u, p); u.cambiarPass = true; Store.save(); pintar(); toast('Contraseña restablecida.'); }
async function bajaUsuario(id) { const u = S.auth.items.find(x => x.id === id); if (AUTH.actual && AUTH.actual.id === id) return toast('No puedes darte de baja a ti mismo.', 'warn'); if (u.rol === 'admin' && S.auth.items.filter(x => x.rol === 'admin' && !x.baja).length < 2) return toast('Debe quedar al menos un administrador.', 'warn'); if (!(await UI.confirmar('Baja de usuario', '¿Dar de baja a ' + u.nombre + '?', 'Dar de baja'))) return; u.baja = true; S.auth.borrados.push({ id: u.id, at: ahora() }); Store.save(); pintar(); }
async function cambiarMiPass(forzado) {
  const u = AUTH.actual; if (!u) return toast('No hay sesión iniciada.', 'warn');
  const r = await UI.form({ titulo: forzado ? 'Debes cambiar tu contraseña' : 'Cambiar mi contraseña', ancho: 'sm', campos: [...(forzado ? [] : [{ k: 'a', l: 'Contraseña actual', t: 'pass', c: 12, req: 1 }]), { k: 'n', l: 'Contraseña nueva (mín. ' + AUTH.MIN_PASS + ' caracteres)', t: 'pass', c: 12, req: 1 }, { k: 'n2', l: 'Repite la contraseña nueva', t: 'pass', c: 12, req: 1 }],
    validar: async o => { if (!forzado && !(await AUTH.verificar(u, o.a))) return 'La contraseña actual no es correcta.'; if (o.n !== o.n2) return 'Las contraseñas no coinciden.'; return AUTH.debil(o.n, u.usuario); } });
  if (!r) { if (forzado) return cambiarMiPass(true); return; } await AUTH.fijarPass(u, r.n); Store.save(); toast('Contraseña cambiada.');
}
async function nuevaClaveRec() { const k = AUTH.generarRec(); if (!(await UI.confirmar('Nueva clave de recuperación', 'Se sustituirá la clave actual por una nueva. Deberás anotarla.', 'Generar', 'pri'))) return; await AUTH.fijarRec(k); await UI.aviso('Guarda tu clave de recuperación', `<p>Apúntala en papel y guárdala fuera del ordenador. <b>No se volverá a mostrar.</b></p><p class="mono" style="font-size:20px;text-align:center;letter-spacing:1px;color:var(--gold2)">${k}</p>`); pintar(); }

/* ═══ COPIAS Y CARPETA ═══ */
V.copias = () => {
  const st = DISK.estado, est = { ok: '<span class="bdg ok">conectada y sincronizada</span>', permiso: '<span class="bdg warn">pendiente de permiso</span>', sin: '<span class="bdg bad">sin conectar</span>', nosoporta: '<span class="bdg bad">navegador sin soporte</span>', err: '<span class="bdg bad">error de escritura</span>' }[st];
  return `<div class="top"><div><h1>Copias y carpeta de trabajo</h1><div class="sub">Datos en este equipo (IndexedDB) + carpeta sincronizada + copias ZIP completas</div></div><div class="acts"><button class="btn pri" onclick="BACKUP.exportar().then(pintar)">💾 Hacer copia ahora</button></div></div>
  <div class="grid g2"><div class="card"><h3>Carpeta de trabajo</h3><div class="kv"><div>Estado</div><div>${est}</div><div>Carpeta</div><div class="mono">${esc(DISK.nombre || '—')}</div><div>Último volcado</div><div>${S.modificado ? fdt(S.modificado) : '—'}</div><div>Última copia ZIP</div><div>${S.ui.ultimoBackup ? fdt(S.ui.ultimoBackup) : 'nunca'}</div></div>
    <div class="toolbar" style="margin:12px 0 0">${st === 'permiso' ? '<button class="btn pri" onclick="DISK.reconectar().then(pintar)">Dar permiso</button>' : ''}<button class="btn" onclick="DISK.conectar().then(()=>{DISK.volcar();pintar()})">📁 ${DISK.nombre ? 'Cambiar' : 'Conectar'} carpeta</button>${st === 'ok' ? '<button class="btn" onclick="DISK.volcar().then(ok=>toast(ok?\'Carpeta actualizada.\':\'No se pudo escribir.\',ok?\'ok\':\'err\'))">⟳ Sincronizar</button><button class="btn" onclick="traerDeCarpeta()">⬇ Cargar datos de la carpeta</button>' : ''}</div>
    <p class="hint">Conecta <b>C:\\appFactyGestión</b>. Se guarda en <span class="mono">datos\\</span> un <span class="mono">config.json</span> (usuarios y ajustes) y una subcarpeta por titular con su <span class="mono">titular.json</span> y sus adjuntos, cada factura en <span class="mono">facturas\\</span> y las copias en <span class="mono">backups\\</span>. Para trabajar en otro equipo, conecta la misma carpeta y pulsa «Cargar datos de la carpeta».</p>
    <div class="toolbar"><label class="small"><input type="checkbox" ${S.ui.autoBackup !== false ? 'checked' : ''} onchange="S.ui.autoBackup=this.checked;Store.save()"> Copia ZIP diaria automática en la carpeta</label><label class="small"><input type="checkbox" ${S.ui.autoFacturaDisco !== false ? 'checked' : ''} onchange="S.ui.autoFacturaDisco=this.checked;Store.save()"> Guardar cada factura en la carpeta</label></div></div>
  <div class="card"><h3>Restaurar e importar</h3><p class="small">Acepta copias de <b>appFactyGestión</b> (.zip/.json), de <b>AppLucia</b> (ZIP de «Cerrar aplicación» o JSON) y de <b>Facturación PJLR / Arrendamientos</b> (ZIP o JSON). Las de las aplicaciones anteriores se incorporan como titular (si ya existe, se sustituye ese titular).</p>
    <div class="drop" id="dropImp">Arrastra aquí la copia o <u>pulsa para elegirla</u></div><input type="file" id="fileImp" accept=".zip,.json" hidden>
    <div id="impLog" class="small" style="margin-top:10px;white-space:pre-line"></div></div></div>
  <div class="card"><h3>Copias en la carpeta «backups»</h3><div id="lstBk"><div class="empty">${st === 'ok' ? 'Cargando…' : 'Conecta la carpeta para ver sus copias.'}</div></div></div>
  <div class="card"><h3>Datos y espacio</h3><div id="infoEsp" class="kv"></div><div class="toolbar" style="margin:12px 0 0"><button class="btn sm" onclick="exportarJSON()">⬇ Exportar solo datos (JSON, sin adjuntos)</button><button class="btn sm red" onclick="borrarTodo()">Borrar todos los datos de este equipo</button></div></div>`;
};
V.copias.after = async () => {
  const dz = $('#dropImp'), fi = $('#fileImp'); dz.onclick = () => fi.click(); fi.onchange = () => fi.files[0] && importarArchivo(fi.files[0]);
  dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave = () => dz.classList.remove('on'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('on'); e.dataTransfer.files[0] && importarArchivo(e.dataTransfer.files[0]); };
  const ks = await IDB.keys('adj'); let tam = 0; for (const k of ks) { const a = await ADJ.get(k); tam += a ? a.size : 0; }
  $('#infoEsp').innerHTML = `<div>Titulares</div><div>${S.titulares.length}</div><div>Registros</div><div>${COLS.map(k => S[k].length + ' ' + k).join(' · ')}</div><div>Adjuntos</div><div>${ks.length} (${sizeTxt(tam)}) · ${ADJ.usados().size} referenciados</div><div>Usuarios</div><div>${S.auth.items.filter(u => !u.baja).length}</div>`;
  if (DISK.estado === 'ok') { const l = await DISK.listarBackups(); $('#lstBk').innerHTML = UI.tabla([{ h: 'Archivo', v: b => `<span class="mono small">${esc(b.n)}</span>` }, { h: 'Fecha', v: b => fdt(b.f.lastModified) }, { h: 'Tamaño', r: 1, v: b => sizeTxt(b.f.size) }], l.slice(0, 25), { vacio: 'Aún no hay copias en la carpeta.', acciones: (b, i) => `<button class="btn sm" onclick="restaurarDeLista(${i})">Restaurar</button>` }); window._bk = l; }
};
async function restaurarDeLista(i) { const b = (window._bk || [])[i]; if (b) importarArchivo(new File([b.f], b.n)); }
async function importarArchivo(file) {
  const log = $('#impLog'); const L = m => { if (log) log.textContent += m + '\n'; };
  try {
    if (log) log.textContent = ''; L('Leyendo ' + file.name + '…');
    const { tipo, json, files } = await BACKUP.leerArchivo(file);
    if (tipo === 'propio') {
      if (!(await UI.confirmar('Restaurar copia', 'Se sustituirán TODOS los datos de este equipo por los de la copia (' + (json.exportedAt ? fdt(json.exportedAt) : fdt(json.modificado)) + ', ' + (json.titulares || []).length + ' titulares).\n\nAntes se descargará una copia de seguridad del estado actual.', 'Restaurar'))) return;
      if (S.titulares.length) descargar(await BACKUP.crear(false), 'antes_de_restaurar_' + BACKUP.nombre());
      const n = await BACKUP.restaurarPropia(json, files); L('✓ Copia restaurada: ' + S.titulares.length + ' titulares, ' + n + ' adjuntos.');
      AUTH.reanudar(); toast('Copia restaurada.'); setTimeout(() => location.reload(), 900); return;
    }
    const nom = tipo === 'applucia' ? 'AppLucia (agente comercial)' : 'Facturación / Arrendamientos';
    if (!(await UI.confirmar('Importar ' + nom, 'Se incorporarán los datos como un titular. Si ese titular ya existe, se sustituirán sus datos por los de este archivo. El resto de titulares no se modifica.', 'Importar', 'pri'))) return;
    const r = await BACKUP.incorporarLegado(tipo, json, files);
    r.log.forEach(L); L('✓ ' + r.adjuntos + ' adjunto(s) incorporados. Titular «' + r.titular.alias + '» ' + (r.existia ? 'actualizado.' : 'creado.'));
    S.ui.titular = r.titular.id; Store.save(); pintarNav(); toast('Datos importados.');
  } catch (e) { console.error(e); L('✕ ' + e.message); toast(e.message, 'err'); }
}
async function traerDeCarpeta() {
  const d = await DISK.leerEstado(); if (!d) return toast('No hay datos en la carpeta (datos\\config.json).', 'warn');
  if (!(await UI.confirmar('Cargar datos de la carpeta', 'Datos de la carpeta: ' + fdt(d.modificado) + ' (' + (d.titulares || []).length + ' titulares).\nDatos de este equipo: ' + (S.modificado ? fdt(S.modificado) : 'vacío') + '.\n\nSe sustituirán los datos de este equipo.', 'Cargar', 'pri'))) return;
  const n = await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); toast('Datos cargados (' + n + ' adjuntos nuevos).'); setTimeout(() => location.reload(), 800);
}
function exportarJSON() { descargar(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), 'appFactyGestion_datos_' + hoy() + '.json'); }
async function borrarTodo() { const v = await UI.pedir('Borrar todos los datos', 'Escribe BORRAR para eliminar todos los datos y adjuntos de ESTE equipo (la carpeta y las copias no se tocan).'); if (v !== 'BORRAR') return; await IDB.clear('kv'); await IDB.clear('adj'); sessionStorage.clear(); location.reload(); }

/* ═══ APARIENCIA ═══ */
function aplicarApariencia() { const a = S.ui.apariencia || {}; document.documentElement.classList.toggle('light', a.tema === 'claro'); document.documentElement.style.setProperty('--fs', (a.fs || 14) + 'px'); if (a.acento) { document.documentElement.style.setProperty('--gold', a.acento); document.documentElement.style.setProperty('--gold2', a.acento); } else { document.documentElement.style.removeProperty('--gold'); document.documentElement.style.removeProperty('--gold2'); } }
V.apariencia = () => { const a = S.ui.apariencia || {}; return `<div class="top"><div><h1>Apariencia</h1><div class="sub">Se guarda con los datos y viaja en las copias</div></div></div><div class="card"><div class="form"><div class="fld c4"><label>Tema</label><select class="inp" onchange="setAp('tema',this.value)"><option value="oscuro"${a.tema !== 'claro' ? ' selected' : ''}>Oscuro · ámbar</option><option value="claro"${a.tema === 'claro' ? ' selected' : ''}>Claro</option></select></div><div class="fld c4"><label>Tamaño de letra</label><select class="inp" onchange="setAp('fs',+this.value)">${[13, 14, 15, 16].map(n => `<option${(a.fs || 14) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div><div class="fld c4"><label>Color de acento</label><input class="inp" type="color" value="${a.acento || '#e0a43b'}" onchange="setAp('acento',this.value)"></div></div><div class="toolbar" style="margin-top:12px"><button class="btn sm" onclick="S.ui.apariencia={};Store.save();aplicarApariencia();pintar()">Restablecer</button></div></div>`; };
function setAp(k, v) { S.ui.apariencia = { ...(S.ui.apariencia || {}), [k]: v }; Store.save(); aplicarApariencia(); }

/* ═══ NOVEDADES Y AYUDA ═══ */
V.acerca = () => `<div class="top"><div><h1>${APP.nombre} ${APP.version}</h1><div class="sub">${APP.fecha} · unifica AppLucia (Agente Comercial V43) y Facturación PJLR (Arrendamientos V39)</div></div></div>
  <div class="grid g2"><div class="card"><h3>Qué reúne de cada aplicación</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li><b>Varios titulares</b> en una sola aplicación, cada uno con sus datos, y una vista conjunta de plazos.</li>
  <li><b>Usuarios con acceso por titular</b> (administrador / usuario) y la misma seguridad de contraseñas de ambas.</li>
  <li>De Facturación PJLR: series con año, <b>rectificativas</b>, foto fija de emisor y destinatario, emisión de <b>rentas del mes</b>, inmuebles y contratos, <b>Renta del capital inmobiliario</b> con amortización, <b>libros registro</b> y justificantes de modelos.</li>
  <li>De AppLucia: proveedores, <b>Modelo 130</b> con difícil justificación y minoración, <b>cierre de trimestres</b>, otros modelos, documentación por categorías, vencimientos con calendario, agenda, <b>bonificación RETA</b> y <b>subvención BOJA</b>.</li>
  <li>Nuevo: adjuntos fuera del estado y sin duplicados, carpeta sincronizada con estado + adjuntos, copias ZIP diarias, 303 por tipos de IVA para ambos titulares y pagos previos del 130 calculados automáticamente.</li></ul></div>
  <div class="card"><h3>Tablas fiscales</h3><div class="kv small"><div>Vigencia</div><div>${CFG.vigencia} (revisado ${CFG.revisado})</div><div>Fuentes</div><div>${esc(CFG.fuentes)}</div><div>SMI anual</div><div>${eur(CFG.reta.smiAnual)} · ${esc(CFG.reta.smiNorma)}</div><div>Cuota reducida RETA</div><div>${eur(CFG.reta.cuotaReducida)}/mes</div><div>Difícil justificación</div><div>${CFG.eds.pctDificil} % (máx. ${eur(CFG.eds.topeDificil)})</div><div>Pago fraccionado 130</div><div>${CFG.m130.pct} % del rendimiento acumulado</div></div><p class="hint">Las tablas están en el objeto <span class="mono">CFG_FISCAL</span> del archivo para actualizarlas fácilmente. Lo marcado «PENDIENTE DE VERIFICAR» debe contrastarse antes de usarse.</p></div></div>
  <div class="card"><h3>Uso diario</h3><ol class="small" style="line-height:1.8;margin:0;padding-left:18px"><li>Abre <span class="mono">C:\\appFactyGestión\\appFactyGestión.html</span> con Chrome o Edge (o la versión de escritorio cuando se compile).</li><li>Entra con tu usuario. Elige el titular arriba a la izquierda.</li><li>La carpeta se sincroniza sola; si ves «Pulsa para reconectar», haz clic en el chip.</li><li>Tras presentar los modelos, márcalos como presentados (con su PDF) y cierra el trimestre.</li></ol></div>`;
