# -*- coding: utf-8 -*-
"""appFactyGestión V15 -> V16 · Actividades del titular como las pide la AEAT y corrección de errores desde la presentación
Uso: python parche_V16.py entrada.html salida.html
Actividades: titular.iaes[] = { id, desc, codigo, iae, epigrafe (texto para mostrar), fechaInicio }, de mayor a menor volumen.
Las anteriores solo tenían epigrafe y fechaInicio, y las claves en titular.aeat.acts: se siguen leyendo hasta guardar.
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8', newline='').read()
crlf = '\r\n' in h
h = h.replace('\r\n', '\n')


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


rep('<meta name="pjlr-version" content="V15">', '<meta name="pjlr-version" content="V16">')
rep('<title>appFactyGestión · PJLR V15</title>', '<title>appFactyGestión · PJLR V16</title>')
rep("version: 'V15', fecha: '23/12/2026'", "version: 'V16', fecha: '23/12/2026'")

# ── Actividades ──
rep("""      return { desc: o.desc ?? m[2] ?? '', codigo: o.codigo || '', epigrafe: o.epigrafe ?? (m[1] || '').replace(/\\D/g, '').slice(0, 4) };""",
    """      return { desc: i.desc ?? o.desc ?? m[2] ?? '', codigo: i.codigo ?? o.codigo ?? '', epigrafe: ACTIV.num(i.iae ?? o.epigrafe ?? m[1]) };""")
rep('/* ═══ TIPO DE TITULAR Y NOMBRE POR PARTES', r"""/* ═══ ACTIVIDADES DEL TITULAR (V16): descripción, código de actividad y epígrafe, como las pide la AEAT ═══ */
const ACTIV = (() => {
  const COD = [['A01', 'Arrendadores de bienes inmuebles'], ['A02', 'Ganadería independiente'], ['A03', 'Resto de actividades empresariales'], ['A04', 'Profesionales de carácter artístico o deportivo'], ['A05', 'Resto de actividades profesionales'],
    ['B01', 'Actividad agrícola'], ['B02', 'Actividad ganadera dependiente'], ['B03', 'Actividad forestal'], ['B04', 'Producción del mejillón en batea'], ['B05', 'Actividad pesquera'], ['B06', 'Otras actividades no sujetas al IAE'], ['C', 'Actividades no iniciadas']];
  const MAX = 6, valido = c => COD.some(x => x[0] === c);
  // Epígrafe en cifras. El «/1» o «/2» final de «511/2» es la sección del IAE, no parte del epígrafe.
  const num = v => String(v || '').trim().replace(/^(\d{3,4})\/[123]$/, '$1').replace(/\D/g, '').slice(0, 4);
  const ops = c => '<option value="">— Elige —</option>' + COD.map(([k, l]) => `<option value="${k}"${k === c ? ' selected' : ''}>${k} · ${l}</option>`).join('') + (c && !valido(c) ? `<option value="${esc(c)}" selected>${esc(c)} · no válido</option>` : '');
  const punto = e => /^\d{4}$/.test(e) ? e.slice(0, 3) + '.' + e[3] : e;
  function filas(t) {
    const a = PRES.actividades(t);
    return ((t.iaes || []).length ? t.iaes : [{}]).map((i, n) => ({ id: i.id || '', desc: a[n] ? a[n].desc : i.desc || i.epigrafe || '', codigo: a[n] ? a[n].codigo : i.codigo || '', iae: i.iae ?? (a[n] ? punto(a[n].epigrafe) : ''), fechaInicio: i.fechaInicio || '' }));
  }
  // Guarda la lista completa: las filas vacías se descartan y el texto «epigrafe» se rehace para el resto de la aplicación
  const lista = fs => fs.map((f, n) => ({ id: f.id || 'iae_' + Date.now().toString(36) + n, desc: String(f.desc || '').trim(), codigo: String(f.codigo || '').trim().toUpperCase(), iae: String(f.iae || '').trim(), fechaInicio: f.fechaInicio || '' }))
    .filter(f => f.desc || f.codigo || f.iae || f.fechaInicio).map(f => ({ ...f, epigrafe: [f.iae, f.desc].filter(Boolean).join(' ') }));
  function error(l) {
    if (l.length > MAX) return 'La AEAT admite seis actividades como máximo.';
    for (let i = 0; i < l.length; i++) if (l[i].iae && !/^\d{3,4}$/.test(num(l[i].iae))) return 'Actividad ' + (i + 1) + ': el epígrafe IAE lleva tres o cuatro cifras, por ejemplo 861.2.';
    return '';
  }
  const fila = (f, i) => `<div class="act-f" data-act data-id="${esc(f.id || '')}"><span class="act-n">${i ? 'Otra' : 'Principal'}</span>
    <input class="inp" data-a="desc" maxlength="40" value="${esc(f.desc)}" placeholder="Ej. Alquiler de locales industriales" aria-label="Actividad"><select class="inp" data-a="codigo" aria-label="Código de actividad">${ops(f.codigo)}</select>
    <input class="inp" data-a="iae" maxlength="6" value="${esc(f.iae)}" placeholder="861.2" aria-label="Epígrafe IAE"><input class="inp" type="date" data-a="fechaInicio" value="${esc(f.fechaInicio)}" aria-label="Fecha de inicio">
    <span class="act-b"><button type="button" class="ib" data-ab="sube" title="Subir">↑</button><button type="button" class="ib del" data-ab="quita" title="Quitar">✕</button></span></div>`;
  const html = t => `<div data-acts><div class="act-f act-h"><span></span><span>A · Actividad</span><span>B · Código de actividad</span><span>C · Epígrafe IAE</span><span>Inicio</span><span></span></div><div data-lista>${filas(t).map(fila).join('')}</div>
    <button type="button" class="btn sm" data-ab="mas">＋ Añadir actividad</button><div class="help">De mayor a menor volumen de operaciones, como en la página 4 del 303. La primera es la principal. Hasta seis.</div></div>`;
  const leer = ov => $$('[data-act]', ov).map(r => ({ id: r.dataset.id, ...Object.fromEntries($$('[data-a]', r).map(e => [e.dataset.a, e.value])) }));
  function activar(ov) {
    const c = $('[data-acts]', ov); if (!c) return;
    c.addEventListener('click', e => {
      const b = e.target.closest('[data-ab]'); if (!b) return; const fs = leer(c), i = $$('[data-act]', c).indexOf(b.closest('[data-act]'));
      if (b.dataset.ab === 'mas') { if (fs.length >= MAX) { toast('La AEAT admite seis actividades como máximo.', 'warn'); return; } fs.push({}); }
      if (b.dataset.ab === 'quita') { fs.splice(i, 1); if (!fs.length) fs.push({}); }
      if (b.dataset.ab === 'sube') { if (!i) return; fs.splice(i - 1, 0, fs.splice(i, 1)[0]); }
      $('[data-lista]', c).innerHTML = fs.map((f, n) => fila({ id: '', desc: '', codigo: '', iae: '', fechaInicio: '', ...f }, n)).join('');
      if (b.dataset.ab === 'mas') $$('[data-a="desc"]', c).pop().focus();
    });
  }
  function poner(t, l) { t.iaes = l; if (t.aeat && t.aeat.acts) { t.aeat = { ...t.aeat }; delete t.aeat.acts; } }
  const texto = t => PRES.actividades(t).map((a, n) => [a.desc, a.codigo, a.epigrafe && 'epígrafe ' + punto(a.epigrafe), ((t.iaes || [])[n] || {}).fechaInicio && 'desde ' + fdate(t.iaes[n].fechaInicio)].filter(Boolean).join(' · ')).filter(Boolean);
  return { COD, num, ops, valido, filas, lista, error, html, leer, activar, poner, texto };
})();
(function () { const s = document.createElement('style'); s.textContent = '.act-f{display:grid;grid-template-columns:62px minmax(0,2fr) minmax(0,2fr) 84px 140px 64px;gap:6px;align-items:center;margin-bottom:6px}.act-f .inp{width:100%}.act-h{font-size:11.5px;color:var(--muted)}.act-n{font-size:12px;color:var(--muted)}.act-b{display:flex;gap:2px}@media(max-width:760px){.act-h{display:none}.act-f{grid-template-columns:1fr 1fr;border:1px solid var(--line);border-radius:8px;padding:8px}.act-f [data-a=desc],.act-f [data-a=codigo],.act-n{grid-column:1/-1}}.pa-err li{margin-bottom:4px}.pa-err li[data-fix],.bdg[data-fix]{cursor:context-menu}.pa-err .btn{margin-left:6px;padding:1px 8px}.ctxm.pa-m{max-width:min(460px,92vw)}.ctxm.pa-m button{align-items:flex-start}.ctxm .pa-t{padding:6px 10px 2px;font-size:12px;color:var(--muted)}'; document.head.appendChild(s); })();

