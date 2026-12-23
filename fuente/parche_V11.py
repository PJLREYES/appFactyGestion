# -*- coding: utf-8 -*-
"""appFactyGestión V10 -> V11 · Botón «Cerrar» (arriba a la derecha)
Antes de cerrar: guarda los cambios, sincroniza con la carpeta y crea una copia de seguridad ZIP
completa en backups\\ (o la descarga si no hay carpeta), con barra de progreso. Después cierra la
ventana; si el navegador no deja cerrarla, deja la aplicación bloqueada con un aviso.
Uso: python parche_V11.py entrada.html salida.html
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


rep('<meta name="pjlr-version" content="V10">', '<meta name="pjlr-version" content="V11">')
rep('<title>appFactyGestión · PJLR V10</title>', '<title>appFactyGestión · PJLR V11</title>')
rep("version: 'V10', fecha: '14/12/2026'", "version: 'V11', fecha: '14/12/2026'")

# ── CSS: botón y barra de progreso ──
rep('.topright .chip .dot{flex:none}',
    '.topright .chip .dot{flex:none}\n'
    '.topright{gap:8px}\n'
    '.topright .btncerrar{pointer-events:auto;min-height:44px;display:inline-flex;align-items:center;gap:7px;padding:8px 15px;font-size:13px!important;border-radius:9px;border:1px solid rgba(229,87,91,.45);background:#1d1913;color:#f0b4b4;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap}\n'
    '.topright .btncerrar:hover{background:var(--danger);border-color:var(--danger);color:#fff}\n'
    ':root.light .topright .btncerrar{background:var(--panel);color:var(--danger);box-shadow:0 3px 10px rgba(0,0,0,.08)}\n'
    ':root.light .topright .btncerrar:hover{background:var(--danger);color:#fff}\n'
    '.pbar{height:12px;border-radius:999px;background:var(--panel3);border:1px solid var(--line);overflow:hidden;margin:14px 0 8px}\n'
    '.pbar>i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,var(--gold2),var(--gold));transition:width .25s ease}\n'
    '.pbar.ok>i{background:var(--ok)}.pbar.err>i{background:var(--danger)}\n'
    '.pinfo{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--text2)}\n'
    '.pinfo b{font-variant-numeric:tabular-nums;color:var(--gold2)}\n'
    '.ppasos{list-style:none;margin:12px 0 0;padding:0;font-size:12.5px;line-height:1.9}\n'
    '.ppasos li{color:var(--muted)}.ppasos li.on{color:var(--text);font-weight:600}.ppasos li.ok{color:var(--ok)}.ppasos li.av{color:var(--warn)}\n'
    '@media print{.btncerrar{display:none!important}}')

# ── Botón junto al indicador de la carpeta ──
rep("""<div class="topright"><div class="chip" id="chipDisk" """,
    """<div class="topright"><button type="button" class="btncerrar" id="btnCerrar" title="Guarda los cambios, crea una copia de seguridad completa en backups y cierra la aplicación">⏻ Cerrar</button><div class="chip" id="chipDisk" """)

# ── BACKUP.crear con avance (0-100) ──
rep("""  async crear(conPrograma = true) {
    await Store.flush();
    const zip = new JSZip(), meta = [];
    for (const id of await IDB.keys('adj')) { const a = await ADJ.get(id); if (!a) continue; zip.file(""",
    """  async crear(conPrograma = true, avance) {
    const av = typeof avance === 'function' ? avance : () => { };
    await Store.flush();
    const zip = new JSZip(), meta = [], ids = await IDB.keys('adj');
    av(0, 'Reuniendo los adjuntos (0 de ' + ids.length + ')…');
    for (const [i, id] of ids.entries()) { if (i % 3 === 0) av(Math.round(i / Math.max(1, ids.length) * 30), 'Reuniendo los adjuntos (' + i + ' de ' + ids.length + ')…'); const a = await ADJ.get(id); if (!a) continue; zip.file(""")
rep("""    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  },""",
    """    av(32, 'Comprimiendo la copia…');
    let ult = -1;
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } }, m => { const p = 32 + Math.round(m.percent * 0.68); if (p !== ult) { ult = p; av(p, 'Comprimiendo la copia… ' + Math.round(m.percent) + ' %'); } });
  },""")

# ── Proceso de cierre ──
rep("""// V10 · Cuadro para decidir qué datos se quedan""",
    r"""/* V11 · Botón «Cerrar»: guarda, sincroniza, crea la copia ZIP (con barra de progreso) y cierra. */
let CERRANDO = false;
async function cerrarAplicacion() {
  if (CERRANDO) return; CERRANDO = true;
  UI.cerrarMenu && UI.cerrarMenu();
  const ov = document.createElement('div'); ov.className = 'ov'; ov.style.alignItems = 'center'; ov.style.zIndex = '120';
  ov.innerHTML = `<div class="modal sm" role="dialog" aria-modal="true" aria-labelledby="cieT"><div class="mh"><h2 id="cieT">Cerrando ${esc(APP.nombre)}</h2></div><div class="mb">
    <div class="small muted">No cierres la ventana: se está creando la copia de seguridad.</div>
    <div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
    <div class="pinfo"><span id="cieTx">Preparando…</span><b id="ciePc">0 %</b></div>
    <ol class="ppasos"><li data-p="1">1. Guardar los cambios</li><li data-p="2">2. Sincronizar con la carpeta</li><li data-p="3">3. Crear la copia de seguridad</li><li data-p="4">4. Guardar la copia en «backups»</li></ol>
    <div id="cieE" class="aviso e hidden" style="margin:12px 0 0"></div></div><div class="mf hidden" id="cieF"></div></div>`;
  document.body.appendChild(ov);
  const bar = $('.pbar', ov), barI = $('.pbar>i', ov), tx = $('#cieTx', ov), pc = $('#ciePc', ov);
  const pinta = (p, t) => { p = Math.max(0, Math.min(100, Math.round(p))); barI.style.width = p + '%'; bar.setAttribute('aria-valuenow', p); pc.textContent = p + ' %'; if (t) tx.textContent = t; };
  const paso = (n, cls) => $$('.ppasos li', ov).forEach(li => { const k = +li.dataset.p; li.className = k < n ? 'ok' : k === n ? (cls || 'on') : ''; if (k < n && !li.textContent.startsWith('✓')) li.textContent = '✓ ' + li.textContent; });
  const espera = ms => new Promise(r => setTimeout(r, ms));
  let aviso = '';
  try {
    paso(1); pinta(2, 'Guardando los cambios…'); await Store.flush(); await espera(150);
    paso(2); pinta(5, 'Sincronizando con la carpeta…');
    if (DISK.estado === 'ok') { const ok = await DISK.sincronizar('cerrar'); if (!ok) aviso = 'No se ha podido sincronizar con la carpeta (puede haber cambios del otro equipo pendientes de decidir). La copia ZIP sí contiene todos los datos de este equipo.'; }
    else if (DISK.estado === 'conflicto') aviso = 'Hay un conflicto pendiente con la carpeta: no se ha sincronizado. La copia ZIP contiene los datos de este equipo.';
    else aviso = 'La carpeta no está conectada: la copia se descargará en lugar de guardarse en «backups».';
    if (aviso) $$('.ppasos li', ov)[1].classList.add('av');
    paso(3); pinta(8, 'Creando la copia de seguridad…');
    const blob = await BACKUP.crear(true, (p, t) => pinta(8 + p * 0.84, t)), nombre = BACKUP.nombre();
    paso(4); pinta(93, 'Guardando ' + nombre + '…');
    const enCarpeta = await DISK.guardarBackup(blob, nombre); if (!enCarpeta) descargar(blob, nombre);
    S.ui.ultimoBackup = ahora(); await Store.save(true);
    paso(5); pinta(100, '✓ Copia guardada' + (enCarpeta ? ' en backups: ' : ' (descargada): ') + nombre + ' · ' + (blob.size / 1048576).toFixed(1).replace('.', ',') + ' MB');
    bar.classList.add('ok');
    if (aviso) { const e = $('#cieE', ov); e.className = 'aviso w'; e.style.margin = '12px 0 0'; e.textContent = '⚠ ' + aviso; await espera(2500); } else await espera(900);
    terminarCierre(nombre, enCarpeta);
  } catch (err) {
    console.error(err); bar.classList.add('err');
    const e = $('#cieE', ov); e.classList.remove('hidden'); e.textContent = 'No se ha podido crear la copia de seguridad: ' + (err && err.message || err);
    const f = $('#cieF', ov); f.classList.remove('hidden');
    f.innerHTML = '<button class="btn" data-c>Volver a la aplicación</button><button class="btn red" data-s>Cerrar sin copia</button>';
    $('[data-c]', f).onclick = () => { ov.remove(); CERRANDO = false; };
    $('[data-s]', f).onclick = () => terminarCierre('', false);
  }
}
function terminarCierre(nombre, enCarpeta) {
  try { AUTH.salir(); } catch (e) { }
  window.__appFactyCerrada = true;
  try { window.close(); } catch (e) { }
  // Si el navegador no permite cerrar la pestaña (no la abrió la propia aplicación), se deja bloqueada.
  setTimeout(() => {
    $$('.ov').forEach(o => o.remove());
    gate(`${logoHtml}<div class="lgmsg"><b>Aplicación cerrada</b></div>
      ${nombre ? `<div class="aviso o" style="text-align:center">✓ Copia de seguridad ${enCarpeta ? 'guardada en <span class="mono">backups</span>' : 'descargada'}:<br><span class="mono small">${esc(nombre)}</span></div>` : '<div class="aviso w" style="text-align:center">Se ha cerrado sin copia de seguridad.</div>'}
      <p class="small muted" style="text-align:center">Ya puedes cerrar esta ventana o pestaña.</p>
      <button class="btn lgbtn lgsec" onclick="location.reload()">Volver a entrar</button>`);
  }, 400);
}
// V10 · Cuadro para decidir qué datos se quedan""")

