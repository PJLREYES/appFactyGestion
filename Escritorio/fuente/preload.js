/* =============================================================================================
   appFactyGestión - precargador (1.0.0, mismo esquema que Gestor Fiscal 2.0 / SEC-03)
   ---------------------------------------------------------------------------------------------
   Se ejecuta AISLADO (contextIsolation + sandbox): no tiene acceso al disco ni a Node.js. Solo
   expone a la pagina, en window.appFactyBridge, unas funciones que piden cada operacion al proceso
   principal (main.js), que comprueba que la ruta esta dentro de una carpeta autorizada.

   appFactyGestión.html (V42 o posterior) construye con ellas unos «handle» de carpeta y fichero con la
   misma interfaz que la File System Access API del navegador (getDirectoryHandle, getFileHandle,
   createWritable, values, removeEntry...), asi que su codigo de copias y sincronizacion no cambia.
   ============================================================================================= */

const { contextBridge, ipcRenderer } = require('electron');

const appFolder = ipcRenderer.sendSync('al:carpeta-app-sync') || '';

const vigilancias = new Map();
let siguienteId = 1;
ipcRenderer.on('al:watch-evento', (e, id) => {
  const cb = vigilancias.get(String(id));
  if (cb) { try { cb(); } catch (x) { /* el error es de la pagina */ } }
});

contextBridge.exposeInMainWorld('appFactyBridge', {
  version: 1,
  escritorio: true,
  appFolder,
  // op: stat | existe | leer | escribir | mkdir | listar | borrar | permiso
  fs: (op, ruta, extra) => ipcRenderer.invoke('al:fs', String(op), String(ruta), extra || {}),
  autorizar: ruta => ipcRenderer.invoke('al:autorizar', String(ruta || '')),
  pickDirectory: titulo => ipcRenderer.invoke('al:elegir-carpeta', titulo ? String(titulo) : '').catch(() => ''),
  watch: (rutaDir, nombreFichero, alCambiar) => {
    if (typeof alCambiar !== 'function') return () => {};
    const id = String(siguienteId++);
    vigilancias.set(id, alCambiar);
    ipcRenderer.send('al:watch-inicio', id, String(rutaDir || ''), String(nombreFichero || ''));
    return () => { vigilancias.delete(id); ipcRenderer.send('al:watch-fin', id); };
  }
});