/* ═══ TIPO DE TITULAR Y NOMBRE POR PARTES""")

# Ficha: consulta y edición
rep("""<div>Epígrafes IAE</div><div>${(t.iaes || []).map(i => esc(i.epigrafe) + (i.fechaInicio ? ' · desde ' + fdate(i.fechaInicio) : '')).join('<br>') || '—'}</div>""",
    """<div>Actividades (AEAT)</div><div>${ACTIV.texto(t).map(esc).join('<br>') || '—'}</div>""")
rep("async function editarTitular(id) {", "async function editarTitular(id, foco) {")
rep(", iaesTxt: (prev.iaes || []).map(i => i.epigrafe + (i.fechaInicio ? ' | ' + i.fechaInicio : '')).join('\\n') }", " }")
rep("{ k: 'iaesTxt', l: 'Epígrafes IAE (uno por línea: «epígrafe | AAAA-MM-DD de inicio»)', t: 'area', c: 8 },", "{ t: 'html', h: ACTIV.html(prev || {}) },")
rep("onOpen: ov => TIT.mostrar(ov), validar: o => TIT.error(o) ||", "onOpen: ov => { TIT.mostrar(ov); ACTIV.activar(ov); if (foco) setTimeout(() => PRES.enfocar(ov, foco), 90); }, validar: (o, ov) => (o.iaes = ACTIV.lista(ACTIV.leer(ov)), '') || TIT.error(o) || ACTIV.error(o.iaes) ||")
rep("  const iaes = String(r.iaesTxt || '').split('\\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const [e, f] = l.split('|').map(x => x.trim()); return { id: 'iae_' + i, epigrafe: e, fechaInicio: f || '' }; });\n",
    "  const iaes = r.iaes; ACTIV.poner(r, iaes);\n")
rep(" delete r.eco; delete r.arr; delete r.iaesTxt;", " delete r.eco; delete r.arr;")

# Asistente: mismas actividades, en la ficha
rep("""+ campo('ac' + i, 'Clave', a.codigo, { c: 3, m: 3, h: i ? '' : d.p04 ? 'A01 si es arrendamiento.' : 'La del 036, por ejemplo A03.' })""",
    """+ `<div class="fld c4"><label for="pa_ac${i}">Código</label><select class="inp" id="pa_ac${i}">${ACTIV.ops(a.codigo)}</select></div>`""")
rep("a.desc, { c: 6, m: 40 }) +", "a.desc, { c: 5, m: 40 }) +")
rep("    if (d.cod === '390' || d.p04) a.acts = d.acts.map((x, i) => ({ desc: v('ad' + i), codigo: v('ac' + i).toUpperCase(), epigrafe: v('ae' + i).replace(/\\D/g, '') }));",
    """    if (d.cod === '390' || d.p04) { const fs = ACTIV.filas(t); d.acts.forEach((x, i) => { const e = v('ae' + i); fs[i] = { ...fs[i], desc: v('ad' + i), codigo: v('ac' + i), iae: ACTIV.num(e) === ACTIV.num(fs[i].iae) ? fs[i].iae : e }; }); const l = ACTIV.lista(fs), m = ACTIV.error(l); if (m) { toast(m, 'err'); return false; } ACTIV.poner(t, l); }""")
rep("if (!a1.epigrafe) E.push(", "if (!a1.epigrafe && !/^[BC]/.test(a1.codigo)) E.push(")
rep("if (!a.epigrafe) E.push(", "if (!a.epigrafe && !/^[BC]/.test(a.codigo)) E.push(")
rep("!/^(A0[1-5]|B0[1-6]|C)$/.test(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin clave válida, por ejemplo A01 para el arrendamiento de inmuebles (paso 2).')", "!ACTIV.valido(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin código de actividad, por ejemplo A01 para el arrendamiento de inmuebles (paso 2).')")
rep("(i === 0 || x.codigo) && !/^[A-Z]\\d{2}$/.test(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin clave válida: una letra y dos cifras, por ejemplo A03 (paso 2).')", "(i === 0 || x.codigo || x.epigrafe) && !ACTIV.valido(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin código de actividad, por ejemplo A03 (paso 2).')")

# Borradores: actividad, código y epígrafe
rep("(iae ? 'epígrafe IAE ' + esc(iae) : 'indique la clave y el epígrafe IAE')", "(ACTIV.texto(t).map(esc).join(' / ') || 'indíquela en Datos del titular')")
rep("[['A · Actividad principal', iae ? 'Epígrafe IAE ' + iae : '', 'w2'], ['B · Clave', ''], ['C · Epígrafe IAE', iae]]", "PRES.actividades(t).flatMap((a, i) => [[i ? 'A · Otra actividad' : 'A · Actividad principal', a.desc, 'w2'], ['B · Clave', a.codigo], ['C · Epígrafe IAE', a.epigrafe]])")

# ── Corregir desde un error ──
rep("  const NOMRECT = { '130': 'Complementaria',", r"""  // Sitios donde se corrige cada aviso. El primero es el principal; sin destino, no hay nada que cambiar en la aplicación.
  function destinos(x, d) {
    const R = [], C = { '130': 'c18', '303': 'c70' };
    const ficha = (f, l) => R.push({ ic: '✎', t: l || 'Corregir en la ficha del titular', ficha: f }), paso = (f, l) => R.push({ ic: '②', t: l || 'Corregir en el paso 2 del asistente', paso: f }), vista = (v, l, ui) => R.push({ ic: '→', t: l, vista: v, ui });
    const ventas = () => vista('facturas', 'Ver las facturas de ' + d.y, { anioFx: d.y }), gastos = () => vista('gastos', 'Ver los gastos de ' + d.y, { anioGa: d.y }), modelos = () => vista('modelos', 'Ir a Modelos y presentaciones');
    const act = /^Actividad (\d)/.exec(x);
    if (/^Falta el NIF|^El NIF /.test(x)) ficha('nif');
    else if (/apellidos|^El nombre pasa/i.test(x)) { ficha('apellido1'); paso('ape'); }
    else if (/IBAN/.test(x)) { paso('iban'); ficha('iban'); }
    else if (/130 solo lo presentan/.test(x)) ficha('tipoTitular');
    else if (/no tiene actividad económica|marcada una actividad económica/.test(x)) ficha('eco');
    else if (/descripción de la actividad/.test(x)) { ficha('act:0:desc'); paso('ad0'); }
    else if (/epígrafe IAE de la actividad/.test(x)) { ficha('act:0:iae'); paso('ae0'); }
    else if (act) { ficha('act:' + (act[1] - 1) + ':codigo'); paso('ac' + (act[1] - 1)); }
    else if (/Modelo 390 no está activo|no tiene activo el Modelo 390/.test(x)) vista('titular', 'Ver los modelos activos del titular');
    else if (/justificante de la declaración anterior/.test(x)) paso('just');
    else if (/^Rectificativa con las casillas|^Complementaria con la casilla/.test(x)) paso(C[d.cod]);
    else if (/ya consta como presentado/.test(x)) { paso('rect', 'Marcar como ' + NOMRECT[d.cod].toLowerCase() + ' en el paso 2'); modelos(); }
    else if (/^La devolución solo|^Pides la devolución|queda «a compensar»/.test(x)) paso(d.p === 4 ? 'devol' : 'tipo');
    else if (/tipo de declaración|«a deducir»|corresponde «|^El tipo . solo/.test(x)) paso('tipo');
    else if (/^Casilla 13 /.test(x)) R.push({ ic: '⚙', t: 'Abrir los ajustes del 130', aj: '130' });
    else if (/casilla 110|casilla 78/.test(x)) { if (/sin marcar/.test(x)) modelos(); R.push({ ic: '⚙', t: 'Abrir los ajustes del 303', aj: '303' }); }
    else if (/sin marcar como presentado/.test(x)) modelos();
    else if (/^Gasto con un tipo/.test(x)) gastos();
    else if (/^No cuadra/.test(x)) vista('liquidaciones', 'Ver las liquidaciones trimestrales');
    else if (/debe ir a cero/.test(x)) { ventas(); gastos(); }
    else if (/^Casilla (\d+) negativa/.test(x)) { const k = RegExp.$1, g = d.cod === '130' ? k === '02' : +k >= 28 && +k <= 31, v = d.cod === '130' ? k === '01' : +k <= 9; if (!g) ventas(); if (!v) gastos(); }
    else if (/ventas con un tipo|sin casilla en el 390|volumen anual|base al 0 %|con y sin derecho|redondeo factura/.test(x)) ventas();
    return R;
  }
  function enfocar(ov, f) {
    const m = /^act:(\d):(\w+)$/.exec(f), r = m && $$('[data-act]', ov)[m[1]];
    const e = m ? r && $(`[data-a="${m[2]}"]`, r) : $(`[data-k="${f}"]`, ov) || $('#pa_' + f, ov); if (!e) return;
    e.scrollIntoView({ block: 'center' }); e.focus(); e.style.outline = '2px solid var(--gold)'; setTimeout(() => { e.style.outline = ''; }, 2500);
  }
  // w: { paso(f), ficha(f), aj(m), cerrar() } según se corrija desde el asistente o desde la lista
  async function corregir(z, d, w) {
    if (z.ficha) { await editarTitular(d.t.id, z.ficha); return w.vuelve(); }
    if (z.paso) return w.paso(z.paso);
    if (z.aj) { await (z.aj === '130' ? ajustes130() : ajustes303(d.y)); return w.vuelve(); }
    w.cerrar(); Object.assign(S.ui, z.ui || {}); ir(z.vista);
  }
  function menuErr(ev, grupos, d, w) {
    UI.cerrarMenu(); const m = document.createElement('div'); m.id = 'ctxMenu'; m.className = 'ctxm pa-m';
    grupos.forEach(x => {
      const c = document.createElement('div'); c.className = 'pa-t'; c.textContent = x; m.appendChild(c);
      const zs = destinos(x, d); if (!zs.length) { c.textContent += ' No se corrige con un dato de la aplicación.'; }
      zs.forEach(z => { const b = document.createElement('button'); b.innerHTML = `<span class="ic">${z.ic}</span><span>${esc(z.t)}</span>`; b.onclick = () => { UI.cerrarMenu(); corregir(z, d, w); }; m.appendChild(b); });
    });
    document.body.appendChild(m); m.style.maxHeight = '80vh'; m.style.overflowY = 'auto'; const r = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(ev.clientX, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(ev.clientY, innerHeight - r.height - 8)) + 'px';
  }
  // Lista de modelos: botón derecho en la fila o clic en la etiqueta de errores
  function menuFila(ev, el) {
    const [c, y, p] = el.dataset.fix.split('|'), d = datos(c, +y, +p, T()), v = validar(d); if (!v.E.length) return false;
    menuErr(ev, v.E, d, { vuelve: () => { if (VISTA === 'aeat') pintar(); }, paso: f => { abrir(c, +y, +p, 2); setTimeout(() => { const o = $$('.ov').pop(); if (o) enfocar(o, f); }, 90); }, cerrar: () => { } }); return true;
  }
  const NOMRECT = { '130': 'Complementaria',""")
rep("""l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';""", """l.map(x => cls !== 'i' && destinos(x, d).length ? `<li data-fix="${esc(x)}">${esc(x)}<button class="btn sm" data-fixb>Corregir</button></li>` : `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';""")
rep("""const lista = (l, cls, tit) => l.length ? `<div class="aviso ${cls}">""", """const lista = (l, cls, tit) => l.length ? `<div class="aviso pa-err ${cls}">""")
rep("""lista(v.E, 'e', 'Errores: impiden generar el fichero')""", """(v.E.length ? '<p class="hint">Pulsa «Corregir», o el botón derecho sobre el aviso, para ir al sitio donde se cambia.</p>' : '') + lista(v.E, 'e', 'Errores: impiden generar el fichero')""")
rep("        pinta(ov, A);\n        ov.addEventListener('change',", """        pinta(ov, A);
        const w = { vuelve: () => { if (ov.isConnected) pinta(ov, A); }, paso: f => { A.paso = 2; pinta(ov, A); setTimeout(() => enfocar(ov, f), 30); }, cerrar: () => cerrar() };
        ov.addEventListener('contextmenu', e => { const l = e.target.closest('[data-fix]'); if (!l) return; e.preventDefault(); e.stopPropagation(); menuErr(e, [l.dataset.fix], A.d, w); });
        ov.addEventListener('click', e => { const b = e.target.closest('[data-fixb]'); if (b) corregir(destinos(b.closest('[data-fix]').dataset.fix, A.d)[0], A.d, w); });
        ov.addEventListener('change',""")
rep("actividades, DISENOS, e2 };\n})();", """actividades, DISENOS, e2, destinos, enfocar, menuFila };
})();
document.addEventListener('contextmenu', e => { const tr = e.target.closest('#main tr'), b = tr && $('[data-fix]', tr); if (b && PRES.menuFila(e, b)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest('#main .bdg[data-fix]'); if (b && PRES.menuFila(e, b)) e.stopPropagation(); }, true);""")
rep("""v: r => `<span class="bdg ${r.st[0]}">${r.st[1]}</span>${r.c.abierto""", """v: r => `<span class="bdg ${r.st[0]}"${r.st[0] === 'bad' ? ` data-fix="${r.c.codigo}|${r.c.anio}|${r.c.periodo || 0}" title="Botón derecho: ver y corregir"` : ''}>${r.st[1]}</span>${r.c.abierto""")
rep("""    <p class="hint">«Preparar» revisa las casillas,""", """    <p class="hint">Si un modelo tiene errores, pulsa el <b>botón derecho</b> sobre él para ver cada uno e ir a corregirlo.</p>
    <p class="hint">«Preparar» revisa las casillas,""")

rep('  <div class="card"><h3>Novedades de la V15 ·', """  <div class="card"><h3>Novedades de la V16 · Actividades y corrección de errores</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>En la ficha del titular, las <b>actividades</b> se dan de alta como las pide la AEAT: descripción, código de actividad y epígrafe IAE, con la principal primero y hasta seis. El asistente usa esos mismos datos.</li>
  <li>En <b>Presentación en la AEAT</b>, el botón derecho sobre un modelo con errores enseña cada uno y lleva al sitio donde se corrige. En el paso 3 del asistente hay además un botón «Corregir».</li></ul></div>
  <div class="card"><h3>Novedades de la V15 ·""")

if crlf:
    h = h.replace('\n', '\r\n')
open(dst, 'w', encoding='utf-8', newline='').write(h)
print('OK', len(h))
