/* ═══════════════════════════════════════════════════════════════════════════════════════
   ARRANQUE · bienvenida (primera vez), acceso, sesión y sincronización
   ═══════════════════════════════════════════════════════════════════════════════════════ */
function gate(html) { let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; g.className = 'gate'; document.body.appendChild(g); } g.innerHTML = `<div class="gbox">${html}</div>`; $('.app').classList.add('hidden'); return g; }
function quitarGate() { const g = $('#gate'); if (g) g.remove(); $('.app').classList.remove('hidden'); }
const logoHtml = `<h1>app<b>Facty</b>Gestión</h1>`;

function pantallaBienvenida() {
  const g = gate(`${logoHtml}<div class="gs">${APP.version} · Facturación y gestión fiscal para varios titulares</div>
    <p class="small" style="margin-top:0">Este equipo aún no tiene datos. Elige cómo empezar:</p>
    <div style="display:grid;gap:8px"><button class="btn pri" id="bCarp">📁 Conectar la carpeta C:\\appFactyGestión y cargar sus datos</button><button class="btn" id="bImp">💾 Restaurar una copia o importar AppLucia / Facturación</button><button class="btn ghost" id="bNue">✚ Empezar en blanco</button></div>
    <input type="file" id="gFile" accept=".zip,.json" hidden><div class="err" id="gErr"></div><div class="small" id="gLog" style="white-space:pre-line"></div><div class="gp">Los datos se guardan en este equipo y en la carpeta que conectes. Nada sale a Internet.</div>`);
  const err = m => { $('#gErr', g).textContent = m || ''; }, log = m => { $('#gLog', g).textContent += m + '\n'; };
  $('#bCarp', g).onclick = async () => {
    err(''); if (!(await DISK.conectar())) return err('No se ha conectado ninguna carpeta.');
    log('Buscando datos en «' + DISK.nombre + '»…');
    const d = await DISK.leerEstado();
    if (d) { const n = await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); log('✓ ' + (d.titulares || []).length + ' titulares y ' + n + ' adjuntos cargados.'); setTimeout(() => location.reload(), 700); return; }
    const bks = await DISK.listarBackups();
    if (bks.length) { log('No hay estado sincronizado; se usa la copia ' + bks[0].n); await importarInicial(new File([bks[0].f], bks[0].n), log, err); return; }
    err('La carpeta no contiene datos de appFactyGestión. Puedes importar una copia o empezar en blanco.');
  };
  $('#bImp', g).onclick = () => $('#gFile', g).click();
  $('#gFile', g).onchange = e => e.target.files[0] && importarInicial(e.target.files[0], log, err);
  $('#bNue', g).onclick = () => crearAdminInicial();
}
async function importarInicial(file, log, err) {
  try {
    const { tipo, json, files } = await BACKUP.leerArchivo(file);
    if (tipo === 'propio') { const n = await BACKUP.restaurarPropia(json, files); log('✓ Copia restaurada (' + S.titulares.length + ' titulares, ' + n + ' adjuntos).'); }
    else { const r = await BACKUP.incorporarLegado(tipo, json, files); r.log.forEach(log); }
    await Store.flush(); setTimeout(() => location.reload(), 1200);
  } catch (e) { err(e.message); }
}
async function crearAdminInicial() {
  const g = gate(`${logoHtml}<div class="gs">Crea el usuario administrador</div><div class="form"><div class="fld"><label>Nombre</label><input class="inp" id="aN"></div><div class="fld"><label>Usuario</label><input class="inp" id="aU" autocomplete="username"></div><div class="fld"><label>Contraseña (mín. ${AUTH.MIN_PASS})</label><input class="inp" type="password" id="aP" autocomplete="new-password"></div><div class="fld"><label>Repite la contraseña</label><input class="inp" type="password" id="aP2"></div></div><div class="err" id="aE"></div><div class="gl"><button class="btn ghost" id="aV">← Volver</button><button class="btn pri" id="aOk">Crear y entrar</button></div>`);
  $('#aV', g).onclick = pantallaBienvenida;
  $('#aOk', g).onclick = async () => {
    const n = $('#aN', g).value.trim(), u = $('#aU', g).value.trim().toLowerCase(), p = $('#aP', g).value, e = $('#aE', g);
    if (!n || !u) return e.textContent = 'Completa nombre y usuario.'; if (p !== $('#aP2', g).value) return e.textContent = 'Las contraseñas no coinciden.';
    const d = AUTH.debil(p, u); if (d) return e.textContent = d;
    const usr = { id: uid('user'), nombre: n, usuario: u, rol: 'admin', color: '#F59E0B', titulares: '*', createdAt: ahora() }; await AUTH.fijarPass(usr, p);
    S.auth.items.push(usr); await Store.save(true); await AUTH.entrar(u, p); entrarApp();
  };
}
function pantallaAcceso() {
  const g = gate(`${logoHtml}<div class="gs">Identifícate para acceder a los datos</div><div class="form"><div class="fld"><label>Usuario</label><input class="inp" id="lU" autocomplete="username"></div><div class="fld"><label>Contraseña</label><input class="inp" type="password" id="lP" autocomplete="current-password"></div></div><div class="err" id="lE"></div><button class="btn pri" style="width:100%;justify-content:center" id="lOk">Entrar</button><div class="gl"><a href="#" class="small" id="lOlv">He olvidado la contraseña</a><span class="small muted">${S.titulares.length} titulares</span></div><div class="gp">${APP.nombre} ${APP.version} · los datos no se muestran hasta identificarse</div>`);
  const ok = async () => { const b = $('#lOk', g); b.disabled = true; b.textContent = 'Comprobando…'; const r = await AUTH.entrar($('#lU', g).value, $('#lP', g).value); b.disabled = false; b.textContent = 'Entrar'; if (typeof r === 'string') { $('#lE', g).textContent = r; return; } entrarApp(); };
  $('#lOk', g).onclick = ok; $('#lP', g).onkeydown = e => { if (e.key === 'Enter') ok(); }; $('#lU', g).onkeydown = e => { if (e.key === 'Enter') $('#lP', g).focus(); };
  $('#lOlv', g).onclick = e => { e.preventDefault(); pantallaRecuperar(); };
  setTimeout(() => $('#lU', g).focus(), 50);
}
function pantallaRecuperar() {
  const g = gate(`${logoHtml}<div class="gs">Recuperar el acceso con la clave de recuperación</div><div class="form"><div class="fld"><label>Clave de recuperación</label><input class="inp mono" id="rK"></div><div class="fld"><label>Usuario</label><input class="inp" id="rU"></div><div class="fld"><label>Contraseña nueva</label><input class="inp" type="password" id="rP"></div></div><div class="err" id="rE"></div><div class="gl"><button class="btn ghost" id="rV">← Volver</button><button class="btn pri" id="rOk">Cambiar contraseña</button></div>`);
  $('#rV', g).onclick = pantallaAcceso;
  $('#rOk', g).onclick = async () => {
    const e = $('#rE', g), r = await AUTH.comprobarRec($('#rK', g).value); if (r !== true) return e.textContent = r;
    const u = S.auth.items.find(x => x.usuario.toLowerCase() === $('#rU', g).value.trim().toLowerCase() && !x.baja); if (!u) return e.textContent = 'Ese usuario no existe.';
    const d = AUTH.debil($('#rP', g).value, u.usuario); if (d) return e.textContent = d;
    await AUTH.fijarPass(u, $('#rP', g).value); await Store.save(true); toast('Contraseña cambiada. Ya puedes entrar.'); pantallaAcceso();
  };
}
function bloquear() { if (!AUTH.hay()) return ir('usuarios'); AUTH.salir(); Store.flush(); pantallaAcceso(); }

