/* ═══════════════════════════════════════════════════════════════════════════════════════
   FISCAL · tablas de configuración (separadas y con fecha de vigencia) y cálculos puros.
   Para actualizar tipos, plazos o cuantías basta con editar CFG_FISCAL.
   ═══════════════════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const CFG_FISCAL = {
    vigencia: '2026-01-01', revisado: '2026-11-07',
    fuentes: 'LIVA (Ley 37/1992) y RIVA (RD 1624/1992) · LIRPF (Ley 35/2006) y RIRPF (RD 439/2007) · LGSS / Ley 20/2007 · RD 126/2026 (SMI 2026)',
    tiposIVA: [21, 10, 4, 0],
    retenciones: [
      { v: 15, t: '15 % · actividades profesionales (art. 101.5 LIRPF / 95.1 RIRPF)' },
      { v: 7, t: '7 % · inicio de actividad profesional: año de alta y 2 siguientes (art. 95.1 RIRPF)' },
      { v: 19, t: '19 % · arrendamiento de inmuebles urbanos (art. 101.8 LIRPF / 100 RIRPF)' },
      { v: 0, t: '0 % · sin retención (destinatario particular o no obligado a retener)' }
    ],
    // Plazos de presentación (art. 71 RIVA, art. 110 RIRPF, Orden HAC de cada campaña). Mes 0-11.
    plazos: {
      T: { 1: { m: 3, d: 20 }, 2: { m: 6, d: 20 }, 3: { m: 9, d: 20 }, 4: { m: 0, d: 30, anioSig: true } },
      '390': { m: 0, d: 30, anioSig: true, ini: { m: 0, d: 1 } },
      '180': { m: 0, d: 31, anioSig: true, ini: { m: 0, d: 1 } },
      '190': { m: 0, d: 31, anioSig: true, ini: { m: 0, d: 1 } },
      '347': { m: 1, d: 28, anioSig: true, ini: { m: 1, d: 1 } },
      '100': { m: 5, d: 30, anioSig: true, ini: { m: 3, d: 8 }, nota: 'Inicio de campaña según Orden anual (PENDIENTE DE VERIFICAR fecha exacta de inicio)' }
    },
    // Estimación directa simplificada: gastos de difícil justificación (art. 30.2.4ª LIRPF)
    eds: { pctDificil: 5, topeDificil: 2000 },
    // Pago fraccionado 130 (art. 110 RIRPF)
    m130: { pct: 20, minoracion: [{ hasta: 9000, imp: 100 }, { hasta: 10000, imp: 75 }, { hasta: 11000, imp: 50 }, { hasta: 12000, imp: 25 }] },
    // Capital inmobiliario (art. 23 LIRPF, art. 13 y 14 RIRPF)
    renta: { amortizacion: 3, reduccionVivienda: 'Art. 23.2 LIRPF: solo vivienda habitual del arrendatario. No aplica a locales.' },
    // Seguridad Social autónomos
    reta: { cuotaReducida: 80, smiAnual: 17094, smiNorma: 'RD 126/2026 (17.094 €/año)', meiNota: 'La cuota efectiva incluye el MEI (≈ 88,64 € en 2026).' },
    catGastoArr: {
      fin: { n: 'Intereses y gastos de financiación', limite: true }, rep: { n: 'Reparación y conservación', limite: true },
      trib: { n: 'Tributos y tasas (IBI, basuras…)' }, com: { n: 'Comunidad de propietarios' }, seg: { n: 'Seguros' }, sum: { n: 'Suministros' },
      serv: { n: 'Servicios de terceros (administración, gestoría, abogados…)' }, otro: { n: 'Otros gastos deducibles' },
      mej: { n: 'Mejora o ampliación (no deducible: mayor coste amortizable)', nodeduc: true }, nod: { n: 'No deducible en la Renta', nodeduc: true }
    },
    catGastoAct: {
      ss: { n: 'Seguridad Social del titular (RETA)' }, sum: { n: 'Suministros' }, alq: { n: 'Arrendamientos y cánones' }, rep: { n: 'Reparaciones y conservación' },
      serv: { n: 'Servicios de profesionales independientes' }, trib: { n: 'Tributos deducibles' }, seg: { n: 'Primas de seguros' }, comb: { n: 'Combustible y desplazamientos' },
      tel: { n: 'Telefonía e internet' }, mat: { n: 'Material de oficina y consumibles' }, fin: { n: 'Gastos financieros' }, otro: { n: 'Otros gastos deducibles' },
      nod: { n: 'No deducible', nodeduc: true }
    },
    bonificaciones: {
      tarifa_plana: [
        { nombre: 'Cuota reducida · meses 1-12', meses: 12, cuota: 80, descripcion: '80 €/mes durante 12 meses (art. 38 ter.1 Ley 20/2007).' },
        { nombre: 'Cuota reducida · prórroga meses 13-24', meses: 12, cuota: 80, condicional: true, descripcion: 'Prórroga 12 meses si los rendimientos netos previstos son inferiores al SMI anual (art. 38 ter.2). Solicitar en Import@ss antes de que termine el primer periodo.' }
      ],
      discapacidad: [
        { nombre: 'Discapacidad/VG/terrorismo · meses 1-24', meses: 24, cuota: 80, descripcion: '80 €/mes durante 24 meses (art. 38 ter.4).' },
        { nombre: 'Prórroga 36 meses', meses: 36, cuota: 160, condicional: true, descripcion: 'Prórroga 36 meses a 160 €/mes si los rendimientos son inferiores al SMI (PENDIENTE DE VERIFICAR cuantía en el ejercicio).' }
      ],
      maternidad: [{ nombre: 'Reincorporación tras maternidad/paternidad', meses: 12, cuota: 80, descripcion: 'Art. 38 bis Ley 20/2007.' }],
      cuota_cero_and: [{ nombre: 'Cuota Cero Andalucía', meses: 12, cuota: 0, descripcion: 'Subvención autonómica de la cuota (según convocatoria vigente: PENDIENTE DE VERIFICAR).' }],
      colaborador: [
        { nombre: 'Familiar colaborador · 50 %', meses: 18, reduccion: 50, descripcion: 'Bonificación del 50 % de la cuota durante 18 meses (art. 35 Ley 20/2007).' },
        { nombre: 'Familiar colaborador · 25 %', meses: 6, reduccion: 25, descripcion: 'Bonificación del 25 % durante los 6 meses siguientes.' }
      ],
      pluriactividad: [
        { nombre: 'Pluriactividad · 50 %', meses: 18, reduccion: 50, descripcion: 'Reducción del 50 % de la cuota mínima durante 18 meses (PENDIENTE DE VERIFICAR vigencia).' },
        { nombre: 'Pluriactividad · 75 %', meses: 18, reduccion: 75, descripcion: 'Reducción del 75 % durante los 18 meses siguientes (PENDIENTE DE VERIFICAR vigencia).' }
      ],
      hijo_enfermedad: [{ nombre: 'Cuidado de menor con enfermedad grave', meses: 0, reduccion: 75, descripcion: 'Bonificación del 75 % mientras dure la situación protegida.' }],
      sin_bonificacion: []
    },
    nombresBonif: { tarifa_plana: 'Cuota reducida (tarifa plana 80 €)', discapacidad: 'Discapacidad ≥ 33 % / violencia de género / terrorismo', maternidad: 'Reincorporación tras maternidad', cuota_cero_and: 'Cuota Cero (Junta de Andalucía)', colaborador: 'Familiar colaborador', pluriactividad: 'Pluriactividad', hijo_enfermedad: 'Cuidado de menor con enfermedad grave', sin_bonificacion: 'Sin bonificación' }
  };

  const r2 = n => Math.round((+n || 0) * 100) / 100;
  const pad2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const anioDe = f => +String(f || '').slice(0, 4);
  const trimDe = f => { const m = +String(f || '').slice(5, 7); return m ? Math.floor((m - 1) / 3) + 1 : 0; };

  /* ── días inhábiles: sábados, domingos y festivos nacionales (los autonómicos/locales no se trasladan) ── */
  function pascua(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mes - 1, dia, 12); }
  function festivoNacional(d) {
    const md = pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    if (['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'].includes(md)) return true;
    const vs = pascua(d.getFullYear()); vs.setDate(vs.getDate() - 2); return iso(vs) === iso(d);
  }
  const habil = date => { const d = new Date(date); while (d.getDay() === 0 || d.getDay() === 6 || festivoNacional(d)) d.setDate(d.getDate() + 1); return d; };

  /* Fecha límite de un modelo para un periodo (trimestral: periodo 1-4; anual: periodo 0) */
  function plazoModelo(codigo, periodicidad, anio, periodo) {
    const P = CFG_FISCAL.plazos;
    if (periodicidad === 'T') { const q = P.T[periodo]; return habil(new Date(anio + (q.anioSig ? 1 : 0), q.m, q.d, 12)); }
    if (periodicidad === 'M') { // mensual: día 20 del mes siguiente (30 de enero para diciembre)
      return periodo === 12 ? habil(new Date(anio + 1, 0, 30, 12)) : habil(new Date(anio, periodo, 20, 12));
    }
    const a = P[codigo] || { m: 0, d: 30, anioSig: true };
    return habil(new Date(anio + (a.anioSig ? 1 : 0), a.m, a.d, 12));
  }
  const clavePresentacion = (codigo, anio, periodicidad, periodo) => codigo + '_' + anio + (periodicidad === 'T' ? '_T' + periodo : periodicidad === 'M' ? '_M' + pad2(periodo) : '');

  /* ── filtros por titular ── */
  const de = (S, k, tid) => (S[k] || []).filter(x => x.titularId === tid);
  const enPeriodo = (fecha, anio, trims) => anioDe(fecha) === anio && trims.includes(trimDe(fecha));

  /* IVA soportado deducible de un gasto */
  const cuotaGasto = g => r2(g.cuotaIVA != null ? g.cuotaIVA : (+g.base || 0) * (+g.iva || 0) / 100);
  const ivaDeducible = g => g.deducibleIVA !== false && (+g.iva || 0) > 0;
  // Gasto computable en IRPF: base + IVA no deducible
  const gastoIRPF = g => g.deducibleIRPF === false ? 0 : r2((+g.base || 0) + (ivaDeducible(g) ? 0 : cuotaGasto(g)));

  /* ── Modelo 303 de un trimestre ── */
  function m303(S, tid, anio, t) {
    const fx = de(S, 'facturas', tid).filter(f => enPeriodo(f.fecha, anio, [t]));
    const gs = de(S, 'gastos', tid).filter(g => enPeriodo(g.fecha, anio, [t]));
    const porTipo = {};
    fx.forEach(f => (f.items && f.items.length ? f.items : [{ base: f.base, iva: 21, cuotaIVA: f.cuotaIVA }]).forEach(it => {
      const k = String(+it.iva || 0); porTipo[k] = porTipo[k] || { base: 0, cuota: 0 };
      porTipo[k].base += +it.base || 0; porTipo[k].cuota += +it.cuotaIVA || 0;
    }));
    Object.values(porTipo).forEach(v => { v.base = r2(v.base); v.cuota = r2(v.cuota); });
    const dev = r2(Object.values(porTipo).reduce((a, b) => a + b.cuota, 0));
    const baseDev = r2(Object.values(porTipo).reduce((a, b) => a + b.base, 0));
    const ded = gs.filter(ivaDeducible);
    const sopBase = r2(ded.reduce((a, g) => a + (+g.base || 0), 0)), sop = r2(ded.reduce((a, g) => a + cuotaGasto(g), 0));
    return { anio, t, nFacturas: fx.length, nGastos: ded.length, porTipo, baseDev, dev, sopBase, sop, resultado: r2(dev - sop), plazo: plazoModelo('303', 'T', anio, t) };
  }

  /* ── Modelo 130 (acumulado del ejercicio hasta el trimestre t) ── */
  function m130(S, tit, anio, t, opt) {
    opt = opt || {};
    const tid = tit.id, trims = [1, 2, 3, 4].filter(q => q <= t);
    const fx = de(S, 'facturas', tid).filter(f => enPeriodo(f.fecha, anio, trims));
    const gs = de(S, 'gastos', tid).filter(g => enPeriodo(g.fecha, anio, trims));
    const ingresos = r2(fx.reduce((a, f) => a + (+f.base || 0), 0));
    const gastos = r2(gs.reduce((a, g) => a + gastoIRPF(g), 0));
    const retenciones = r2(fx.reduce((a, f) => a + (+f.retIRPF || 0), 0));
    const aj = tit.liqAjustes || {};
    const pctDificil = aj.pctDificil != null && !isNaN(parseFloat(aj.pctDificil)) ? parseFloat(aj.pctDificil) : CFG_FISCAL.eds.pctDificil;
    const rendPrevio = r2(ingresos - gastos);
    const provisionDificil = rendPrevio > 0 ? Math.min(r2(rendPrevio * pctDificil / 100), CFG_FISCAL.eds.topeDificil) : 0;
    const rendimiento = r2(rendPrevio - provisionDificil);
    const cuotaIntegra = rendimiento > 0 ? r2(rendimiento * CFG_FISCAL.m130.pct / 100) : 0;
    // Pagos de trimestres anteriores: el importe anotado a mano o, si no hay, el resultado positivo calculado
    let pagosPrevios = 0; const detallePrevios = [];
    for (let q = 1; q < t; q++) {
      const k = anio + '_T' + q, man = (tit.pagos130 || {})[k];
      let v;
      if (man != null && man !== '' && !isNaN(+man)) v = +man; else v = Math.max(0, m130(S, tit, anio, q, { sinPrevios: true }).resultadoBruto);
      if (opt.sinPrevios) v = 0;
      detallePrevios.push({ q, v: r2(v), manual: man != null && man !== '' });
      pagosPrevios += v;
    }
    pagosPrevios = r2(pagosPrevios);
    const rn = aj.rendNetoAnterior;
    let minoracion = 0;
    if (rn != null && rn !== '' && !isNaN(parseFloat(rn))) { const x = CFG_FISCAL.m130.minoracion.find(z => parseFloat(rn) <= z.hasta); minoracion = x ? x.imp : 0; }
    const resultadoBruto = r2(cuotaIntegra - retenciones - minoracion - (opt.sinPrevios ? 0 : pagosPrevios));
    // Art. 110.3 RIRPF: si el resultado es negativo, se declara 0 (a deducir en los siguientes pagos del ejercicio)
    return { anio, t, ingresos, gastos, rendPrevio, pctDificil, provisionDificil, rendimiento, cuotaIntegra, retenciones, pagosPrevios, detallePrevios,
      minoracion, resultadoBruto, resultado: resultadoBruto, aIngresar: Math.max(0, resultadoBruto), plazo: plazoModelo('130', 'T', anio, t) };
  }

  /* ── Renta: rendimiento de actividad económica (estimación directa simplificada) ── */
  function rentaActividad(S, tit, anio) {
    const r = m130(S, tit, anio, 4, { sinPrevios: true });
    const gs = de(S, 'gastos', tit.id).filter(g => anioDe(g.fecha) === anio);
    const porCat = {};
    gs.forEach(g => { const c = CFG_FISCAL.catGastoAct[g.cat] ? g.cat : 'otro'; porCat[c] = r2((porCat[c] || 0) + gastoIRPF(g)); });
    return { ...r, porCat };
  }

  /* ── Renta: rendimiento del capital inmobiliario por inmueble ── */
  const diasAnio = y => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 366 : 365;
  function diasArrendado(S, localId, year) {
    const ini = new Date(year, 0, 1, 12), fin = new Date(year, 11, 31, 12); let d = 0;
    (S.contratos || []).filter(c => c.localId === localId).forEach(c => {
      const a = c.inicio ? new Date(c.inicio + 'T12:00:00') : ini, b = c.fin ? new Date(c.fin + 'T12:00:00') : fin;
      const x = a > ini ? a : ini, y = b < fin ? b : fin; if (y >= x) d += Math.round((y - x) / 864e5) + 1;
    });
    return Math.min(d, diasAnio(year));
  }
  function rentaInmuebles(S, tit, year) {
    const CAT = CFG_FISCAL.catGastoArr, tid = tit.id;
    const fx = de(S, 'facturas', tid).filter(f => anioDe(f.fecha) === year), gs = de(S, 'gastos', tid).filter(g => anioDe(g.fecha) === year);
    const locs = de(S, 'locales', tid);
    const ids = locs.map(l => l.id); if (fx.some(f => !f.localId) || gs.some(g => !g.localId)) ids.push('');
    return ids.map(id => {
      const l = locs.find(x => x.id === id) || null;
      const fs = fx.filter(f => (f.localId || '') === id), gg = gs.filter(g => (g.localId || '') === id);
      const ingresos = r2(fs.reduce((a, f) => a + (+f.base || 0), 0)), ret = r2(fs.reduce((a, f) => a + (+f.retIRPF || 0), 0));
      const porCat = {}, noDeduc = [];
      gg.forEach(g => { const cat = CAT[g.cat] ? g.cat : 'otro'; const imp = r2((+g.base || 0) + (ivaDeducible(g) ? 0 : cuotaGasto(g)));
        if (CAT[cat].nodeduc) { noDeduc.push({ g, imp }); return; } porCat[cat] = r2((porCat[cat] || 0) + imp); });
      const conLimite = r2((porCat.fin || 0) + (porCat.rep || 0)), limiteAplicado = Math.min(conLimite, Math.max(ingresos, 0)), exceso = r2(conLimite - limiteAplicado);
      const otros = Object.entries(porCat).filter(([k]) => !CAT[k].limite).reduce((a, [, v]) => a + v, 0);
      const gastos = r2(limiteAplicado + otros);
      let am = { importe: 0, falta: false, dias: null };
      if (l) {
        const dias = diasArrendado(S, l.id, year), vcT = +l.vcTotal || 0, vcC = +l.vcConst || 0, coste = +l.coste || 0;
        if (!vcC) am = { importe: 0, falta: true, dias };
        else { const pct = vcT > 0 ? vcC / vcT : 1, base = Math.max(coste * pct, vcC);
          am = { importe: r2(base * CFG_FISCAL.renta.amortizacion / 100 * dias / diasAnio(year)), falta: false, dias, pct, base: r2(base), porCoste: coste * pct >= vcC && coste > 0 }; }
      }
      return { id, l, nFx: fs.length, ingresos, ret, porCat, conLimite, limiteAplicado, exceso, gastos, noDeduc, am, neto: r2(ingresos - gastos - am.importe) };
    }).filter(r => r.nFx || Object.keys(r.porCat).length || r.noDeduc.length || (r.l && r.am.dias));
  }

  /* ── Calendario fiscal del titular: obligaciones por periodo con estado ── */
  function calendario(S, tit, anios) {
    const out = [], hoy = new Date();
    (tit.modelos || []).filter(m => m.activo).forEach(m => {
      anios.forEach(anio => {
        const periodos = m.periodicidad === 'T' ? [1, 2, 3, 4] : m.periodicidad === 'M' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [0];
        periodos.forEach(p => {
          // fin del periodo: no antes del alta (desde)
          const finPeriodo = m.periodicidad === 'T' ? new Date(anio, p * 3, 0) : m.periodicidad === 'M' ? new Date(anio, p, 0) : new Date(anio, 11, 31);
          const desde = m.desde || tit.altaActividad || ((tit.iaes || []).map(i => i.fechaInicio).filter(Boolean).sort()[0]) || '';
        if (desde && iso(finPeriodo) < desde) return;
          const k = clavePresentacion(m.codigo, anio, m.periodicidad, p), pr = (tit.presentaciones || {})[k] || {};
          const plazo = plazoModelo(m.codigo, m.periodicidad, anio, p);
          const dias = Math.ceil((plazo - hoy) / 864e5);
          out.push({ codigo: m.codigo, nombre: m.nombre, periodicidad: m.periodicidad, anio, periodo: p, clave: k, plazo, dias,
            etiqueta: m.periodicidad === 'T' ? p + 'T ' + anio : m.periodicidad === 'M' ? pad2(p) + '/' + anio : 'Ejercicio ' + anio,
            presentado: !!pr.presentado, fechaPres: pr.fecha || '', docs: (pr.docs || []).concat((S.documentos || []).filter(d => d.titularId === tit.id && d.presentacion === k && d.adjunto).map(d => d.adjunto)), abierto: finPeriodo >= hoy });
        });
      });
    });
    return out.sort((a, b) => a.plazo - b.plazo);
  }

  const api = { CFG_FISCAL, r2, iso, habil, festivoNacional, plazoModelo, clavePresentacion, anioDe, trimDe, cuotaGasto, ivaDeducible, gastoIRPF,
    m303, m130, rentaActividad, rentaInmuebles, diasArrendado, calendario };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FISCAL = api;
})(typeof window !== 'undefined' ? window : globalThis);
