# -*- coding: utf-8 -*-
"""appFactyGestión V11 -> V12 · Modelos 303, 130 y 390 con el formato de la AEAT
- Formularios con la maquetación de la AEAT: cabecera con el número de modelo, identificación,
  devengo, apartados y casillas numeradas con su código oficial (303 2026, 130 y 390).
- Se ven dentro de «Liquidaciones trimestrales» (vista AEAT / resumen) y se imprimen o guardan en PDF.
- Motor del 130 según las instrucciones de la AEAT: casilla 05 = suma de las casillas 07 positivas de
  los trimestres anteriores; 12 = 07 + 11 (si es negativa, 0); 15 = resultados negativos anteriores.
- 303: compensación de cuotas (110, 78, 87) encadenada en el ejercicio y bienes de inversión (30-31).
Uso: python parche_V12.py entrada.html salida.html
"""
import sys

src, dst = sys.argv[1], sys.argv[2]
h = open(src, encoding='utf-8').read()


def rep(old, new, n=1):
    global h
    c = h.count(old)
    assert c == n, (c, old[:140])
    h = h.replace(old, new)


def cut(start, end):
    """Devuelve el texto desde start (incluido) hasta end (excluido)."""
    i = h.index(start)
    j = h.index(end, i)
    assert h.count(start) == 1, start
    return h[i:j]


rep('<meta name="pjlr-version" content="V11">', '<meta name="pjlr-version" content="V12">')
rep('<title>appFactyGestión · PJLR V11</title>', '<title>appFactyGestión · PJLR V12</title>')
rep("version: 'V11', fecha: '14/12/2026'", "version: 'V12', fecha: '16/12/2026'")

# ── FISCAL · 303: separación de bienes de inversión (art. 108 LIVA) ──
rep("""    const ded = gs.filter(ivaDeducible);
    const sopBase = r2(ded.reduce((a, g) => a + (+g.base || 0), 0)), sop = r2(ded.reduce((a, g) => a + cuotaGasto(g), 0));
    return { anio, t, nFacturas: fx.length, nGastos: ded.length, porTipo, baseDev, dev, sopBase, sop, resultado: r2(dev - sop), plazo: plazoModelo('303', 'T', anio, t) };""",
"""    const ded = gs.filter(ivaDeducible);
    const sopBase = r2(ded.reduce((a, g) => a + (+g.base || 0), 0)), sop = r2(ded.reduce((a, g) => a + cuotaGasto(g), 0));
    // Bienes de inversión a efectos del IVA (art. 108 LIVA): gasto dado de alta como bien amortizable y de valor > 3.005,06 €
    const inv = new Set(de(S, 'bienes', tid).filter(b => b.gastoId).map(b => b.gastoId));
    const esInv = g => inv.has(g.id) && (+g.base || 0) > CFG_FISCAL.ivaBienInversion;
    const dI = ded.filter(esInv), dC = ded.filter(g => !esInv(g));
    const sopInvBase = r2(dI.reduce((a, g) => a + (+g.base || 0), 0)), sopInv = r2(dI.reduce((a, g) => a + cuotaGasto(g), 0));
    const sopCorrBase = r2(dC.reduce((a, g) => a + (+g.base || 0), 0)), sopCorr = r2(dC.reduce((a, g) => a + cuotaGasto(g), 0));
    return { anio, t, nFacturas: fx.length, nGastos: ded.length, porTipo, baseDev, dev, sopBase, sop, sopCorrBase, sopCorr, sopInvBase, sopInv, resultado: r2(dev - sop), plazo: plazoModelo('303', 'T', anio, t) };""")

rep("    // Pago fraccionado 130 (art. 110 RIRPF)\n",
    "    // IVA: bienes de inversión, valor superior a 3.005,06 € (art. 108 LIVA)\n    ivaBienInversion: 3005.06,\n    // Pago fraccionado 130 (art. 110 RIRPF)\n")

