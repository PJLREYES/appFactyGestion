# -*- coding: utf-8 -*-
"""appFactyGestión V8 -> V9
- Pantalla de acceso con el estilo de Gestorfiscal: tarjeta con logo, usuarios en «píldoras»,
  PIN de 4 cifras por equipo, «Entrar con contraseña», «¿Has olvidado la contraseña?» y
  «Restablecer este equipo (empezar de cero)».
- PIN de acceso guardado cifrado SOLO en este navegador (no va a la carpeta ni a las copias).
- Indicador de carpeta (arriba a la derecha): segunda línea con la ruta de la carpeta conectada.
Uso: python parche_V9.py entrada.html salida.html
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:120])
    h = h.replace(old, new)


# ── Versión ──────────────────────────────────────────────────────────────
rep('<meta name="pjlr-version" content="V4">', '<meta name="pjlr-version" content="V9">')
rep('<title>appFactyGestión · PJLR V8</title>', '<title>appFactyGestión · PJLR V9</title>')
rep("version: 'V8', fecha: '14/12/2026'", "version: 'V9', fecha: '14/12/2026'")

# ── CSS ──────────────────────────────────────────────────────────────────
# Los cuadros de diálogo deben verse también por encima de la pantalla de acceso (z-index 80)
rep('display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:5vh 16px;overflow-y:auto}',
    'display:flex;align-items:flex-start;justify-content:center;z-index:85;padding:5vh 16px;overflow-y:auto}')
# Indicador de carpeta en dos líneas (estado + ruta)
rep('.topright .chip .dot{flex:none}',
    '.topright .chip .dot{flex:none}\n'
    '.chip .ct{display:flex;flex-direction:column;min-width:0;line-height:1.3}\n'
    '.chip .c1,.chip .c2{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n'
    '.topright .chip{max-width:min(560px,62vw)}\n'
    '.chip .c2{font-size:10.5px;color:var(--muted);font-family:var(--f-mono);margin-top:1px}\n'
    '.chip .c2.falta{font-family:var(--f-ui);font-style:italic}')

CSS_LOGIN = r'''
/* ═══ V9 · Pantalla de acceso (estilo Gestorfiscal) ═══ */
.gate::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 900px 600px at 20% 15%,var(--gold-dim) 0%,transparent 60%)}
.gbox{position:relative}
.gbox.lg{width:min(380px,100%);padding:30px 28px 24px;border-radius:16px;box-shadow:0 18px 44px -12px rgba(0,0,0,.45)}
:root.light .gbox.lg{box-shadow:0 18px 44px -14px rgba(90,60,10,.22)}
.lglogo{background:#f4f5f7;border-radius:14px;padding:16px 12px 12px;overflow:hidden;display:flex;flex-direction:column;align-items:center;box-shadow:0 1px 2px rgba(0,0,0,.22);margin-bottom:4px}
.lglogo .lgrow{display:flex;align-items:flex-end;gap:8px}
.lglogo .lgname{font-family:var(--f-head);font-size:21px;white-space:nowrap;font-weight:700;color:#1d2a44;letter-spacing:-.01em;line-height:1}
.lglogo .lgname b{color:#b07a1e}
.lglogo svg{width:21px;height:21px;flex:none}
.lglogo .lgtag{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:9px;letter-spacing:.2em;text-transform:uppercase;color:#6b7280;white-space:nowrap}
.lglogo .lgtag::before,.lglogo .lgtag::after{content:'';height:1px;width:22px;background:#b9bec7}
.lgmsg{text-align:center;color:var(--text2);font-size:13.5px;margin:12px 0 18px;line-height:1.45}
.pin-users{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.pin-user{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:1px solid var(--line2);background:transparent;color:var(--text);font:inherit;font-size:13px;cursor:pointer;transition:border-color .15s,background .15s}
.pin-user:hover{border-color:var(--gold)}
.pin-user[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-dim);color:var(--gold2);font-weight:700}
.pin-user .pd{width:10px;height:10px;border-radius:50%;flex:none}
.lglbl{display:block;font-size:13px;color:var(--text2);font-weight:500;margin:14px 0 6px}
.gbox.lg .inp{width:100%;padding:10px 12px;border-radius:8px;transition:border-color .15s,box-shadow .15s}
.gbox.lg .inp:hover{border-color:var(--gold)}
.gbox.lg .inp:focus{outline:none;border-color:var(--gold);box-shadow:0 0 0 3px var(--gold-dim2)}
:root.light .gbox.lg .inp{background:#fdfbf6}
input.pin-input{text-align:center;letter-spacing:.7em;font-size:22px;padding-left:.7em!important;font-variant-numeric:tabular-nums}
.lgbtn{width:100%;justify-content:center;margin-top:8px;padding:10px 14px;font-size:13.5px}
.btn.lgpri{background:linear-gradient(135deg,var(--gold2) 0%,var(--gold) 55%,#b8901f 100%);border:1px solid rgba(0,0,0,.08);color:#181307;font-weight:700;box-shadow:0 0 0 1px rgba(224,164,59,.10),0 8px 26px -6px rgba(224,164,59,.25)}
.btn.lgpri:hover{filter:brightness(1.06);color:#181307}
.btn.lgpri:disabled{opacity:.6;box-shadow:none;cursor:wait}
.btn.lgsec{background:transparent;border-color:var(--line2)}
.btn.lgsec:hover{border-color:var(--gold);color:var(--gold2)}
:root.light .btn.lgsec{background:#fff}
.btn.lgdanger{background:transparent;color:var(--danger);border-color:rgba(229,87,91,.38);font-size:12px;padding:7px 11px;margin-top:10px}
.btn.lgdanger:hover{background:var(--danger-dim);border-color:var(--danger)}
.lgerr{color:var(--danger);font-size:12.5px;min-height:16px;margin-top:10px;text-align:center}
.lgpie{font-size:11px;color:var(--muted2);text-align:center;margin-top:12px}
.lgsep{display:flex;align-items:center;gap:10px;color:var(--muted2);font-size:11px;margin:14px 0 4px}
.lgsep::before,.lgsep::after{content:'';flex:1;height:1px;background:var(--line)}
'''
rep('.gbox .gl{display:flex;justify-content:space-between;gap:8px;margin-top:6px}',
    '.gbox .gl{display:flex;justify-content:space-between;gap:8px;margin-top:6px}' + CSS_LOGIN)

# ── AUTH: abrir sesión con un usuario ya verificado (PIN) + recordar el último usuario ──
rep("""    exito(k); actual = u; sessionStorage.setItem(K_SES, u.id); u.ultimoAcceso = ahora(); Store.save(); return u;
  }""",
    """    exito(k); return abrir(u);
  }
  // Abre la sesión de un usuario ya verificado (contraseña o PIN de este equipo)
  function abrir(u) { actual = u; sessionStorage.setItem(K_SES, u.id); try { localStorage.setItem('afg_ultimo_usuario', u.id); } catch (e) { } u.ultimoAcceso = ahora(); Store.save(); return u; }""")
rep("return { hay, entrar, fijarPass,", "return { hay, entrar, abrir, fijarPass,")

# ── PIN por equipo (va justo después de AUTH) ─────────────────────────────
PIN_JS = r'''
/* ═══ V9 · PIN de acceso por equipo (como en Gestorfiscal) ═══
   Tras entrar con usuario y contraseña, cada usuario puede crear en ESTE equipo un PIN de 4 cifras
   para la pantalla de acceso. Se guarda cifrado (PBKDF2-SHA256, sal propia, ligado al id del usuario)
   solo en este navegador (localStorage 'afg_pines'): no va a la carpeta datos ni a las copias.
   Deja de valer: tras 5 fallos seguidos, si cambia la contraseña del usuario (o queda pendiente de
   cambio), si se le da de baja y a los 30 días (para no olvidar la contraseña). */
const PIN = (() => {
  const LON = 4, FALLOS = 5, DIAS = 30, K = 'afg_pines', K_NO = 'afg_pin_nopreg';
  const TXT = { baja: 'el usuario ya no existe', pendiente: 'la contraseña está pendiente de cambio', contrasena: 'la contraseña ha cambiado', fallos: 'demasiados intentos fallidos', caducado: 'han pasado ' + DIAS + ' días desde que se creó' };
  const leerJ = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const leer = () => leerJ(K);
  const guardar = o => { try { localStorage.setItem(K, JSON.stringify(o)); return true; } catch (e) { toast('No se ha podido guardar el PIN en este equipo.', 'err'); return false; } };
  const ref = u => String((u && u.salt) || '').slice(0, 16) + ':' + String((u && u.passHash) || '').slice(0, 16);
  const caduca = p => { const t = Date.parse((p && p.creadoAt) || ''); return isNaN(t) ? 0 : t + DIAS * 864e5; };
  const usuario = id => S.auth.items.find(x => x.id === id);
  function motivo(id, all) {
    all = all || leer(); const p = all[id];
    if (!p || !p.hash || !p.salt) return 'sin-pin';
    const u = usuario(id);
    if (!u || u.baja || !u.passHash) return 'baja';
    if (u.cambiarPass) return 'pendiente';
    if (p.ref !== ref(u)) return 'contrasena';
    if ((p.fallos || 0) >= FALLOS) return 'fallos';
    if (Date.now() > caduca(p)) return 'caducado';
    return '';
  }
  const valido = id => !motivo(id);
  const conPin = () => S.auth.items.filter(u => u && !u.baja && u.passHash && valido(u.id));
  function depurar() {
    const all = leer(), out = [];
    Object.keys(all).forEach(id => { const m = motivo(id, all); if (m) { const u = usuario(id); out.push({ id, nombre: (u && u.nombre) || all[id].login || '', motivo: m }); delete all[id]; } });
    if (out.length) guardar(all);
    return out;
  }
  const trivial = p => /^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p) || p.slice(0, 2) === p.slice(2);
  const hashPin = (id, pin, salt, iter) => AUTH.hash(String(id) + '|' + String(pin), salt, iter);
  async function crear(u, pin) { const h = await hashPin(u.id, pin); const all = leer(); all[u.id] = { login: u.usuario || '', salt: h.salt, hash: h.hash, iter: h.iter, ref: ref(u), creadoAt: new Date().toISOString(), fallos: 0 }; const ok = guardar(all); if (ok) noPreguntar(u.id, false); return ok; }
  function quitar(id) { const all = leer(); if (!all[id]) return false; delete all[id]; guardar(all); return true; }
  async function comprobar(id, pin) {
    const all = leer(), m = motivo(id, all), u = usuario(id);
    if (m) { if (m !== 'sin-pin') quitar(id); return 'El PIN de ' + ((u && u.nombre) || 'este usuario') + ' ya no vale' + (TXT[m] ? ' (' + TXT[m] + ')' : '') + '. Entra con la contraseña.'; }
    if (!new RegExp('^\\d{' + LON + '}$').test(String(pin || ''))) return 'El PIN tiene ' + LON + ' cifras.';
    const p = all[id]; let ok = false;
    try { ok = (await hashPin(id, pin, p.salt, p.iter)).hash === p.hash; } catch (e) { return e.message; }
    if (!ok) {
      p.fallos = (p.fallos || 0) + 1;
      if (p.fallos >= FALLOS) { delete all[id]; guardar(all); return 'PIN incorrecto. Tras ' + FALLOS + ' intentos fallidos el PIN se ha anulado: entra con la contraseña.'; }
      guardar(all); const q = FALLOS - p.fallos;
      return 'PIN incorrecto. ' + (q === 1 ? 'Queda 1 intento' : 'Quedan ' + q + ' intentos') + ' antes de anularlo.';
    }
    if (p.fallos) { p.fallos = 0; guardar(all); }
    return u;
  }
  function noPreguntar(id, v) { const o = leerJ(K_NO); if (v === undefined) return !!o[id]; if (v) o[id] = true; else delete o[id]; try { localStorage.setItem(K_NO, JSON.stringify(o)); } catch (e) { } }
  const hasta = id => { const p = leer()[id]; return p ? new Date(caduca(p)) : null; };
  return { LON, FALLOS, DIAS, TXT, motivo, valido, conPin, depurar, trivial, crear, quitar, comprobar, noPreguntar, hasta };
})();
'''
rep("""/* ═══ Carpeta de trabajo (File System Access API) y copias ═══""",
    PIN_JS.lstrip('\n') + """
/* ═══ Carpeta de trabajo (File System Access API) y copias ═══""")

# ── DISK: ruta de la carpeta conectada (segunda línea del indicador) ──────
rep("""  function chip() {
    const el = $('#chipDisk'); if (!el) return;
    const m = { ok: ['ok', '📁 ' + (dir ? dir.name : '') + ' · sincronizado' + (ultimo ? ' ' + ultimo : '')], permiso: ['warn', '📁 Pulsa para reconectar la carpeta'], sin: ['bad', '📁 Sin carpeta conectada'], nosoporta: ['bad', '📁 Navegador sin carpetas'], err: ['bad', '📁 Error al escribir en la carpeta'] }[estado] || ['', ''];
    el.className = 'chip ' + m[0]; el.innerHTML = '<span class="dot"></span>' + esc(m[1]);
  }""",
    """  // V9 · Ruta de la carpeta conectada. En la ventana de escritorio se conoce siempre; en Chrome/Edge el
  // navegador solo da el nombre de la carpeta, así que la ruta se indica una vez y se guarda en ESTE
  // equipo (localStorage 'afg_ruta_carpeta', por nombre de carpeta: cada ordenador tiene la suya).
  const K_RUTA = 'afg_ruta_carpeta';
  const rutasGuardadas = () => { try { return JSON.parse(localStorage.getItem(K_RUTA)) || {}; } catch (e) { return {}; } };
  function ruta() { if (!dir) return ''; if (dir._ruta) return dir._ruta; return rutasGuardadas()[dir.name] || ''; }
  function fijarRuta(r) { if (!dir || dir._ruta) return; const o = rutasGuardadas(); r = String(r || '').trim().replace(/[\\\\/]+$/, ''); if (r) o[dir.name] = r; else delete o[dir.name]; try { localStorage.setItem(K_RUTA, JSON.stringify(o)); } catch (e) { } chip(); }
  // Acorta por carpetas: unidad + … + últimas carpetas que quepan
  const corto = (r, n) => { if (r.length <= n) return r; const B = String.fromCharCode(92), sep = r.includes(B) ? B : '/', p = r.split(sep); let t = p.pop(); while (p.length > 1 && (p[0] + sep + '…' + sep + p[p.length - 1] + sep + t).length <= n) t = p.pop() + sep + t; return p[0] + sep + '…' + sep + t; };
  function chip() {
    const el = $('#chipDisk'); if (!el) return;
    const m = { ok: ['ok', '📁 ' + (dir ? dir.name : '') + ' · sincronizado' + (ultimo ? ' ' + ultimo : '')], permiso: ['warn', '📁 Pulsa para reconectar la carpeta'], sin: ['bad', '📁 Sin carpeta conectada'], nosoporta: ['bad', '📁 Navegador sin carpetas'], err: ['bad', '📁 Error al escribir en la carpeta'] }[estado] || ['', ''];
    const r = ruta(), l2 = dir ? (r ? '<span class="c2">' + esc(corto(r, 70)) + '</span>' : '<span class="c2 falta">Ruta sin indicar · pulsa para escribirla</span>') : '';
    el.className = 'chip ' + m[0]; el.innerHTML = '<span class="dot"></span><span class="ct"><span class="c1">' + esc(m[1]) + '</span>' + l2 + '</span>';
    el.title = (r ? 'Carpeta: ' + r + '\\n' : '') + 'Estado de la carpeta de trabajo · pulsa para reconectar o ver Copias y carpeta';
  }""")
rep("get nombre() { return dir ? dir.name : ''; } };",
    "get nombre() { return dir ? dir.name : ''; }, get ruta() { return ruta(); }, get rutaReal() { return !!(dir && dir._ruta); }, fijarRuta };")
# Al conectar una carpeta en el navegador, se pide (opcional) su ruta completa
rep("""    await IDB.put('kv', 'dirHandle', ESCRITORIO ? { _ruta: dir._ruta } : dir); estado = 'ok'; chip(); toast('Carpeta «' + dir.name + '» conectada.'); return true;""",
    """    await IDB.put('kv', 'dirHandle', ESCRITORIO ? { _ruta: dir._ruta } : dir); estado = 'ok'; chip(); toast('Carpeta «' + dir.name + '» conectada.');
    if (!ruta()) setTimeout(() => pedirRutaCarpeta(), 300);
    return true;""")

# ── Vista Copias y carpeta: fila «Ruta» con botón para indicarla ──────────
rep("""<div>Carpeta</div><div class="mono">${esc(DISK.nombre || '—')}</div>""",
    """<div>Carpeta</div><div class="mono">${esc(DISK.nombre || '—')}</div><div>Ruta</div><div>${DISK.nombre ? (DISK.ruta ? '<span class="mono">' + esc(DISK.ruta) + '</span>' : '<span class="muted">sin indicar</span>') + (DISK.rutaReal ? '' : ' <button class="btn sm" onclick="pedirRutaCarpeta()">✎ ' + (DISK.ruta ? 'Cambiar' : 'Indicar') + '</button>') : '—'}</div>""")

# ── Usuarios y acceso: «Mi PIN de este equipo» y columna PIN ──────────────
rep("""<div class="acts"><button class="btn" onclick="cambiarMiPass()">🔑 Cambiar mi contraseña</button>""",
    """<div class="acts"><button class="btn" onclick="cambiarMiPass()">🔑 Cambiar mi contraseña</button>${AUTH.actual ? '<button class="btn" onclick="gestionarMiPin()">🔢 Mi PIN de este equipo</button>' : ''}""")
rep("""{ h: 'Último acceso', v: u => u.ultimoAcceso ? fdt(u.ultimoAcceso) : '—' }, { h: '', v: u => u.cambiarPass""",
    """{ h: 'Último acceso', v: u => u.ultimoAcceso ? fdt(u.ultimoAcceso) : '—' }, { h: 'PIN en este equipo', v: u => PIN.valido(u.id) ? '<span class="bdg ok">sí · hasta ' + PIN.hasta(u.id).toLocaleDateString('es-ES') + '</span>' : '<span class="muted">—</span>' }, { h: '', v: u => u.cambiarPass""")

# ── Pantallas de acceso ───────────────────────────────────────────────────
rep("""function gate(html) { let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; g.className = 'gate'; document.body.appendChild(g); } g.innerHTML = `<div class="gbox">${html}</div>`;""",
    """function gate(html, cls) { let g = $('#gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; g.className = 'gate'; document.body.appendChild(g); } g.innerHTML = `<div class="gbox ${cls || 'lg'}">${html}</div>`;""")
rep("""const logoHtml = `<h1>app<b>Facty</b>Gestión</h1>`;""",
    """const logoHtml = `<div class="lglogo"><div class="lgrow"><svg viewBox="0 0 26 26" aria-hidden="true"><rect x="2" y="15" width="5" height="9" rx="1" fill="#1d2a44"/><rect x="10" y="10" width="5" height="14" rx="1" fill="#1d2a44"/><rect x="18" y="4" width="5" height="20" rx="1" fill="#b07a1e"/></svg><div class="lgname">app<b>Facty</b>Gestión</div></div><div class="lgtag">Facturación · Gestión fiscal</div></div>`;""")

# Pantalla de recuperación y bienvenida: cajas algo más anchas (mucho contenido)
rep("""  const g = gate(`${logoHtml}<div class="gs">${APP.version} · Facturación y gestión fiscal para varios titulares</div>""",
    """  const g = gate(`${logoHtml}<div class="lgmsg">${APP.version} · Facturación y gestión fiscal para varios titulares</div>""")
rep("""    <input type="file" id="gFile" accept=".zip,.json" hidden><div class="err" id="gErr"></div><div class="small" id="gLog" style="white-space:pre-line"></div><div class="gp">Los datos se guardan en este equipo y en la carpeta que conectes. Nada sale a Internet.</div>`);""",
    """    <input type="file" id="gFile" accept=".zip,.json" hidden><div class="err" id="gErr"></div><div class="small" id="gLog" style="white-space:pre-line"></div><div class="gp">Los datos se guardan en este equipo y en la carpeta que conectes. Nada sale a Internet.</div>`, 'lg ancho');""")
rep("""  const g = gate(`${logoHtml}<div class="gs">Crea el usuario administrador</div>""",
    """  const g = gate(`${logoHtml}<div class="lgmsg">Crea el usuario administrador</div>""")
rep("""  const g = gate(`${logoHtml}<div class="gs">Recuperar el acceso</div>""",
    """  const g = gate(`${logoHtml}<div class="lgmsg">Recuperar el acceso</div>""")
rep("""    <div class="err" id="rE"></div><div class="gl"><button class="btn ghost" id="rV">← Volver</button></div>`);""",
    """    <div class="err" id="rE"></div><div class="gl"><button class="btn ghost" id="rV">← Volver</button></div>`, 'lg ancho');""")
rep("""  const g = gate(`${logoHtml}<div class="gs">✓ Carpeta comprobada. Elige el usuario y pon una contraseña nueva.</div>""",
    """  const g = gate(`${logoHtml}<div class="lgmsg">✓ Carpeta comprobada. Elige el usuario y pon una contraseña nueva.</div>""")
rep(""".gbox.lg{width:min(380px,100%);""", """.gbox.lg.ancho{width:min(460px,100%)}\n.gbox.lg{width:min(380px,100%);""")

# Pantalla de acceso nueva
OLD_ACC_START = "function pantallaAcceso() {"
OLD_ACC_END = "function pantallaRecuperar() {"
i, j = h.index(OLD_ACC_START), h.index(OLD_ACC_END)
assert h.count(OLD_ACC_START) == 1 and i < j
NEW_ACC = r'''/* V9 · Pantalla de acceso con el estilo de Gestorfiscal: si en ESTE equipo hay usuarios con PIN, se
   muestran como «píldoras» para elegir y se entra con el PIN (4 cifras; entra solo al teclear la
   cuarta). Si no, usuario y contraseña. Desde aquí también se recupera la contraseña y se puede
   restablecer el equipo (borra lo guardado en este navegador; la carpeta no se toca). */
