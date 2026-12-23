import re
s=open('v4.html',encoding='utf-8').read()
def R(a,b,n=1):
    global s
    c=s.count(a); assert c==n,(c,a[:90]); s=s.replace(a,b)
# 1. colecciones
R("const COLECCIONES = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda'];",
  "const COLECCIONES = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes'];")
R("const COLS = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda'];",
  "const COLS = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda', 'bienes'];")
# incorporar legado: no borrar colecciones que el origen no trae (p. ej. bienes)
R("""    COLECCIONES.forEach(k => {
      const nuevos = arr(res.colecciones[k]);""","""    COLECCIONES.forEach(k => {
      if (!Array.isArray(res.colecciones[k])) return;   // el origen no trae esta colección (p. ej. bienes): se conserva la actual
      const nuevos = arr(res.colecciones[k]);""")
# 2. tabla fiscal
R("""    catGastoArr: {
      fin:""","""    // Tabla de amortización simplificada (Orden 27/03/1998, BOE 28/03/1998): EDS (art. 30.1ª RIRPF) y muebles cedidos en arrendamiento (art. 14.2.b RIRPF)
    amortizacion: {
      vigencia: '1998-01-01', revisado: '2026-11-08',
      norma: 'Tabla de amortización simplificada · Orden de 27/03/1998 (BOE 28/03/1998) · art. 30.1ª y 14.2.b RIRPF',
      grupos: {
        edif: { n: 'Edificios y otras construcciones', coef: 3, anios: 68 },
        inst: { n: 'Instalaciones, mobiliario, enseres y resto del inmovilizado material', coef: 10, anios: 20 },
        maq: { n: 'Maquinaria', coef: 12, anios: 18 },
        trans: { n: 'Elementos de transporte', coef: 16, anios: 14 },
        info: { n: 'Equipos para tratamiento de la información y sistemas y programas informáticos', coef: 26, anios: 10 },
        util: { n: 'Útiles y herramientas', coef: 30, anios: 8 }
      }
    },
    catGastoArr: {
      fin:""")
R("""      serv: { n: 'Servicios de terceros (administración, gestoría, abogados…)' }, otro: { n: 'Otros gastos deducibles' },""",
  """      serv: { n: 'Servicios de terceros (administración, gestoría, abogados…)' }, amort: { n: 'Amortización de muebles y enseres cedidos (art. 14.2.b RIRPF)' }, otro: { n: 'Otros gastos deducibles' },""")
R("""tel: { n: 'Telefonía e internet' }, mat: { n: 'Material de oficina y consumibles' }, fin: { n: 'Gastos financieros' }, otro:""",
  """tel: { n: 'Telefonía e internet' }, mat: { n: 'Material de oficina y consumibles' }, fin: { n: 'Gastos financieros' }, amort: { n: 'Amortizaciones del inmovilizado' }, otro:""")
# 3. menú y contador
R("""['gastos', '◁', 'Gastos y pagos'], ""","""['gastos', '◁', 'Gastos y pagos'], ['amortizaciones', '▥', 'Amortizaciones'], """)
R("""  return { modelos: modPend, vencimientos: venc + modPend, facturas: fxVenc, agenda: ag };""",
  """  return { modelos: modPend, vencimientos: venc + modPend, facturas: fxVenc, agenda: ag, amortizaciones: AMORT.pendientes(t) };""")
# 4. gastos: etiqueta y acción de alta como bien
R("""      { h: 'Concepto', v: g => `${esc(g.concepto)}${g.cat && C[g.cat] ? `<div class="xs muted">${esc(C[g.cat].n)}</div>` : ''}` },""",
  """      { h: 'Concepto', v: g => `${esc(g.concepto)}${g.amort ? ' <span class="bdg gold">amortización</span>' : ''}${bienDeGasto(g) ? ' <span class="bdg info" title="Compra de un bien amortizable">inmovilizado</span>' : ''}${g.cat && C[g.cat] ? `<div class="xs muted">${esc(C[g.cat].n)}</div>` : ''}` },""")