# ── FISCAL · 130 con la mecánica de casillas de las instrucciones de la AEAT ──
viejo = cut("  /* ── Modelo 130 (acumulado del ejercicio hasta el trimestre t) ── */", "  /* ── Renta: rendimiento de actividad económica")
h = h.replace(viejo, r"""  /* ── Modelo 130 (acumulado del ejercicio hasta el trimestre t) ──
     Casillas según las instrucciones de la AEAT (sede.agenciatributaria.gob.es, modelo 130):
     05 = suma de las casillas 07 POSITIVAS de los trimestres anteriores del ejercicio (− casillas 16);
     07 = 04 − 05 − 06; 12 = 07 + 11 (si es negativa, 0); 13 = minoración art. 110.3.c) RIRPF;
     14 = 12 − 13; 15 = resultados negativos (casilla 19) de trimestres anteriores no deducidos, solo si
     14 > 0 y con el límite de 14; 17 = 14 − 15 − 16; 19 = 17 − 18. */
  function m130(S, tit, anio, t, opt) {
    opt = opt || {};
    const tid = tit.id, aj = tit.liqAjustes || {};
    const pctDificil = aj.pctDificil != null && !isNaN(parseFloat(aj.pctDificil)) ? parseFloat(aj.pctDificil) : CFG_FISCAL.eds.pctDificil;
    const acum = q => {
      const trims = [1, 2, 3, 4].filter(x => x <= q);
      const fx = de(S, 'facturas', tid).filter(f => enPeriodo(f.fecha, anio, trims));
      const gs = de(S, 'gastos', tid).filter(g => enPeriodo(g.fecha, anio, trims));
      // Subvenciones imputadas del 1 de enero al último día del trimestre (casilla 01: ingresos íntegros computables)
      const sub = ingresosExtra ? (ingresosExtra(S, tit, anio + '-01-01', iso(new Date(anio, q * 3, 0))) || vacioExtra) : vacioExtra;
      const ingresosFact = r2(fx.reduce((a, f) => a + (+f.base || 0), 0));
      const ingresos = r2(ingresosFact + (+sub.total || 0));
      const gastos = r2(gs.reduce((a, g) => a + gastoIRPF(g), 0));
      const retenciones = r2(fx.reduce((a, f) => a + (+f.retIRPF || 0), 0) + (+sub.ret || 0));
      const rendPrevio = r2(ingresos - gastos);
      const provisionDificil = rendPrevio > 0 ? Math.min(r2(rendPrevio * pctDificil / 100), CFG_FISCAL.eds.topeDificil) : 0;
      const rendimiento = r2(rendPrevio - provisionDificil);
      const cuotaIntegra = rendimiento > 0 ? r2(rendimiento * CFG_FISCAL.m130.pct / 100) : 0;
      return { sub, ingresosFact, ingresos, gastos, retenciones, rendPrevio, provisionDificil, rendimiento, cuotaIntegra };
    };
    const rn = aj.rendNetoAnterior;
    let minoracion = 0;
    if (rn != null && rn !== '' && !isNaN(parseFloat(rn))) { const x = CFG_FISCAL.m130.minoracion.find(z => parseFloat(rn) <= z.hasta); minoracion = x ? x.imp : 0; }
    const A = acum(t);
    const base = { anio, t, ingresos: A.ingresos, ingresosFact: A.ingresosFact, subvenciones: r2(+A.sub.total || 0), subCorrientes: r2(+A.sub.corriente || 0), subCapital: r2(+A.sub.capital || 0),
      gastos: A.gastos, rendPrevio: A.rendPrevio, pctDificil, provisionDificil: A.provisionDificil, rendimiento: A.rendimiento, cuotaIntegra: A.cuotaIntegra, retenciones: A.retenciones,
      minoracion, plazo: plazoModelo('130', 'T', anio, t) };
    if (opt.sinPrevios) {   // solo cifras acumuladas (Renta): sin pagos anteriores
      const rb = r2(A.cuotaIntegra - A.retenciones - minoracion);
      return { ...base, pagosPrevios: 0, detallePrevios: [], resultadoBruto: rb, resultado: rb, aIngresar: Math.max(0, rb), cas: null };
    }
    let sum07 = 0, negPend = 0, cas = null; const detallePrevios = [];
    for (let q = 1; q <= t; q++) {
      const a = q === t ? A : acum(q);
      const c = { c01: a.ingresos, c02: r2(a.gastos + a.provisionDificil), c03: a.rendimiento, c04: a.cuotaIntegra, c05: r2(sum07), c06: a.retenciones };
      c.c07 = r2(c.c04 - c.c05 - c.c06);
      c.c08 = 0; c.c09 = 0; c.c10 = 0; c.c11 = 0;                       // apartado II (agrícolas): no gestionado
      c.c12 = Math.max(0, r2(c.c07 + c.c11)); c.c13 = minoracion; c.c14 = r2(c.c12 - c.c13);
      c.c15 = c.c14 > 0 ? r2(Math.min(negPend, c.c14)) : 0; c.c16 = 0; // 16: deducción vivienda habitual (no gestionada)
      c.c17 = r2(c.c14 - c.c15 - c.c16); c.c18 = 0; c.c19 = r2(c.c17 - c.c18);
      negPend = r2(negPend - c.c15);
      if (q < t) {
        const k = anio + '_T' + q, man = (tit.pagos130 || {})[k], esMan = man != null && man !== '' && !isNaN(+man);
        const v = esMan ? +man : Math.max(0, c.c07);                    // casilla 07 positiva declarada en ese trimestre
        detallePrevios.push({ q, v: r2(v), manual: esMan }); sum07 = r2(sum07 + v);
        if (c.c19 < 0) negPend = r2(negPend - c.c19);
      } else cas = c;
    }
    return { ...base, pagosPrevios: cas.c05, detallePrevios, resultadoBruto: cas.c19, resultado: cas.c19, aIngresar: Math.max(0, cas.c19), cas };
  }

""")

