/* ═══════════════════════════════════════════════════════════════════════════════════════
   MIGR · Conversión de los datos de AppLucia (Agente Comercial ≤ V43) y de Facturación PJLR
   (Arrendamientos ≤ V39) al formato unificado de appFactyGestión.
   - No se pierde nada: cada registro conserva su id original y, en «_orig», los campos que
     el formato nuevo no usa directamente.
   - Los adjuntos (PDF, imágenes) salen del JSON y pasan al almacén de adjuntos, sin duplicados
     (se identifican por su huella SHA-256).
   - Es idempotente: importar dos veces el mismo origen sustituye el titular, no lo duplica.
   Funciona igual en el navegador y en Node (pruebas de migración).
   ═══════════════════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  const r2 = n => Math.round((+n || 0) * 100) / 100;
  const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
  const arr = a => Array.isArray(a) ? a : [];
  const quitar = (o, claves) => { const c = {}; Object.keys(o || {}).forEach(k => { if (!claves.includes(k)) c[k] = o[k]; }); return c; };
  const vacioObj = o => !o || !Object.keys(o).length;

  /* ── adjuntos ─────────────────────────────────────────────────────────────── */
  function almacenAdjuntos(env) {
    const porHash = new Map(), lista = [];
    let n = 0;
    return {
      lista,
      async poner(bytes, nombre, tipo) {
        if (!bytes || !bytes.length) return null;
        const h = await env.sha256(bytes);
        let a = porHash.get(h);
        if (!a) {
          a = { id: 'adj_' + h.slice(0, 20), nombre: nombre || 'adjunto', tipo: tipo || env.mime(nombre), size: bytes.length, hash: h, bytes };
          porHash.set(h, a); lista.push(a); n++;
        }
        return { adj: a.id, nombre: nombre || a.nombre, tipo: tipo || a.tipo, size: a.size };
      },
      async desdeDataUrl(dataUrl, nombre, tipo) {
        const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(String(dataUrl || ''));
        if (!m) return null;
        const bytes = m[2] ? env.b64decode(m[3]) : new TextEncoder().encode(decodeURIComponent(m[3]));
        return this.poner(bytes, nombre, tipo || m[1]);
      },
      get total() { return n; }
    };
  }

  /* Adjunto con el formato de AppLucia: {nombre,tipo,data|dataUrl} o {carpeta_zip,archivo_zip} */
  async function adjLucia(a, files, store, log, donde) {
    if (!a || typeof a !== 'object') return null;
    const data = a.data || a.dataUrl;
    if (data) return store.desdeDataUrl(data, a.nombre, a.tipo);
    if (a.carpeta_zip && a.archivo_zip) {
      const ruta = a.carpeta_zip.replace(/\/$/, '') + '/' + a.archivo_zip;
      const b = files[ruta];
      if (b) return store.poner(b, a.nombre || a.archivo_zip, a.tipo);
      log.push('⚠ No se encontró el adjunto «' + ruta + '» (' + donde + '). Se conserva la referencia.');
      return { adj: null, nombre: a.nombre || a.archivo_zip, tipo: a.tipo || '', perdido: ruta };
    }
    return null;
  }

  /* ── utilidades de facturas ───────────────────────────────────────────────── */
  // Reparte las cuotas entre líneas respetando EXACTAMENTE los totales guardados en la factura.
  function lineasConTotales(lineas, ivaPct, irpfPct, totIva, totIrpf) {
    const its = lineas.map(l => {
      const base = r2(l.base != null ? l.base : l.importe);
      return { concepto: String(l.concepto || ''), base, iva: +ivaPct || 0, irpf: +irpfPct || 0,
        cuotaIVA: r2(base * (+ivaPct || 0) / 100), retIRPF: r2(base * (+irpfPct || 0) / 100) };
    });
    if (its.length) {
      const dI = r2(totIva - its.reduce((a, b) => a + b.cuotaIVA, 0));
      const dR = r2(totIrpf - its.reduce((a, b) => a + b.retIRPF, 0));
      const u = its[its.length - 1]; u.cuotaIVA = r2(u.cuotaIVA + dI); u.retIRPF = r2(u.retIRPF + dR);
    }
    its.forEach(i => { i.total = r2(i.base + i.cuotaIVA - i.retIRPF); });
    return its;
  }

  const MODELOS_BASE = {
    '303': { nombre: 'IVA · Autoliquidación trimestral', periodicidad: 'T' },
    '130': { nombre: 'IRPF · Pago fraccionado (estimación directa)', periodicidad: 'T' },
    '115': { nombre: 'Retenciones de arrendamientos (lo presenta el arrendatario)', periodicidad: 'T' },
    '390': { nombre: 'IVA · Declaración-resumen anual', periodicidad: 'A' },
    '180': { nombre: 'Resumen anual de retenciones de arrendamientos (arrendatario)', periodicidad: 'A' },
    '100': { nombre: 'IRPF · Declaración de la Renta', periodicidad: 'A' },
    '347': { nombre: 'Declaración anual de operaciones con terceros', periodicidad: 'A' }
  };

  /* ══════════════════════════ AppLucia → titular de actividad económica ══════════════════ */
  async function desdeAppLucia(src, files, env, opts) {
    opts = opts || {};
    const log = [], store = opts.store || almacenAdjuntos(env);
    const s = src.state && src.config === undefined ? src.state : src;   // admite {state:{…}}
    const c = s.config || {};
    const tid = opts.titularId || 'tit_lucia_' + String(c.nif || 'agente').toUpperCase().replace(/[^0-9A-Z]/g, '');
    const iaes = arr(c.iaes).length ? arr(c.iaes) : (c.iae ? [{ id: 'iae_mig', epigrafe: String(c.iae), fechaInicio: '' }] : []);

    const modelos = arr(c.modelosObligados).map(m => ({
      codigo: String(m.numero || m.codigo || ''), nombre: m.nombre || (MODELOS_BASE[m.numero] || {}).nombre || '',
      periodicidad: /^tri/i.test(m.periodicidad) ? 'T' : /^men/i.test(m.periodicidad) ? 'M' : 'A',
      activo: m.activo !== false, desde: m.desde || '', _orig: quitar(m, ['numero', 'nombre', 'periodicidad', 'activo', 'desde'])
    })).filter(m => m.codigo);
    if (!modelos.length) ['303', '130', '390', '100'].forEach(k => modelos.push({ codigo: k, ...MODELOS_BASE[k], activo: true, desde: '' }));

    const presentaciones = {};
    Object.entries(isObj(s.presentacionesModelos) ? s.presentacionesModelos : {}).forEach(([k, v]) => {
      presentaciones[k] = { presentado: !!(v && v.presentado), fecha: (v && v.fecha) || '', docs: [], nota: (v && v.nota) || '' };
    });
    const cierres = {};
    Object.entries(isObj(s.trimestresCerrados) ? s.trimestresCerrados : {}).forEach(([k, v]) => { cierres[k] = { fecha: (v && v.fecha) || '', resumen: (v && v.resumen) || null, origen: 'AppLucia' }; });

    // BOJA: los adjuntos pasan al almacén
    const cbIn = isObj(s.cumplimientoBoja) ? s.cumplimientoBoja : {};
    const cbAdj = { req: {}, obl: {}, esp: {}, doc: {} };
    for (const g of Object.keys(cbAdj)) {
      const grp = (cbIn.adjuntos && cbIn.adjuntos[g]) || {};
      for (const [k, lst] of Object.entries(grp)) {
        cbAdj[g][k] = [];
        for (const a of arr(lst)) {
          const ref = await adjLucia(a, files, store, log, 'BOJA ' + g + '/' + k);
          if (ref) cbAdj[g][k].push({ ...ref, id: a.id || ref.adj, fecha: a.fecha || '' });
        }
      }
    }
    const boja = { ...quitar(cbIn, ['adjuntos']), adjuntos: cbAdj };
    const ba = isObj(s.bonifAutonomo) ? { ...s.bonifAutonomo } : {};

    const titular = {
      id: tid, alias: opts.alias || 'Agente comercial', nombre: c.nombre || '', nif: c.nif || '', dir: c.dir || '', loc: c.loc || '',
      tel: c.tel || '', email: c.email || '', iban: c.iban || '', obs: c.obs || '', cabecera: c.cabecera || '',
      color: '#E0A43B', actividades: { economica: true, arrendamiento: false }, iaes,
      fact: { serie: 'FAC-{AAAA}-', serieRect: 'R-{AAAA}-', digits: 3, nextNum: 1, ivaDef: 21, irpfDef: 15, pieLegal: '', metodoPago: 'Transferencia bancaria', diaVenc: 0 },
      modelos, presentaciones, cierres, pagos130: isObj(s.pagos130) ? { ...s.pagos130 } : {},
      liqAjustes: isObj(s.liqAjustes) ? { ...s.liqAjustes } : { pctDificil: 5, rendNetoAnterior: null },
      bonifAutonomo: ba, cumplimientoBoja: boja,
      docCategorias: arr(s.docCategorias).slice(), organismos: arr(s.organismosPublicos).slice(),
      modelosManual: arr(s.modelosManualLiquidacion).map(m => ({ ...m })),
      origen: { app: 'AppLucia', importado: env.ahora(), version: opts.version || '' }
    };
    // Serie: se deduce de la numeración usada (FAC-2026-001 → «FAC-{AAAA}-», 3 dígitos)
    const nums = arr(s.facturas).map(f => String(f.numero || '')).filter(Boolean);
    const m0 = nums.map(n => /^(.*?)(20\d\d)(\D*)(\d+)$/.exec(n)).find(Boolean);
    if (m0) { titular.fact.serie = m0[1] + '{AAAA}' + m0[3]; titular.fact.digits = m0[4].length; }
    if (ba.smiAnualReferencia && opts.smiVigente && +ba.smiAnualReferencia !== +opts.smiVigente)
      log.push('ℹ Bonificación RETA: el SMI de referencia guardado (' + ba.smiAnualReferencia + ' €) no coincide con el SMI anual vigente (' + opts.smiVigente + ' €, RD 126/2026). Revísalo en «Bonificación RETA».');

    const T = x => ({ ...x, titularId: tid });
    const clientes = arr(s.clientes).map(x => T({ id: x.id, nombre: x.nombre || '', nif: x.nif || '', contacto: x.contacto || '', cargo: x.cargo || '',
      tel: x.tel || '', email: x.email || '', dir: x.direccion || x.dir || '', iban: x.iban || '', comision: x.comision != null ? +x.comision : null,
      cobro: x.cobro || '', estado: x.estado || 'Activo', irpf: null, notas: x.notas || '' }));
    const proveedores = arr(s.proveedores).map(x => T({ id: x.id, nombre: x.nombre || '', nif: x.nif || '', tipo: x.tipo || 'proveedor', contacto: x.contacto || '',
      tel: x.tel || '', email: x.email || '', dir: x.direccion || x.dir || '', iban: x.iban || '', pago: x.pago || '', diasPago: +x.vencimiento || 0, notas: x.notas || '' }));

    const snapEmisor = { nombre: titular.nombre, nif: titular.nif, dir: titular.dir, loc: titular.loc, iban: titular.iban, tel: titular.tel, email: titular.email, pieLegal: '' };
    const facturas = arr(s.facturas).map(f => {
      const ivaPct = +(f.ivaPct != null ? f.ivaPct : f.iva) || 0, irpfPct = +(f.irpfPct != null ? f.irpfPct : f.irpf) || 0;
      const lineas = arr(f.lineas).length ? f.lineas : [{ concepto: f.concepto, importe: f.base }];
      const items = lineasConTotales(lineas, ivaPct, irpfPct, +f.cuotaIva || 0, +f.cuotaIrpf || 0);
      const cli = clientes.find(c => c.id === f.clienteId) || {};
      return T({ id: f.id, numero: f.numero || '', fecha: f.fecha || '', venc: f.vence || f.venc || '', clienteId: f.clienteId || '', localId: '',
        concepto: f.concepto || '', items, base: r2(f.base), cuotaIVA: r2(f.cuotaIva), retIRPF: r2(f.cuotaIrpf), total: r2(f.total),
        tipo: f.tipo === 'rectificativa' ? 'rectificativa' : 'ordinaria', rectificaId: f.rectificaId || '', rectificaNum: f.rectificaNum || '', motivo: f.motivo || '',
        cobrada: !!f.cobrado, fechaCobro: f.fechaCobro || '', metodoPago: f.metodoPago || titular.fact.metodoPago, notas: f.notas || '',
        snap: { emisor: snapEmisor, cliente: { nombre: f.clienteNombre || cli.nombre || '', nif: cli.nif || '', dir: cli.dir || '', email: cli.email || '' }, local: null, fecha: env.ahora(), legacy: true },
        createdAt: f.createdAt || '', _orig: quitar(f, ['id', 'numero', 'fecha', 'clienteId', 'clienteNombre', 'concepto', 'lineas', 'base', 'ivaPct', 'irpfPct', 'cuotaIva', 'cuotaIrpf', 'iva', 'irpf', 'total', 'notas', 'cobrado', 'fechaCobro']) });
    });
    // Comprobación: los totales nuevos coinciden con los originales
    facturas.forEach(f => {
      const b = r2(f.items.reduce((a, i) => a + i.base, 0));
      if (Math.abs(b - f.base) > 0.009) log.push('⚠ Factura ' + f.numero + ': la suma de líneas (' + b + ') difiere de la base guardada (' + f.base + '). Se respeta la base guardada.');
    });

    const gastos = [];
    for (const g of arr(s.gastos)) {
      const prov = proveedores.find(p => p.id === g.proveedorId) || {};
      gastos.push(T({ id: g.id, fecha: g.fecha || '', proveedorId: g.proveedorId || '', prov: g.proveedorNombre || prov.nombre || '', provNif: prov.nif || '',
        ref: g.numero || g.ref || '', concepto: g.concepto || '', base: r2(g.base), iva: +g.iva || 0, cuotaIVA: r2((+g.base || 0) * (+g.iva || 0) / 100),
        total: r2(g.total != null ? g.total : (+g.base || 0) * (1 + (+g.iva || 0) / 100)), deducibleIVA: true, deducibleIRPF: true,
        cat: g.categoria || '', localId: '', estado: g.estado === 'pendiente' ? 'pendiente' : 'pagado', vence: g.vence || '', fechaPago: g.fechaPago || '',
        adjunto: await adjLucia(g.adjunto, files, store, log, 'gasto ' + (g.concepto || g.id)), notas: g.notas || '',
        _orig: quitar(g, ['id', 'fecha', 'proveedorId', 'proveedorNombre', 'estado', 'concepto', 'base', 'iva', 'total', 'vence', 'notas', 'adjunto']) }));
    }
    const documentos = [];
    for (const d of arr(s.documentos)) documentos.push(T({ id: d.id, fecha: d.fecha || '', categoria: d.categoria || '', titulo: d.titulo || '', notas: d.notas || '',
      entidadTipo: d.entidadTipo || '', entidadId: d.entidadId || '', entidadNombre: d.entidadNombre || '', adjunto: await adjLucia(d.adjunto, files, store, log, 'documento ' + (d.titulo || d.id)) }));
    const vencimientos = [];
    for (const v of arr(s.vencimientos)) vencimientos.push(T({ id: v.id, titulo: v.titulo || '', categoria: v.categoria || '', fecha: v.fecha || '', periodicidad: v.periodicidad || 'unica',
      aviso: v.aviso != null ? +v.aviso : 15, importe: v.importe != null ? +v.importe : null, notas: v.notas || '', cumplido: !!v.cumplido, fechaCumplido: v.fechaCumplido || '',
      adjunto: await adjLucia(v.adjunto, files, store, log, 'vencimiento ' + (v.titulo || v.id)), _orig: quitar(v, ['id', 'titulo', 'categoria', 'fecha', 'periodicidad', 'aviso', 'importe', 'notas', 'adjunto', 'cumplido', 'fechaCumplido']) }));
    const agenda = arr(s.agenda).map(a => T({ id: a.id, fecha: a.fecha || '', hora: a.hora || '', titulo: a.titulo || a.asunto || a.texto || '', tipo: a.tipo || '',
      clienteId: a.clienteId || '', estado: a.estado || (a.hecho ? 'hecha' : 'pendiente'), notas: a.notas || '', _orig: a }));

    log.unshift('✓ AppLucia: ' + clientes.length + ' clientes, ' + proveedores.length + ' proveedores, ' + facturas.length + ' facturas, ' + gastos.length + ' gastos, ' +
      documentos.length + ' documentos, ' + vencimientos.length + ' vencimientos, ' + agenda.length + ' tareas.');
    return { titular, colecciones: { clientes, proveedores, facturas, gastos, documentos, vencimientos, agenda, locales: [], contratos: [] }, store, log };
  }

  /* ══════════════════════════ Arrendamientos → titular arrendador ══════════════════════════ */
  async function desdeArrendamientos(d, files, env, opts) {
    opts = opts || {};
    const log = [], store = opts.store || almacenAdjuntos(env);
    const st = d.settings || {};
    const tid = opts.titularId || 'tit_arr_' + String(st.nif || 'arrendador').toUpperCase().replace(/[^0-9A-Z]/g, '');
    const ui = d.ui || {};
    const modelos = arr(st.obligaciones).map(o => ({ codigo: String(o.codigo), nombre: o.nombre || '', periodicidad: o.periodicidad === 'T' ? 'T' : o.periodicidad === 'M' ? 'M' : 'A',
      activo: !!o.activo, desde: o.desde || '', _orig: quitar(o, ['codigo', 'nombre', 'periodicidad', 'activo']) }));
    // Presentaciones: ui.plazos {"2025-303-1":true} + justificantes docsModelos
    const keyNueva = k => { const m = /^(\d{4})-(\d{3})(?:-(\d))?$/.exec(k); return m ? (m[2] + '_' + m[1] + (m[3] ? '_T' + m[3] : '')) : k; };
    const presentaciones = {};
    Object.entries(isObj(ui.plazos) ? ui.plazos : {}).forEach(([k, v]) => { if (v) presentaciones[keyNueva(k)] = { presentado: true, fecha: '', docs: [], nota: '' }; });
    for (const [k, lst] of Object.entries(isObj(st.docsModelos) ? st.docsModelos : {})) {
      const nk = keyNueva(k); presentaciones[nk] = presentaciones[nk] || { presentado: false, fecha: '', docs: [], nota: '' };
      for (const doc of arr(lst)) {
        let ref = null;
        const anio = doc.anio || k.slice(0, 4);
        const b = files['modelos/' + anio + '/' + doc.archivo] || files[doc.archivo];
        if (doc.data || doc.dataUrl) ref = await store.desdeDataUrl(doc.data || doc.dataUrl, doc.nombre, doc.tipo);
        else if (b) ref = await store.poner(b, doc.nombre || doc.archivo, doc.tipo || 'application/pdf');
        else { log.push('⚠ Justificante «' + (doc.archivo || doc.nombre) + '» (' + k + ') no encontrado: se conserva la referencia.'); ref = { adj: null, nombre: doc.nombre || doc.archivo, tipo: doc.tipo || '', perdido: 'modelos/' + anio + '/' + doc.archivo }; }
        presentaciones[nk].docs.push({ ...ref, fecha: (doc.at || '').slice(0, 10) });
        if (!presentaciones[nk].fecha && doc.at) presentaciones[nk].fecha = doc.at.slice(0, 10);
      }
    }
    const cierres = {};
    Object.entries(isObj(st.cierres) ? st.cierres : {}).forEach(([k, v]) => { const m = /^(\d{4})-(\d)$/.exec(k); if (m) cierres[m[1] + '_T' + m[2]] = { fecha: ((v && v.at) || '').slice(0, 10), resumen: null, origen: 'Arrendamientos' }; });

    const titular = {
      id: tid, alias: opts.alias || 'Arrendamientos', nombre: st.nombre || '', nif: st.nif || '', dir: st.dir || '', loc: st.loc || st.pie || '',
      tel: st.tel || '', email: st.email || '', iban: st.iban || '', obs: '', cabecera: '', color: '#2DB5A0',
      actividades: { economica: false, arrendamiento: true }, iaes: [],
      fact: { serie: st.serie || 'A/{AAAA}/', serieRect: st.serieRect || 'R/{AAAA}/', digits: +st.digits || 2, nextNum: +st.nextNum || 1,
        ivaDef: st.iva != null ? +st.iva : 21, irpfDef: st.irpf != null ? +st.irpf : 19, pieLegal: st.pieLegal || '', metodoPago: 'Transferencia bancaria',
        diaVenc: st.diaVenc != null ? +st.diaVenc : 5, extraCif: st.extraCif || '' },
      modelos, presentaciones, cierres, pagos130: {}, liqAjustes: { pctDificil: 5, rendNetoAnterior: null }, bonifAutonomo: {}, cumplimientoBoja: {},
      docCategorias: ['Contratos', 'AEAT', 'Ayuntamiento', 'Comunidad de propietarios', 'Seguros'], organismos: [], modelosManual: [],
      origen: { app: 'Arrendamientos', importado: env.ahora(), version: d._v || '' },
      _orig: quitar(st, ['nombre', 'nif', 'dir', 'loc', 'pie', 'tel', 'iban', 'serie', 'serieRect', 'digits', 'nextNum', 'iva', 'irpf', 'pieLegal', 'diaVenc', 'obligaciones', 'docsModelos', 'cierres'])
    };
    const T = x => ({ ...x, titularId: tid });
    const clientes = arr(d.clientes).map(x => T({ id: x.id, nombre: x.nombre || '', nif: x.nif || '', contacto: '', cargo: '', tel: x.tel || '', email: x.email || '',
      dir: x.dir || '', iban: x.iban || '', comision: null, cobro: '', estado: 'Activo', irpf: x.irpf != null && x.irpf !== '' ? +x.irpf : null, notas: x.notas || '' }));
    const locales = arr(d.locales).map(l => T({ id: l.id, alias: l.alias || '', dir: l.dir || '', ref: l.ref || '', inquilinoId: l.inquilinoId || '',
      renta: +l.renta || 0, fianza: +l.fianza || 0, iva: l.iva != null ? +l.iva : null, irpf: l.irpf != null ? +l.irpf : null,
      vcTotal: +l.vcTotal || 0, vcConst: +l.vcConst || 0, coste: +l.coste || 0, notas: l.notas || '', _orig: quitar(l, ['id', 'alias', 'dir', 'ref', 'inquilinoId', 'renta', 'fianza', 'iva', 'irpf', 'vcTotal', 'vcConst', 'coste', 'notas']) }));
    const contratos = arr(d.contratos).map(c => T({ id: c.id, localId: c.localId || '', inquilinoId: c.inquilinoId || '', inicio: c.inicio || '', fin: c.fin || '',
      renta: +c.renta || 0, fianza: +c.fianza || 0, iva: c.iva != null ? +c.iva : null, irpf: c.irpf != null ? +c.irpf : null, actualizacion: c.actualizacion || '', notas: c.notas || '',
      _orig: quitar(c, ['id', 'localId', 'inquilinoId', 'inicio', 'fin', 'renta', 'fianza', 'iva', 'irpf', 'notas']) }));
    const facturas = arr(d.facturas).map(f => {
      let items = arr(f.items).map(it => ({ concepto: it.concepto || f.concepto || '', base: r2(it.base), iva: +it.iva || 0, irpf: +it.irpf || 0, cuotaIVA: r2(it.cuotaIVA), retIRPF: r2(it.retIRPF), total: r2(it.total) }));
      if (!items.length) items = [{ concepto: f.concepto || 'Arrendamiento', base: r2(f.base), iva: +(f.ivaTipo != null ? f.ivaTipo : 21), irpf: +(f.irpfTipo != null ? f.irpfTipo : 19), cuotaIVA: r2(f.cuotaIVA), retIRPF: r2(f.retencionIRPF), total: r2(f.total) }];
      const tot = k => r2(items.reduce((a, b) => a + (+b[k] || 0), 0));
      return T({ id: f.id, numero: f.numero || '', fecha: f.fecha || '', venc: f.venc || '', clienteId: f.clienteId || '', localId: f.localId || '', concepto: f.concepto || '',
        items, base: f.base != null ? r2(f.base) : tot('base'), cuotaIVA: f.cuotaIVA != null ? r2(f.cuotaIVA) : tot('cuotaIVA'),
        retIRPF: f.retencionIRPF != null ? r2(f.retencionIRPF) : tot('retIRPF'), total: f.total != null ? r2(f.total) : tot('total'),
        tipo: f.tipo === 'rectificativa' ? 'rectificativa' : 'ordinaria', rectificaId: f.rectificaId || '', rectificaNum: f.rectificaNum || '', motivo: f.motivoRect || f.motivo || '',
        cobrada: !!f.pagada, fechaCobro: f.fechaPago || f.fechaCobro || '', metodoPago: f.metodoPago || 'Transferencia bancaria', notas: f.notas || '',
        snap: f.snap || null, createdAt: f.createdAt || '',
        _orig: quitar(f, ['id', 'numero', 'fecha', 'venc', 'clienteId', 'localId', 'concepto', 'items', 'base', 'cuotaIVA', 'retencionIRPF', 'total', 'tipo', 'pagada', 'metodoPago', 'notas', 'snap', 'createdAt']) });
    });
    const gastos = [];
    for (const g of arr(d.gastos)) {
      const imp = g.importe != null ? +g.importe : +g.base || 0;
      gastos.push(T({ id: g.id, fecha: g.fecha || '', proveedorId: '', prov: g.prov || '', provNif: g.provNif || '', ref: g.ref || '', concepto: g.concepto || '',
        base: r2(imp), iva: +g.iva || 0, cuotaIVA: r2(imp * (+g.iva || 0) / 100), total: r2(imp * (1 + (+g.iva || 0) / 100)),
        deducibleIVA: g.deducible !== false && (+g.iva || 0) > 0, deducibleIRPF: !['mej', 'nod'].includes(g.cat), cat: g.cat || '', localId: g.localId || '',
        estado: g.pagado === false ? 'pendiente' : 'pagado', vence: g.venc || '', fechaPago: '',
        adjunto: g.adjunto ? (g.adjunto.data || g.adjunto.dataUrl ? await store.desdeDataUrl(g.adjunto.data || g.adjunto.dataUrl, g.adjunto.nombre, g.adjunto.tipo) : null) : null,
        notas: g.notas || '', _orig: quitar(g, ['id', 'fecha', 'prov', 'provNif', 'ref', 'concepto', 'importe', 'iva', 'deducible', 'cat', 'localId', 'notas', 'adjunto']) }));
    }
    const vencimientos = arr(d.vencimientos).map(v => T({ id: v.id, titulo: v.titulo || v.concepto || '', categoria: v.categoria || v.tipo || '', fecha: v.fecha || '', periodicidad: v.periodicidad || 'unica',
      aviso: v.aviso != null ? +v.aviso : 15, importe: v.importe != null ? +v.importe : null, notas: v.notas || '', cumplido: !!(v.cumplido || v.hecho), fechaCumplido: '', adjunto: null, _orig: v }));
    const agenda = arr(d.agenda).map(a => T({ id: a.id, fecha: a.fecha || '', hora: a.hora || '', titulo: a.titulo || a.texto || '', tipo: a.tipo || '', clienteId: a.clienteId || '',
      estado: a.hecho || a.estado === 'hecha' ? 'hecha' : 'pendiente', notas: a.notas || '', _orig: a }));

    const auth = isObj(d._usuarios) && Array.isArray(d._usuarios.items) ? JSON.parse(JSON.stringify(d._usuarios)) : null;
    log.unshift('✓ Arrendamientos: ' + clientes.length + ' arrendatarios, ' + locales.length + ' inmuebles, ' + contratos.length + ' contratos, ' + facturas.length + ' facturas, ' +
      gastos.length + ' gastos, ' + Object.keys(presentaciones).length + ' presentaciones de modelos' + (auth ? ', ' + auth.items.length + ' usuario(s)' : '') + '.');
    return { titular, colecciones: { clientes, proveedores: [], locales, contratos, facturas, gastos, documentos: [], vencimientos, agenda }, auth, store, log };
  }

  /* ── Incorporar un resultado al estado unificado (sustituye el titular si ya existía) ── */
  const COLECCIONES = ['clientes', 'proveedores', 'locales', 'contratos', 'facturas', 'gastos', 'documentos', 'vencimientos', 'agenda'];
  function incorporar(state, res) {
    const tid = res.titular.id;
    state.titulares = arr(state.titulares).filter(t => t.id !== tid).concat([res.titular]);
    COLECCIONES.forEach(k => {
      const nuevos = arr(res.colecciones[k]);
      const ids = new Set(nuevos.map(x => x.id));
      state[k] = arr(state[k]).filter(x => x.titularId !== tid && !ids.has(x.id)).concat(nuevos);
    });
    if (res.auth) {
      state.auth = state.auth && Array.isArray(state.auth.items) ? state.auth : { items: [], borrados: [], recuperacion: null };
      res.auth.items.forEach(u => {
        const prev = state.auth.items.find(x => String(x.usuario).toLowerCase() === String(u.usuario).toLowerCase());
        if (!prev) state.auth.items.push({ ...u, titulares: u.rol === 'admin' ? '*' : [tid] });
        else if (prev.titulares !== '*' && Array.isArray(prev.titulares) && !prev.titulares.includes(tid)) prev.titulares.push(tid);
      });
      if (!state.auth.recuperacion && res.auth.recuperacion) state.auth.recuperacion = res.auth.recuperacion;
    }
    return state;
  }

  /* ── Reconocer el formato de un JSON ── */
  function detectar(j) {
    if (!isObj(j)) return '';
    if (j._app === 'appFactyGestion') return 'propio';
    if (j._app === 'ArrendamientosPJ' || (j.settings && Array.isArray(j.locales))) return 'arrendamientos';
    const s = j.state && !j.config ? j.state : j;
    if (s.config && (Array.isArray(s.facturas) || s.bonifAutonomo || s.cumplimientoBoja)) return 'applucia';
    return '';
  }


  /* ── Carpeta «datos» separada por titular ──
     datos\config.json                       → usuarios, apariencia, lista de titulares y su carpeta
     datos\<NIF>_<Nombre>\titular.json        → el titular y TODOS sus registros
     datos\<NIF>_<Nombre>\adjuntos\<id>       → sus PDF e imágenes                              */
  const slugC = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\- ]+/g, '').trim().replace(/\s+/g, '_').slice(0, 60) || 'titular';
  function carpetaTitular(t, usadas) {
    if (t.carpeta) return t.carpeta;
    let c = slugC((t.nif ? t.nif + '_' : '') + (t.nombre || t.alias)), n = 2, base = c;
    while (usadas && usadas.has(c)) c = base + '_' + n++;
    t.carpeta = c; return c;
  }
  function adjDe(o, set) { if (!o || typeof o !== 'object') return set; if (Array.isArray(o)) { o.forEach(x => adjDe(x, set)); return set; } if (typeof o.adj === 'string' && o.adj.startsWith('adj_')) set.add(o.adj); Object.values(o).forEach(x => adjDe(x, set)); return set; }
  function dividir(S, meta) {
    const usadas = new Set(), mm = new Map((meta || []).map(m => [m.id, m]));
    const porTitular = (S.titulares || []).map(t => {
      const carpeta = carpetaTitular(t, usadas); usadas.add(carpeta);
      const datos = { _app: 'appFactyGestion', _tipo: 'titular', _v: S._v || 1, modificado: S.modificado || '', titular: t };
      COLECCIONES.forEach(k => { datos[k] = (S[k] || []).filter(x => x.titularId === t.id); });
      const ids = [...adjDe(datos, new Set())];
      datos._adjuntos = ids.map(id => mm.get(id)).filter(Boolean);
      return { carpeta, datos, ids };
    });
    const config = { _app: 'appFactyGestion', _tipo: 'config', _v: S._v || 1, creado: S.creado || '', modificado: S.modificado || '', auth: S.auth, ui: S.ui || {},
      titulares: porTitular.map(p => ({ id: p.datos.titular.id, alias: p.datos.titular.alias, nif: p.datos.titular.nif, carpeta: p.carpeta, archivo: p.carpeta + '/titular.json' })) };
    for (const k of Object.keys(S)) if (!['titulares', 'auth', 'ui', '_adjuntos', ...COLECCIONES].includes(k) && !(k in config)) config[k] = S[k];
    return { config, porTitular };
  }
  // lista: [{carpeta, datos}] → estado unificado; los metadatos de adjuntos llevan su ruta
  function unir(config, lista) {
    const S = { ...config, titulares: [] }; delete S._tipo; COLECCIONES.forEach(k => { S[k] = []; });
    const meta = [];
    lista.forEach(({ carpeta, datos }) => {
      if (!datos || !datos.titular) return;
      S.titulares.push({ ...datos.titular, carpeta });
      COLECCIONES.forEach(k => { S[k] = S[k].concat(Array.isArray(datos[k]) ? datos[k] : []); });
      (datos._adjuntos || []).forEach(m => meta.push({ ...m, ruta: ['datos', carpeta, 'adjuntos'] }));
    });
    S._adjuntos = meta; return S;
  }

  const api = { dividir, unir, carpetaTitular, desdeAppLucia, desdeArrendamientos, incorporar, detectar, almacenAdjuntos, COLECCIONES, MODELOS_BASE, lineasConTotales };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MIGR = api;
})(typeof window !== 'undefined' ? window : globalThis);
