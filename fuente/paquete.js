// Genera el paquete de migración en el formato de appFactyGestión: carpeta datos/ + ZIP de copia
const fs=require('fs'),path=require('path'),crypto=require('crypto');
global.window=undefined;
const MIGR=require('../src/migr.js'),F=require('../src/fiscal.js'),JSZip=require('../src/jszip.min.js');
const env={sha256:async b=>crypto.createHash('sha256').update(b).digest('hex'),b64decode:s=>new Uint8Array(Buffer.from(s,'base64')),mime:n=>/\.pdf$/i.test(n||'')?'application/pdf':'application/octet-stream',ahora:()=>new Date().toISOString()};
function leerDir(base){const o={};(function w(d,rel){for(const f of fs.readdirSync(d)){const p=path.join(d,f),r=rel?rel+'/'+f:f;if(fs.statSync(p).isDirectory())w(p,r);else o[r]=new Uint8Array(fs.readFileSync(p));}})(base,'');return o;}
const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w.\- ]+/g,'').trim().replace(/\s+/g,'_').slice(0,80)||'archivo';
(async()=>{
  const lj=JSON.parse(fs.readFileSync('/home/claude/src/zl/datos/agente_redisenado_2026-11-07_sin_adjuntos.json'));
  const aj=JSON.parse(fs.readFileSync('/home/claude/src/za/datos/arrendamientos_2026-11-07.json'));
  const afiles={}; const mb='/mnt/user-data/uploads/AppFacturaciónPJLR/modelos'; for(const y of fs.readdirSync(mb)) for(const f of fs.readdirSync(mb+'/'+y)) afiles['modelos/'+y+'/'+f]=new Uint8Array(fs.readFileSync(mb+'/'+y+'/'+f));
  const store=MIGR.almacenAdjuntos(env);
  const rA=await MIGR.desdeArrendamientos(aj,afiles,env,{store,alias:'Arrendamientos · Pedro'});
  const rL=await MIGR.desdeAppLucia(lj,leerDir('/home/claude/src/zl'),env,{store,smiVigente:F.CFG_FISCAL.reta.smiAnual,alias:'Agente comercial · Lucía'});
  const ahora=new Date().toISOString();
  const S={_app:'appFactyGestion',_v:1,creado:ahora,modificado:ahora,titulares:[],auth:{items:[],borrados:[],recuperacion:null},clientes:[],proveedores:[],locales:[],contratos:[],facturas:[],gastos:[],documentos:[],vencimientos:[],agenda:[],ui:{autoBackup:true,autoFacturaDisco:true}};
  MIGR.incorporar(S,rA); MIGR.incorporar(S,rL); S.ui.titular=rA.titular.id;
  S.migracion={fecha:ahora,origen:['AppLucia V43 · backups/AppLucia_backup_2026_11_07_09_17.zip','Facturación PJLR V39 · backups/Arrendamientos_backup_2026_11_07_0917.zip (datos idénticos a Arrendamientos_estado_actual.json)'],log:[...rA.log,...rL.log]};
  const meta=store.lista.map(a=>({id:a.id,nombre:a.nombre,tipo:a.tipo,size:a.size,hash:a.hash,archivo:'adjuntos/'+a.id+'/'+slug(a.nombre)}));
  const out='out/paquete'; fs.rmSync(out,{recursive:true,force:true}); fs.mkdirSync(out+'/datos/adjuntos',{recursive:true}); fs.mkdirSync(out+'/backups',{recursive:true});
  fs.writeFileSync(out+'/datos/appFactyGestion_estado.json',JSON.stringify({...S,_adjuntos:meta}));
  store.lista.forEach(a=>fs.writeFileSync(out+'/datos/adjuntos/'+a.id,a.bytes));
  const zip=new JSZip(); store.lista.forEach((a,i)=>zip.file(meta[i].archivo,a.bytes,{compression:'STORE'}));
  zip.file('datos/appFactyGestion.json',JSON.stringify({...S,exportedAt:ahora,_adjuntos:meta},null,1));
  zip.file('LEEME.txt','Copia inicial de appFactyGestión V1 generada por la migración del 07/11/2026 a partir de AppLucia V43 y Facturación PJLR V39.\r\nSe restaura desde «Copias y carpeta → Restaurar e importar».');
  fs.writeFileSync(out+'/backups/appFactyGestion_migracion_2026_11_07.zip',await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}));
  console.log(S.migracion.log.join('\n')); console.log('titulares',S.titulares.map(t=>t.alias+' '+t.id), 'usuarios',S.auth.items.map(u=>u.usuario+'/'+u.rol+'/'+JSON.stringify(u.titulares)),'rec',!!S.auth.recuperacion);
  console.log('adjuntos',meta.length,'zip',(fs.statSync(out+'/backups/appFactyGestion_migracion_2026_11_07.zip').size/1e6).toFixed(1)+'MB');
  // perdidos?
  const perd=JSON.stringify(S).match(/"perdido":"[^"]+"/g); console.log('perdidos',perd||'ninguno');
})();
