/* =============================================================================================
   appFactyGestión - ventana de escritorio  (version 1.0.0, basada en la ventana de Gestor Fiscal 2.1.0)
   ---------------------------------------------------------------------------------------------
   Este programa NO es la aplicacion: es solo la ventana y el motor de navegador que la muestra.
   La aplicacion sigue siendo el archivo appFactyGestión.html de la carpeta de trabajo (C:\appFactyGestión), que
   este ejecutable localiza y carga al arrancar. Las versiones nuevas se siguen entregando igual que
   siempre -sobrescribiendo appFactyGestión.html- sin volver a compilar ni instalar nada de aqui.

   SEGURIDAD (mismo esquema que Gestor Fiscal 2.1):
     - Pagina AISLADA (contextIsolation + sandbox + webSecurity), sin Node.js. El precargador solo
       expone window.appFactyBridge, que pide cada operacion de disco a ESTE proceso por IPC.
     - Solo se lee y escribe dentro de CARPETAS AUTORIZADAS: la de la aplicacion y las que el usuario
       elige con el explorador o autoriza expresamente. Nunca la raiz de una unidad, Windows,
       Archivos de programa ni el perfil entero. No se escriben ejecutables ni paginas en la raiz.
     - INTEGRIDAD de appFactyGestión.html (huella SHA-256): si cambia respecto a la ultima vez se avisa con
       la version anterior y la nueva; con la misma version y distinto contenido, aviso de manipulacion.
     - Navegacion: solo la propia aplicacion y sus adjuntos (blob:, imagenes y PDF); los enlaces web
       se abren en el navegador del sistema. Herramientas de desarrollo solo con --depurar.
     - Al cerrar la ventana, se vuelca a la carpeta (backups\appFactyGestión_estado_actual.zip) lo que
       hubiera quedado pendiente de sincronizar.

   Carpeta de trabajo, por este orden: --carpeta="...", la recordada, la del ejecutable, C:\appFactyGestión,
   y si ninguna contiene appFactyGestión.html, se pregunta con el explorador de Windows.
   ============================================================================================= */

const { app, BrowserWindow, dialog, ipcMain, Menu, shell, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL, fileURLToPath } = require('url');
const crypto = require('crypto');

const HTML_NAME = 'appFactyGestión.html';
const FALLBACK_DIR = 'C:\\appFactyGestión';
const ES_WINDOWS = process.platform === 'win32';
const DEPURAR = !app.isPackaged || process.argv.includes('--depurar');

let ventana = null;
let carpetaTrabajo = '';

app.enableSandbox();   // todos los procesos de pagina, aislados
if (ES_WINDOWS) app.setAppUserModelId('es.pjlr.appfactygestion');

/* ---------------------------------------------------------------- localizar la carpeta ------- */
function tieneApp(dir) {
  try { return !!dir && fs.existsSync(path.join(dir, HTML_NAME)); } catch (e) { return false; }
}
function ficheroCarpetaRecordada() { return path.join(app.getPath('userData'), 'carpeta.json'); }
function leerCarpetaRecordada() {
  try { const j = JSON.parse(fs.readFileSync(ficheroCarpetaRecordada(), 'utf8')); return (j && j.carpeta) || ''; }
  catch (e) { return ''; }
}
function guardarCarpetaRecordada(dir) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(ficheroCarpetaRecordada(), JSON.stringify({ carpeta: dir }, null, 2), 'utf8');
  } catch (e) { /* no critico: se volvera a preguntar la proxima vez */ }
}
function carpetaPorArgumento() {
  const arg = process.argv.find(a => a.startsWith('--carpeta='));
  return arg ? arg.slice('--carpeta='.length).replace(/^"|"$/g, '') : '';
}
function carpetaDelEjecutable() {
  try { return app.isPackaged ? path.dirname(app.getPath('exe')) : path.resolve(__dirname, '..'); }
  catch (e) { return ''; }
}
// La version PORTATIL se ejecuta desde una carpeta temporal: electron-builder deja la de verdad aqui.
function carpetaDelPortatil() { return process.env.PORTABLE_EXECUTABLE_DIR || ''; }