# ── Estilos del formulario AEAT (también en la pantalla) ──
AEAT_JS = open(sys.argv[3] if len(sys.argv) > 3 else __file__.replace('parche_V12.py', 'aeat_V12.js'), encoding='utf-8').read()

# Se insertan las funciones AEAT y se sustituyen los borradores antiguos
viejo = cut("function borrador303(y, q) {", "/* ═══ MODELOS Y PRESENTACIONES")
h = h.replace(viejo, AEAT_JS + "\n")

# Ajustes 130: conservar el resto de liqAjustes (comp303)
rep("if (!r) return; t.liqAjustes = { pctDificil: +r.pctDificil, rendNetoAnterior: r.rendNetoAnterior }; Store.save(); pintar();",
    "if (!r) return; t.liqAjustes = { ...a, pctDificil: +r.pctDificil, rendNetoAnterior: r.rendNetoAnterior }; Store.save(); pintar();")
rep("l: 'Importe ingresado en el ' + q + 'T (vacío = el calculado)', t: 'money', c: 12, help: 'Anótalo si lo presentado difiere del cálculo (casilla 05 de los trimestres siguientes).'",
    "l: 'Casilla 07 declarada en el ' + q + 'T (vacío = la calculada)', t: 'money', c: 12, help: 'Anótala si lo presentado difiere del cálculo. La casilla 05 de los trimestres siguientes suma las casillas 07 positivas de los anteriores.'")


# ── Liquidaciones trimestrales: vista AEAT (por defecto) o resumen ──
rep("  const totalPagar = Math.max(0, m3.resultado) + (m1 ? m1.aIngresar : 0)",
    "  const L3 = liq303(t, y, q), vAEAT = (S.ui.liqVista || 'aeat') === 'aeat';\n  const totalPagar = Math.max(0, L3.c71) + (m1 ? m1.aIngresar : 0)")
rep("""<select class="inp" onchange="S.ui.liqTrim=this.value;pintar()">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === q ? ' selected' : ''}>${n}T</option>`).join('')}</select>`) +""",
    """<select class="inp" onchange="S.ui.liqTrim=this.value;pintar()">${[1, 2, 3, 4].map(n => `<option value="${n}"${n === q ? ' selected' : ''}>${n}T</option>`).join('')}</select><select class="inp" title="Presentación de los modelos" onchange="S.ui.liqVista=this.value;Store.save();pintar()">${[['aeat', 'Formato AEAT'], ['resumen', 'Resumen']].map(([v, l]) => `<option value="${v}"${(S.ui.liqVista || 'aeat') === v ? ' selected' : ''}>${l}</option>`).join('')}</select>`) +""")