R("""acciones: g => `<button class="ib" title="Editar" onclick="editarGasto('${g.id}')">✎</button><button class="ib" title="Duplicar (p. ej. cuota mensual)" onclick="duplicarGasto('${g.id}')">⧉</button><button class="ib del" title="Eliminar" onclick="borrarGasto('${g.id}')">🗑</button>` })}</div>`;""",
  """acciones: g => `<button class="ib" title="Editar" onclick="editarGasto('${g.id}')">✎</button><button class="ib" title="Duplicar (p. ej. cuota mensual)" onclick="duplicarGasto('${g.id}')">⧉</button>${g.amort ? (porId('bienes', g.amort.bienId) ? `<button class="ib" title="Ver el bien amortizado" onclick="ir('amortizaciones');cuadroBien('${g.amort.bienId}')">▥</button>` : '') : bienDeGasto(g) ? `<button class="ib" title="Ver el bien amortizable" onclick="ir('amortizaciones');editarBien('${bienDeGasto(g).id}')">▥</button>` : `<button class="ib" title="Dar de alta como bien amortizable" onclick="bienDesdeGasto('${g.id}')">▥</button>`}<button class="ib del" title="Eliminar" onclick="borrarGasto('${g.id}')">🗑</button>` })}</div>`;""")
R("""function duplicarGasto(id) {""","""const bienDeGasto = g => S.bienes.find(b => b.gastoId === g.id) || null;
function duplicarGasto(id) {""")
# duplicar un gasto de amortización no debe copiar el vínculo
R("""editarGasto(null, { ...clone(g), id: '', fecha: n, vence: g.vence ? sumarMeses(g.vence, 1) : '', estado: 'pendiente', fechaPago: '', adjunto: null }); }""",
  """const c = clone(g); delete c.amort; editarGasto(null, { ...c, id: '', fecha: n, vence: g.vence ? sumarMeses(g.vence, 1) : '', estado: 'pendiente', fechaPago: '', adjunto: null }); }""")
# 5. versión y novedades
R("version: 'V4', fecha: '07/11/2026'","version: 'V5', fecha: '08/11/2026'")
R("""  <div class="card"><h3>Uso diario</h3>""","""  <div class="card"><h3>Novedades de la V5 · Amortizaciones</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Nueva sección <b>Facturación → Amortizaciones</b> (lo mejor de Amortizaciones PJLR): registro de bienes con su factura, <b>cuadro de amortización</b> imprimible e informe anual.</li>
  <li>Tabla de amortización simplificada (Orden 27/03/1998) con coeficiente mínimo y máximo por grupo; cálculo diario y tope en la base amortizable.</li>
  <li><b>⚙ Generar gastos</b>: crea el gasto de amortización del periodo (por trimestre en actividad económica, por año en arrendamiento) sin duplicarlo; entra en el 130 y la Renta. En arrendamiento solo cuenta los días arrendados.</li>
  <li>Desde <b>Gastos y pagos</b>, botón derecho → «Dar de alta como bien amortizable»: la compra pasa a no deducible en IRPF (su IVA sigue en el 303).</li>
  <li>Importación de los bienes de Amortizaciones PJLR (empresa_….json o copia .zip, con sus facturas).</li></ul></div>
  <div class="card"><h3>Uso diario</h3>""")
R("<title>appFactyGestión · PJLR V4</title>","<title>appFactyGestión · PJLR V5</title>")
R("<!-- appFactyGestión PJLR V4 · 07/11/2026 ·","<!-- appFactyGestión PJLR V5 · 08/11/2026 · módulo de Amortizaciones ·")
# 6. insertar el módulo antes de la sección VISTAS (2/3)
mod=open('src/amortizaciones.js',encoding='utf-8').read()
assert '</script' not in mod.lower()
anc="/* ═══ MAESTROS: clientes, proveedores, inmuebles, contratos (CRUD genérico) ═══ */"
R(anc, mod+"\n"+anc)
open('build/appFactyGestión.html','w',encoding='utf-8').write(s)
print('ok', len(s))