async function resolverCarpetaTrabajo() {
  const candidatas = [carpetaPorArgumento(), leerCarpetaRecordada(), carpetaDelPortatil(), carpetaDelEjecutable(), FALLBACK_DIR];
  for (const c of candidatas) if (tieneApp(c)) return path.resolve(c);
  while (true) {
    const r = await dialog.showOpenDialog({
      title: 'Selecciona la carpeta de appFactyGestión',
      message: 'Elige la carpeta que contiene ' + HTML_NAME + ' (por ejemplo ' + FALLBACK_DIR + ')',
      properties: ['openDirectory']
    });
    if (r.canceled || !r.filePaths.length) return '';
    if (tieneApp(r.filePaths[0])) { guardarCarpetaRecordada(r.filePaths[0]); return path.resolve(r.filePaths[0]); }
    const otra = await dialog.showMessageBox({
      type: 'warning', buttons: ['Elegir otra', 'Salir'], defaultId: 0, cancelId: 1,
      title: 'Carpeta incorrecta', message: 'En esa carpeta no esta ' + HTML_NAME + '.',
      detail: 'Elige la carpeta de la aplicacion, la que contiene el archivo ' + HTML_NAME + '.'
    });
    if (otra.response === 1) return '';
  }
}

/* ================================================ INTEGRIDAD DE appFactyGestión.html (SEC-12) ==== ===== */
let htmlVerificado = null;   // {ruta, datos, hash, version}: lo que se sirve a la ventana
function ficheroConfianza() { return path.join(app.getPath('userData'), 'confianza-html.json'); }
function leerConfianza() {
  try { const j = JSON.parse(fs.readFileSync(ficheroConfianza(), 'utf8')); return (j && typeof j === 'object') ? j : {}; }
  catch (e) { return {}; }
}
function guardarConfianza(j) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(ficheroConfianza(), JSON.stringify(j, null, 2), 'utf8');
  } catch (e) { /* se volvera a preguntar la proxima vez */ }
}
function versionDeHtml(datos) {
  const m = /PJLR (V\d{1,4}(?: · [\d.]{1,12})?)/.exec(datos.toString('utf8'));
  return m ? m[1] : '';
}
function fechaCorta(iso) { try { return new Date(iso).toLocaleString('es-ES'); } catch (e) { return String(iso || ''); } }
// Lee el HTML, calcula su huella y la compara con la aceptada la ultima vez en este equipo.
// Devuelve true si se puede abrir (y deja la copia comprobada en htmlVerificado).
async function verificarHtml(ruta) {
  let datos;
  try { datos = await fs.promises.readFile(ruta); }
  catch (e) {
    await dialog.showMessageBox(ventana || undefined, { type: 'error', buttons: ['Salir'], title: 'No se puede abrir',
      message: 'No se puede leer ' + HTML_NAME + '.', detail: ruta + '\n\n' + ((e && e.message) || e) });
    return false;
  }
  const hash = crypto.createHash('sha256').update(datos).digest('hex');
  const version = versionDeHtml(datos);
  const conf = leerConfianza();
  const k = clave(path.resolve(ruta));
  const previo = conf[k];
  const aceptar = () => {
    conf[k] = { hash, version, fecha: new Date().toISOString() };
    guardarConfianza(conf);
    htmlVerificado = { ruta: path.resolve(ruta), datos, hash, version };
    return true;
  };
  if (!version) {
    const r = await dialog.showMessageBox(ventana || undefined, { type: 'warning', buttons: ['Abrir de todas formas', 'Salir'], defaultId: 1, cancelId: 1,
      title: 'Archivo no reconocido', message: HTML_NAME + ' no parece la aplicacion appFactyGestión (no lleva su numero de version).',
      detail: ruta + '\n\nSi no sabes de donde ha salido este archivo, no lo abras: sal y avisa al responsable de la aplicacion.' });
    return r.response === 0 ? aceptar() : false;
  }
  if (!previo) return aceptar();   // primera vez en este equipo con esta ruta
  if (previo.hash === hash) { htmlVerificado = { ruta: path.resolve(ruta), datos, hash, version }; return true; }
  const misma = previo.version === version;
  const r = await dialog.showMessageBox(ventana || undefined, {
    type: misma ? 'warning' : 'question', buttons: ['Abrir esta version', 'Salir'], defaultId: misma ? 1 : 0, cancelId: 1,
    title: misma ? 'Aviso de seguridad' : 'Version nueva de appFactyGestión',
    message: misma ? HTML_NAME + ' ha cambiado sin cambiar de version.' : 'Hay una version nueva de ' + HTML_NAME + ': ' + version + '.',
    detail: 'Antes: ' + (previo.version || '?') + ' (aceptada el ' + fechaCorta(previo.fecha) + ')\nAhora: ' + version + '\nArchivo: ' + ruta + '\n\n'
      + (misma ? 'El contenido es distinto aunque el numero de version es el mismo. Si no lo has cambiado tu ni el responsable de la aplicacion, NO lo abras y avisa: alguien podria haber modificado el archivo.'
               : 'Si la has instalado tu (o el responsable de la aplicacion), abrela. Si no esperabas ninguna actualizacion, sal y avisa.')
  });
  return r.response === 0 ? aceptar() : false;
}
// Comprueba y carga la aplicacion (al arrancar, al recargar desde el menu y al cambiar de carpeta).
async function cargarApp() {
  const ruta = path.join(carpetaTrabajo, HTML_NAME);
  if (!(await verificarHtml(ruta))) { app.quit(); return false; }
  if (ventana) ventana.loadFile(ruta);
  return true;
}
// La pagina de la aplicacion se sirve SIEMPRE desde la copia comprobada; el resto de file: va al disco.
function instalarProtocoloFile() {
  protocol.handle('file', async (req) => {
    try {
      if (htmlVerificado && clave(path.resolve(fileURLToPath(req.url))) === clave(htmlVerificado.ruta)) {
        return new Response(htmlVerificado.datos, { headers: { 'content-type': 'text/html; charset=utf-8' } });
      }
    } catch (e) { /* URL no valida: que la resuelva Electron */ }
    return net.fetch(req, { bypassCustomProtocolHandlers: true });
  });
}

