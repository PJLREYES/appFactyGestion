const fs=require('fs'),path=require('path'),crypto=require('crypto');
const MIGR=require('../src/migr.js'),F=require('../src/fiscal.js');
const env={sha256:async b=>crypto.createHash('sha256').update(b).digest('hex'),b64decode:s=>new Uint8Array(Buffer.from(s,'base64')),
  mime:n=>/\.pdf$/i.test(n||'')?'application/pdf':/\.png$/i.test(n||'')?'image/png':/\.jpe?g$/i.test(n||'')?'image/jpeg':'application/octet-stream',ahora:()=>new Date().toISOString()};
function leerDir(base){const o={};(function w(d,rel){for(const f of fs.readdirSync(d)){const p=path.join(d,f),r=rel?rel+'/'+f:f;if(fs.statSync(p).isDirectory())w(p,r);else o[r]=new Uint8Array(fs.readFileSync(p));}})(base,'');return o;}
(async()=>{
  const lz='/home/claude/src/zl', lj=JSON.parse(fs.readFileSync(lz+'/datos/agente_redisenado_2026-11-07_sin_adjuntos.json'));
  const lfiles=leerDir(lz);
  const store=MIGR.almacenAdjuntos(env);
  const rL=await MIGR.desdeAppLucia(lj,lfiles,env,{store,smiVigente:F.CFG_FISCAL.reta.smiAnual});
  const aj=JSON.parse(fs.readFileSync('/home/claude/src/za/datos/arrendamientos_2026-11-07.json'));
  const afiles={}; const mb='/mnt/user-data/uploads/AppFacturaciónPJLR/modelos'; for(const y of fs.readdirSync(mb)) for(const f of fs.readdirSync(mb+'/'+y)) afiles['modelos/'+y+'/'+f]=new Uint8Array(fs.readFileSync(mb+'/'+y+'/'+f));
  const rA=await MIGR.desdeArrendamientos(aj,afiles,env,{store});
  let S={_app:'appFactyGestion',_v:1,titulares:[],auth:null};
  MIGR.incorporar(S,rA); MIGR.incorporar(S,rL);
  console.log([...rA.log,...rL.log].join('\n'));
  console.log('adjuntos únicos',store.lista.length, (store.lista.reduce((a,b)=>a+b.size,0)/1e6).toFixed(2)+' MB');
  const tL=S.titulares.find(t=>t.origen.app==='AppLucia'), tA=S.titulares.find(t=>t.origen.app==='Arrendamientos');
  for(const t of [2,3]){const a=F.m303(S,tL.id,2026,t),b=F.m130(S,tL,2026,t);console.log('Lucía',t+'T 303',a.resultado,'(orig',lj.trimestresCerrados['2026_T'+t].resumen.r303+')','130',b.resultado,'(orig',lj.trimestresCerrados['2026_T'+t].resumen.r130+')');}
  for(const y of [2025,2026]) console.log('Arr 303',y,[1,2,3,4].map(t=>F.m303(S,tA.id,y,t).resultado));
  console.log('Renta 2025',JSON.stringify(F.rentaInmuebles(S,tA,2025).map(r=>({ing:r.ingresos,neto:r.neto,ret:r.ret,am:r.am}))));
  console.log('cal',F.calendario(S,tL,[2026]).map(c=>c.clave+(c.presentado?'✓':'')+' '+F.iso(c.plazo)).join(' | '));
  console.log('pres arr',Object.keys(tA.presentaciones).join(','));
  fs.mkdirSync('out',{recursive:true});
  const adjMeta=store.lista.map(a=>({id:a.id,nombre:a.nombre,tipo:a.tipo,size:a.size,hash:a.hash}));
  fs.writeFileSync('out/estado_migrado.json',JSON.stringify({...S,_adjuntos:adjMeta},null,1));
  const dir='out/adj'; fs.mkdirSync(dir,{recursive:true}); store.lista.forEach(a=>fs.writeFileSync(dir+'/'+a.id,a.bytes));
  console.log('JSON',(fs.statSync('out/estado_migrado.json').size/1e3).toFixed(0)+' KB');
})();
