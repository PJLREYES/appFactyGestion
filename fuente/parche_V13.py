# -*- coding: utf-8 -*-
"""appFactyGestión V12 -> V13 · Presentación de modelos en la AEAT y envío de datos a appFiscal
Uso: python parche_V13.py entrada.html salida.html   (usa presentacion_V13.js, en esta misma carpeta)
"""
import os
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8', newline='').read()
crlf = '\r\n' in h
h = h.replace('\r\n', '\n')
MOD = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'presentacion_V13.js'), encoding='utf-8').read()


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


rep('<meta name="pjlr-version" content="V12">', '<meta name="pjlr-version" content="V13">')
rep('<title>appFactyGestión · PJLR V12</title>', '<title>appFactyGestión · PJLR V13</title>')
rep("version: 'V12', fecha: '16/12/2026'", "version: 'V13', fecha: '23/12/2026'")

# Módulo, delante de «Modelos y presentaciones»
rep('/* ═══ MODELOS Y PRESENTACIONES (calendario fiscal del titular) ═══ */', MOD + '\n/* ═══ MODELOS Y PRESENTACIONES (calendario fiscal del titular) ═══ */')

# Menú
rep("['modelos', '⚖', 'Modelos y presentaciones'],", "['modelos', '⚖', 'Modelos y presentaciones'], ['aeat', '⇧', 'Presentación en la AEAT'],")
rep("['libros', '≡', 'Libros registro']] }", "['libros', '≡', 'Libros registro'], ['appfiscal', '⇨', 'Enviar a appFiscal']] }")

# Accesos desde Liquidaciones y desde Modelos y presentaciones
for m in ('303', '130'):
    rep(f"""<button class="btn sm" onclick="borrador{m}(${{y}},${{q}})">🖨 Imprimir modelo</button>""",
        f"""<button class="btn sm" onclick="PRES.abrir('{m}',${{y}},${{q}})">⇧ Presentar en la AEAT</button><button class="btn sm" onclick="borrador{m}(${{y}},${{q}})">🖨 Imprimir modelo</button>""")
rep("""<button class="btn sm" onclick="borrador390(${y})">🖨 Modelo 390</button>""",
    """${(t.modelos || []).some(m => m.codigo === '390' && m.activo) ? `<button class="btn sm" onclick="PRES.abrir('390',${y},0)">⇧ Presentar 390</button>` : ''}<button class="btn sm" onclick="borrador390(${y})">🖨 Modelo 390</button>""")
rep("""onclick="verModeloAEAT('${c.codigo}',${c.anio},${c.periodo})">📄 Ver</button>`""",
    """onclick="verModeloAEAT('${c.codigo}',${c.anio},${c.periodo})">📄 Ver</button><button class="btn sm" onclick="PRES.abrir('${c.codigo}',${c.anio},${c.periodo})">⇧ Presentar en la AEAT</button>`""")

# Editar la presentación a mano conserva el justificante anotado por el asistente
rep("t.presentaciones[k] = { presentado: !!r.presentado,", "t.presentaciones[k] = { ...p, presentado: !!r.presentado,")

# El borrador ya no es la única vía
rep('BORRADOR INFORMATIVO · no válido para su presentación · trasládelo a la Sede electrónica de la AEAT', 'BORRADOR INFORMATIVO · no válido para su presentación · el fichero oficial se genera en «Presentación en la AEAT»')

rep("""  <div class="card"><h3>Novedades de la V12 · Modelos con el formato de la AEAT</h3>""",
    """  <div class="card"><h3>Novedades de la V13 · Presentación en la AEAT y envío a appFiscal</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Nuevo apartado <b>Fiscal → Presentación en la AEAT</b>: un asistente de seis pasos revisa las casillas, comprueba los datos y genera el <b>fichero oficial</b> de los modelos 303, 130 y 390 para importarlo en la Sede. También se abre desde Liquidaciones y desde Modelos y presentaciones.</li>
  <li>La firma y el envío se hacen en la Sede con tu certificado o Cl@ve. Generar el fichero no marca el modelo como presentado: eso se anota en el último paso, con el número de justificante.</li>
  <li>Nuevo apartado <b>Fiscal → Enviar a appFiscal</b>: descarga una copia con las facturas, gastos, bienes y subvenciones del titular para restaurarla en Gestor Fiscal, o ficheros CSV de ventas y gastos.</li></ul></div>
  <div class="card"><h3>Novedades de la V12 · Modelos con el formato de la AEAT</h3>""")

if crlf:
    h = h.replace('\n', '\r\n')
open(dst, 'w', encoding='utf-8', newline='').write(h)
print('OK', len(h))