/* =========================================================== CARPETAS AUTORIZADAS (SEC-03) ===== */
let raicesUsuario = [];   // elegidas o autorizadas por el usuario (se recuerdan en permisos.json)
function ficheroPermisos() { return path.join(app.getPath('userData'), 'permisos.json'); }
function cargarPermisos() {
  try {
    const j = JSON.parse(fs.readFileSync(ficheroPermisos(), 'utf8'));
    raicesUsuario = (Array.isArray(j && j.carpetas) ? j.carpetas : []).filter(c => typeof c === 'string' && path.isAbsolute(c) && !rutaProhibida(c));
  } catch (e) { raicesUsuario = []; }
}
function guardarPermisos() {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    fs.writeFileSync(ficheroPermisos(), JSON.stringify({ carpetas: raicesUsuario }, null, 2), 'utf8');
  } catch (e) { /* se volvera a preguntar */ }
}
function raices() { return [carpetaTrabajo].concat(raicesUsuario).filter(Boolean).map(r => path.resolve(r)); }
function clave(p) { return ES_WINDOWS ? p.toLowerCase() : p; }
function dentro(p, raiz) {
  const a = clave(path.resolve(p)), r = clave(path.resolve(raiz));
  if (a === r) return true;
  return a.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}
// Carpetas que nunca se autorizan: raiz de una unidad o de un recurso de red, el sistema, los
// programas, el perfil completo del usuario, el inicio automatico y los datos de este programa.
function rutaProhibida(p) {
  let r;
  try { r = path.resolve(p); } catch (e) { return true; }
  if (clave(r) === clave(path.parse(r).root)) return true;   // C:\ o \\servidor\recurso\ enteros
  const env = process.env;
  let exeDir = '';
  try { exeDir = path.dirname(app.getPath('exe')); } catch (e) { exeDir = ''; }
  const sistema = [env.SystemRoot, env.windir, env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432, env.ProgramData,
    app.getPath('userData'), exeDir].filter(Boolean);
  for (const v of sistema) if (dentro(r, v)) return true;   // esa carpeta o cualquiera de dentro
  const perfil = env.USERPROFILE || env.HOME;
  if (perfil && dentro(r, perfil)) {
    // dentro del perfil del usuario solo valen Documentos, Escritorio, OneDrive y Descargas
    const primero = path.relative(perfil, r).split(path.sep)[0] || '';
    if (!/^(Documents|Documentos|Desktop|Escritorio|OneDrive.*|Downloads|Descargas)$/i.test(primero)) return true;
  }
  return false;
}
const RAIZ_SEP = /[\\/]/;
// Extensiones que la aplicacion nunca escribe: lo que Windows ejecuta con un doble clic.
const EXT_PROHIBIDAS = /\.(exe|com|bat|cmd|ps1|psm1|vbs|vbe|js|jse|mjs|wsf|wsh|msi|msp|scr|pif|lnk|url|hta|dll|cpl|reg|jar|sh)$/i;
// Y las paginas de la propia carpeta de la aplicacion (appFactyGestión.html y compania) no se tocan.
const PAGINA = /\.(html?|xhtml)$/i;