function pantallaAcceso(aviso) {
  const g = gate(`${logoHtml}<div class="lgmsg" id="lMsg">Inicia sesión para continuar en este equipo</div>
    <div id="lPinP" class="hidden">
      <div class="pin-users" id="lPU" role="group" aria-label="Usuario"></div>
      <label class="lglbl" for="lPin" id="lPinL">PIN</label>
      <input type="password" class="inp pin-input" id="lPin" inputmode="numeric" pattern="[0-9]*" maxlength="${PIN.LON}" autocomplete="off" placeholder="····">
      <button class="btn lgbtn lgpri" id="lPinOk" style="margin-top:14px">Entrar</button>
      <button class="btn lgbtn lgsec" id="lUsarPass">Entrar con contraseña</button>
    </div>
    <div id="lPassP">
      <label class="lglbl" for="lU">Usuario</label><input class="inp" id="lU" autocomplete="username" placeholder="usuario" maxlength="30" autocapitalize="off" autocorrect="off" spellcheck="false">
      <label class="lglbl" for="lP">Contraseña</label><input class="inp" type="password" id="lP" autocomplete="current-password" placeholder="Contraseña">
      <button class="btn lgbtn lgpri" id="lOk" style="margin-top:14px">Acceder</button>
      <button class="btn lgbtn lgsec" id="lOlv">¿Has olvidado la contraseña?</button>
      <button class="btn lgbtn lgsec hidden" id="lUsarPin">Entrar con PIN</button>
    </div>
    <div class="lgerr" id="lE"></div>
    <button class="btn lgbtn lgdanger" id="lReset" title="Borra todo lo que la aplicación guarda en este navegador (titulares, usuarios, PIN, ajustes y la carpeta conectada) y la abre como recién instalada. La carpeta de datos no se toca.">Restablecer este equipo (empezar de cero)</button>
    <div class="lgpie">${APP.nombre} ${APP.version} · los datos no se muestran hasta identificarse</div>`);
  const E = $('#lE', g), msg = $('#lMsg', g), uI = $('#lU', g), pI = $('#lP', g), pinI = $('#lPin', g);
  let pinUser = '', enPin = false, ocupado = false;
  const ultimo = () => { try { return localStorage.getItem('afg_ultimo_usuario') || ''; } catch (e) { return ''; } };
  const uUlt = S.auth.items.find(u => u.id === ultimo() && !u.baja);
  uI.value = uUlt ? uUlt.usuario : '';
  if (aviso) msg.textContent = aviso;
  function pintarUsuariosPin() {
    const ult = ultimo(), lista = PIN.conPin().sort((a, b) => (b.id === ult) - (a.id === ult) || String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
    if (!lista.some(u => u.id === pinUser)) pinUser = lista.length ? lista[0].id : '';
    $('#lPU', g).innerHTML = lista.map(u => `<button type="button" class="pin-user" data-pu="${u.id}" aria-pressed="${u.id === pinUser}"><span class="pd" style="background:${esc(u.color || '#767067')}"></span>${esc(u.nombre || u.usuario)}</button>`).join('');
    const sel = lista.find(u => u.id === pinUser);
    $('#lPinL', g).textContent = sel ? 'PIN de ' + (sel.nombre || sel.usuario) : 'PIN';
    $('#lUsarPin', g).classList.toggle('hidden', !lista.length);
    return lista.length;
  }
  function modoPin(on) {
    enPin = !!on; $('#lPinP', g).classList.toggle('hidden', !enPin); $('#lPassP', g).classList.toggle('hidden', enPin); E.textContent = '';
    setTimeout(() => { if (enPin) { pinI.value = ''; pinI.focus(); } else if (uI.value) pI.focus(); else uI.focus(); }, 30);
  }
  async function entrarPin() {
    if (ocupado) return; if (!pinUser) return E.textContent = 'Elige tu usuario.';
    ocupado = true; $('#lPinOk', g).disabled = true; E.textContent = 'Comprobando…';
    let r; try { r = await PIN.comprobar(pinUser, pinI.value); } catch (e) { r = e.message || 'No se ha podido comprobar el PIN.'; }
    ocupado = false; $('#lPinOk', g).disabled = false;
    if (typeof r === 'string' || !r) {
      E.textContent = r || 'PIN incorrecto.'; pinI.value = '';
      if (!PIN.valido(pinUser)) { const u = S.auth.items.find(x => x.id === pinUser); const m = E.textContent; if (!pintarUsuariosPin() || u) { if (u) uI.value = u.usuario; modoPin(false); E.textContent = m; return; } }
      pinI.focus(); return;
    }
    AUTH.abrir(r); entrarApp();
  }
  async function entrarPass() {
    if (ocupado) return; const b = $('#lOk', g); ocupado = true; b.disabled = true; b.textContent = 'Comprobando…';
    const r = await AUTH.entrar(uI.value, pI.value);
    ocupado = false; b.disabled = false; b.textContent = 'Acceder';
    if (typeof r === 'string') { E.textContent = r; pI.select(); return; }
    await entrarApp(); ofrecerPin(r);
  }
  $('#lPU', g).onclick = e => { const b = e.target.closest('[data-pu]'); if (!b) return; pinUser = b.dataset.pu; pintarUsuariosPin(); E.textContent = ''; pinI.value = ''; pinI.focus(); };
  pinI.oninput = () => { const d = pinI.value.replace(/\D/g, '').slice(0, PIN.LON); if (d !== pinI.value) pinI.value = d; if (d.length === PIN.LON) entrarPin(); };
  pinI.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); entrarPin(); } };
  $('#lPinOk', g).onclick = entrarPin;
  $('#lUsarPass', g).onclick = () => { const u = S.auth.items.find(x => x.id === pinUser); if (u) uI.value = u.usuario; pI.value = ''; modoPin(false); };
  $('#lUsarPin', g).onclick = () => { if (pintarUsuariosPin()) modoPin(true); };
  $('#lOk', g).onclick = entrarPass;
  pI.onkeydown = e => { if (e.key === 'Enter') entrarPass(); }; uI.onkeydown = e => { if (e.key === 'Enter') pI.focus(); };
  $('#lOlv', g).onclick = () => pantallaRecuperar();
  $('#lReset', g).onclick = () => restablecerEquipo();
  const anulados = PIN.depurar();
  if (anulados.length) msg.textContent = anulados.map(a => 'El PIN de ' + (a.nombre || 'un usuario') + ' ya no vale' + (PIN.TXT[a.motivo] ? ' (' + PIN.TXT[a.motivo] + ')' : '') + '.').join(' ') + ' Entra con la contraseña.';
  modoPin(!!pintarUsuariosPin());
}
// Cuadro para elegir un PIN (dos veces). Con preguntar: «Ahora no» y «No volver a preguntar aquí».
// Devuelve el PIN, null (cancelar / ahora no) o 'nunca'.
function dialogoPinNuevo(u, preguntar) {
  const L = PIN.LON;
  return UI.modal({ titulo: preguntar ? '¿Entrar con PIN en este equipo?' : 'PIN de este equipo', ancho: 'sm',
    cuerpo: `<p class="small" style="margin-top:0">${preguntar ? 'En lugar de la contraseña, <b>' + esc(u.nombre || u.usuario) + '</b> podrá entrar en <b>este equipo</b> con un PIN de ' + L + ' cifras. ' : ''}El PIN se guarda cifrado <b>solo en este equipo</b> (no va a la carpeta de datos ni a las copias). Deja de valer tras ${PIN.FALLOS} intentos fallidos, si cambia tu contraseña o a los ${PIN.DIAS} días; entonces entras con la contraseña y puedes crear otro.</p>
      <div class="form"><div class="fld"><label>PIN (${L} cifras)</label><input type="password" class="inp pin-input" id="pn1" inputmode="numeric" pattern="[0-9]*" maxlength="${L}" autocomplete="off"></div><div class="fld"><label>Repite el PIN</label><input type="password" class="inp pin-input" id="pn2" inputmode="numeric" pattern="[0-9]*" maxlength="${L}" autocomplete="off"></div></div>
      <div id="pnE" style="color:var(--danger);font-size:12.5px;min-height:16px;margin-top:6px"></div>`,
    botones: [...(preguntar ? [{ t: 'No volver a preguntar aquí', v: 'nunca', cls: 'ghost' }, { t: 'Ahora no', v: null }] : [{ t: 'Cancelar', v: null }]),
      { t: 'Crear PIN', cls: 'pri', fn: ov => { const a = $('#pn1', ov), b = $('#pn2', ov), e = $('#pnE', ov), v = a.value;
        if (!new RegExp('^\\d{' + L + '}$').test(v)) { e.textContent = 'El PIN debe tener exactamente ' + L + ' cifras.'; a.focus(); return false; }
        if (PIN.trivial(v)) { e.textContent = 'Ese PIN es demasiado fácil (cifras iguales, seguidas o repetidas): elige otro.'; a.value = ''; b.value = ''; a.focus(); return false; }
        if (v !== b.value) { e.textContent = 'Los dos PIN no coinciden.'; b.value = ''; b.focus(); return false; }
        return v; } }],
    onOpen: ov => { const a = $('#pn1', ov), b = $('#pn2', ov); [a, b].forEach(i => { i.oninput = () => { const d = i.value.replace(/\D/g, '').slice(0, L); if (d !== i.value) i.value = d; if (i === a && d.length === L) b.focus(); }; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('.mf .btn.pri', ov).click(); } }; }); }
  }).then(v => v === undefined ? null : v);
}
// Tras entrar con la contraseña: si el usuario no tiene PIN en este equipo, se le ofrece crearlo
async function ofrecerPin(u) {
  if (!u || u.cambiarPass || PIN.valido(u.id) || PIN.noPreguntar(u.id)) return;
  const r = await dialogoPinNuevo(u, true);
  if (r === 'nunca') { PIN.noPreguntar(u.id, true); toast('No se volverá a preguntar en este equipo. Puedes crear el PIN cuando quieras en «Usuarios y acceso → Mi PIN».'); return; }
  if (r && await PIN.crear(u, r)) { toast('PIN creado. La próxima vez podrás entrar en este equipo con él.'); if (VISTA === 'usuarios') pintar(); }
}
// «Mi PIN de este equipo» (Usuarios y acceso): crear, cambiar o quitar. Crear o cambiar pide la contraseña.
async function gestionarMiPin() {
  const u = AUTH.actual; if (!u) return;
  if (PIN.valido(u.id)) {
    const r = await UI.modal({ titulo: 'Mi PIN de este equipo', ancho: 'sm', cuerpo: `<p style="margin:0">Tienes un PIN en este equipo, válido hasta el <b>${PIN.hasta(u.id).toLocaleDateString('es-ES')}</b>.</p>`, botones: [{ t: 'Cerrar', v: '' }, { t: 'Quitar el PIN', v: 'quitar', cls: 'red' }, { t: 'Cambiarlo', v: 'cambiar', cls: 'pri' }] });
    if (r === 'quitar') { PIN.quitar(u.id); PIN.noPreguntar(u.id, true); pintar(); return toast('PIN quitado de este equipo. Volverás a entrar con la contraseña.'); }
    if (r !== 'cambiar') return;
  }
  const c = await UI.form({ titulo: 'Mi PIN de este equipo', ancho: 'sm', campos: [{ k: 'p', l: 'Para crear o cambiar el PIN, escribe tu contraseña', t: 'pass', c: 12, req: 1 }], validar: async o => (await AUTH.verificar(u, o.p)) ? '' : 'La contraseña no es correcta.' });
  if (!c) return;
  const pin = await dialogoPinNuevo(u, false); if (!pin) return;
  if (await PIN.crear(u, pin)) toast('PIN guardado en este equipo (vale ' + PIN.DIAS + ' días).');
  pintar();
}
// «Restablecer este equipo»: borra lo guardado en ESTE navegador (no la carpeta de datos)
async function restablecerEquipo() {
  const sinCarpeta = DISK.estado !== 'ok';
  const msg = 'Se borrará POR COMPLETO lo que la aplicación guarda en este navegador: titulares, facturas, adjuntos, usuarios, PIN de este equipo, ajustes y la carpeta conectada. La aplicación se abrirá como recién instalada y podrás volver a cargar los datos desde la carpeta (botón «Conectar la carpeta»).\n\nLa carpeta de datos' + (DISK.ruta ? ' (' + DISK.ruta + ')' : '') + ' y sus copias NO se tocan.'
    + (sinCarpeta ? '\n\n⚠ Ahora mismo este equipo no está escribiendo en la carpeta: lo que se haya hecho aquí y no esté en la carpeta o en una copia SE PERDERÁ.' : '');
  if (!(await UI.confirmar('¿Restablecer este equipo?', msg, 'Continuar'))) return;
  const v = await UI.pedir('Restablecer este equipo', 'Para confirmar, escribe BORRAR');
  if (String(v || '').trim().toUpperCase() !== 'BORRAR') return toast('No se ha restablecido el equipo.', 'warn');
  Store.save = () => { }; Store.flush = async () => { };
  try { await IDB.clear('kv'); await IDB.clear('adj'); } catch (e) { return toast('No se ha podido borrar: ' + e.message, 'err'); }
  try { Object.keys(localStorage).filter(k => k.startsWith('afg_')).forEach(k => localStorage.removeItem(k)); } catch (e) { }
  try { sessionStorage.clear(); } catch (e) { }
  location.reload();
}
// Ruta de la carpeta (solo en el navegador: no informa de la ruta completa, se escribe una vez por equipo)
async function pedirRutaCarpeta() {
  if (!DISK.nombre || DISK.rutaReal) return;
  const nom = DISK.nombre, sug = DISK.ruta || (nom === 'appFactyGestión' ? 'D:\\Dropbox\\Mis Documentos\\ChatGPT y Claude\\Aplicaciones Htlm\\appFactyGestión' : '');
  const r = await UI.form({ titulo: 'Ruta de la carpeta «' + nom + '»', ancho: 'sm', datos: { r: sug }, campos: [{ k: 'r', l: 'Ruta completa en este equipo', c: 12, ph: 'p. ej. C:\\appFactyGestión', help: 'El navegador solo informa del nombre de la carpeta. Escribe aquí su ruta completa (puedes copiarla de la barra de direcciones del Explorador de Windows) para verla bajo el indicador de arriba a la derecha. Se guarda solo en este equipo; déjala en blanco para quitarla.' }],
    validar: o => { const v = String(o.r || '').trim().replace(/[\\/]+$/, ''); if (!v) return ''; const fin = v.split(/[\\/]/).pop(); return fin.toLowerCase() === nom.toLowerCase() ? '' : 'La ruta debe terminar en la carpeta conectada, «' + nom + '».'; } });
  if (!r) return;
  DISK.fijarRuta(r.r); if (VISTA === 'copias') pintar();
  toast(DISK.ruta ? 'Ruta guardada en este equipo.' : 'Ruta quitada.');
}
'''
h = h[:i] + NEW_ACC + h[j:]

# Clic en el indicador: si está conectada pero falta la ruta, se pide
rep("""else if (DISK.estado === 'sin') { if (await DISK.conectar()) DISK.volcar(); } else ir('copias'); };""",
    """else if (DISK.estado === 'sin') { if (await DISK.conectar()) DISK.volcar(); } else if (DISK.estado === 'ok' && !DISK.ruta && !DISK.rutaReal && AUTH.actual) pedirRutaCarpeta(); else ir('copias'); };""")

# ── Acerca de: novedades V9 ───────────────────────────────────────────────
rep("""  <div class="card"><h3>Novedades de la V8 · Subvenciones y ayudas</h3>""",
    """  <div class="card"><h3>Novedades de la V9 · Acceso y carpeta</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Nueva <b>pantalla de acceso</b> con el estilo de Gestorfiscal: tarjeta con el logo, usuarios para elegir con un clic y botones «Entrar con contraseña», «¿Has olvidado la contraseña?» y «Restablecer este equipo».</li>
  <li><b>PIN de 4 cifras por equipo</b>: tras entrar con la contraseña se ofrece crearlo. Se guarda cifrado solo en ese navegador (no va a la carpeta ni a las copias) y deja de valer tras ${PIN.FALLOS} fallos, si cambia la contraseña o a los ${PIN.DIAS} días. Se gestiona en <b>Usuarios y acceso → Mi PIN de este equipo</b>.</li>
  <li>El indicador de la carpeta (arriba a la derecha) muestra debajo la <b>ruta</b> de la carpeta conectada. En Chrome/Edge el navegador no la facilita: se escribe una vez por equipo (clic en el indicador o en Copias y carpeta).</li></ul></div>
  <div class="card"><h3>Novedades de la V8 · Subvenciones y ayudas</h3>""")

open(dst, 'w', encoding='utf-8').write(h)
print('OK', len(h))
