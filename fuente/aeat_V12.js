/* ═══ FORMULARIOS CON EL FORMATO DE LA AEAT (V12) ═══════════════════════════════════════════════
   Maquetación de los modelos 303, 130 y 390 como en la Sede de la AEAT: cabecera con el número de
   modelo, identificación y devengo, apartados y casillas con su número oficial.
   Numeración comprobada el 16/12/2026 en:
   · 303: instrucciones 2T-4T 2026 (Sede AEAT) y Orden HAC/27/2026 (BOE 26/01/2026): casilla 112 desde el 2T 2026.
   · 130: instrucciones del modelo 130 (Sede AEAT).
   · 390: instrucciones del modelo 390 (Sede AEAT, ejercicio 2025; el de 2026 incorpora la casilla 112).
   Las tablas de casillas están en AEAT_CFG para actualizarlas sin tocar el resto.                    */
const AEAT_CFG = {
  vigencia: '2026', revisado: '16/12/2026',
  fuentes: 'Sede AEAT: instrucciones 303 (2T-4T 2026), 130 y 390; Orden HAC/27/2026 (BOE 26/01/2026)',
  // 303 · régimen general, IVA devengado: tipo → [base, tipo, cuota]
  m303Tipos: { '0': ['150', '151', '152'], '4': ['01', '02', '03'], '10': ['04', '05', '06'], '21': ['07', '08', '09'] },
  m303Casilla112Desde: { anio: 2026, trim: 2 }   // Orden HAC/27/2026
};
const AEAT = {
  css: `.aeat{--ae:#0b4a7d;--ae2:#eaf1f8;--ae3:#b9cde0;background:#fff;color:#1b1b1b;font:12px/1.35 Arial,Helvetica,sans-serif;border:1px solid #9db4ca;border-radius:3px;max-width:900px;margin:0 auto;padding-bottom:12px;text-align:left}
.aeat *{box-sizing:border-box}
.aeat .ae-top{display:grid;grid-template-columns:auto minmax(0,1fr) auto;border-bottom:3px solid var(--ae)}
.aeat .ae-logo{padding:10px 14px;color:var(--ae);font:700 16px/1 Arial,sans-serif;display:flex;flex-direction:column;justify-content:center;gap:3px;border-right:1px solid var(--ae3)}
.aeat .ae-logo small{font:400 9.5px Arial,sans-serif;color:#4a5f73;letter-spacing:.2px}
.aeat .ae-tit{padding:9px 14px;display:flex;flex-direction:column;justify-content:center}
.aeat .ae-tit b{font-size:13.5px;color:#10273d}.aeat .ae-tit span{font-size:11px;color:#3c5266;margin-top:2px}
.aeat .ae-mod{background:var(--ae);color:#fff;text-align:center;padding:8px 18px;display:flex;flex-direction:column;justify-content:center}
.aeat .ae-mod small{font-size:9.5px;letter-spacing:1.2px;text-transform:uppercase}.aeat .ae-mod b{font-size:32px;line-height:1;font-family:Arial,sans-serif}
.aeat .ae-wm{margin:8px 12px 0;border:1px dashed #d98c8c;background:#fff6f6;color:#9b1c1c;font:700 10.5px Arial,sans-serif;text-align:center;padding:5px 8px;border-radius:2px}
.aeat .ae-sec{margin:10px 12px 0;border:1px solid var(--ae3);break-inside:avoid;page-break-inside:avoid}
.aeat .ae-sh{background:var(--ae);color:#fff;font:700 11.5px Arial,sans-serif;padding:5px 9px;display:flex;justify-content:space-between;gap:10px}
.aeat .ae-sh i{font-style:normal;font-weight:400;opacity:.85}
.aeat .ae-sub{background:var(--ae2);color:var(--ae);font:700 11px Arial,sans-serif;padding:4px 9px;border-top:1px solid var(--ae3)}
.aeat .ae-row,.aeat .ae-colh{display:grid;grid-template-columns:minmax(0,1fr) var(--cols);gap:6px;align-items:center;padding:3px 9px;border-top:1px solid #edf2f7}
.aeat .ae-colh{border-top:0;background:#f7fafc;padding-top:4px;padding-bottom:4px}.aeat .ae-colh span{font:700 9.5px Arial,sans-serif;color:#4a5f73;text-align:center;text-transform:uppercase;letter-spacing:.3px}
.aeat .ae-l{font-size:11.5px;color:#1f2d3a}.aeat .ae-l.b{font-weight:700}.aeat .ae-l .ae-h{display:block;font-size:9.5px;color:#6b7d8e}
.aeat .ae-c{display:flex;height:22px;border:1px solid #87a2bc;background:#fff}
.aeat .ae-n{background:var(--ae2);color:var(--ae);font:700 10px Arial,sans-serif;min-width:31px;padding:0 3px;display:flex;align-items:center;justify-content:center;border-right:1px solid #87a2bc}
.aeat .ae-v{flex:1;display:flex;align-items:center;justify-content:flex-end;padding:0 6px;font:12px Arial,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden}
.aeat .ae-c.t{border-color:var(--ae)}.aeat .ae-c.t .ae-n{background:var(--ae);color:#fff}.aeat .ae-c.t .ae-v{font-weight:700;background:#fffbea}
.aeat .ae-c.r .ae-v{font-weight:700;font-size:13px;background:#fff3cf}
.aeat .ae-e{height:22px}
.aeat .ae-id{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 10px;padding:7px 9px}
.aeat .ae-f{border:1px solid #87a2bc;min-height:34px;padding:2px 6px}.aeat .ae-f small{display:block;font:700 9px Arial,sans-serif;color:var(--ae);text-transform:uppercase;letter-spacing:.3px}.aeat .ae-f div{font-size:12px;padding-top:2px}
.aeat .ae-f.w2{grid-column:span 2}.aeat .ae-f.w3{grid-column:span 3}.aeat .ae-f.w4{grid-column:span 4}
.aeat .ae-ck{display:flex;flex-wrap:wrap;gap:4px 16px;padding:4px 9px 7px;font-size:11px;color:#1f2d3a}
.aeat .ae-ck span{display:inline-flex;align-items:center;gap:5px}.aeat .ae-ck b{display:inline-flex;width:14px;height:14px;border:1px solid #6e8aa5;align-items:center;justify-content:center;font:700 10px Arial,sans-serif;color:var(--ae);background:#fff}
.aeat .ae-nota{padding:5px 9px;font-size:10px;color:#56687a;line-height:1.45;border-top:1px solid #edf2f7}
.aeat .ae-nota.w{color:#8a4b00;background:#fff8ec}
.aeat .ae-res{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:8px 9px}
.aeat .ae-op{border:1px solid #87a2bc;padding:6px 8px;font-size:11px;min-height:48px}.aeat .ae-op.on{border:2px solid var(--ae);background:#f3f8fd}
.aeat .ae-op .k{font:700 10px Arial,sans-serif;color:var(--ae);text-transform:uppercase;display:flex;gap:6px;align-items:center}.aeat .ae-op .k b{display:inline-flex;width:14px;height:14px;border:1px solid #6e8aa5;align-items:center;justify-content:center;background:#fff}
.aeat .ae-op .i{font:700 14px Arial,sans-serif;text-align:right;margin-top:6px;font-variant-numeric:tabular-nums}
.aeat .ae-pie{margin:10px 12px 0;font-size:10px;color:#56687a;line-height:1.5}
@media(max-width:760px){.aeat .ae-row,.aeat .ae-colh{grid-template-columns:1fr;}.aeat .ae-colh{display:none}.aeat .ae-id{grid-template-columns:1fr 1fr}.aeat .ae-res{grid-template-columns:1fr}}
@media print{.aeat{border:0;max-width:none}.aeat .ae-sh,.aeat .ae-mod,.aeat .ae-c.t .ae-n{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.liqaeat{display:grid;gap:4px}
.aeatwrap{background:var(--panel2,#221e19);border:1px solid var(--line,#332d25);border-radius:10px;padding:14px;overflow:auto}`,
  v(x, k) {   // formato de importe en casilla (sin símbolo, como en el formulario)
    if (x === null || x === undefined || x === '') return '';
    if (k === 'pct') return num(x, 2);
    if (k === 'txt') return esc(String(x));
    return num(x, 2);
  },
  c(cas, val, k, cls) { return `<div class="ae-c ${cls || ''}"><span class="ae-n">${cas}</span><span class="ae-v">${AEAT.v(val, k)}</span></div>`; },
  /* Una sección: { t: título, d: texto a la derecha, cols: ['Base imponible', 'Tipo %', 'Cuota'], filas: [...] }
     fila: { l, h (ayuda), b (negrita), c: [[casilla, valor, tipo, clase] | null, ...] } · { sub: 'Subtítulo' } · { nota, w } · { html } */
  sec(s) {
    const n = (s.cols || ['Importe']).length, colsCss = `repeat(${n},${n > 2 ? 128 : 150}px)`;
    let o = `<div class="ae-sec" style="--cols:${colsCss}"><div class="ae-sh"><span>${s.t}</span>${s.d ? `<i>${s.d}</i>` : ''}</div>`;
    if (s.cols && s.cols.some(Boolean)) o += `<div class="ae-colh"><span></span>${s.cols.map(c => `<span>${c || ''}</span>`).join('')}</div>`;
    (s.filas || []).forEach(f => {
      if (!f) return;
      if (f.sub) { o += `<div class="ae-sub">${f.sub}</div>`; return; }
      if (f.nota) { o += `<div class="ae-nota ${f.w ? 'w' : ''}">${f.nota}</div>`; return; }
      if (f.html) { o += f.html; return; }
      const cs = f.c.slice(); while (cs.length < n) cs.unshift(null);
      o += `<div class="ae-row"><div class="ae-l ${f.b ? 'b' : ''}">${f.l}${f.h ? `<span class="ae-h">${f.h}</span>` : ''}</div>${cs.map(c => c ? AEAT.c(c[0], c[1], c[2], c[3]) : '<div class="ae-e"></div>').join('')}</div>`;
    });
    return o + '</div>';
  },
  ident(campos, checks) {
    return `<div class="ae-id">${campos.map(([l, v, w]) => `<div class="ae-f ${w || ''}"><small>${l}</small><div>${v == null || v === '' ? '&nbsp;' : esc(String(v))}</div></div>`).join('')}</div>`
      + (checks && checks.length ? `<div class="ae-ck">${checks.map(([l, on]) => `<span><b>${on ? 'X' : ''}</b>${l}</span>`).join('')}</div>` : '');
  },
  hoja({ modelo, titulo, sub, cuerpo, pie }) {
    return `<div class="aeat"><div class="ae-top"><div class="ae-logo">Agencia Tributaria<small>Borrador generado por ${esc(APP.nombre)}</small></div><div class="ae-tit"><b>${titulo}</b><span>${sub || ''}</span></div><div class="ae-mod"><small>Modelo</small><b>${modelo}</b></div></div>
      <div class="ae-wm">BORRADOR INFORMATIVO · no válido para su presentación · trasládelo a la Sede electrónica de la AEAT</div>${cuerpo}${pie ? `<div class="ae-pie">${pie}</div>` : ''}</div>`;
  },
  res(ops) { return `<div class="ae-res">${ops.map(o => `<div class="ae-op ${o.on ? 'on' : ''}"><div class="k"><b>${o.on ? 'X' : ''}</b>${o.l}</div>${o.on && o.i != null ? `<div class="i">${num(o.i, 2)} €</div>` : `<div class="xs" style="font-size:10px;color:#6b7d8e;margin-top:4px">${o.h || ''}</div>`}</div>`).join('')}</div>`; },
  doc(titulo, html) { return DOC.envolver(titulo, `<style>body{padding:14px;background:#fff}@page{margin:10mm}${AEAT.css}</style>${html}`); },
  ident0(t, y, per) { return [['NIF', t.nif], ['Apellidos y nombre o razón social', t.nombre, 'w3'], ['Ejercicio', y], ['Período', per]]; }
};
(function () { try { const st = document.createElement('style'); st.id = 'aeatcss'; st.textContent = AEAT.css; document.head.appendChild(st); } catch (e) { } })();