function errorDenegado(msg) { const e = new Error(msg || 'Acceso denegado'); e.name = 'NotAllowedError'; return e; }
function errorNoEncontrado(msg) { const e = new Error(msg || 'No existe'); e.name = 'NotFoundError'; return e; }

async function realOAncestro(p) {
  // realpath del propio camino o, si no existe todavia, del antepasado mas cercano que si exista
  let cur = p;
  for (let i = 0; i < 64; i++) {
    try { return { real: await fsp.realpath(cur), resto: path.relative(cur, p) }; }
    catch (e) { const up = path.dirname(cur); if (up === cur) break; cur = up; }
  }
  return { real: p, resto: '' };
}
// Comprueba y devuelve la ruta absoluta normalizada. Lanza NotAllowedError si queda fuera.
async function rutaPermitida(ruta, escritura) {
  if (typeof ruta !== 'string' || !ruta || ruta.length > 4000 || ruta.indexOf('\0') !== -1) throw errorDenegado('Ruta no valida');
  if (!path.isAbsolute(ruta)) throw errorDenegado('Ruta no valida (no es absoluta)');
  if (ruta.split(RAIZ_SEP).some(seg => seg === '..')) throw errorDenegado('Ruta no valida (..)');
  const abs = path.resolve(ruta);
  const raiz = raices().find(r => dentro(abs, r));
  if (!raiz) throw errorDenegado('Carpeta no autorizada: ' + abs);
  // Enlaces simbolicos / uniones: el destino real tambien tiene que quedar dentro.
  const a = await realOAncestro(abs);
  const rr = await realOAncestro(raiz);
  if (!dentro(path.join(a.real, a.resto), path.join(rr.real, rr.resto))) throw errorDenegado('La ruta sale de la carpeta autorizada');
  if (escritura) {
    if (EXT_PROHIBIDAS.test(path.basename(abs))) throw errorDenegado('La aplicacion no puede escribir ficheros de este tipo: ' + path.basename(abs));
    if (PAGINA.test(path.basename(abs)) && clave(path.dirname(abs)) === clave(path.resolve(carpetaTrabajo))) throw errorDenegado('No se puede modificar ' + path.basename(abs) + ' desde la aplicacion');
  }
  return abs;
}
async function esCarpeta(p) { try { return (await fsp.stat(p)).isDirectory(); } catch (e) { return false; } }

const rechazadas = new Set();   // en esta sesion ya no se vuelve a preguntar por ellas
let preguntando = Promise.resolve();
async function autorizarCarpeta(ruta, preguntar) {
  if (typeof ruta !== 'string' || !path.isAbsolute(ruta) || ruta.split(RAIZ_SEP).some(s => s === '..')) return false;
  const abs = path.resolve(ruta);
  if (raices().some(r => dentro(abs, r))) return true;
  if (rutaProhibida(abs)) return false;
  if (!(await esCarpeta(abs))) return false;
  if (preguntar) {
    if (rechazadas.has(clave(abs))) return false;
    // una pregunta cada vez (si la pagina pidiera muchas seguidas, no se apilan avisos)
    const turno = preguntando; let liberar; preguntando = new Promise(r => { liberar = r; });
    try { await turno; } catch (e) { /* ignorar */ }
    try {
      if (raices().some(r => dentro(abs, r))) return true;
      if (rechazadas.has(clave(abs))) return false;
      return await preguntarYAutorizar(abs);
    } finally { liberar(); }
  }
  raicesUsuario.push(abs);
  guardarPermisos();
  return true;
}
async function preguntarYAutorizar(abs) {
  {
    const r = await dialog.showMessageBox(ventana, {
      type: 'question', buttons: ['Permitir', 'No permitir'], defaultId: 1, cancelId: 1, noLink: true,
      title: 'Acceso a una carpeta',
      message: '¿Permitir que appFactyGestión lea y guarde datos en esta carpeta?',
      detail: abs + '\n\nPermitelo solo si es la carpeta de datos que acabas de elegir en appFactyGestión '
        + '(o la que usabas antes de actualizar el programa). La respuesta se recuerda en este equipo.'
    });
    if (r.response !== 0) { rechazadas.add(clave(abs)); return false; }
  }
  raicesUsuario.push(abs);
  guardarPermisos();
  return true;
}

