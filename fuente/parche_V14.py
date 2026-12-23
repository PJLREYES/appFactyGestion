# -*- coding: utf-8 -*-
"""appFactyGestión V13 -> V14 · Página 04 del Modelo 303 (información anual del 4T para exonerados del 390)
Uso: python parche_V14.py entrada.html salida.html
Diseño: DR303e26v101.xlsx (hoja DP30304, 998 posiciones). Contenido: instrucciones del 303, 02-12 y 2T-4T de 2026.
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8', newline='').read()
crlf = '\r\n' in h
h = h.replace('\r\n', '\n')


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


rep('<meta name="pjlr-version" content="V13">', '<meta name="pjlr-version" content="V14">')
rep('<title>appFactyGestión · PJLR V13</title>', '<title>appFactyGestión · PJLR V14</title>')
rep("version: 'V13', fecha: '23/12/2026'", "version: 'V14', fecha: '23/12/2026'")

# Cálculo: volumen anual de operaciones, sumando los cuatro trimestres
rep("  const CAS130 = [['01', 'P'],", """  // Página 04: volumen anual de operaciones. Con criterio de caja va en la 81 (devengo del art. 75 LIVA) y no en la 80.
  function anual303(t, y, caja) {
    const T4 = [1, 2, 3, 4].map(q => cas303(t, y, q, {})), sum = f => T4.reduce((s, k) => s + f(k), 0), V = {};
    const rg = sum(k => k.C['01'] + k.C['04'] + k.C['07']); V['80'] = caja ? 0 : rg; V['81'] = caja ? rg : 0;
    V['83'] = sum(k => k.base0); V['88'] = V['80'] + V['81'] + V['83'];
    return { V, sin: T4.flatMap((k, i) => k.sin.map(x => (i + 1) + 'T: ventas al ' + x + ' %')) };
  }
  const CAS130 = [['01', 'P'],""")
rep("    const r = d.res = d.k.C[cod === '303' ? '71' : '19'];",
    """    if (cod === '303' && p === 4 && d.exon) { d.p04 = true; d.acts = actividades(t); const n = anual303(t, y, !!a.caja); Object.assign(d.k.C, n.V); d.k.sinAnual = n.sin; }
    const r = d.res = d.k.C[cod === '303' ? '71' : '19'];""")

# Página 01: la marca de volumen distinto de cero sigue a la casilla 88
rep("q4 && d.exon ? '1' : '0'", "d.p04 ? sn(C['88']) : '0'")

# Página 04
rep("  // La página DID va siempre:", """  // Página 04: solo en el 4T de los exonerados del 390
  const C04 = ['80', '81', '93', '94', '83', '84', '125', '126', '127', '128', '86', '95', '96', '97', '98', '79', '99', '88'];
  function pag303_04(d) {
    const c = [...inicio('303', '04000'), ['Página complementaria', 12, 1, 'B']];
    for (let i = 0; i < 6; i++) { const a = d.acts[i] || {}, p = 13 + 7 * i; c.push(['Clave ' + (i + 1), p, 3, 'An', a.codigo || ''], ['Epígrafe ' + (i + 1), p + 3, 4, 'An', a.codigo ? a.epigrafe : '']); }
    c.push(['Operaciones con terceros (347)', 55, 1, 'An', d.D.decl347 ? 'X' : '']);
    // Porcentajes por territorio: solo para quien tributa a varias Administraciones, y ese caso no está exonerado por arrendamiento
    ['89', '90', '91', '92', '107'].forEach((k, i) => c.push(['Casilla ' + k, 56 + 5 * i, 5, 'Num', 0]));
    C04.forEach((k, i) => c.push(['Casilla ' + k, 81 + 17 * i, 17, 'N', d.k.C[k] || 0]));
    c.push(['Reservado', 387, 600, 'B'], ['Fin', 987, 12, 'K', '</T30304000>']);
    return registro(c, 998);
  }
  // La página DID va siempre:""")
rep("pag303_01(d) + pag303_03(d) + pag303_DID(d)", "pag303_01(d) + pag303_03(d) + (d.p04 ? pag303_04(d) : '') + pag303_DID(d)")
rep("if (s.length !== LARGO[d.cod])", "if (s.length !== LARGO[d.cod] + (d.p04 ? 998 : 0))")

# Validación
i = h.index("      if (d.p === 4 && d.exon) E.push('El titular no tiene activo el Modelo 390. En ese caso")
j = h.index('\n', i)
h = h[:i] + """      if (d.p04) {
        if (d.y !== 2026) E.push('La página 04 del 303 (información anual de los exonerados del 390) solo está comprobada con el diseño de 2026. Para ' + d.y + ' hay que revisar antes el diseño de ese año.');
        const a1 = d.acts[0]; if (!a1.epigrafe) E.push('Falta el epígrafe IAE de la actividad principal (paso 2).');
        d.acts.forEach((x, i) => { if ((i === 0 || x.codigo || x.epigrafe) && !/^(A0[1-5]|B0[1-6]|C)$/.test(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin clave válida, por ejemplo A01 para el arrendamiento de inmuebles (paso 2).'); });
        d.k.sinAnual.forEach(x => E.push('Importe sin casilla en el volumen anual: ' + x + '.'));
        chk(C['88'] === C['80'] + C['81'] + C['83'], 'la casilla 88 no es la suma del volumen de operaciones.');
        A.push('El Modelo 390 no está activo: el fichero declara al titular exonerado y lleva la página 04. En régimen general eso solo vale si su única actividad con IVA es arrendar inmuebles urbanos en territorio común. Si debe presentar el 390, actívalo en «Datos del titular».');
        if (t.actividades.economica) A.push('El titular tiene marcada una actividad económica: comprueba que de verdad está exonerado del 390.');
        if (C['83']) A.push('Hay ' + e2(C['83']) + ' de base al 0 % en el año, declarada como exenta sin derecho a deducción (casilla 83). Comprueba que lo sea.');
        if (C['83'] && (C['80'] || C['81'])) A.push('Hay operaciones con y sin derecho a deducción: puede tocar prorrata (página 05), que la aplicación no calcula. Revísalo en la Sede.');
        if (a1.epigrafe && d.acts.length > 1) I.push('La primera actividad se declara como principal: debe ser la de mayor volumen del año.');
        if (S.bienes.some(b => b.titularId === t.id)) I.push('Las casillas 79 y 99 van a cero. Si en el año vendiste un inmueble o un bien de inversión, complétalas en la Sede.');
      }""" + h[j:]

# Asistente, paso 2
rep("""'109': 'Devoluciones acordadas (rectificativa)', '71': 'Resultado de la liquidación' },""", """'109': 'Devoluciones acordadas (rectificativa)', '71': 'Resultado de la liquidación', '80': 'Año: operaciones en régimen general', '81': 'Año: operaciones con criterio de caja', '83': 'Año: operaciones exentas sin derecho a deducción', '88': 'Año: volumen total de operaciones' },""")
rep("'69', '70', '109', '71'] :", "'69', '70', '109', '71', '80', '81', '83', '88'] :")
rep("(C[k] || FIJAS[d.cod].includes(k))", "(C[k] || FIJAS[d.cod].includes(k) || (k === '88' && d.p04))")
rep("    if (d.cod === '390') f += d.acts.map(", "    if (d.p04) f += '<div class=\"c12 hint\" style=\"grid-column:1/-1\"><b>Información anual (página 04)</b>, por estar exonerado del 390.</div>';\n    if (d.cod === '390' || d.p04) f += d.acts.map(")
rep("h: i ? '' : 'La del 036, por ejemplo A03.'", "h: i ? '' : d.p04 ? 'A01 si es arrendamiento.' : 'La del 036, por ejemplo A03.'")
rep("    if (d.cod === '390') a.acts = d.acts.map(", "    if (d.cod === '390' || d.p04) a.acts = d.acts.map(")
rep("      if (d.cod === '390') { D.decl347 = v('d347'); return; }", "      if (d.cod === '390' || d.p04) D.decl347 = v('d347'); if (d.cod === '390') return;")

# El borrador impreso coloca el volumen en la misma casilla que el fichero
rep("c: [['80', rgA]] }", "c: [['80', (t.aeat || {}).caja ? '' : rgA]] }")
rep("c: [['81', '']] }", "c: [['81', (t.aeat || {}).caja ? rgA : '']] }")

rep('  <div class="card"><h3>Novedades de la V13 ·', """  <div class="card"><h3>Novedades de la V14 · Información anual en el 303 del 4T</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>El fichero del <b>303 del 4T</b> incluye la <b>página 04</b> cuando el titular no tiene activo el Modelo 390: actividades con su clave y epígrafe, marca del 347 y volumen anual de operaciones.</li>
  <li>Las claves se rellenan en el paso 2 del asistente (A01 para el arrendamiento de inmuebles). De momento vale para el ejercicio 2026.</li></ul></div>
  <div class="card"><h3>Novedades de la V13 ·""")

if crlf:
    h = h.replace('\n', '\r\n')
open(dst, 'w', encoding='utf-8', newline='').write(h)
print('OK', len(h))