/* ── 303 con la compensación de cuotas encadenada en el ejercicio (casillas 110, 78, 87) ── */
function liq303(t, y, q) {
  let pend = r2(+(((t.liqAjustes || {}).comp303 || {})[y]) || 0), out = null;
  for (let n = 1; n <= q; n++) {
    const m = F.m303(S, t.id, y, n), c66 = m.resultado, c110 = pend;
    const c78 = r2(Math.min(c110, Math.max(0, c66))), c87 = r2(c110 - c78), c69 = r2(c66 - c78), c71 = c69;
    pend = r2(c87 + (c71 < 0 && n < 4 ? -c71 : 0));
    if (n === q) out = { m, c27: m.dev, c45: m.sop, c46: m.resultado, c64: m.resultado, c65: 100, c66, c77: 0, c110, c78, c87, c68: 0, c108: 0, c69, c70: 0, c109: 0, c71 };
  }
  return out;
}
function html303(t, y, q) {
  const L = liq303(t, y, q), m = L.m, P = m.porTipo, TT = AEAT_CFG.m303Tipos;
  const otros = Object.keys(P).filter(k => !TT[k] || k === '0');
  const fTipo = k => { const c = TT[k], p = k === '0' ? null : P[k]; return { l: 'Régimen general', h: k + ' %', c: [[c[0], p ? p.base : ''], [c[1], p ? +k : '', 'pct'], [c[2], p ? p.cuota : '']] }; };
  const con112 = y > AEAT_CFG.m303Casilla112Desde.anio || (y === AEAT_CFG.m303Casilla112Desde.anio && q >= AEAT_CFG.m303Casilla112Desde.trim);
  const sinAct = !m.nFacturas && !m.nGastos, ultimo = q === 4, con390 = (t.modelos || []).some(x => x.codigo === '390' && x.activo);
  const iae = (t.iaes || []).map(i => i.epigrafe).filter(Boolean).join(' · ');
  let c = AEAT.sec({ t: 'Identificación', d: 'Devengo', cols: [], filas: [{ html: AEAT.ident(AEAT.ident0(t, y, q + 'T'), [['Tributa exclusivamente en régimen simplificado', false], ['Autoliquidación conjunta', false], ['Inscrito en el Registro de devolución mensual (REDEME)', false], ['Régimen especial del criterio de caja', false], ['Destinatario de operaciones con criterio de caja', false], ['Opción por la aplicación de la prorrata especial', false], ['Concurso de acreedores en este período', false], ['Sin actividad', sinAct]]) }] });
  c += AEAT.sec({ t: 'Liquidación · Régimen general', d: 'IVA devengado', cols: ['Base imponible', 'Tipo %', 'Cuota'], filas: [
    fTipo('0'), fTipo('4'), fTipo('10'), fTipo('21'),
    ...otros.filter(k => k !== '0').map(k => ({ l: 'Otro tipo (' + k + ' %)', h: 'Revise la casilla que corresponde a este tipo', c: [['—', P[k].base], ['—', +k, 'pct'], ['—', P[k].cuota]] })),
    { l: 'Adquisiciones intracomunitarias de bienes y servicios', c: [['10', ''], null, ['11', '']] },
    { l: 'Otras operaciones con inversión del sujeto pasivo (excepto adq. intracom.)', c: [['12', ''], null, ['13', '']] },
    { l: 'Modificación de bases y cuotas', c: [['14', ''], null, ['15', '']] },
    { nota: 'Recargo de equivalencia (casillas 16 a 26, 156-158 y 168-170): sin importes.' },
    { l: 'Total cuota devengada', h: '( [152] + [03] + [06] + [09] + [11] + [13] + [15] + … + [26] )', b: 1, c: [['27', L.c27, '', 't']] },
    ...(P['0'] && P['0'].base ? [{ nota: '⚠ Hay ' + eur(P['0'].base) + ' de base al 0 %. Las casillas 150-152 son solo para operaciones gravadas al tipo 0 %; si son exentas o no sujetas no van aquí (revise su causa: información adicional o volumen de operaciones).', w: 1 }] : [])] });
  c += AEAT.sec({ t: 'Liquidación · Régimen general', d: 'IVA deducible', cols: ['Base', 'Cuota'], filas: [
    { l: 'Por cuotas soportadas en operaciones interiores corrientes', c: [['28', m.sopCorrBase], ['29', m.sopCorr]] },
    { l: 'Por cuotas soportadas en operaciones interiores con bienes de inversión', h: 'Bienes amortizables de valor superior a 3.005,06 € (art. 108 LIVA)', c: [['30', m.sopInvBase || ''], ['31', m.sopInv || '']] },
    { l: 'Por cuotas devengadas en las importaciones de bienes corrientes', c: [['32', ''], ['33', '']] },
    { l: 'Por cuotas devengadas en las importaciones de bienes de inversión', c: [['34', ''], ['35', '']] },
    { l: 'En adquisiciones intracomunitarias de bienes y servicios corrientes', c: [['36', ''], ['37', '']] },
    { l: 'En adquisiciones intracomunitarias de bienes de inversión', c: [['38', ''], ['39', '']] },
    { l: 'Rectificación de deducciones', c: [['40', ''], ['41', '']] },
    { l: 'Compensaciones Régimen especial A.G. y P.', c: [['42', '']] },
    { l: 'Regularización bienes de inversión', c: [['43', '']] },
    { l: 'Regularización por aplicación del porcentaje definitivo de prorrata', c: [['44', '']] },
    { l: 'Total a deducir', h: '( [29] + [31] + [33] + [35] + [37] + [39] + [41] + [42] + [43] + [44] )', b: 1, c: [['45', L.c45, '', 't']] },
    { l: 'Resultado régimen general', h: '( [27] − [45] )', b: 1, c: [['46', L.c46, '', 't']] }] });
  c += AEAT.sec({ t: 'Información adicional', cols: ['Importe'], filas: [
    { l: 'Entregas intracomunitarias de bienes y servicios', c: [['59', '']] }, { l: 'Exportaciones y operaciones asimiladas', c: [['60', '']] },
    { l: 'Operaciones no sujetas por reglas de localización (excepto las de la casilla 123)', c: [['120', '']] }, { l: 'Operaciones sujetas con inversión del sujeto pasivo', c: [['122', '']] },
    { l: 'OSS · Operaciones no sujetas por reglas de localización acogidas a la ventanilla única', c: [['123', '']] }, { l: 'OSS · Operaciones sujetas y acogidas a la ventanilla única', c: [['124', '']] }] });
  c += AEAT.sec({ t: 'Resultado', cols: ['Importe'], filas: [
    { l: 'Regularización cuotas art. 80.Cinco.5ª LIVA', c: [['76', '']] },
    { l: 'Suma de resultados', h: '( [46] + [58] + [76] )', c: [['64', L.c64]] },
    { l: '% Atribuible a la Administración del Estado', c: [['65', L.c65, 'pct']] },
    { l: 'Atribuible a la Administración del Estado', c: [['66', L.c66]] },
    { l: 'IVA a la importación liquidado por la Aduana pendiente de ingreso', c: [['77', '']] },
    { l: 'Cuotas a compensar pendientes de periodos anteriores', h: L.c110 ? 'Saldo arrastrado en ' + y + ' (y el indicado de ejercicios anteriores en ⚙ Ajustes 303)' : '', c: [['110', L.c110 || '']] },
    { l: 'Cuotas a compensar de periodos previos aplicadas en este periodo', c: [['78', L.c78 || '']] },
    { l: 'Cuotas a compensar de periodos previos pendientes para periodos posteriores', h: '( [110] − [78] )', c: [['87', L.c87 || '']] },
    { l: 'Exclusivamente para sujetos pasivos que tributan conjuntamente a la Administración del Estado y a las Diputaciones Forales · Resultado de la regularización anual', c: [['68', '']] },
    { l: 'Rectificación por discrepancia de criterio administrativo', c: [['108', '']] },
    { l: 'Resultado', h: '( [66] + [77] − [78] + [68] + [108] )', b: 1, c: [['69', L.c69, '', 't']] },
    { l: 'A deducir (exclusivamente en caso de autoliquidación rectificativa)', c: [['70', '']] },
    { l: 'Devoluciones acordadas por la Agencia Tributaria (rectificativa)', c: [['109', '']] },
    ...(con112 ? [{ l: 'Pago a cuenta de entregas de gasolinas, gasóleos y biocarburantes (Orden HAC/27/2026)', c: [['112', '']] }] : []),
    { l: 'Resultado de la liquidación', h: '( [69] − [70] + [109] )', b: 1, c: [['71', L.c71, '', 't r']] }] });
  if (ultimo && !con390) {
    const exentas = P['0'] ? P['0'].base : 0, rg = r2(m.baseDev - exentas);
    const anual = [1, 2, 3, 4].map(n => F.m303(S, t.id, y, n)), rgA = r2(anual.reduce((a, r) => a + r.baseDev - ((r.porTipo['0'] || {}).base || 0), 0)), exA = r2(anual.reduce((a, r) => a + ((r.porTipo['0'] || {}).base || 0), 0));
    c += AEAT.sec({ t: 'Información adicional · último periodo', d: 'Exclusivamente para sujetos pasivos exonerados de la declaración-resumen anual (390)', cols: ['Importe'], filas: [
      { nota: 'Actividad: ' + (iae ? 'epígrafe IAE ' + esc(iae) : 'indique la clave y el epígrafe IAE') + '. Volumen anual del ejercicio ' + y + '.' },
      { l: 'Operaciones en régimen general', c: [['80', rgA]] },
      { l: 'Operaciones en régimen especial del criterio de caja conforme a la Ley', c: [['81', '']] },
      { l: 'Entregas intracomunitarias exentas', c: [['93', '']] }, { l: 'Exportaciones y otras operaciones exentas con derecho a deducción', c: [['94', '']] },
      { l: 'Operaciones exentas sin derecho a deducción', h: exA ? 'Base al 0 % registrada: revise que sea exenta (p. ej. arrendamiento de vivienda, art. 20.Uno.23º LIVA)' : '', c: [['83', exA || '']] },
      { l: 'Operaciones no sujetas por reglas de localización o con inversión del sujeto pasivo', c: [['84', '']] },
      { l: 'Total volumen de operaciones', b: 1, c: [['88', r2(rgA + exA), '', 't']] }] });
  }
  const ing = L.c71 > 0, neg = L.c71 < 0;
  c += AEAT.sec({ t: 'Resultado de la autoliquidación', cols: [], filas: [{ html: AEAT.res([
    { l: 'Ingreso', on: ing, i: L.c71, h: 'Si el resultado [71] es positivo' },
    { l: ultimo ? 'Compensar [72] o devolución' : 'A compensar [72]', on: neg, i: neg ? -L.c71 : null, h: ultimo ? 'En el último periodo puede optar por la devolución' : 'Si el resultado [71] es negativo' },
    { l: 'Sin actividad / resultado cero', on: !ing && !neg, h: 'Resultado [71] igual a cero' }]) }] });
  return AEAT.hoja({ modelo: '303', titulo: 'Impuesto sobre el Valor Añadido · Autoliquidación', sub: 'Ejercicio ' + y + ' · Período ' + q + 'T · ' + m.nFacturas + ' facturas emitidas · ' + m.nGastos + ' gastos con IVA deducible', cuerpo: c,
    pie: `Plazo de presentación: hasta el ${fdate(F.iso(m.plazo))} (art. 71.3 RIVA). Casillas según las instrucciones del modelo 303 de la AEAT${con112 ? ' (2T-4T 2026, Orden HAC/27/2026)' : ''}. Los apartados no gestionados por la aplicación (recargo de equivalencia, régimen simplificado, prorrata, intracomunitarias, importaciones) se muestran vacíos.` });
}
function html130(t, y, q) {
  const m = F.m130(S, t, y, q), c = m.cas, iae = (t.iaes || []).map(i => i.epigrafe).filter(Boolean).join(' · ');
  let o = AEAT.sec({ t: 'Declarante', d: 'Devengo', cols: [], filas: [{ html: AEAT.ident([...AEAT.ident0(t, y, q + 'T'), ['Actividad (epígrafe IAE)', iae, 'w4']]) }] });
  o += AEAT.sec({ t: 'I. Actividades económicas en estimación directa, modalidad normal o simplificada', d: 'Excepto agrícolas, ganaderas, forestales y pesqueras · importes acumulados del 1 de enero al fin del trimestre', cols: ['Importe'], filas: [
    { l: 'Ingresos computables', h: m.subvenciones ? 'Facturas ' + eur(m.ingresosFact) + ' + subvenciones ' + eur(m.subvenciones) : '', c: [['01', c.c01]] },
    { l: 'Gastos fiscalmente deducibles', h: 'Registrados ' + eur(m.gastos) + (m.provisionDificil ? ' + difícil justificación ' + m.pctDificil + ' % ' + eur(m.provisionDificil) : ''), c: [['02', c.c02]] },
    { l: 'Rendimiento neto', h: '( [01] − [02] )', c: [['03', c.c03]] },
    { l: '20 % del importe de la casilla 03, si es positivo', c: [['04', c.c04]] },
    { l: 'A deducir: pagos fraccionados de trimestres anteriores del ejercicio', h: 'Suma de las casillas 07 positivas: ' + (m.detallePrevios.map(d => d.q + 'T ' + eur(d.v) + (d.manual ? ' (anotado)' : '')).join(' · ') || '—'), c: [['05', c.c05]] },
    { l: 'Retenciones e ingresos a cuenta', c: [['06', c.c06]] },
    { l: 'Pago fraccionado previo del trimestre', h: '( [04] − [05] − [06] )', b: 1, c: [['07', c.c07, '', 't']] }] });
  o += AEAT.sec({ t: 'II. Actividades agrícolas, ganaderas, forestales y pesqueras', d: 'Estimación directa · ingresos del trimestre', cols: ['Importe'], filas: [
    { l: 'Volumen de ingresos del trimestre', c: [['08', '']] }, { l: '2 % del importe de la casilla 08', c: [['09', '']] },
    { l: 'Retenciones e ingresos a cuenta', c: [['10', '']] }, { l: 'Pago fraccionado previo del trimestre', h: '( [09] − [10] )', c: [['11', '']] }] });
  o += AEAT.sec({ t: 'III. Total liquidación', cols: ['Importe'], filas: [
    { l: 'Suma de pagos fraccionados previos del trimestre', h: '( [07] + [11] ) · si es negativa, se consigna 0', c: [['12', c.c12]] },
    { l: 'Minoración por aplicación de la deducción del artículo 110.3.c) del Reglamento', c: [['13', c.c13 || '']] },
    { l: 'Diferencia', h: '( [12] − [13] )', c: [['14', c.c14]] },
    { l: 'A deducir: resultados negativos de trimestres anteriores', c: [['15', c.c15 || '']] },
    { l: 'Pago de préstamos para la adquisición o rehabilitación de la vivienda habitual', h: 'No gestionado por la aplicación', c: [['16', '']] },
    { l: 'Total', h: '( [14] − [15] − [16] )', c: [['17', c.c17]] },
    { l: 'A deducir: resultado a ingresar de anteriores autoliquidaciones por el mismo concepto, ejercicio y período (complementaria)', c: [['18', '']] },
    { l: 'Resultado de la autoliquidación', h: '( [17] − [18] )', b: 1, c: [['19', c.c19, '', 't r']] }] });
  const ing = c.c19 > 0;
  o += AEAT.sec({ t: 'Resultado', cols: [], filas: [{ html: AEAT.res([
    { l: 'Ingreso', on: ing, i: c.c19, h: 'Si la casilla 19 es positiva' },
    { l: 'A deducir', on: c.c19 < 0 && q < 4, i: c.c19 < 0 ? -c.c19 : null, h: 'Casilla 19 negativa en el 1T, 2T o 3T' },
    { l: 'Negativa', on: c.c19 === 0 || (c.c19 < 0 && q === 4), h: 'Casilla 19 cero, o negativa en el 4T' }]) }] });
  return AEAT.hoja({ modelo: '130', titulo: 'IRPF · Actividades económicas en estimación directa · Pago fraccionado', sub: 'Ejercicio ' + y + ' · Período ' + q + 'T', cuerpo: o,
    pie: `Plazo de presentación: hasta el ${fdate(F.iso(m.plazo))} (art. 110 RIRPF; 4T hasta el 30 de enero). Casillas y fórmulas según las instrucciones del modelo 130 de la Sede de la AEAT.` });
}
function html390(t, y) {
  const Q = [1, 2, 3, 4].map(n => liq303(t, y, n)), M = Q.map(x => x.m), iae = (t.iaes || []).map(i => i.epigrafe).filter(Boolean).join(' · ');
  const tipos = {}; M.forEach(m => Object.entries(m.porTipo).forEach(([k, v]) => { tipos[k] = tipos[k] || { base: 0, cuota: 0 }; tipos[k].base = r2(tipos[k].base + v.base); tipos[k].cuota = r2(tipos[k].cuota + v.cuota); }));
  const S_ = k => r2(M.reduce((a, m) => a + (+m[k] || 0), 0));
  const ex = (tipos['0'] || {}).base || 0, c33 = S_('baseDev'), c34 = S_('dev'), c47 = c34, c48 = S_('sopCorrBase'), c49 = S_('sopCorr'), c50 = S_('sopInvBase'), c51 = S_('sopInv');
  const c64 = r2(c49 + c51), c65 = r2(c47 - c64), comp0 = r2(+(((t.liqAjustes || {}).comp303 || {})[y]) || 0);
  const c85 = r2(Math.min(comp0, Q.reduce((a, x) => a + x.c78, 0))), c86 = r2(c65 - c85);
  const c95 = r2(Q.reduce((a, x) => a + Math.max(0, x.c71), 0)), u = Q[3].c71, c97 = u < 0 ? -u : 0;
  const c99 = r2(c33 - ex), c108 = r2(c99 + ex);
  let o = AEAT.sec({ t: '1. Sujeto pasivo · 2. Devengo', cols: [], filas: [{ html: AEAT.ident(AEAT.ident0(t, y, 'Anual')) }] });
  o += AEAT.sec({ t: '3. Datos estadísticos', cols: [], filas: [{ html: AEAT.ident([['A · Actividad principal', iae ? 'Epígrafe IAE ' + iae : '', 'w2'], ['B · Clave', ''], ['C · Epígrafe IAE', iae]]) }] });
  o += AEAT.sec({ t: '5. Operaciones realizadas en régimen general', d: 'IVA devengado · régimen ordinario', cols: ['Base imponible', 'Cuota'], filas: [
    ...Object.keys(tipos).filter(k => k !== '0').sort((a, b) => +a - +b).map(k => ({ l: 'Régimen ordinario · tipo ' + k + ' %', h: 'Casilla del tipo en el formulario: 01 a 06, 700 a 703 o 667 a 670 (PENDIENTE DE VERIFICAR la correspondencia exacta con el diseño 2026)', c: [['—', tipos[k].base], ['—', tipos[k].cuota]] })),
    { l: 'Total bases y cuotas IVA', b: 1, c: [['33', r2(c33 - ex)], ['34', c34]] },
    { l: 'Total cuotas IVA y recargo de equivalencia', b: 1, c: [null, ['47', c47, '', 't']] },
    { sub: 'IVA deducible' },
    { l: 'Operaciones interiores corrientes · total', h: 'El formulario pide además el desglose por tipos (190-191, 603-606, 695-698, 724-725)', c: [['48', c48], ['49', c49]] },
    { l: 'Operaciones interiores bienes de inversión · total', c: [['50', c50 || ''], ['51', c51 || '']] },
    { l: 'Total deducciones', b: 1, c: [null, ['64', c64, '', 't']] },
    { l: 'Resultado régimen general', h: '( [47] − [64] )', b: 1, c: [null, ['65', c65, '', 't']] },
    ...(ex ? [{ nota: '⚠ Base al 0 % del ejercicio: ' + eur(ex) + '. Si son operaciones exentas no van en el IVA devengado: se declaran en el volumen de operaciones (casilla 105).', w: 1 }] : [])] });
  o += AEAT.sec({ t: '7. Resultado de las liquidaciones', cols: ['Importe'], filas: [
    { l: 'Suma de resultados', h: '( [65] + [83] + [658] )', c: [['84', c65]] },
    { l: 'Compensación de cuotas del ejercicio anterior', c: [['85', c85 || '']] },
    { l: 'Resultado de la liquidación', h: '( [84] + [659] − [85] )', b: 1, c: [['86', c86, '', 't']] }] });
  o += AEAT.sec({ t: '9. Resultado de las autoliquidaciones', cols: ['Importe'], filas: [
    { l: 'Total resultados a ingresar en las autoliquidaciones de IVA del ejercicio', c: [['95', c95]] },
    { l: 'Total devoluciones mensuales de IVA solicitadas (REDEME)', c: [['96', '']] },
    { l: 'Si el resultado de la autoliquidación del último periodo es a compensar · importe', c: [['97', c97 || '']] },
    { l: 'Si el resultado de la autoliquidación del último periodo es a devolver · importe', h: 'Use 97 o 98 según lo que se eligiera en el 303 del 4T', c: [['98', '']] }] });
  o += AEAT.sec({ t: '10. Volumen de operaciones', cols: ['Importe'], filas: [
    { l: 'Operaciones realizadas en régimen general', c: [['99', c99]] },
    { l: 'Entregas intracomunitarias exentas', c: [['103', '']] }, { l: 'Exportaciones y otras operaciones exentas con derecho a deducción', c: [['104', '']] },
    { l: 'Operaciones exentas sin derecho a deducción', c: [['105', ex || '']] },
    { l: 'Total volumen de operaciones', b: 1, c: [['108', c108, '', 't']] }] });
  return AEAT.hoja({ modelo: '390', titulo: 'Impuesto sobre el Valor Añadido · Declaración-resumen anual', sub: 'Ejercicio ' + y + ' · suma de los cuatro 303 calculados por la aplicación', cuerpo: o,
    pie: `Plazo de presentación: del 1 al 30 de enero de ${y + 1}. Casillas según las instrucciones del modelo 390 de la AEAT (diseño vigente para 2025; el ejercicio 2026 añade la casilla 112, Orden HAC/27/2026). Las casillas por tipo impositivo están PENDIENTES DE VERIFICAR con el formulario del ejercicio ${y}.` });
}
function borrador303(y, q) { const t = T(); UI.visor('Modelo 303 ' + q + 'T ' + y, AEAT.doc('Modelo 303 ' + q + 'T ' + y + ' · ' + t.nif, html303(t, y, q))); }
function borrador130(y, q) { const t = T(); UI.visor('Modelo 130 ' + q + 'T ' + y, AEAT.doc('Modelo 130 ' + q + 'T ' + y + ' · ' + t.nif, html130(t, y, q))); }
function borrador390(y) { const t = T(); UI.visor('Modelo 390 · ' + y, AEAT.doc('Modelo 390 ' + y + ' · ' + t.nif, html390(t, y))); }
function verModeloAEAT(cod, y, p) { if (cod === '303') return borrador303(y, p); if (cod === '130') return borrador130(y, p); if (cod === '390') return borrador390(y); }
async function ajustes303(y) {
  const t = T(), a = t.liqAjustes || {}, cp = a.comp303 || {};
  const r = await UI.form({ titulo: 'Ajustes del Modelo 303 · ' + y, ancho: 'sm', campos: [{ k: 'v', l: 'Cuotas a compensar de ejercicios anteriores a 1 de enero de ' + y + ' (€)', t: 'money', c: 12, help: 'Saldo pendiente de compensar de la casilla 87/72 del 4T anterior (art. 99.Cinco LIVA, plazo de 4 años). Entra en la casilla 110 del 1T.' }], datos: { v: cp[y] ?? '' } });
  if (!r) return; const n = { ...cp }; if (r.v === null || r.v === '') delete n[y]; else n[y] = r2(r.v); t.liqAjustes = { ...a, comp303: n }; Store.save(); pintar();
}