/* ---------------------------------------------------------------- operaciones de disco -------- */
function desdeLaVentana(e) { return !!ventana && e && e.sender === ventana.webContents; }

const OPERACIONES = {
  async stat(ruta) {
    const p = await rutaPermitida(ruta, false);
    try { const st = await fsp.stat(p); return { tipo: st.isDirectory() ? 'dir' : (st.isFile() ? 'file' : 'otro'), size: st.size, mtimeMs: st.mtimeMs }; }
    catch (e) { return null; }
  },
  async existe(ruta) {
    let p;
    try { p = await rutaPermitida(ruta, false); } catch (e) { return false; }
    try { await fsp.stat(p); return true; } catch (e) { return false; }
  },
  async leer(ruta) {
    const p = await rutaPermitida(ruta, false);
    let st;
    try { st = await fsp.stat(p); } catch (e) { throw errorNoEncontrado('No existe el archivo: ' + path.basename(p)); }
    if (!st.isFile()) throw errorNoEncontrado('No es un archivo: ' + path.basename(p));
    const buf = await fsp.readFile(p);
    return { datos: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength), mtimeMs: st.mtimeMs };
  },
  async escribir(ruta, extra) {
    const p = await rutaPermitida(ruta, true);
    const datos = extra && extra.datos;
    if (!(datos instanceof Uint8Array)) throw new TypeError('Datos no validos');
    await fsp.mkdir(path.dirname(p), { recursive: true });
    if (extra.siNoExiste) {
      try { await fsp.stat(p); return true; } catch (e) { /* no existe: se crea */ }
    }
    const tmp = p + '.tmp-al';
    await fsp.writeFile(tmp, Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength));
    await fsp.rename(tmp, p);   // sustitucion atomica
    return true;
  },
  async mkdir(ruta) {
    const p = await rutaPermitida(ruta, false);
    await fsp.mkdir(p, { recursive: true });
    return true;
  },
  async listar(ruta) {
    let p;
    try { p = await rutaPermitida(ruta, false); } catch (e) { return []; }
    let lista = [];
    try { lista = await fsp.readdir(p, { withFileTypes: true }); } catch (e) { return []; }
    return lista.filter(d => d.isDirectory() || d.isFile()).map(d => ({ name: d.name, tipo: d.isDirectory() ? 'dir' : 'file' }));
  },
  async borrar(ruta, extra) {
    const p = await rutaPermitida(ruta, true);
    if (raices().some(r => clave(path.resolve(r)) === clave(p))) throw errorDenegado('No se puede borrar una carpeta autorizada entera');
    await fsp.rm(p, { recursive: !!(extra && extra.recursive), force: true });
    return true;
  },
  async permiso(ruta) {
    try { await rutaPermitida(ruta, false); return 'granted'; } catch (e) { return 'prompt'; }
  }
};

/* ---------------------------------------------------------------- vigilancia de ficheros ------ */
const vigilantes = new Map();   // `${senderId}:${id}` -> {watcher, timer}
async function iniciarVigilancia(e, id, rutaDir, nombre) {
  if (!desdeLaVentana(e)) return;
  let p;
  try { p = await rutaPermitida(rutaDir, false); } catch (err) { return; }
  const k = e.sender.id + ':' + id;
  try {
    const st = { timer: null, watcher: null };
    st.watcher = fs.watch(p, { persistent: false }, (tipo, n) => {
      if (n && path.basename(String(n)) !== nombre) return;
      clearTimeout(st.timer);
      st.timer = setTimeout(() => { try { if (!e.sender.isDestroyed()) e.sender.send('al:watch-evento', id); } catch (x) { /* ventana cerrada */ } }, 1200);
    });
    vigilantes.set(k, st);
  } catch (err) { /* carpetas de red sin vigilancia: queda el sondeo */ }
}
function pararVigilancia(e, id) {
  const k = e.sender.id + ':' + id;
  const st = vigilantes.get(k);
  if (!st) return;
  clearTimeout(st.timer);
  try { st.watcher.close(); } catch (x) { /* ignorar */ }
  vigilantes.delete(k);
}