rep("""    <div class="grid ${m1 ? 'g2' : 'g2'}">""", """    <div class="${vAEAT ? 'liqaeat' : 'grid g2'}">""")
a = h.index("""<button class="btn sm" onclick="borrador303(${y},${q})">🖨 Borrador</button></span></h3>""")
a2 = a + len("""<button class="btn sm" onclick="borrador303(${y},${q})">🖨 Borrador</button></span></h3>""")
b = h.index("""      <div class="toolbar" style="margin:12px 0 0">${chipPres(k303, '303')}</div></div>""", a2)
body = h[a2:b]
h = h[:a] + """<button class="btn sm" onclick="borrador303(${y},${q})">🖨 Imprimir modelo</button></span></h3>""" + "${vAEAT ? '<div class=\"aeatwrap\">' + html303(t, y, q) + '</div>' : `" + body + "`}\n" + h[b:]
a = h.index("""<button class="btn sm" onclick="borrador130(${y},${q})">🖨 Borrador</button></span></h3>""")
a2 = a + len("""<button class="btn sm" onclick="borrador130(${y},${q})">🖨 Borrador</button></span></h3>""")
b = h.index("""      <div class="toolbar" style="margin:12px 0 0">${chipPres(k130, '130')}""", a2)
body = h[a2:b]
body = body.replace("negativo: se declara 0 y se deduce en los siguientes", "negativo: a deducir en los siguientes trimestres")
h = h[:a] + """<button class="btn sm" onclick="borrador130(${y},${q})">🖨 Imprimir modelo</button></span></h3>""" + "${vAEAT ? '<div class=\"aeatwrap\">' + html130(t, y, q) + '</div>' : `" + body + "`}\n" + h[b:]
rep("""<div class="card"><h3>Mod. 303 · resumen ${y}</h3>""",
    """<div class="card"><h3><span>Mod. 303 · resumen ${y}</span><span class="h3a"><button class="btn sm" onclick="ajustes303(${y})">⚙ Ajustes 303</button><button class="btn sm" onclick="borrador390(${y})">🖨 Modelo 390</button></span></h3>""")

# ── Modelos y presentaciones: ver el formulario ──
rep("""acciones: c => `<button class="btn sm" onclick="marcarPresentado('${c.clave}','${c.codigo}')">""",
    """acciones: c => `${['303', '390'].includes(c.codigo) || (c.codigo === '130' && t.actividades.economica) ? `<button class="btn sm" onclick="verModeloAEAT('${c.codigo}',${c.anio},${c.periodo})">📄 Ver</button>` : ''}<button class="btn sm" onclick="marcarPresentado('${c.clave}','${c.codigo}')">""")

# ── Novedades ──
rep("""  <div class="card"><h3>Novedades de la V11 · Botón Cerrar</h3>""",
    """  <div class="card"><h3>Novedades de la V12 · Modelos con el formato de la AEAT</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>Los modelos <b>303</b>, <b>130</b> y <b>390</b> se muestran con la maquetación de la AEAT: cabecera con el número de modelo, identificación y devengo, apartados y <b>casillas con su número oficial</b> (303 de 2026 con la casilla 112 de la Orden HAC/27/2026).</li>
  <li>En <b>Liquidaciones trimestrales</b> el selector «Formato AEAT / Resumen» cambia la vista; «🖨 Imprimir modelo» lo imprime o guarda en PDF. En <b>Modelos y presentaciones</b>, botón «📄 Ver».</li>
  <li><b>Modelo 130</b> calculado como indican las instrucciones de la AEAT: la casilla 05 suma las casillas 07 positivas de los trimestres anteriores; la 12 no puede ser negativa; la 15 recoge los resultados negativos anteriores.</li>
  <li><b>Modelo 303</b>: compensación de cuotas encadenada (casillas 110, 78 y 87; saldo de ejercicios anteriores en «⚙ Ajustes 303»), bienes de inversión en las casillas 30-31 y, en el 4T sin 390, el volumen de operaciones (80, 83 y 88).</li>
  <li>Borrador informativo: los importes deben trasladarse a la Sede electrónica de la AEAT.</li></ul></div>
  <div class="card"><h3>Novedades de la V11 · Botón Cerrar</h3>""")

open(dst, 'w', encoding='utf-8', newline='').write(h)
print('OK', len(h))