# ── Enlazar el botón ──
rep("""  $('#chipUser').onclick = bloquear;""",
    """  $('#chipUser').onclick = bloquear;
  $('#btnCerrar').onclick = cerrarAplicacion;""")
# En la ventana de escritorio, si ya se ha cerrado con el botón, no repetir el volcado al cerrar
rep("""window.__appFactyAlCerrar = async () => { try { await Store.flush(); await DISK.volcar('cerrar'); } catch (e) { } return true; };""",
    """window.__appFactyAlCerrar = async () => { if (window.__appFactyCerrada) return true; try { await Store.flush(); await DISK.volcar('cerrar'); } catch (e) { } return true; };""")

# ── Acerca de ──
rep("""  <div class="card"><h3>Novedades de la V10 · Sincronización segura entre equipos</h3>""",
    """  <div class="card"><h3>Novedades de la V11 · Botón Cerrar</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Botón <b>⏻ Cerrar</b> arriba a la derecha: guarda los cambios, sincroniza con la carpeta, crea una <b>copia de seguridad completa</b> (datos, adjuntos y programa) en <span class="mono">backups</span> con una <b>barra de progreso</b> y cierra la aplicación.</li>
  <li>Sin carpeta conectada, la copia se descarga. Si el navegador no permite cerrar la pestaña, la aplicación queda bloqueada con el aviso de que ya se puede cerrar.</li></ul></div>
  <div class="card"><h3>Novedades de la V10 · Sincronización segura entre equipos</h3>""")

open(dst, 'w', encoding='utf-8').write(h)
print('OK', len(h))