/* ---------------------------------------------------------------- ventana --------------------- */
function crearMenu() {
  const ver = [
    { role: 'zoomIn', label: 'Aumentar', accelerator: 'CmdOrCtrl+Plus' },
    { role: 'zoomOut', label: 'Reducir', accelerator: 'CmdOrCtrl+-' },
    { role: 'resetZoom', label: 'Tamano normal', accelerator: 'CmdOrCtrl+0' },
    { type: 'separator' },
    { role: 'togglefullscreen', label: 'Pantalla completa' }
  ];
  if (DEPURAR) ver.push({ label: 'Herramientas de desarrollo', accelerator: 'F12', click: () => ventana && ventana.webContents.toggleDevTools() });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'Aplicacion',
      submenu: [
        { label: 'Recargar', accelerator: 'CmdOrCtrl+R', click: () => { if (ventana) cargarApp(); } },   // 2.1: vuelve a comprobar el archivo
        { label: 'Abrir la carpeta de datos', click: () => carpetaTrabajo && shell.openPath(carpetaTrabajo) },
        {
          label: 'Cambiar la carpeta de la aplicacion...',
          click: async () => {
            const r = await dialog.showOpenDialog(ventana, { title: 'Carpeta de appFactyGestión', properties: ['openDirectory'] });
            if (r.canceled || !r.filePaths.length) return;
            if (!tieneApp(r.filePaths[0])) { dialog.showMessageBox(ventana, { type: 'warning', message: 'En esa carpeta no esta ' + HTML_NAME + '.' }); return; }
            guardarCarpetaRecordada(r.filePaths[0]);
            carpetaTrabajo = path.resolve(r.filePaths[0]);
            cargarApp();   // 2.1 (SEC-12): con comprobacion de integridad
          }
        },
        { label: 'Olvidar las carpetas autorizadas', click: async () => {
            const r = await dialog.showMessageBox(ventana, { type: 'question', buttons: ['Olvidar', 'Cancelar'], defaultId: 1, cancelId: 1,
              message: 'Se olvidaran las carpetas de datos autorizadas en este equipo (salvo la de la aplicacion).',
              detail: (raicesUsuario.join('\n') || '(ninguna)') + '\n\nLa proxima vez que la aplicacion las use, se volvera a pedir permiso.' });
            if (r.response === 0) { raicesUsuario = []; guardarPermisos(); }
          } },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' }
      ]
    },
    { label: 'Ver', submenu: ver },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' },
        { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' },
        { role: 'selectAll', label: 'Seleccionar todo' }
      ]
    }
  ]));
}

function urlDeLaApp() { return pathToFileURL(path.join(carpetaTrabajo, HTML_NAME)).href; }
function esLaApp(url) {
  try { const u = new URL(url); u.hash = ''; u.search = ''; return clave(decodeURI(u.href)) === clave(decodeURI(urlDeLaApp())); }
  catch (e) { return false; }
}
// Adjuntos que la aplicacion abre para previsualizar: blob: propios, e imagenes o PDF en data:.
function esAdjuntoPermitido(url) {
  return /^blob:/i.test(url) || /^data:(image\/(png|jpe?g|gif|webp|bmp)|application\/pdf)[;,]/i.test(url);
}
const PREFERENCIAS_HIJA = { sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, plugins: true, spellcheck: false, devTools: DEPURAR };

