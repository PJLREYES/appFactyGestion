/* ESCRITORIO · cuando se abre en la ventana de escritorio (appFactyGestion.exe) el precargador expone
   window.appFactyBridge y con él se construyen handles de carpeta/fichero con la interfaz de la
   File System Access API (adaptado de AppLucia V42+). */
const ESCRITORIO = !!(window.appFactyBridge && window.appFactyBridge.escritorio);
function _escErr(e){
  const m = /\[(\w+Error)\]\s*([\s\S]*)$/.exec(String(e && e.message || e));
  const x = new Error(m ? m[2] : String(e && e.message || e)); x.name = m ? m[1] : ((e && e.name) || 'Error'); return x;
}
async function _escFs(op, ruta, extra){
  try{ return await window.appFactyBridge.fs(op, ruta, extra||{}); }catch(e){ throw _escErr(e); }
}
function _escUnir(dir, nombre){
  if(!nombre || /[\\/:*?"<>|]/.test(nombre) || nombre==='.' || nombre==='..'){ const e=new TypeError('Nombre no válido: '+nombre); throw e; }
  const sep = (dir.indexOf('\\')===-1 && dir.indexOf('/')!==-1) ? '/' : '\\';
  return dir.replace(/[\\/]+$/,'') + sep + nombre;
}
function _escNombre(ruta){ const s=String(ruta).replace(/[\\/]+$/,''); return s.slice(Math.max(s.lastIndexOf('\\'), s.lastIndexOf('/'))+1) || s; }
class EscFileHandle{
  constructor(ruta){ this.kind='file'; this.name=_escNombre(ruta); this._ruta=ruta; this._escritorio=true; }
  async getFile(){
    const r = await _escFs('leer', this._ruta);
    return new File([r.datos], this.name, { lastModified: Math.round(r.mtimeMs||Date.now()) });
  }
  async createWritable(){
    const ruta=this._ruta, partes=[];
    const aBytes = async d => {
      if(d==null) return new Uint8Array(0);
      if(typeof d==='string') return new TextEncoder().encode(d);
      if(d instanceof Blob) return new Uint8Array(await d.arrayBuffer());
      if(d instanceof ArrayBuffer) return new Uint8Array(d);
      if(ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
      if(typeof d==='object' && d.type==='write') return aBytes(d.data);
      return new TextEncoder().encode(String(d));
    };
    return {
      async write(d){ partes.push(await aBytes(d)); },
      async truncate(){ /* se reescribe entero al cerrar */ },
      async abort(){ partes.length=0; },
      async close(){
        const total=partes.reduce((s,x)=>s+x.byteLength,0), buf=new Uint8Array(total); let o=0;
        for(const x of partes){ buf.set(x,o); o+=x.byteLength; }
        await _escFs('escribir', ruta, { datos: buf });
      }
    };
  }
  async queryPermission(){ return _escFs('permiso', this._ruta); }
  async requestPermission(){ return (await this.queryPermission())==='granted' ? 'granted' : 'denied'; }
  async isSameEntry(o){ return !!o && o._ruta && o._ruta.toLowerCase()===this._ruta.toLowerCase(); }
}
class EscDirHandle{
  constructor(ruta){ this.kind='directory'; this.name=_escNombre(ruta); this._ruta=ruta; this._escritorio=true; }
  async queryPermission(){ return _escFs('permiso', this._ruta); }
  async requestPermission(){
    if((await this.queryPermission())==='granted') return 'granted';
    try{ return (await window.appFactyBridge.autorizar(this._ruta)) ? 'granted' : 'denied'; }catch(_){ return 'denied'; }
  }
  async getDirectoryHandle(nombre, opts){
    const r=_escUnir(this._ruta, nombre), st=await _escFs('stat', r);
    if(st && st.tipo!=='dir'){ const e=new Error('No es una carpeta: '+nombre); e.name='TypeMismatchError'; throw e; }
    if(!st){
      if(!(opts && opts.create)){ const e=new Error('No existe la carpeta: '+nombre); e.name='NotFoundError'; throw e; }
      await _escFs('mkdir', r);
    }
    return new EscDirHandle(r);
  }
  async getFileHandle(nombre, opts){
    const r=_escUnir(this._ruta, nombre), st=await _escFs('stat', r);
    if(st && st.tipo!=='file'){ const e=new Error('No es un archivo: '+nombre); e.name='TypeMismatchError'; throw e; }
    if(!st){
      if(!(opts && opts.create)){ const e=new Error('No existe el archivo: '+nombre); e.name='NotFoundError'; throw e; }
      await _escFs('escribir', r, { datos:new Uint8Array(0), siNoExiste:true });
    }
    return new EscFileHandle(r);
  }
  async removeEntry(nombre, opts){
    const r=_escUnir(this._ruta, nombre);
    if(!(await _escFs('existe', r))){ const e=new Error('No existe: '+nombre); e.name='NotFoundError'; throw e; }
    await _escFs('borrar', r, { recursive: !!(opts && opts.recursive) });
  }
  async *entries(){
    const lista = await _escFs('listar', this._ruta);
    for(const it of lista){ const r=_escUnir(this._ruta, it.name); yield [it.name, it.tipo==='dir' ? new EscDirHandle(r) : new EscFileHandle(r)]; }
  }
  async *values(){ for await (const [,h] of this.entries()) yield h; }
  async *keys(){ for await (const [n] of this.entries()) yield n; }
  [Symbol.asyncIterator](){ return this.entries(); }
  async isSameEntry(o){ return !!o && o._ruta && o._ruta.toLowerCase()===this._ruta.toLowerCase(); }
}
if(ESCRITORIO){
  window.showDirectoryPicker = async function(){
    const ruta = await window.appFactyBridge.pickDirectory('Selecciona la carpeta de appFactyGestión (C:\\appFactyGestión)');
    if(!ruta){ const e=new Error('Cancelado por el usuario'); e.name='AbortError'; throw e; }
    return new EscDirHandle(ruta);
  };
  document.documentElement.classList.add('escritorio');
}