async function entrarApp() {
  quitarGate(); VISTA = S.ui.vista && (V[S.ui.vista]) ? S.ui.vista : 'resumen'; pintar();
  const u = AUTH.actual;
  if (!AUTH.hay()) toast('No hay usuarios: crea un administrador en «Usuarios y acceso» para proteger los datos.', 'warn', 8000);
  if (u && u.cambiarPass) await cambiarMiPass(true);
  // ¿La carpeta tiene datos más recientes (otro equipo)?
  if (DISK.estado === 'ok') {
    const d = await DISK.leerEstado();
    if (d && d.modificado && S.modificado && d.modificado > S.modificado && (await UI.confirmar('Datos más recientes en la carpeta', 'La carpeta tiene cambios del ' + fdt(d.modificado) + ' (posiblemente de otro equipo). Los de este equipo son del ' + fdt(S.modificado) + '.\n\n¿Cargar los de la carpeta?', 'Cargar los de la carpeta', 'pri'))) { await DISK.traerAdjuntos(d._adjuntos); await Store.reemplazar(d); AUTH.reanudar(); pintar(); toast('Datos de la carpeta cargados.'); }
    else DISK.volcar();
    BACKUP.diaria();
  } else if (DISK.estado === 'permiso') toast('Pulsa el chip de la carpeta (abajo a la izquierda) para volver a darle permiso.', 'warn', 7000);
}

async function arrancar() {
  await Store.cargar(); aplicarApariencia(); await DISK.iniciar();
  $('#tsel').onchange = e => cambiarTitular(e.target.value);
  $('#chipDisk').onclick = async () => { if (DISK.estado === 'permiso') { if (await DISK.reconectar()) toast('Carpeta reconectada.'); } else if (DISK.estado === 'sin') { if (await DISK.conectar()) DISK.volcar(); } else ir('copias'); };
  $('#chipUser').onclick = bloquear;
  $('#ver').textContent = APP.version + ' · ' + APP.fecha;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { Store.flush(); DISK.volcar(); } });
  window.addEventListener('beforeunload', () => { Store.flush(); });
  if (!AUTH.hay()) { if (!S.titulares.length) return pantallaBienvenida(); return entrarApp(); }
  if (AUTH.reanudar()) return entrarApp();
  pantallaAcceso();
}
window.__appFactyAlCerrar = async () => { try { await Store.flush(); await DISK.volcar(); } catch (e) { } return true; };
arrancar();