async function crearVentana() {
  carpetaTrabajo = await resolverCarpetaTrabajo();
  if (!carpetaTrabajo) { app.quit(); return; }
  if (!(await verificarHtml(path.join(carpetaTrabajo, HTML_NAME)))) { app.quit(); return; }   // 2.1 (SEC-12)
  cargarPermisos();

  ventana = new BrowserWindow({
    width: 1500, height: 950, minWidth: 1024, minHeight: 640,
    backgroundColor: '#f5f1ea',
    show: false,
    icon: path.join(__dirname, 'icono.ico'),
    title: 'appFactyGestión',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // v2 (SEC-03): la pagina no ve el precargador
      sandbox: true,            // v2: sin Node.js en la pagina ni en el precargador
      nodeIntegration: false,
      webSecurity: true,        // la pagina no hace peticiones fuera de su origen
      plugins: true,            // visor de PDF de Chromium en las ventanas de adjuntos
      spellcheck: false,
      devTools: DEPURAR
    }
  });

  ventana.once('ready-to-show', () => { ventana.maximize(); ventana.show(); });
  ventana.on('closed', () => { ventana = null; });
  ventana.on('page-title-updated', e => { e.preventDefault(); ventana.setTitle('appFactyGestión' + (htmlVerificado && htmlVerificado.version ? '  ·  PJLR ' + htmlVerificado.version : '')); });

  // Al cerrar: la pagina vuelca a la carpeta lo pendiente (maximo 25 s) y luego se cierra de verdad.
  let cerrandoOk = false;
  ventana.on('close', e => {
    if (cerrandoOk || !ventana) return;
    e.preventDefault();
    const fin = () => { if (cerrandoOk) return; cerrandoOk = true; try { ventana && ventana.destroy(); } catch (x) { /* ya cerrada */ } };
    const limite = setTimeout(fin, 25000);
    ventana.webContents.executeJavaScript('(window.__appFactyAlCerrar ? window.__appFactyAlCerrar() : Promise.resolve(true))', true)
      .catch(() => {}).finally(() => { clearTimeout(limite); fin(); });
  });

  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (esAdjuntoPermitido(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1150, height: 880, backgroundColor: '#ffffff', autoHideMenuBar: true,
          icon: path.join(__dirname, 'icono.ico'),
          webPreferences: PREFERENCIAS_HIJA   // sin precargador: el adjunto no llega al disco
        }
      };
    }
    if (/^file:/i.test(url)) {
      // Enlaces file: a una carpeta: solo CARPETAS, en el Explorador (nunca se ejecuta un fichero).
      try {
        const u = new URL(url);
        const p = decodeURIComponent(u.pathname).replace(/\//g, path.sep);
        const ruta = u.hostname ? ('\\\\' + u.hostname + p) : (ES_WINDOWS ? p.replace(/^\\/, '') : p);
        esCarpeta(ruta).then(ok => { if (ok) shell.openPath(ruta); });
      } catch (e) { /* URL no valida */ }
      return { action: 'deny' };
    }
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  ventana.webContents.on('will-navigate', (e, url) => {
    if (esLaApp(url)) return;   // recargar la propia aplicacion
    e.preventDefault();
    if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
  });
  ventana.webContents.on('will-redirect', (e, url) => { if (!esLaApp(url)) e.preventDefault(); });

  // Descargas (ZIP, CSV, adjuntos): se pregunta donde guardar, proponiendo la carpeta de Descargas.
  ventana.webContents.session.on('will-download', (ev, item) => {
    item.setSaveDialogOptions({ title: 'Guardar ' + item.getFilename(), defaultPath: path.join(app.getPath('downloads'), item.getFilename()) });
  });

  // Permisos del navegador: solo copiar al portapapeles y pantalla completa.
  const ses = ventana.webContents.session;
  const PERMITIDOS = new Set(['clipboard-sanitized-write', 'fullscreen']);
  ses.setPermissionRequestHandler((wc, permiso, cb) => cb(PERMITIDOS.has(permiso)));
  ses.setPermissionCheckHandler((wc, permiso) => PERMITIDOS.has(permiso));

  ventana.webContents.on('did-fail-load', (e, code, desc, url) => {
    if (code === -3) return;
    dialog.showErrorBox('No se pudo abrir la aplicacion',
      'No se ha podido cargar:\n' + url + '\n\n' + desc + ' (' + code + ')\n\n' +
      'Comprueba que ' + HTML_NAME + ' sigue en:\n' + carpetaTrabajo);
  });

  ventana.loadFile(path.join(carpetaTrabajo, HTML_NAME));
}

