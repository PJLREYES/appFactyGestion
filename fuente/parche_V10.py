# -*- coding: utf-8 -*-
"""appFactyGestión V9 -> V10 · Sincronización segura entre equipos (oficina / casa vía Dropbox)

Problema de la V9 y anteriores: los datos de trabajo están en el navegador de cada equipo y la
carpeta se SOBRESCRIBÍA con ellos. Al entrar, la comparación «¿la carpeta es más reciente?» usaba
S.modificado, que se actualiza al iniciar sesión (último acceso), así que el equipo local siempre
parecía más reciente: nunca cargaba lo hecho en el otro equipo y pisaba la carpeta con datos viejos.
Además «reconectar» volcaba sin comprobar nada.

V10:
- Cada equipo recuerda (IndexedDB 'sinc') la marca de la carpeta (config.json → modificado) y la
  huella del contenido (SHA-256, sin ui / último acceso) de la última sincronización.
- Antes de escribir SIEMPRE se lee la carpeta:
    · si nadie más la ha cambiado → se guardan los cambios de este equipo;
    · si otro equipo la ha cambiado y aquí no hay cambios → se cargan sus datos automáticamente;
    · si han cambiado los dos → «Conflicto»: se muestra qué tiene cada lado y se elige; del lado
      descartado se guarda antes una copia en backups\\.
- Comprobación al entrar, al reconectar, al volver a la ventana y cada 45 s.
- Aviso de «copias en conflicto» de Dropbox en datos\\.
Uso: python parche_V10.py entrada.html salida.html
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


# ── Versión ──
rep('<meta name="pjlr-version" content="V9">', '<meta name="pjlr-version" content="V10">')
rep('<title>appFactyGestión · PJLR V9</title>', '<title>appFactyGestión · PJLR V10</title>')
rep("version: 'V9', fecha: '14/12/2026'", "version: 'V10', fecha: '14/12/2026'")

# ── CSS del cuadro de conflicto ──
rep('.lgsep::before,.lgsep::after{', '''.sincdif{width:100%;border-collapse:collapse;font-size:12.5px;margin:8px 0}
.sincdif th,.sincdif td{border-bottom:1px solid var(--line);padding:5px 6px;text-align:left;vertical-align:top}
.sincdif th{font-size:11px;color:var(--muted);font-weight:600}
.sincdif td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.sincdif tr.d td{background:var(--warn-dim)}
.sincdif .ej{font-size:11px;color:var(--muted)}
.lgsep::before,.lgsep::after{''')

# ── DISK: programar / volcar pasan por la sincronización segura ──
rep("""  function programar() { if (estado !== 'ok') return; clearTimeout(t); t = setTimeout(volcar, 1500); }
  async function volcar() {
    if (!dir || !(await permiso(false))) { if (dir) { estado = 'permiso'; chip(); } return false; }
    try {""",
    r"""  function programar() { if (estado !== 'ok') return; clearTimeout(t); t = setTimeout(() => sincronizar('guardar'), 1500); }

  /* ── V10 · Sincronización segura entre equipos ───────────────────────────────────────── */
  let base = null, enCurso = null, pausa = false, conflictosVistos = false;
  const IGN = new Set(['ui', 'modificado', 'exportedAt', 'ultimoAcceso', 'carpeta', 'archivo', '_adjuntos', 'creado']);
  function canon(o) {
    if (Array.isArray(o)) return '[' + o.map(canon).join(',') + ']';
    if (o && typeof o === 'object') return '{' + Object.keys(o).filter(k => !IGN.has(k) && o[k] !== undefined && typeof o[k] !== 'function').sort().map(k => JSON.stringify(k) + ':' + canon(o[k])).join(',') + '}';
    return JSON.stringify(o === undefined ? null : o);
  }
  async function huella(st) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canon(st))); return hex(new Uint8Array(b)); }
  const normal = d => { const c = Store.normalizar(JSON.parse(JSON.stringify(d))); return c; };
  async function leerBase() { if (!base) { try { base = (await IDB.get('kv', 'sinc')) || null; } catch (e) { base = null; } } return base; }
  async function fijarBase(mod, hu) { base = { mod: mod || '', huella: hu, at: ahora() }; try { await IDB.put('kv', 'sinc', base); } catch (e) { } }
  async function olvidarBase() { base = null; try { await IDB.del('kv', 'sinc'); } catch (e) { } }
  // motivo: inicio | guardar | periodico | foco | forzar | resolver | cerrar | oculta
  function sincronizar(motivo) {
    if (enCurso) return enCurso;
    enCurso = (async () => { try { return await _sinc(motivo || 'guardar'); } catch (e) { console.error(e); estado = 'err'; chip(); return false; } finally { enCurso = null; } })();
    return enCurso;
  }
  async function _sinc(motivo) {
    if (!dir || !(await permiso(false))) { if (dir) { estado = 'permiso'; chip(); } return false; }
    const interactivo = !['cerrar', 'oculta'].includes(motivo);
    if (pausa && motivo !== 'resolver') return false;
    await Store.flush(); await leerBase();
    avisarConflictosDropbox();
    const fc = await leer(['datos'], 'config.json');
    if (!fc) return await escribirTodo();                       // carpeta sin datos todavía
    let cfg; try { cfg = JSON.parse(await fc.text()); } catch (e) { return false; }   // a medio sincronizar por Dropbox: se reintenta luego
    if (cfg._app && cfg._app !== APP.id) { estado = 'err'; chip(); toast('La carpeta conectada no es de appFactyGestión: no se escribe en ella.', 'err', 8000); return false; }
    const fMod = cfg.modificado || '', hLocal = await huella(S);
    if (base && fMod === base.mod) {                           // nadie más ha escrito en la carpeta
      if (hLocal === base.huella && motivo !== 'forzar') { if (estado !== 'ok') { estado = 'ok'; chip(); } return true; }
      return await escribirTodo(hLocal);
    }
    // La carpeta ha cambiado desde la última sincronización (otro equipo) o es la primera vez en este equipo
    const d = await leerEstado(); if (!d) return false;
    const nd = normal(d), hCarp = await huella(nd);
    if (hCarp === hLocal) { await fijarBase(fMod, hLocal); pausa = false; estado = 'ok'; chip(); return true; }
    if (base && hLocal === base.huella) { await cargarCarpeta(d, fMod, false); toast('Se han cargado los cambios hechos en otro equipo.', 'ok', 6000); return true; }
    // Cambios en los dos lados (o primera vez y distintos): decide el usuario
    if (!interactivo) return false;
    return await resolverConflicto(d, nd, fMod, !base);
  }
  async function cargarCarpeta(d, fMod, copiaLocal) {
    if (copiaLocal) { try { const b = await BACKUP.crear(false); await escribir(['backups'], 'appFactyGestion_ANTES_de_cargar_carpeta_' + marca() + '.zip', b); } catch (e) { console.warn(e); } }
    await traerAdjuntos(d._adjuntos);
    const yo = AUTH.actual ? AUTH.actual.id : '';
    await Store.reemplazar(d);
    await fijarBase(fMod, await huella(S));
    pausa = false; estado = 'ok'; chip();
    AUTH.reanudar();
    if (yo && !AUTH.actual && AUTH.hay()) { bloquear(); return; }
    if (!$('#gate')) { try { aplicarApariencia(); pintar(); } catch (e) { } }
  }
  const marca = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '_' + z(d.getHours()) + z(d.getMinutes()); };
  async function resolverConflicto(d, nd, fMod, primera) {
    const dif = MIGR.diferencias(S, nd);
    const r = await dialogoConflicto(dif, fMod, primera);
    if (r === 'carpeta') { await cargarCarpeta(d, fMod, true); toast('Datos de la carpeta cargados. Los de este equipo quedan en backups\\ por si acaso.', 'ok', 8000); return true; }
    if (r === 'local') {
      try { await escribir(['backups'], 'appFactyGestion_ANTES_de_conservar_equipo_' + marca() + '.json', JSON.stringify(d)); } catch (e) { console.warn(e); }
      pausa = false; const ok = await escribirTodo(); if (ok) toast('Se han guardado en la carpeta los datos de este equipo. Los que había quedan en backups\\.', 'ok', 8000); return ok;
    }
    pausa = true; estado = 'conflicto'; chip(); return false;
  }
  async function avisarConflictosDropbox() {
    if (conflictosVistos) return; conflictosVistos = true;
    try {
      const enc = [], mira = async (ruta) => { const dd = await sub(ruta, false); for await (const [n, hh] of dd.entries()) { if (hh.kind === 'file' && /conflict|en conflicto/i.test(n)) enc.push(ruta.concat(n).join('\\')); else if (hh.kind === 'directory' && ruta.length < 2 && n !== 'adjuntos') await mira(ruta.concat(n)); } };
      await mira(['datos']);
      if (enc.length) toast('Dropbox ha creado ' + enc.length + ' «copia(s) en conflicto» en la carpeta datos (dos equipos guardaron a la vez). La aplicación ya no las usa; puedes borrarlas cuando quieras.', 'warn', 12000);
    } catch (e) { }
  }
  async function escribirTodo(hYa) {
    if (!dir || !(await permiso(false))) { if (dir) { estado = 'permiso'; chip(); } return false; }
    try {""")
# tras escribir: base nueva
rep("""      await escribir(['datos'], 'config.json', JSON.stringify(config));
      if (nuevas) { S.modificado = S.modificado || ahora(); await IDB.put('kv', 'state', S); }""",
    """      await escribir(['datos'], 'config.json', JSON.stringify(config));
      if (nuevas) { S.modificado = S.modificado || ahora(); await IDB.put('kv', 'state', S); }
      await fijarBase(config.modificado, hYa || await huella(S));""")
# Estado del indicador: conflicto
rep("""err: ['bad', '📁 Error al escribir en la carpeta'] }[estado] || ['', ''];
    const r = ruta(),""",
    """err: ['bad', '📁 Error al escribir en la carpeta'], conflicto: ['warn', '⚠ Conflicto con la carpeta · pulsa para resolver'] }[estado] || ['', ''];
    const r = ruta(),""")
# reconectar / conectar
rep("""  async function reconectar() { if (await permiso(true)) { estado = 'ok'; chip(); await volcar(); return true; } return false; }""",
    """  async function reconectar() { if (await permiso(true)) { estado = 'ok'; chip(); await sincronizar('inicio'); return true; } return false; }""")
rep("""    await IDB.put('kv', 'dirHandle', ESCRITORIO ? { _ruta: dir._ruta } : dir); estado = 'ok'; chip(); toast('Carpeta «' + dir.name + '» conectada.');""",
    """    await IDB.put('kv', 'dirHandle', ESCRITORIO ? { _ruta: dir._ruta } : dir); await olvidarBase(); pausa = false; estado = 'ok'; chip(); toast('Carpeta «' + dir.name + '» conectada.');""")
# API
rep("return { iniciar, conectar, reconectar, desconectar, programar, volcar, leerEstado,",
    "const volcar = m => sincronizar(m || 'guardar');\n  return { iniciar, conectar, reconectar, desconectar, programar, volcar, sincronizar, fijarBase, olvidarBase, get base() { return base; }, get pausa() { return pausa; }, leerEstado,")

# ── MIGR: diferencias entre dos estados (para el cuadro de conflicto) ──
rep("""  const api = { dividir, unir, carpetaTitular,""",
    """  // Qué tiene cada lado: por colección, registros solo en A, solo en B y modificados (por id)
  function diferencias(A, B) {
    const et = x => String(x.numero || x.concepto || x.titulo || x.nombre || x.alias || x.descripcion || x.organismo || x.id || '').slice(0, 40);
    const sinRuido = x => JSON.stringify(x, (k, v) => ['ultimoAcceso', 'carpeta', 'archivo', 'modificado'].includes(k) ? undefined : v);
    const out = [];
    ['titulares', ...COLECCIONES].forEach(k => {
      const a = new Map((A[k] || []).filter(x => x && x.id).map(x => [x.id, x])), b = new Map((B[k] || []).filter(x => x && x.id).map(x => [x.id, x]));
      const soloA = [...a.keys()].filter(i => !b.has(i)).map(i => et(a.get(i))), soloB = [...b.keys()].filter(i => !a.has(i)).map(i => et(b.get(i)));
      const cambiados = [...a.keys()].filter(i => b.has(i) && sinRuido(a.get(i)) !== sinRuido(b.get(i))).map(i => et(a.get(i)));
      if (a.size || b.size) out.push({ k, nA: a.size, nB: b.size, soloA, soloB, cambiados });
    });
    return out;
  }
  const api = { dividir, unir, diferencias, carpetaTitular,""")

# ── Cuadro de conflicto (global) ──
rep("""// Ruta de la carpeta (solo en el navegador""",
    r"""// V10 · Cuadro para decidir qué datos se quedan cuando este equipo y la carpeta tienen cambios distintos
const NOMBRES_COL = { titulares: 'Titulares', facturas: 'Facturas', gastos: 'Gastos', clientes: 'Clientes', proveedores: 'Proveedores', documentos: 'Documentos', vencimientos: 'Vencimientos', agenda: 'Agenda', locales: 'Inmuebles', contratos: 'Contratos', bienes: 'Bienes amortizables', subvenciones: 'Subvenciones' };
function dialogoConflicto(dif, fMod, primera) {
  const filas = dif.filter(x => x.soloA.length || x.soloB.length || x.cambiados.length || x.nA !== x.nB);
  const ej = l => l.length ? '<div class="ej">' + l.slice(0, 4).map(esc).join(' · ') + (l.length > 4 ? ' · …' : '') + '</div>' : '';
  const tabla = filas.length ? `<table class="sincdif"><tr><th>Datos</th><th class="n">Este equipo</th><th class="n">Carpeta</th><th>Diferencias</th></tr>${filas.map(x => `<tr class="d"><td><b>${esc(NOMBRES_COL[x.k] || x.k)}</b></td><td class="n">${x.nA}</td><td class="n">${x.nB}</td><td>${x.soloB.length ? 'Solo en la carpeta: ' + x.soloB.length + ej(x.soloB) : ''}${x.soloA.length ? 'Solo en este equipo: ' + x.soloA.length + ej(x.soloA) : ''}${x.cambiados.length ? 'Modificados: ' + x.cambiados.length + ej(x.cambiados) : ''}</td></tr>`).join('')}</table>` : '<p class="small muted">Las diferencias son solo de ajustes (usuarios, apariencia o datos de los titulares).</p>';
  const soloCarp = dif.some(x => x.soloB.length), soloEq = dif.some(x => x.soloA.length);
  const rec = soloCarp && !soloEq ? '<div class="aviso o">✔ Recomendado: <b>usar los datos de la carpeta</b>. Este equipo no tiene ningún registro que no esté en ella.</div>'
    : soloEq && !soloCarp ? '<div class="aviso o">✔ Recomendado: <b>conservar los de este equipo</b>. La carpeta no tiene ningún registro que no esté aquí.</div>'
    : '<div class="aviso w">Cada lado tiene registros que no están en el otro. Elige el más completo y vuelve a introducir a mano lo que falte; del lado descartado se guarda una copia en <span class="mono">backups</span>.</div>';
  return UI.modal({ titulo: primera ? 'Este equipo y la carpeta tienen datos distintos' : 'Conflicto: los dos equipos han hecho cambios', ancho: 'md',
    cuerpo: `<p class="small" style="margin-top:0">${primera ? 'Es la primera vez que este equipo sincroniza con la comprobación nueva y sus datos no coinciden con los de la carpeta' : 'Desde la última sincronización se han hecho cambios <b>en este equipo</b> y <b>en otro equipo</b> (la carpeta se guardó el ' + esc(fdt(fMod)) + ')'}. Elige qué datos se quedan; los otros se guardan antes en <span class="mono">backups</span>.</p>${tabla}${rec}
      <p class="xs muted" style="margin-bottom:0">Carpeta: ${esc(DISK.ruta || DISK.nombre)} · guardada el ${esc(fdt(fMod))}</p>`,
    botones: [{ t: 'Decidir más tarde', v: 'luego', cls: 'ghost' }, { sp: 1 }, { t: 'Conservar los de este equipo', v: 'local', cls: soloEq && !soloCarp ? 'pri' : '' }, { t: 'Usar los datos de la carpeta', v: 'carpeta', cls: soloEq && !soloCarp ? '' : 'pri' }]
  }).then(v => v || 'luego');
}
// Ruta de la carpeta (solo en el navegador""")

# ── Al entrar: sincronización segura en lugar de la comparación por fechas ──
rep("""  // ¿La carpeta tiene datos más recientes (otro equipo)?
  if (DISK.estado === 'ok') {
    const d = await DISK.leerEstado();
    if (d && d.modificado && S.modificado && d.modificado > S.modificado && (await UI.confirmar('Datos más recientes en la carpeta', 'La carpeta tiene cambios del ' + fdt(d.modificado) + ' (posiblemente de otro equipo). Los de este equipo son del ' + fdt(S.modificado) + '.\\n\\n¿Cargar los de la carpeta?', 'Cargar los de la carpeta', 'pri'))) { await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); AUTH.reanudar(); pintar(); toast('Datos de la carpeta cargados.'); }
    else DISK.volcar();
    BACKUP.diaria();
  } else if (DISK.estado === 'permiso') toast('Pulsa el indicador de la carpeta (arriba a la derecha) para volver a darle permiso.', 'warn', 7000);""",
    """  // V10: antes de escribir nada se comprueba si otro equipo ha cambiado la carpeta (ver DISK.sincronizar)
  if (DISK.estado === 'ok') { await DISK.sincronizar('inicio'); BACKUP.diaria(); }
  else if (DISK.estado === 'permiso') toast('Pulsa el indicador de la carpeta (arriba a la derecha) para darle permiso: así se cargan los cambios hechos en el otro equipo.', 'warn', 9000);""")

# ── Arranque: indicador, comprobación periódica y al volver a la ventana ──
rep("""else if (DISK.estado === 'ok' && !DISK.ruta && !DISK.rutaReal && AUTH.actual) pedirRutaCarpeta(); else ir('copias'); };""",
    """else if (DISK.estado === 'conflicto') { DISK.sincronizar('resolver'); } else if (DISK.estado === 'ok' && !DISK.ruta && !DISK.rutaReal && AUTH.actual) pedirRutaCarpeta(); else ir('copias'); };
  const comprobarCarpeta = m => { if (DISK.estado === 'ok' && !$('#gate') && !$('.ov') && document.visibilityState === 'visible') DISK.sincronizar(m); };
  setInterval(() => comprobarCarpeta('periodico'), 45000);
  window.addEventListener('focus', () => comprobarCarpeta('foco'));""")
rep("""  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { Store.flush(); DISK.volcar(); } });""",
    """  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { Store.flush(); DISK.volcar('oculta'); } });""")
rep("""window.__appFactyAlCerrar = async () => { try { await Store.flush(); await DISK.volcar(); } catch (e) { } return true; };""",
    """window.__appFactyAlCerrar = async () => { try { await Store.flush(); await DISK.volcar('cerrar'); } catch (e) { } return true; };""")

# ── Copias y carpeta: botón Sincronizar y «Cargar datos de la carpeta» ──
rep("""<button class="btn" onclick="DISK.volcar().then(ok=>toast(ok?\\'Carpeta actualizada.\\':\\'No se pudo escribir.\\',ok?\\'ok\\':\\'err\\'))">⟳ Sincronizar</button>""",
    """<button class="btn" onclick="DISK.sincronizar(\\'forzar\\').then(ok=>{toast(ok?\\'Sincronizado con la carpeta.\\':\\'No se ha sincronizado (revisa el indicador de arriba).\\',ok?\\'ok\\':\\'warn\\');pintar()})">⟳ Sincronizar</button>""")
rep("""<div>Último volcado</div><div>${S.modificado ? fdt(S.modificado) : '—'}</div>""",
    """<div>Última sincronización</div><div>${DISK.base && DISK.base.at ? fdt(DISK.base.at) + ' <span class="xs muted">(carpeta guardada el ' + fdt(DISK.base.mod) + ')</span>' : '—'}</div>""")
rep("""  const n = await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); toast('Datos cargados (' + n + ' adjuntos nuevos).'); setTimeout(() => location.reload(), 800);""",
    """  const n = await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); await DISK.olvidarBase(); toast('Datos cargados (' + n + ' adjuntos nuevos).'); setTimeout(() => location.reload(), 800);""")
rep("""    <p class="hint">Conecta <b>C:\\\\appFactyGestión</b>.""",
    """    <p class="hint"><b>Varios equipos (oficina y casa):</b> los datos de trabajo están en el navegador de cada equipo y se sincronizan con esta carpeta. Al entrar, al volver a la ventana y cada 45 s se comprueba si el otro equipo ha guardado cambios: si aquí no has cambiado nada se cargan solos; si has cambiado en los dos, la aplicación te pregunta qué conservar. Para que funcione, el indicador de arriba debe estar en verde en los dos equipos.</p>
    <p class="hint">Conecta <b>C:\\\\appFactyGestión</b>.""")

# ── Acerca de ──
rep("""  <div class="card"><h3>Novedades de la V9 · Acceso y carpeta</h3>""",
    """  <div class="card"><h3>Novedades de la V10 · Sincronización segura entre equipos</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Antes de guardar en la carpeta se comprueba si otro equipo (por ejemplo, el de casa a través de Dropbox) la ha cambiado. Ya no se sobrescriben los datos de un equipo con los antiguos del otro.</li>
  <li>Si en este equipo no hay cambios, los del otro <b>se cargan solos</b> al entrar, al volver a la ventana y cada 45 segundos.</li>
  <li>Si hay cambios en los dos, aparece un cuadro con lo que tiene cada lado (registros que solo están en uno, modificados…) para elegir; del lado descartado se guarda una copia en <span class="mono">backups</span>.</li>
  <li>Aviso cuando Dropbox crea «copias en conflicto» en la carpeta <span class="mono">datos</span>.</li></ul></div>
  <div class="card"><h3>Novedades de la V9 · Acceso y carpeta</h3>""")

open(dst, 'w', encoding='utf-8').write(h)
print('OK', len(h))