/* ---------------------------------------------------------------- arranque -------------------- */
if (!app.requestSingleInstanceLock()) {
  app.whenReady().then(() => {
    dialog.showMessageBoxSync({
      type: 'info', title: 'appFactyGestión ya esta abierta', buttons: ['Entendido'],
      message: 'appFactyGestión ya se esta ejecutando en este equipo.',
      detail: 'Se ha traido al frente la ventana que ya estaba abierta. Solo puede haber una a la vez, '
        + 'porque dos ventanas sobre los mismos datos acabarian pisandose.'
        + '\n\nSi no ves ninguna ventana, busca "appFactyGestión" en la barra de tareas, o '
        + 'ciérralo desde el Administrador de tareas y vuelve a abrirlo.'
    });
    app.quit();
  });
} else {
  app.on('second-instance', () => {
    if (!ventana) return;
    if (ventana.isMinimized()) ventana.restore();
    ventana.focus();
  });

  // Cualquier otra ventana o vista que llegue a crearse: ni webviews ni navegacion fuera.
  app.on('web-contents-created', (ev, wc) => {
    wc.on('will-attach-webview', e => e.preventDefault());
    if (ventana && wc === ventana.webContents) return;
    // 1.0: la ventana principal se crea ANTES de que «ventana» tenga valor, asi que se comprueba en
    // el momento de navegar (si no, se bloquearia tambien su propia recarga tras importar un ZIP).
    wc.on('will-navigate', (e, url) => { if (ventana && wc === ventana.webContents) return; if (!esAdjuntoPermitido(url)) e.preventDefault(); });
    wc.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  });

  ipcMain.on('al:carpeta-app-sync', e => { e.returnValue = desdeLaVentana(e) ? carpetaTrabajo : ''; });
  ipcMain.handle('al:carpeta-app', e => desdeLaVentana(e) ? carpetaTrabajo : '');
  ipcMain.handle('al:elegir-carpeta', async (e, titulo) => {
    if (!desdeLaVentana(e)) return '';
    const r = await dialog.showOpenDialog(ventana, { title: String(titulo || 'Selecciona una carpeta').slice(0, 200), properties: ['openDirectory'] });
    if (r.canceled || !r.filePaths.length) return '';
    const elegida = path.resolve(r.filePaths[0]);
    if (rutaProhibida(elegida)) {
      await dialog.showMessageBox(ventana, { type: 'warning', message: 'Esa carpeta no se puede usar para los datos.',
        detail: elegida + '\n\nElige una carpeta concreta (por ejemplo C:\\appFactyGestión), no la raiz de una unidad, Windows, Archivos de programa ni tu carpeta de usuario entera.' });
      return '';
    }
    await autorizarCarpeta(elegida, false);   // elegida por el usuario en el explorador: queda autorizada
    return elegida;
  });
  ipcMain.handle('al:autorizar', async (e, ruta) => desdeLaVentana(e) ? autorizarCarpeta(ruta, true) : false);
  ipcMain.handle('al:fs', async (e, op, ruta, extra) => {
    if (!desdeLaVentana(e)) throw errorDenegado();
    const f = Object.prototype.hasOwnProperty.call(OPERACIONES, op) ? OPERACIONES[op] : null;
    if (!f) throw errorDenegado('Operacion no permitida');
    try { return await f(ruta, extra || {}); }
    catch (err) {
      // Los errores cruzan el IPC como texto: se codifica el tipo para que la pagina lo reconstruya.
      throw new Error('[' + ((err && err.name) || 'Error') + '] ' + ((err && err.message) || String(err)));
    }
  });
  ipcMain.on('al:watch-inicio', (e, id, rutaDir, nombre) => { iniciarVigilancia(e, String(id), rutaDir, String(nombre || '')); });
  ipcMain.on('al:watch-fin', (e, id) => pararVigilancia(e, String(id)));

  app.whenReady().then(() => {
    instalarProtocoloFile();   // 2.1 (SEC-12)
    crearMenu();
    return crearVentana();
  }).catch(err => {
    dialog.showErrorBox('appFactyGestión no ha podido arrancar', String((err && err.stack) || err || 'Error desconocido'));
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) crearVentana(); });
}
