/* ═══ PRESENTACIÓN DE MODELOS EN LA AEAT (V13) ══════════════════════════════════════════════════
   Genera el fichero oficial de los modelos 303, 130 y 390 para importarlo en la Sede de la AEAT.
   Portado de Gestor Fiscal (appFiscal, módulos v336, v338 y v344): mismos diseños de registro,
   mismas posiciones y mismas comprobaciones. Los importes salen de liq303 y F.m130, sin recalcular.
   · No firma ni envía: el fichero se importa en la Sede y se presenta allí con certificado o Cl@ve.
   · Generar el fichero NUNCA marca el modelo como presentado; eso se anota con el justificante.
   · Si no hay diseño para el ejercicio, no se genera nada (nunca se usa el de otro año).
   Datos: titular.aeat (declarante) y titular.aeatDecl[clave] (una entrada por declaración).        */
const PRES = (() => {
  const URLD = 'https://sede.agenciatributaria.gob.es/static_files/Sede/Disenyo_registro/';
  const DISENOS = {
    revisado: '19/12/2026',
    '130': [{ id: '130-v1.2', version: '1.2', norma: 'Orden HAP/258/2015', desde: 2019, hasta: null, fuente: URLD + 'DR_100_199/archivos/DR130e15v12.xls', estado: 'Importado y validado en la Sede el 19/12/2026 con Gestor Fiscal.' }],
    '303': [
      { id: '303-2026-v1.01', version: '1.01', norma: 'ejercicio 2026, Orden HAC/27/2026', desde: 2026, hasta: 2026, variante: 2026, fuente: URLD + 'DR_300_399/archivos_26/DR303e26v101.xlsx', estado: 'Formato aceptado por el simulador de la AEAT el 19/12/2026 con Gestor Fiscal. Falta comprobarlo con una declaración real.' },
      { id: '303-2027-v1.00', version: '1.00', norma: 'ejercicio 2027 y siguientes', desde: 2027, hasta: null, variante: 2027, fuente: URLD + 'DR_300_399/archivos_27/DR303e27.xlsx', estado: 'Sin comprobar todavía en la Sede.' }],
    '390': [{ id: '390-2026-v1.00', version: '1.00', norma: 'ejercicio 2026 y siguientes, Orden HAC/27/2026', desde: 2026, hasta: null, fuente: URLD + 'DR_300_399/archivos_26/dr390e2026.xlsx', estado: 'Sin comprobar todavía en la Sede.' }]
  };
  const SEDE = {
    '130': y => y === 2026 ? 'https://www1.agenciatributaria.gob.es/wlpl/PAMW-M130/E2026/CONT/index.zul' : 'https://sede.agenciatributaria.gob.es/Sede/ayuda/consultas-informaticas/presentacion-declaraciones-ayuda-tecnica/modelo-130/pre130-presentacion-formulario-web.html',
    '303': y => y >= 2026 ? 'https://www1.agenciatributaria.gob.es/wlpl/TOAE-JDIT/VentanaCensalIva?fOrigen=pre303' : 'https://sede.agenciatributaria.gob.es/Sede/procedimientoini/G414.shtml',
    '390': () => 'https://sede.agenciatributaria.gob.es/Sede/procedimientoini/G412.shtml'
  };
  const TIPOS = {
    '130': { I: 'I · Ingreso', U: 'U · Domiciliación del ingreso', G: 'G · Ingreso en la cuenta corriente tributaria', N: 'N · Negativa', B: 'B · Resultado a deducir (1T a 3T)' },
    '303': { I: 'I · Ingreso', U: 'U · Domiciliación del ingreso', G: 'G · Ingreso en la cuenta corriente tributaria', N: 'N · Sin actividad o resultado cero', C: 'C · Solicitud de compensación', D: 'D · Devolución por transferencia', V: 'V · Devolución en la cuenta corriente tributaria' }
  };
  const diseno = (cod, y) => (DISENOS[cod] || []).find(d => y >= d.desde && (d.hasta === null || y <= d.hasta)) || null;
  const cent = x => Math.round((+x || 0) * 100), e2 = c => eur(c / 100);

  /* ── Motor de registros de longitud fija ── */
  function texto(s) {
    return String(s ?? '').toUpperCase().replace(/[ÁÀÄÂ]/g, 'A').replace(/[ÉÈËÊ]/g, 'E').replace(/[ÍÌÏÎ]/g, 'I').replace(/[ÓÒÖÔ]/g, 'O').replace(/[ÚÙÜÛ]/g, 'U').replace(/[^A-Z0-9ÑÇ ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function importe(c, lon, signo) {
    c = Math.round(Number(c) || 0); const neg = c < 0, dig = String(Math.abs(c)), ancho = neg ? lon - 1 : lon;
    if (neg && !signo) throw new Error('importe negativo en un campo sin signo');
    if (dig.length > ancho) throw new Error('importe fuera de rango');
    return (neg ? 'N' : '') + dig.padStart(ancho, '0');
  }
  // Escritor: cada campo dice en qué posición empieza según el diseño; si no coincide, no hay fichero.
  // tipo: K constante · B blancos · An texto · Num número · P importe sin signo · N importe con signo
  function registro(campos, total) {
    let s = '';
    campos.forEach(([id, pos, lon, tipo, v]) => {
      if (s.length + 1 !== pos) throw new Error('Campo «' + id + '»: empieza en la posición ' + (s.length + 1) + ' y el diseño dice ' + pos + '.');
      let x;
      try {
        if (tipo === 'K') x = String(v); else if (tipo === 'B') x = ' '.repeat(lon);
        else if (tipo === 'An') x = String(v ?? '').slice(0, lon).padEnd(lon, ' ');
        else if (tipo === 'Num') x = String(v ?? '').replace(/\D/g, '').padStart(lon, '0');
        else x = importe(v, lon, tipo === 'N');
      } catch (e) { throw new Error(id + ': ' + e.message); }
      if (x.length !== lon) throw new Error('Campo «' + id + '»: longitud ' + x.length + ' y el diseño dice ' + lon + '.');
      s += x;
    });
    if (s.length !== total) throw new Error('Registro de ' + s.length + ' posiciones y el diseño dice ' + total + '.');
    return s;
  }
  const bytes = t => Uint8Array.from(t, ch => { const c = ch.charCodeAt(0); return c < 256 ? c : 63; });
  const aux = () => registro([['<AUX>', 1, 5, 'K', '<AUX>'], ['Reservado', 6, 70, 'B'], ['Versión', 76, 4, 'B'], ['Reservado', 80, 4, 'B'], ['NIF desarrollador', 84, 9, 'B'], ['Reservado', 93, 213, 'B'], ['</AUX>', 306, 6, 'K', '</AUX>']], 311);
  const sobre = (cod, y, per, paginas) => `<T${cod}0${y}${per}0000>` + aux() + paginas + `</T${cod}0${y}${per}0000>`;
  const inicio = (cod, pag) => [['Inicio', 1, 2, 'K', '<T'], ['Modelo', 3, 3, 'K', cod], ['Página', 6, 5, 'K', pag], ['Fin identificador', 11, 1, 'K', '>']];

  /* ── Comprobaciones comunes ── */
  const nifLimpio = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ES(?=[0-9A-Z]{9}$)/, '');
  const esPF = nif => /^(\d{8}[A-Z]|[KLMXYZ]\d{7}[A-Z])$/.test(nif);
  const ibanN = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  function ibanOk(s) {
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s) || (s.slice(0, 2) === 'ES' && s.length !== 24)) return false;
    let m = 0; for (const ch of s.slice(4) + s.slice(0, 4)) for (const d of /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch) m = (m * 10 + +d) % 97;
    return m === 1;
  }
  // Propuesta para separar «Nombre Apellido1 Apellido2»: los dos últimos son los apellidos. El usuario la confirma.
  function propuestaNombre(n) {
    const s = String(n || '').trim().replace(/\s+/g, ' ');
    if (s.includes(',')) { const p = s.split(','); return { apellidos: p[0].trim(), nombre: p.slice(1).join(' ').trim() }; }
    const w = s.split(' '), k = w.length >= 3 ? w.length - 2 : Math.min(1, w.length - 1);
    return { apellidos: w.slice(k).join(' '), nombre: w.slice(0, k).join(' ') };
  }
  const con390 = t => (t.modelos || []).some(m => m.codigo === '390' && m.activo);
  const clave = (cod, y, p) => F.clavePresentacion(cod, y, cod === '390' ? 'A' : 'T', p);
  function actividades(t) {
    const g = (t.aeat || {}).acts || [];
    return (t.iaes && t.iaes.length ? t.iaes : [{}]).slice(0, 6).map((i, n) => {
      const m = /^\s*([\d][\d./]*)?\s*[-–—·:]?\s*(.*)$/.exec(i.epigrafe || ''), o = g[n] || {};
      return { desc: o.desc ?? m[2] ?? '', codigo: o.codigo || '', epigrafe: o.epigrafe ?? (m[1] || '').replace(/\D/g, '').slice(0, 4) };
    });
  }

  /* ── Casillas (en céntimos) ── */
  function cas303(t, y, q, D) {
    const L = liq303(t, y, q), m = L.m, C = {}, sin = [];
    ['01', '03', '04', '06', '07', '09', '150', '152', '165', '167', '153', '155', '10', '11', '12', '13', '14', '15', '156', '158', '168', '170', '16', '18', '19', '21', '22', '24', '25', '26', '28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '58', '59', '60', '120', '122', '123', '124', '62', '63', '74', '75', '76', '77', '68', '70', '108', '109', '111', '112'].forEach(k => { C[k] = 0; });
    Object.entries(m.porTipo).forEach(([k, v]) => {
      const c = { '4': ['01', '03'], '10': ['04', '06'], '21': ['07', '09'] }[k];
      if (c) { C[c[0]] = cent(v.base); C[c[1]] = cent(v.cuota); } else if (k !== '0' && (cent(v.base) || cent(v.cuota))) sin.push(k);
    });
    C['27'] = cent(L.c27); C['28'] = cent(m.sopCorrBase); C['29'] = cent(m.sopCorr); C['30'] = cent(m.sopInvBase); C['31'] = cent(m.sopInv);
    C['45'] = cent(L.c45); C['46'] = C['27'] - C['45']; C['64'] = C['46']; C['65'] = 10000; C['66'] = C['64'];
    C['110'] = cent(L.c110);
    const dev = q === 4 && !!D.devol;   // 4T con devolución: se aplica todo el saldo pendiente
    C['78'] = dev ? C['110'] : Math.min(C['110'], Math.max(0, C['66'])); C['87'] = C['110'] - C['78'];
    if (D.rect) ['70', '108', '109', '111'].forEach(k => { C[k] = cent(D['c' + k]); });
    C['69'] = C['66'] + C['77'] - C['78'] + C['68'] + C['108'];
    C['71'] = C['69'] - C['70'] + C['109'] - C['112'];
    return { C, sin, dev, base0: cent((m.porTipo['0'] || {}).base), m };
  }
  const CAS130 = [['01', 'P'], ['02', 'P'], ['03', 'N'], ['04', 'P'], ['05', 'P'], ['06', 'P'], ['07', 'N'], ['08', 'P'], ['09', 'P'], ['10', 'P'], ['11', 'N'], ['12', 'P'], ['13', 'P'], ['14', 'N'], ['15', 'P'], ['16', 'P'], ['17', 'N'], ['18', 'P'], ['19', 'N']];
  function cas130(t, y, q, D) {
    const m = F.m130(S, t, y, q), C = {}; CAS130.forEach(([k]) => { C[k] = cent(m.cas['c' + k]); });
    if (D.rect) C['18'] = cent(D.c18); C['19'] = C['17'] - C['18'];
    return { C, m };
  }

  /* ── Modelo 390: suma de los cuatro 303 ── */
  const P02 = ['700','701','667','668','01','02','702','703','669','670','03','04','05','06','704','705','671','672','500','501','706','707','673','674','502','503','504','505',
    '708','709','675','676','643','644','710','711','677','678','645','646','647','648','712','713','679','680','07','08','714','715','681','682','09','10','11','12','13','14',
    '716','717','683','684','21','22','718','719','685','686','23','24','25','26','720','721','687','688','545','546','722','723','689','690','547','548','551','552',
    '27','28','29','30','649','650','31','32','33','34'];
  const P02B = ['663','664','691','692','35','36','665','666','693','694','599','600','601','602','41','42','43','44','45','46','47'];
  const P03 = ['695','696','190','191','724','725','697','698','603','604','605','606','48','49','745','746','506','507','726','727','747','748','607','608','609','610','512','513',
    '749','750','196','197','728','729','751','752','611','612','613','614','50','51','753','754','514','515','730','731','755','756','615','616','617','618','520','521',
    '757','758','202','203','732','733','759','760','619','620','621','622','52','53','761','762','208','209','734','735','763','764','623','624','625','626','54','55',
    '765','766','214','215','736','737','767','768','627','628','629','630','56','57'];
  const P04 = ['769','770','220','221','738','739','771','772','631','632','633','634','58','59','773','774','587','588','740','741','775','776','635','636','637','638','597','598',
    '60','61','660','661','639','62','651','652','63','522','64','65'];
  // Página 06: [posición, longitud, tipo, casilla]
  const P06 = [[13,17,'N','658'],[30,17,'N','84'],[47,17,'Num','659'],[64,17,'Num','85'],[81,17,'Num','112'],[98,17,'N','86'],[115,5,'Num','87'],[120,5,'Num','88'],[125,5,'Num','89'],
    [130,5,'Num','90'],[135,5,'Num','91'],[140,17,'N','658t'],[157,17,'N','84t'],[174,17,'N','92'],[191,17,'Num','659t'],[208,17,'Num','93'],[225,17,'Num','112t'],[242,17,'N','94'],
    [259,17,'Num','95'],[276,17,'Num','96'],[293,17,'Num','524'],[310,17,'Num','97'],[327,17,'Num','98'],[344,17,'Num','662'],[361,17,'Num','525'],[378,17,'Num','526'],
    [395,17,'N','99'],[412,17,'N','653'],[429,17,'N','103'],[446,17,'N','104'],[463,17,'N','105'],[480,17,'N','110'],[497,17,'N','125'],[514,17,'N','126'],[531,17,'N','127'],
    [548,17,'N','128'],[565,17,'N','100'],[582,17,'N','101'],[599,17,'N','102'],[616,17,'N','227'],[633,17,'N','228'],[650,17,'N','106'],[667,17,'N','107'],[684,17,'N','108']];
  // Casillas que la nota 2 del diseño obliga a dejar a cero (tipos 0 % de cuota, 2 %, 5 % y 7,5 % del IVA devengado y del recargo).
  const CERO390 = ['701','667','668','702','703','669','670','705','671','672','706','707','673','674','709','675','676','710','711','677','678','713','679','680','714','715','681','682',
    '717','683','684','718','719','685','686','721','687','688','722','723','689','690','663','664','691','692','665','666','693','694',
    '749','750','728','729','751','752','753','754','730','731','755','756','761','762','734','735','763','764','769','770','738','739','771','772','773','774','740','741','775','776'];
  // IVA soportado por tipo: [corrientes base, cuota], [inversión base, cuota]
  const SOP390 = {'2':[['695','696'], ['749','750']], '4':[['190','191'], ['196','197']], '5':[['724','725'], ['728','729']], '7.5':[['697','698'], ['751','752']],
    '10':[['603','604'], ['611','612']], '21':[['605','606'], ['613','614']]};
  function cas390(t, y) {
    const V = {}, add = (c, v) => { V[c] = (V[c] || 0) + (v || 0); }, g = c => V[c] || 0, sum = a => a.reduce((s, c) => s + g(c), 0), sinTipo = [], sin = [];
    const T4 = [1, 2, 3, 4].map(q => cas303(t, y, q, (t.aeatDecl || {})[clave('303', y, q)] || {}));
    T4.forEach((k, i) => {
      const C = k.C; k.sin.forEach(x => sin.push((i + 1) + 'T: ventas al ' + x + ' %'));
      add('01', C['01']); add('02', C['03']); add('03', C['04']); add('04', C['06']); add('05', C['07']); add('06', C['09']); add('105', k.base0);
    });
    // Soportado por tipos: los mismos gastos que suman las casillas 28 a 31 del 303
    const inv = new Set(de390(t, 'bienes').filter(b => b.gastoId).map(b => b.gastoId));
    de390(t, 'gastos').filter(x => F.anioDe(x.fecha) === y && F.ivaDeducible(x)).forEach(x => {
      const c = SOP390[String(+x.iva)]; if (!c) { sinTipo.push(fdate(x.fecha) + ' ' + (x.prov || x.concepto || '') + ' (' + x.iva + ' %)'); return; }
      const par = c[inv.has(x.id) && (+x.base || 0) > CFG.ivaBienInversion ? 1 : 0]; add(par[0], cent(x.base)); add(par[1], cent(F.cuotaGasto(x)));
    });
    const C4 = T4.map(x => x.C), s303 = x => C4.reduce((s, C) => s + (C[x] || 0), 0);
    let b = 0, c = 0; for (let i = 0; i < P02.length - 2; i += 2) { b += g(P02[i]); c += g(P02[i + 1]); }
    V['33'] = b; V['34'] = c; V['47'] = c;
    V['48'] = sum(['695', '190', '724', '697', '603', '605']); V['49'] = sum(['696', '191', '725', '698', '604', '606']);
    V['50'] = sum(['749', '196', '728', '751', '611', '613']); V['51'] = sum(['750', '197', '729', '752', '612', '614']);
    V['64'] = V['49'] + V['51']; V['65'] = V['47'] - V['64']; V['84'] = V['65'];
    V['85'] = Math.min(C4[0]['110'], s303('78')); V['86'] = V['84'] - V['85'];
    V['95'] = C4.reduce((s, C) => s + Math.max(0, C['71']), 0);
    const r4 = C4[3]['71']; if (r4 < 0) V[T4[3].dev ? '98' : '97'] = -r4;
    V['662'] = Math.max(0, C4[3]['87'] - Math.max(0, C4[0]['110'] - V['85']));
    V['99'] = s303('01') + s303('04') + s303('07'); V['108'] = V['99'] + g('105');
    const cuadres = [['Total devengado [47] = suma de las casillas 27 del 303', V['47'], s303('27')], ['Total a deducir [64] = suma de las casillas 45 del 303', V['64'], s303('45')],
      ['Resultado [65] = suma de las casillas 46 del 303', V['65'], s303('46')], ['Resultado de la liquidación [86] = [95] − [97] − [98] − [662]', V['86'], V['95'] - g('97') - g('98') - V['662']]];
    return { C: V, sinTipo, sin, cuadres, T4 };
  }
  const de390 = (t, k) => S[k].filter(x => x.titularId === t.id);

  /* ── Datos de una declaración ── */
  function datos(cod, y, p, t) {
    t = t || T(); const k = clave(cod, y, p), D = (t.aeatDecl || {})[k] || {}, a = t.aeat || {};
    const decl = { nif: nifLimpio(t.nif), apellidos: a.apellidos || '', nombre: a.nombre || '', razon: t.nombre || '', iban: ibanN(a.iban || t.iban) };
    const d = { cod, y, p, t, clave: k, per: cod === '390' ? '0A' : p + 'T', dis: diseno(cod, y), decl, a, D, rect: !!D.rect, just: String(D.just || '').replace(/\s/g, ''), pres: (t.presentaciones || {})[k] || {}, exon: !con390(t) };
    d.k = cod === '303' ? cas303(t, y, p, D) : cod === '130' ? cas130(t, y, p, D) : cas390(t, y);
    if (cod === '390') { d.acts = actividades(t); d.res = d.k.C['86']; d.tipo = ''; return d; }
    const r = d.res = d.k.C[cod === '303' ? '71' : '19'];
    d.prop = r > 0 ? 'I' : r === 0 ? 'N' : cod === '303' ? (d.k.dev ? 'D' : 'C') : p < 4 ? 'B' : 'N';
    // Si el resultado ha cambiado de signo desde que se eligió el tipo, se vuelve al propuesto
    const val = cod === '303' ? (r > 0 ? 'IUG' : r === 0 ? 'N' : 'CDV') : (r > 0 ? 'IUG' : 'NB');
    d.tipo = D.tipo && val.includes(D.tipo) ? D.tipo : d.prop;
    return d;
  }
  const nombreDecl = d => texto(esPF(d.decl.nif) ? d.decl.apellidos + ' ' + d.decl.nombre : d.decl.razon);
  const nombreFich = d => (d.decl.nif || 'SINNIF') + '_' + d.y + '_' + d.per + '.' + d.cod;

  /* ── Páginas de los diseños ── */
  function pag130(d) {
    const c = [...inicio('130', '01000'), ['Página complementaria', 12, 1, 'B'], ['Tipo de declaración', 13, 1, 'An', d.tipo], ['NIF', 14, 9, 'An', d.decl.nif], ['Apellidos', 23, 60, 'An', texto(d.decl.apellidos)], ['Nombre', 83, 20, 'An', texto(d.decl.nombre)], ['Ejercicio', 103, 4, 'Num', d.y], ['Periodo', 107, 2, 'An', d.per]];
    CAS130.forEach(([k, tp], i) => c.push(['Casilla ' + k, 109 + 17 * i, 17, tp, d.k.C[k]]));
    c.push(['Complementaria', 432, 1, 'An', d.rect ? 'X' : ''], ['Justificante anterior', 433, 13, 'An', d.rect ? d.just : ''], ['IBAN', 446, 34, 'An', d.tipo === 'U' ? d.decl.iban : ''], ['Reservado', 480, 96, 'B'], ['Sello', 576, 13, 'B'], ['Fin', 589, 12, 'K', '</T13001000>']);
    return registro(c, 600);
  }
  function pag303_01(d) {
    const C = d.k.C, sn = v => v ? '1' : '2', q4 = d.p === 4, v27 = d.dis.variante >= 2027;
    const c = [...inicio('303', '01000'), ['Página complementaria', 12, 1, 'B'], ['Tipo de declaración', 13, 1, 'An', d.tipo], ['NIF', 14, 9, 'An', d.decl.nif], ['Apellidos y nombre o razón social', 23, 80, 'An', nombreDecl(d)], ['Ejercicio', 103, 4, 'Num', d.y], ['Periodo', 107, 2, 'An', d.per],
      ['Tributación foral', 109, 1, 'An', '2'], ['REDEME', 110, 1, 'An', sn(d.a.redeme)], ['Régimen simplificado', 111, 1, 'An', '3'], ['Autoliquidación conjunta', 112, 1, 'An', '2'], ['Criterio de caja', 113, 1, 'An', sn(d.a.caja)], ['Destinatario criterio de caja', 114, 1, 'An', '2'],
      ['Opción prorrata especial', 115, 1, 'An', '2'], ['Revocación prorrata especial', 116, 1, 'An', '2'], ['Concurso', 117, 1, 'An', '2'], ['Fecha del auto', 118, 8, 'B'], ['Tipo de autoliquidación', 126, 1, 'B'], ['SII voluntario', 127, 1, 'An', sn(d.a.sii)],
      ['Exonerado del 390', 128, 1, 'An', q4 ? sn(d.exon) : '0'], ['Volumen de operaciones', 129, 1, 'An', q4 && d.exon ? '1' : '0'], ['Gasolinas', 130, 1, 'An', '0']];
    let pos = 131;
    const imp = (k, s) => { c.push(['Casilla ' + k, pos, 17, s ? 'N' : 'P', C[k]]); pos += 17; }, tp = (k, v) => { c.push(['Casilla ' + k, pos, 5, 'K', v]); pos += 5; };
    [['150', '151', '00000', '152'], ['165', '166', '00000', '167'], ['01', '02', '00400', '03'], ['153', '154', '00000', '155'], ['04', '05', '01000', '06'], ['07', '08', '02100', '09']].forEach(([b, t, v, q]) => { imp(b); tp(t, v); imp(q); });
    ['10', '11', '12', '13'].forEach(k => imp(k)); imp('14', 1); imp('15', 1);
    [['156', '157', '00175', '158'], ['168', '169', '00050', '170'], ['16', '17', '00000', '18'], ['19', '20', '00140', '21'], ['22', '23', '00520', '24']].forEach(([b, t, v, q]) => { imp(b); tp(t, v); imp(q); });
    ['25', '26', '27'].forEach(k => imp(k, 1)); ['28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38', '39'].forEach(k => imp(k)); ['40', '41', '42', '43', '44', '45', '46'].forEach(k => imp(k, 1));
    if (v27) c.push(['Reservado', 1036, 1, 'Num', '0'], ['Reservado', 1037, 520, 'B']); else c.push(['Reservado', 1036, 521, 'B']);
    c.push(['Sello', 1557, 13, 'B'], ['Fin', 1570, 12, 'K', '</T30301000>']);
    return registro(c, 1581);
  }
  const sinActividad = d => !['01', '04', '07', '27', '28', '30', '45', '59', '60', '123', '110'].some(k => d.k.C[k]);
  function pag303_03(d) {
    const C = d.k.C, v27 = d.dis.variante >= 2027, c = inicio('303', '03000'); let pos = 12;
    const pon = (id, lon, tipo, v) => { c.push([id, pos, lon, tipo, v]); pos += lon; }, imp = (k, s) => pon('Casilla ' + k, 17, s ? 'N' : 'P', C[k]);
    ['59', '60', '120', '122', '123', '124', '62', '63', '74', '75', '76', '64'].forEach(k => imp(k, 1));
    pon('Casilla 65', 5, 'Num', C['65']); imp('66', 1); imp('77'); imp('110'); imp('78'); imp('87'); imp('68', 1); imp('108', 1); imp('69', 1);
    if (v27) pon('Reservado', 17, 'Num', '0'); imp('70'); imp('109'); imp('112'); imp('71', 1);
    pon('Sin actividad', 1, 'An', d.tipo === 'N' && sinActividad(d) ? 'X' : ''); if (v27) pon('Reservado', 84, 'Num', '0');
    pon('Rectificativa', 1, 'An', d.rect ? 'X' : ''); pon('Justificante anterior', 13, 'An', d.rect ? d.just : ''); pon('Baja de la domiciliación', 1, 'B'); imp('111');
    pon('Motivo: rectificaciones', 1, 'An', d.rect && d.D.motivo !== 'D' ? 'X' : ''); pon('Motivo: discrepancia de criterio', 1, 'An', d.rect && d.D.motivo === 'D' ? 'X' : '');
    if (v27) { pon('Rectificativa A', 17, 'N', 0); pon('Rectificativa B', 17, 'N', 0); pon('Reservado', 17, 'Num', '0'); pon('Reservado', 394, 'B'); } else pon('Reservado', 546, 'B');
    c.push(['Fin', 1006, 12, 'K', '</T30303000>']);
    return registro(c, 1017);
  }
  // La página DID va siempre: el simulador de la AEAT rechaza el fichero sin ella
  function pag303_DID(d) {
    const iban = d.tipo === 'U' || d.tipo === 'D' || (d.rect && d.k.C['111'] > 0) ? d.decl.iban : '';
    return registro([...inicio('303', 'DID00'), ['SWIFT', 12, 11, 'B'], ['IBAN', 23, 34, 'An', iban], ['Banco', 57, 70, 'B'], ['Dirección', 127, 35, 'B'], ['Ciudad', 162, 30, 'B'], ['País', 192, 2, 'B'], ['Marca SEPA', 194, 1, 'Num', d.tipo === 'D' && iban ? (iban.slice(0, 2) === 'ES' ? '1' : '2') : '0'], ['Reservado', 195, 617, 'B'], ['Fin', 812, 12, 'K', '</T303DID00>']], 823);
  }
  function pag390_01(d) {
    const pf = esPF(d.decl.nif), c = [...inicio('390', '01000'), ['Página complementaria', 12, 1, 'B'], ['Reservado', 13, 1, 'B'], ['NIF', 14, 9, 'An', d.decl.nif], ['Apellidos o razón social', 23, 60, 'An', texto(pf ? d.decl.apellidos : d.decl.razon)], ['Nombre', 83, 20, 'An', pf ? texto(d.decl.nombre) : ''], ['Ejercicio', 103, 4, 'Num', d.y], ['Reservado', 107, 2, 'B'],
      ['REDEME', 109, 1, 'An', d.a.redeme ? '1' : '0'], ['Grupo de entidades', 110, 1, 'An', '0'], ['Número de grupo', 111, 7, 'B'], ['Dominante', 118, 1, 'An', '0'], ['Dependiente', 119, 1, 'An', '0'], ['Art. 163 sexies.cinco', 120, 1, 'An', '0'], ['NIF dominante', 121, 9, 'B'],
      ['Concurso', 130, 1, 'An', '2'], ['Criterio de caja', 131, 1, 'An', d.a.caja ? '1' : '2'], ['Destinatario criterio de caja', 132, 1, 'An', '2'], ['Gasolinas', 133, 1, 'An', '2'], ['Sustitutiva', 134, 1, 'Num', d.rect ? '1' : '0'], ['Sustitutiva por rectificación', 135, 1, 'Num', '0'], ['Justificante anterior', 136, 13, 'An', d.rect ? d.just : '']];
    for (let i = 0; i < 6; i++) { const a = d.acts[i] || {}, p = 149 + 47 * i; c.push(['Actividad ' + (i + 1), p, 40, 'An', texto(a.desc)], ['Código ' + (i + 1), p + 40, 3, 'An', a.codigo], ['Epígrafe ' + (i + 1), p + 43, 4, 'An', a.epigrafe]); }
    c.push(['Operaciones con terceros (347)', 431, 1, 'An', d.D.decl347 ? '1' : '0'], ['Conjunta NIF', 432, 9, 'B'], ['Conjunta razón social', 441, 37, 'B'], ['Representantes', 478, 495, 'B'], ['Reservado', 973, 21, 'B'], ['Sello', 994, 13, 'B'], ['Identificador EEDD', 1007, 20, 'B'], ['Reservado', 1027, 150, 'B'], ['Fin', 1177, 12, 'K', '</T39001000>']);
    return registro(c, 1188);
  }
  function pag390_lista(d, pag, lista, total) {
    const c = [...inicio('390', pag), ['Página complementaria', 12, 1, 'B']];
    lista.forEach((k, i) => c.push(['Casilla ' + k, 13 + 17 * i, 17, 'N', d.k.C[k] || 0]));
    c.push(['Reservado', total - 161, 150, 'B'], ['Fin', total - 11, 12, 'K', '</T390' + pag + '>']);
    return registro(c, total);
  }
  function pag390_06(d) {
    const c = [...inicio('390', '06000'), ['Página complementaria', 12, 1, 'B']];
    P06.forEach(([pos, lon, tipo, k]) => c.push(['Casilla ' + k, pos, lon, lon === 5 ? 'Num' : tipo === 'N' ? 'N' : 'P', lon === 5 || /t$/.test(k) || ['92', '93', '94'].includes(k) ? 0 : d.k.C[k] || 0]));
    c.push(['Reservado', 701, 150, 'B'], ['Fin', 851, 12, 'K', '</T39006000>']);
    return registro(c, 862);
  }
  const LARGO = { '130': 946, '303': 3767, '390': 17 + 311 + 1188 + 1806 + 531 + 1840 + 854 + 862 + 18 };
  function fichero(d) {
    if (!d.dis) throw new Error('No hay diseño de registro del Modelo ' + d.cod + ' para ' + d.y + '.');
    const s = sobre(d.cod, d.y, d.per, d.cod === '130' ? pag130(d) : d.cod === '303' ? pag303_01(d) + pag303_03(d) + pag303_DID(d)
      : pag390_01(d) + pag390_lista(d, '02000', P02, 1806) + pag390_lista(d, '02B00', P02B, 531) + pag390_lista(d, '03000', P03, 1840) + pag390_lista(d, '04000', P04, 854) + pag390_06(d));
    if (s.length !== LARGO[d.cod]) throw new Error('El fichero no tiene la longitud del diseño (' + s.length + ').');
    return s;
  }

  /* ── Validación interna: E impide generar · A advertencia · I información ── */
  function validar(d) {
    const E = [], A = [], I = [], C = d.k.C, n = d.decl, t = d.t, cod = d.cod;
    const chk = (ok, x) => { if (!ok) E.push('Incoherencia: ' + x); };
    if (!d.dis) E.push('No hay diseño de registro del Modelo ' + cod + ' para el ejercicio ' + d.y + '. No se genera el fichero: no se usa el de otro año.');
    if (!n.nif) E.push('Falta el NIF del titular.'); else if (n.nif.length !== 9 || !validNif(n.nif)) E.push('El NIF ' + n.nif + ' no es válido.');
    else if (esPF(n.nif)) {
      if (!n.apellidos || !n.nombre) E.push('Faltan los apellidos o el nombre por separado. Confírmalos en el paso 2.');
      if (texto(n.apellidos).length > 60) E.push('Los apellidos pasan de 60 caracteres.'); if (texto(n.nombre).length > 20) A.push('El nombre pasa de 20 caracteres: se cortará.');
    } else if (cod === '130') E.push('El Modelo 130 solo lo presentan personas físicas.');
    const fin = cod === '390' ? d.y + '-12-31' : F.iso(new Date(d.y, d.p * 3, 0));
    if (hoy() <= fin) A.push('El periodo todavía no ha terminado (' + fdate(fin) + '): los importes pueden cambiar.');
    if (cod === '130') {
      if (!t.actividades.economica) E.push('El titular no tiene actividad económica: no presenta el Modelo 130.');
      CAS130.forEach(([k, tp]) => { if (tp === 'P' && C[k] < 0) E.push('Casilla ' + k + ' negativa (' + e2(C[k]) + '): el diseño no lo admite.'); });
      chk(C['03'] === C['01'] - C['02'], 'la casilla 03 no es 01 − 02.'); chk(C['04'] === (C['03'] > 0 ? Math.round(C['03'] * 20 / 100) : 0), 'la casilla 04 no es el 20 % de la 03.');
      chk(C['07'] === C['04'] - C['05'] - C['06'], 'la casilla 07 no es 04 − 05 − 06.'); chk(C['12'] === Math.max(0, C['07'] + C['11']), 'la casilla 12 no es 07 + 11.');
      chk(C['14'] === C['12'] - C['13'], 'la casilla 14 no es 12 − 13.'); chk(C['17'] === C['14'] - C['15'] - C['16'], 'la casilla 17 no es 14 − 15 − 16.'); chk(C['19'] === C['17'] - C['18'], 'la casilla 19 no es 17 − 18.');
      const sp = d.k.m.detallePrevios.filter(x => !((t.presentaciones || {})[clave('130', d.y, x.q)] || {}).presentado).map(x => x.q + 'T');
      if (sp.length) A.push('La casilla 05 usa el cálculo de ' + sp.join(', ') + ', sin marcar como presentado. Comprueba que coincide con lo declarado.');
      if ((t.liqAjustes || {}).rendNetoAnterior == null || t.liqAjustes.rendNetoAnterior === '') A.push('Casilla 13 sin calcular: indica el rendimiento neto del ejercicio anterior en «Ajustes 130» para saber si procede la minoración.');
      I.push('No se rellenan el apartado II (actividades agrícolas) ni la casilla 16 (vivienda habitual).');
      if (d.rect && !C['18']) A.push('Complementaria con la casilla 18 a cero: indica el resultado de la declaración anterior.');
    }
    if (cod === '303') {
      if (d.p === 4 && d.exon) E.push('El titular no tiene activo el Modelo 390. En ese caso el 303 del 4T debe llevar la información anual (página 04), que esta versión todavía no genera. Si sí presenta el 390, actívalo en «Datos del titular».');
      if (d.k.sin.length) E.push('Hay ventas con un tipo de IVA sin casilla: ' + d.k.sin.join(', ') + ' %.');
      if (d.k.base0) A.push('Hay ' + e2(d.k.base0) + ' de base al 0 %, que no va en el fichero. Si son entregas al tipo cero o exentas, complétalo en la Sede.');
      ['01', '03', '04', '06', '07', '09', '28', '29', '30', '31', '110', '78', '87', '70', '109', '111'].forEach(k => { if (C[k] < 0) E.push('Casilla ' + k + ' negativa (' + e2(C[k]) + '): el diseño no lo admite. Suele deberse a rectificativas mayores que las operaciones del trimestre, que van en las casillas 14-15 o 40-41. Prepáralo en la Sede.'); });
      chk(C['27'] === C['03'] + C['06'] + C['09'] || d.k.sin.length, 'la casilla 27 no es la suma de las cuotas.'); chk(C['45'] === C['29'] + C['31'], 'la casilla 45 no es la suma de las cuotas a deducir.');
      if (C['78'] > 0 && C['69'] < 0 && !d.k.dev) E.push('Se aplican cuotas de periodos anteriores (casilla 78) y el resultado queda negativo: la AEAT no lo admite.');
      [['01', '03', 4], ['04', '06', 10], ['07', '09', 21]].forEach(([b, q, p]) => { const x = Math.round(C[b] * p / 100); if (C[b] && C[q] !== x) A.push('La casilla ' + q + ' (' + e2(C[q]) + ') no es exactamente el ' + p + ' % de su base (' + e2(x) + ') por el redondeo factura a factura. Comprueba en la Sede qué cuota queda.'); });
      if ('DV'.includes(d.tipo) && d.p < 4 && !d.a.redeme) E.push('La devolución solo se pide en el 4T, salvo inscritos en el REDEME.');
      if ('DV'.includes(d.tipo) && d.p === 4 && C['87'] > 0) A.push('Pides la devolución y queda saldo sin aplicar en la casilla 87. Marca «Solicitar la devolución en el 4T» en el paso 2.');
      if (d.tipo === 'C' && d.p === 4) A.push('El 4T queda «a compensar»: el saldo pasa al año siguiente. Si prefieres cobrarlo, marca la devolución en el paso 2.');
      if (d.p > 1 && C['110']) { const sp = []; for (let q = 1; q < d.p; q++) if (!((t.presentaciones || {})[clave('303', d.y, q)] || {}).presentado) sp.push(q + 'T'); if (sp.length) A.push('La casilla 110 arrastra el saldo de ' + sp.join(', ') + ', sin marcar como presentado. Comprueba que coincide con lo declarado.'); }
      if (d.rect) { if (!C['70'] && !C['109']) A.push('Rectificativa con las casillas 70 y 109 a cero: indica lo ingresado o lo devuelto por la anterior.'); if (C['111'] && !ibanOk(n.iban)) E.push('Rectificativa con devolución (casilla 111): falta un IBAN válido.'); }
      I.push('No se calculan intracomunitarias, importaciones, inversión del sujeto pasivo, recargo de equivalencia, prorrata ni régimen simplificado. Si los hay, añádelos en la Sede.');
    }
    if (cod === '390') {
      if (d.exon) E.push('El titular no tiene activo el Modelo 390. Si debe presentarlo, actívalo en «Datos del titular».');
      const a = d.acts[0]; if (!a.desc) E.push('Falta la descripción de la actividad principal (paso 2).'); if (!a.epigrafe) E.push('Falta el epígrafe IAE de la actividad principal (paso 2).');
      d.acts.forEach((x, i) => { if ((i === 0 || x.codigo) && !/^[A-Z]\d{2}$/.test(x.codigo)) E.push('Actividad ' + (i + 1) + ' sin clave válida: una letra y dos cifras, por ejemplo A03 (paso 2).'); });
      d.k.sinTipo.forEach(x => E.push('Gasto con un tipo de IVA sin casilla en el 390: ' + x + '.')); d.k.sin.forEach(x => E.push('Importe sin casilla en el 390: ' + x + '.'));
      CERO390.forEach(k => { if (C[k]) E.push('La casilla ' + k + ' debe ir a cero según el diseño de 2026 y vale ' + e2(C[k]) + '. Revisa los tipos de IVA.'); });
      d.k.cuadres.forEach(([x, u, v]) => { if (u !== v) E.push('No cuadra: ' + x + ' (' + e2(u) + ' frente a ' + e2(v) + ').'); });
      if (!d.k.cuadres.some(x => x[1] !== x[2])) I.push('Cuadra con los cuatro 303 del año: devengado ' + e2(C['47']) + ', deducible ' + e2(C['64']) + ', resultado ' + e2(C['65']) + '.');
      if (C['105']) A.push('Hay ' + e2(C['105']) + ' de base al 0 %, declarada como operaciones exentas sin derecho a deducción (casilla 105). Comprueba que lo sean.');
      const sp = [1, 2, 3, 4].filter(q => !((t.presentaciones || {})[clave('303', d.y, q)] || {}).presentado).map(q => q + 'T'); if (sp.length) A.push('303 sin marcar como presentados: ' + sp.join(', ') + '. El 390 usa el cálculo de hoy.');
      I.push('No se generan las páginas de régimen simplificado, prorrata ni sectores diferenciados.');
    } else {
      const val = cod === '303' ? (d.res > 0 ? 'IUG' : d.res === 0 ? 'N' : 'CDV') : (d.res > 0 ? 'IUG' : 'NB');
      if (!val.includes(d.tipo)) E.push('El tipo de declaración no corresponde al resultado (' + e2(d.res) + ').');
      if (cod === '130' && d.tipo === 'B' && d.p === 4) E.push('En el 4T no se puede dejar el resultado «a deducir».');
      if (cod === '130' && d.res <= 0 && d.tipo !== d.prop) A.push('Con ' + e2(d.res) + ' en el ' + d.per + ' corresponde «' + TIPOS['130'][d.prop] + '».');
      if (d.tipo === 'U' || d.tipo === 'D') { if (!ibanOk(n.iban)) E.push((d.tipo === 'U' ? 'Domiciliación' : 'Devolución') + ' sin un IBAN válido (paso 2).'); else I.push('Cuenta: ' + n.iban.slice(0, 4) + ' … ' + n.iban.slice(-4) + '.' + (d.tipo === 'U' ? ' El plazo para domiciliar termina unos días antes.' : '')); }
      if (d.tipo === 'G' || d.tipo === 'V') A.push('El tipo ' + d.tipo + ' solo vale si estás dado de alta en la cuenta corriente tributaria.');
    }
    if (d.rect && !/^\d{13}$/.test(d.just)) E.push('Falta el nº de justificante de la declaración anterior (13 cifras).');
    if (d.pres.presentado && !d.rect) A.push('Este modelo ya consta como presentado' + (d.pres.fecha ? ' el ' + fdate(d.pres.fecha) : '') + '. Para corregirlo hay que presentar una ' + NOMRECT[cod].toLowerCase() + '.');
    const lim = F.iso(F.plazoModelo(cod, cod === '390' ? 'A' : 'T', d.y, d.p));
    if (!d.pres.presentado) (hoy() > lim ? A : I).push(hoy() > lim ? 'Fuera de plazo: terminó el ' + fdate(lim) + '.' : 'Plazo: hasta el ' + fdate(lim) + '.');
    if (d.dis) I.push('Diseño ' + d.dis.version + ' (' + d.dis.norma + '). ' + d.dis.estado);
    if (!E.length) try { fichero(d); } catch (e) { E.push('Estructura del fichero: ' + e.message); }
    return { E, A, I };
  }
  const NOMRECT = { '130': 'Complementaria', '303': 'Rectificativa', '390': 'Sustitutiva' };

  /* ── Guardar ── */
  function guardar(d, cambio, accion, detalle) {
    const t = d.t; t.aeatDecl = t.aeatDecl || {}; const D = t.aeatDecl[d.clave] = t.aeatDecl[d.clave] || {};
    if (cambio) cambio(D);
    if (accion) D.hist = [...(D.hist || []), { at: ahora(), por: AUTH.actual ? AUTH.actual.nombre : '', a: accion, d: detalle || '' }].slice(-40);
    Store.save();
  }
  function estado(d, v) {
    if (d.pres.presentado) return ['ok', '✓ presentado' + (d.pres.fecha ? ' ' + fdate(d.pres.fecha) : '')];
    const u = (d.D.ficheros || []).slice(-1)[0];
    if (u) { let igual = false; try { igual = fichero(d) === u.txt; } catch (e) { } return igual ? ['info', 'fichero generado'] : ['warn', 'fichero desactualizado']; }
    return v.E.length ? ['bad', v.E.length + (v.E.length === 1 ? ' error' : ' errores')] : ['', 'por preparar'];
  }

  /* ── Asistente ── */
  const PASOS = ['Titular y periodo', 'Casillas', 'Validación', 'Fichero', 'Importar en la AEAT', 'Presentación'];
  const ETQ = {
    '130': { '01': 'Ingresos computables', '02': 'Gastos deducibles', '03': 'Rendimiento neto', '04': '20 % de la casilla 03', '05': 'Pagos de trimestres anteriores', '06': 'Retenciones', '07': 'Pago fraccionado previo', '12': 'Suma de pagos fraccionados', '13': 'Minoración art. 110.3.c) RIRPF', '14': 'Diferencia', '15': 'Negativos de trimestres anteriores', '17': 'Total', '18': 'Resultado de la declaración anterior', '19': 'Resultado' },
    '303': { '01': 'Base al 4 %', '03': 'Cuota al 4 %', '04': 'Base al 10 %', '06': 'Cuota al 10 %', '07': 'Base al 21 %', '09': 'Cuota al 21 %', '27': 'Total cuota devengada', '28': 'Base de operaciones corrientes', '29': 'Cuota de operaciones corrientes', '30': 'Base de bienes de inversión', '31': 'Cuota de bienes de inversión', '45': 'Total a deducir', '46': 'Resultado régimen general', '110': 'Cuotas a compensar de periodos anteriores', '78': 'Cuotas aplicadas en este periodo', '87': 'Cuotas pendientes para después', '69': 'Resultado', '70': 'A deducir (rectificativa)', '109': 'Devoluciones acordadas (rectificativa)', '71': 'Resultado de la liquidación' },
    '390': { '01': 'Base al 4 %', '02': 'Cuota al 4 %', '03': 'Base al 10 %', '04': 'Cuota al 10 %', '05': 'Base al 21 %', '06': 'Cuota al 21 %', '47': 'Total cuotas devengadas', '49': 'Deducible en operaciones corrientes', '51': 'Deducible en bienes de inversión', '64': 'Total deducciones', '65': 'Resultado régimen general', '85': 'Compensación del ejercicio anterior', '86': 'Resultado de la liquidación', '95': 'Total ingresado en el año', '97': 'Último periodo a compensar', '98': 'Último periodo a devolver', '662': 'Cuotas pendientes de compensar', '99': 'Operaciones en régimen general', '105': 'Operaciones exentas sin derecho a deducción', '108': 'Volumen total de operaciones' }
  };
  const FIJAS = { '130': ['01', '02', '03', '19'], '303': ['27', '45', '71'], '390': ['47', '64', '86', '108'] };
  const campo = (id, l, v, x = '') => `<div class="fld c${x.c || 6}"><label for="pa_${id}">${l}</label><input class="inp${x.n ? ' num' : ''}" id="pa_${id}" type="${x.t || (x.n ? 'number' : 'text')}"${x.n ? ' step="0.01" min="0"' : ''} value="${esc(v ?? '')}"${x.m ? ` maxlength="${x.m}"` : ''}>${x.h ? `<div class="help">${x.h}</div>` : ''}</div>`;
  const marca = (id, l, v) => `<div class="fld chk c12"><input type="checkbox" id="pa_${id}"${v ? ' checked' : ''}><label for="pa_${id}" style="font-size:13px;color:var(--text)">${l}</label></div>`;

  function paso2(d) {
    const D = d.D, pr = propuestaNombre(d.t.nombre), C = d.k.C, e = ETQ[d.cod], ks = Object.keys(e).sort((a, b) => Object.keys(e).indexOf(a) - Object.keys(e).indexOf(b));
    const orden = d.cod === '303' ? ['01', '03', '04', '06', '07', '09', '27', '28', '29', '30', '31', '45', '46', '110', '78', '87', '69', '70', '109', '71'] : d.cod === '390' ? ['01', '02', '03', '04', '05', '06', '47', '49', '51', '64', '65', '85', '86', '95', '97', '98', '662', '99', '105', '108'] : ['01', '02', '03', '04', '05', '06', '07', '12', '13', '14', '15', '17', '18', '19'];
    let f = '';
    if (esPF(d.decl.nif)) f += campo('ape', 'Apellidos', d.decl.apellidos || pr.apellidos, { c: 7, m: 60 }) + campo('nom', 'Nombre', d.decl.nombre || pr.nombre, { c: 5, m: 20 });
    if (d.cod !== '390') f += campo('iban', 'IBAN para domiciliar o cobrar', d.a.iban || d.t.iban, { c: 12, m: 42, h: 'Solo va en el fichero con los tipos U y D.' }) +
      `<div class="fld c12"><label for="pa_tipo">Tipo de declaración</label><select class="inp" id="pa_tipo">${Object.entries(TIPOS[d.cod]).map(([k, l]) => `<option value="${k}"${k === d.tipo ? ' selected' : ''}>${l}${k === d.prop ? ' (propuesto)' : ''}</option>`).join('')}</select></div>`;
    if (d.cod === '303' && d.p === 4) f += marca('devol', 'Solicitar la devolución en el 4T', D.devol);
    if (d.cod === '303') f += marca('caja', 'Acogido al criterio de caja', d.a.caja) + marca('redeme', 'Inscrito en el REDEME', d.a.redeme);
    if (d.cod === '390') f += d.acts.map((a, i) => campo('ad' + i, 'Actividad ' + (i + 1), a.desc, { c: 6, m: 40 }) + campo('ac' + i, 'Clave', a.codigo, { c: 3, m: 3, h: i ? '' : 'La del 036, por ejemplo A03.' }) + campo('ae' + i, 'Epígrafe IAE', a.epigrafe, { c: 3, m: 4 })).join('') + marca('d347', 'Presenta también el Modelo 347', D.decl347);
    f += marca('rect', NOMRECT[d.cod] + ' de otra ya presentada', d.rect) + `<div class="form" id="pa_rectbox" style="grid-column:1/-1${d.rect ? '' : ';display:none'}">` + campo('just', 'Nº de justificante anterior (13 cifras)', D.just || d.pres.justificante, { c: 12, m: 13 }) +
      (d.cod === '130' ? campo('c18', 'Casilla 18 · resultado anterior (€)', D.c18, { c: 12, n: 1 }) : d.cod === '303' ? campo('c70', 'Casilla 70 · ingresado antes (€)', D.c70, { n: 1 }) + campo('c109', 'Casilla 109 · ya devuelto (€)', D.c109, { n: 1 }) + campo('c111', 'Casilla 111 · devolución de lo ingresado (€)', D.c111, { n: 1 }) + `<div class="fld c6"><label for="pa_motivo">Motivo</label><select class="inp" id="pa_motivo"><option value="R">Rectificación</option><option value="D"${D.motivo === 'D' ? ' selected' : ''}>Discrepancia de criterio administrativo</option></select></div>` : '') + '</div>';
    return `<div class="pa-dos"><div><div class="form">${f}</div><button class="btn pri" data-pa="guardar" style="margin-top:12px">Guardar y recalcular</button></div>
      <div>${UI.tabla([{ h: 'Casilla', v: k => '<b>' + k + '</b>' }, { h: 'Concepto', v: k => e[k] }, { h: 'Importe', r: 1, v: k => e2(C[k] || 0) }], orden.filter(k => ks.includes(k) && (C[k] || FIJAS[d.cod].includes(k))))}<p class="hint">Los importes salen de tus facturas y gastos. Para cambiarlos, corrige los registros o los ajustes del modelo.</p></div></div>`;
  }
  function leerPaso2(ov, d) {
    const v = id => { const e = $('#pa_' + id, ov); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : undefined; };
    const n = id => { const x = v(id); return x === undefined || x === '' ? 0 : r2(x); }, t = d.t;
    if (['c18', 'c70', 'c109', 'c111'].some(k => n(k) < 0)) { toast('Las casillas de la declaración anterior no admiten negativos.', 'err'); return false; }
    const iban = ibanN(v('iban')); if (iban && !ibanOk(iban)) { toast('El IBAN no es válido: revisa los dígitos de control.', 'err'); return false; }
    const a = t.aeat = { ...(t.aeat || {}) };
    if (v('ape') !== undefined) { a.apellidos = v('ape'); a.nombre = v('nom'); } if (v('iban') !== undefined) a.iban = iban; if (v('caja') !== undefined) { a.caja = v('caja'); a.redeme = v('redeme'); }
    if (d.cod === '390') a.acts = d.acts.map((x, i) => ({ desc: v('ad' + i), codigo: v('ac' + i).toUpperCase(), epigrafe: v('ae' + i).replace(/\D/g, '') }));
    guardar(d, D => {
      D.rect = v('rect'); D.just = String(v('just') || '').replace(/\s/g, '');
      if (d.cod === '390') { D.decl347 = v('d347'); return; }
      if (d.cod === '130') D.c18 = n('c18'); else { D.c70 = n('c70'); D.c109 = n('c109'); D.c111 = n('c111'); D.motivo = v('motivo'); if (v('devol') !== undefined) D.devol = v('devol'); }
      D.tipo = v('tipo') === d.prop ? '' : v('tipo');
    });
    return true;
  }
  function pinta(ov, A) {
    const d = datos(A.cod, A.y, A.p, A.t), v = validar(d), st = estado(d, v), D = d.D, u = (D.ficheros || []).slice(-1)[0]; A.d = d; A.v = v; let h = '';
    const lista = (l, cls, tit) => l.length ? `<div class="aviso ${cls}"><b>${tit} (${l.length})</b><ul style="margin:6px 0 0;padding-left:18px">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    if (A.paso === 1) h = `<div class="kv"><div>Titular</div><div>${esc(d.t.nombre)}</div><div>NIF</div><div>${esc(d.decl.nif || '—')}</div><div>Ejercicio y periodo</div><div>${d.y} · ${d.per === '0A' ? 'anual' : d.per}</div><div>Resultado</div><div><b>${e2(d.res)}</b></div><div>Diseño de registro</div><div>${d.dis ? d.dis.version + ' · ' + d.dis.norma + ` · <a href="${d.dis.fuente}" target="_blank" rel="noopener">diseño oficial</a>` : '<span class="bdg bad">no hay para ' + d.y + '</span>'}</div><div>Estado</div><div><span class="bdg ${st[0]}">${st[1]}</span></div></div><p class="hint">La aplicación prepara el fichero oficial. La firma y el envío se hacen en la Sede de la AEAT.</p>`;
    if (A.paso === 2) h = paso2(d);
    if (A.paso === 3) h = (v.E.length ? '' : '<div class="aviso o"><b>Sin errores.</b> El fichero se puede generar.</div>') + lista(v.E, 'e', 'Errores: impiden generar el fichero') + lista(v.A, 'w', 'Advertencias: revísalas') + lista(v.I, 'i', 'Información') + (v.A.length && !v.E.length ? marca('rev', 'He revisado las advertencias', A.rev) : '') + '<p class="hint">Esta comprobación es interna. La validación oficial la hace la AEAT al importar el fichero.</p>';
    if (A.paso === 4) { const bl = v.E.length ? 'Hay errores sin corregir (paso 3).' : v.A.length && !A.rev ? 'Marca «He revisado las advertencias» en el paso 3.' : '';
      h = `<div class="kv"><div>Nombre del fichero</div><div class="mono">${esc(nombreFich(d))}</div>${d.tipo ? `<div>Tipo de declaración</div><div>${TIPOS[d.cod][d.tipo]}${d.rect ? ' · ' + NOMRECT[d.cod].toLowerCase() : ''}</div>` : ''}<div>Resultado</div><div><b>${e2(d.res)}</b></div></div>` + (bl ? `<div class="aviso w" style="margin-top:12px">${bl}</div>` : '<button class="btn pri" data-pa="generar" style="margin-top:12px">⬇ Generar y descargar el fichero</button>') +
        (u ? `<p class="small" style="margin-top:12px">Último fichero: ${fdt(u.at)} · <span class="mono">${esc(u.nombre)}</span> · huella ${esc(u.sha.slice(0, 12))} <button class="btn sm" data-pa="otra">Descargar otra vez</button>${st[1] === 'fichero desactualizado' ? ' <span class="bdg warn">los datos han cambiado desde entonces</span>' : ''}</p>` : '') + '<p class="hint">Generar el fichero no marca el modelo como presentado.</p>'; }
    if (A.paso === 5) h = `<ol class="pa-ol"><li>Abre la Sede e identifícate con certificado, DNIe o Cl@ve.</li><li>Elige el ejercicio <b>${d.y}</b>${d.per === '0A' ? '' : ` y el periodo <b>${d.per}</b>`}.</li><li>Pulsa «Importar» y elige <span class="mono">${esc(nombreFich(d))}</span>. Sustituye lo que hubiera en el formulario.</li><li>Valida la declaración y compara el resultado: <b>${e2(d.res)}</b>.</li><li>Firma y envía. Guarda el PDF del justificante y vuelve al paso 6.</li></ol><button class="btn pri" data-pa="sede">🌐 Abrir la Sede de la AEAT</button><p class="hint">Los nombres de los botones pueden cambiar si la AEAT renueva el formulario. Para probar sin presentar, sal antes de firmar.</p>`;
    if (A.paso === 6) h = (d.pres.presentado ? `<div class="aviso o">Consta como presentado${d.pres.fecha ? ' el ' + fdate(d.pres.fecha) : ''}${d.pres.justificante ? ' con el justificante ' + esc(d.pres.justificante) : ''}. Si vuelves a registrar, la anotación anterior queda en el historial.</div>` : '') + `<div class="form">${campo('pf', 'Fecha de presentación', d.pres.fecha || hoy(), { c: 4, t: 'date' })}${campo('pj', 'Nº de justificante (13 cifras)', d.rect ? '' : d.pres.justificante, { c: 4, m: 13 })}${campo('pc', 'CSV (opcional)', d.rect ? '' : d.pres.csv, { c: 4, m: 20 })}</div><div class="toolbar" style="margin-top:12px"><button class="btn pri" data-pa="registrar">Registrar la presentación</button>${d.pres.presentado ? '<button class="btn" data-pa="pdf">📎 Adjuntar el justificante en PDF</button>' : ''}</div>`;
    $('.mb', ov).innerHTML = `<div class="pa-pasos">${PASOS.map((x, i) => `<button class="btn sm ${i + 1 === A.paso ? 'pri' : ''}" data-paso="${i + 1}">${i + 1}. ${x}</button>`).join('')}</div>${h}
      ${(D.hist || []).length ? `<details class="small muted" style="margin-top:14px"><summary>Historial (${D.hist.length})</summary><ul>${D.hist.slice(-10).reverse().map(x => `<li>${fdt(x.at)} · ${esc(x.por)} · ${esc(x.a)}${x.d ? ' · ' + esc(x.d) : ''}</li>`).join('')}</ul></details>` : ''}
      <div class="toolbar" style="margin:16px 0 0"><button class="btn" data-paso="${A.paso - 1}"${A.paso === 1 ? ' disabled' : ''}>Anterior</button><span class="sp"></span>${A.paso < 6 ? `<button class="btn pri" data-paso="${A.paso + 1}">Siguiente</button>` : '<button class="btn pri" data-pa="fin">Terminar</button>'}</div>`;
  }
  async function generar(A) {
    const d = A.d, txt = fichero(d), b = bytes(txt), nombre = nombreFich(d);
    descargar(new Blob([b], { type: 'application/octet-stream' }), nombre);
    const f = { at: ahora(), nombre, dis: d.dis.id, sha: await sha256(b), res: d.res / 100, txt };
    guardar(d, D => { D.ficheros = [...(D.ficheros || []), f].slice(-5); }, 'Fichero generado', nombre + ' · ' + e2(d.res));
  }
  function registrar(ov, A) {
    const d = A.d, v = id => $('#pa_' + id, ov).value.trim(), fecha = v('pf'), just = v('pj').replace(/\s/g, ''), csvv = v('pc').toUpperCase();
    if (!/^\d{4}-\d\d-\d\d$/.test(fecha) || fecha > hoy()) { toast('Indica una fecha de presentación que no sea posterior a hoy.', 'err'); return false; }
    if (!/^\d{13}$/.test(just)) { toast('El nº de justificante debe tener 13 cifras.', 'err'); return false; }
    if (csvv && !/^[A-Z0-9]{8,20}$/.test(csvv)) { toast('El CSV solo lleva letras y números.', 'err'); return false; }
    const k = Object.fromEntries(Object.entries(d.k.C).filter(x => x[1]));
    guardar(d, D => { if (D.presentada) D.versiones = [...(D.versiones || []), D.presentada]; D.presentada = { fecha, justificante: just, csv: csvv, tipo: d.tipo, rect: d.rect, casillas: k }; }, 'Presentación registrada', 'justificante ' + just);
    d.t.presentaciones[d.clave] = { ...d.pres, presentado: true, fecha, csv: csvv || d.pres.csv || '', justificante: just, importe: d.res / 100, nota: d.pres.nota || '', docs: d.pres.docs || [] };
    Store.save(); toast('Modelo ' + d.cod + ' registrado como presentado.'); return true;
  }
  function abrir(cod, y, p, paso) {
    const A = { cod: String(cod), y: +y, p: +p || 0, t: T(), paso: paso || 1, rev: false };
    return UI.modal({
      titulo: 'Presentar el Modelo ' + cod + ' · ' + (A.p ? A.p + 'T ' : '') + y, ancho: 'wide', cuerpo: '', botones: [], alCerrar: () => pintar(),
      onOpen: (ov, cerrar) => {
        pinta(ov, A);
        ov.addEventListener('change', e => { if (e.target.id === 'pa_rev') A.rev = e.target.checked; if (e.target.id === 'pa_rect') $('#pa_rectbox', ov).style.display = e.target.checked ? '' : 'none'; });
        ov.addEventListener('click', async e => {
          const b = e.target.closest('[data-paso],[data-pa]'); if (!b || b.disabled) return; const x = b.dataset.pa;
          if (b.dataset.paso) { if (A.paso === 2) { if (!leerPaso2(ov, A.d)) return; } A.paso = +b.dataset.paso; return pinta(ov, A); }
          if (x === 'fin') return cerrar();
          if (x === 'guardar') { if (leerPaso2(ov, A.d)) { toast('Datos guardados.'); pinta(ov, A); } return; }
          if (x === 'generar') { b.disabled = true; try { await generar(A); toast('Fichero generado. Ahora impórtalo en la Sede.'); A.paso = 5; } catch (err) { toast('No se ha generado: ' + err.message, 'err'); } return pinta(ov, A); }
          if (x === 'otra') { const u = A.d.D.ficheros.slice(-1)[0]; return descargar(new Blob([bytes(u.txt)], { type: 'application/octet-stream' }), u.nombre); }
          if (x === 'sede') return void window.open(SEDE[A.cod](A.y), '_blank', 'noopener');
          if (x === 'registrar') { if (registrar(ov, A)) pinta(ov, A); return; }
          if (x === 'pdf') { cerrar(); return marcarPresentado(A.d.clave, A.cod); }
        });
      }
    });
  }
  return { abrir, datos, validar, fichero, estado, diseno, clave, propuestaNombre, actividades, DISENOS, e2 };
})();
(function () { const s = document.createElement('style'); s.textContent = '.pa-pasos{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px}.pa-dos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:20px}@media(max-width:860px){.pa-dos{grid-template-columns:1fr}}.pa-ol{line-height:1.9;padding-left:20px}'; document.head.appendChild(s); })();

V.aeat = () => {
  const t = T(), y = +(S.ui.aeatAnio || new Date().getFullYear()), ya = new Date().getFullYear();
  const cal = F.calendario(S, t, [y]).filter(c => c.codigo === '303' || c.codigo === '390' || (c.codigo === '130' && t.actividades.economica));
  const filas = cal.map(c => { const d = PRES.datos(c.codigo, c.anio, c.periodo), v = PRES.validar(d); return { c, d, st: PRES.estado(d, v) }; });
  return cab('Presentación en la AEAT', 'Ficheros oficiales de los modelos 303, 130 y 390 para importarlos en la Sede', `<select class="inp" onchange="S.ui.aeatAnio=this.value;pintar()">${[ya + 1, ya, ya - 1, ya - 2].map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select>`) +
    `<div class="card">${UI.tabla([{ h: 'Modelo', v: r => `<b>${r.c.codigo}</b> · ${esc(r.c.nombre)}` }, { h: 'Periodo', v: r => r.c.etiqueta }, { h: 'Plazo', v: r => fdate(F.iso(r.c.plazo)) }, { h: 'Resultado', r: 1, v: r => PRES.e2(r.d.res) }, { h: 'Estado', v: r => `<span class="bdg ${r.st[0]}">${r.st[1]}</span>${r.c.abierto ? ' <span class="bdg">periodo en curso</span>' : ''}` },
      { h: '', v: r => `<button class="btn sm ${r.c.presentado ? '' : 'pri'}" onclick="PRES.abrir('${r.c.codigo}',${r.c.anio},${r.c.periodo})">${r.c.presentado ? 'Abrir' : 'Preparar'}</button>` }], filas, { vacio: 'No hay modelos 303, 130 o 390 activos para ' + y + '.' })}
    <p class="hint">«Preparar» revisa las casillas, comprueba los datos y genera el fichero. La firma y el envío se hacen en la Sede con tu certificado o Cl@ve, que esta aplicación no guarda. Los modelos activos se eligen en <a href="#" onclick="ir('titular');return false">Datos del titular</a>.</p></div>`;
};

/* ═══ ENVIAR DATOS A appFiscal (V13) ═════════════════════════════════════════════════════════════
   · Copia de empresa (JSON, formato 7 de Gestor Fiscal): ventas con retención, gastos con su
     deducibilidad, bienes con su cuadro y subvenciones. Identificadores fijos: repetir el envío
     actualiza los registros en vez de duplicarlos.
   · CSV de ventas y de gastos para «Importar lote con IA», que coteja duplicados.
   Se envía el histórico completo: appFiscal propone borrar los registros que falten en la copia.   */
const EXPF = (() => {
  const CAT = { ss: 'ss_titular', sum: 'suministros', alq: 'arrendamientos_canones', rep: 'reparaciones_conservacion', serv: 'servicios_profesionales', trib: 'otros_tributos', seg: 'primas_seguros', comb: 'suministros', tel: 'suministros', fin: 'gastos_financieros', amort: 'amortizaciones' };
  const GRUPO = { edif: 'Inmuebles', inst: 'Mobiliario', maq: 'Maquinaria', trans: 'Vehículos', info: 'Informática', util: 'Útiles y herramientas' };
  const id = x => 'afg-' + x, delT = (k, t) => S[k].filter(x => x.titularId === t.id);
  const cat = g => g.amort ? 'amortizaciones' : CAT[g.cat] || (!g.cat && /seguridad social|tgss|aut[oó]nomo/i.test((g.prov || '') + ' ' + (g.concepto || '')) ? 'ss_titular' : 'otros_servicios_exteriores');
  const provDe = g => { const p = g.proveedorId && porId('proveedores', g.proveedorId) || {}; return { n: g.prov || p.nombre || '', nif: g.provNif || p.nif || '' }; };
  const cliDe = f => { const s = (f.snap || {}).cliente || {}, c = porId('clientes', f.clienteId) || {}; return { n: s.nombre || c.nombre || '', nif: s.nif || c.nif || '', dir: s.dir || c.dir || '', tel: c.tel || '', email: s.email || c.email || '' }; };
  const pct = (parte, base) => base ? r2(parte / base * 100) : 0;
  // Líneas por tipo de IVA de una factura emitida
  function lineas(f) {
    const o = {}; (f.items && f.items.length ? f.items : [{ base: f.base, iva: pct(f.cuotaIVA, f.base), cuotaIVA: f.cuotaIVA }]).forEach(i => { const k = +i.iva || 0; o[k] = o[k] || { base: 0, cuota: 0 }; o[k].base += +i.base || 0; o[k].cuota += +i.cuotaIVA || 0; });
    return Object.entries(o).map(([k, v]) => ({ base: r2(v.base), ratePercent: +k, vatAmount: r2(v.cuota), eqRatePercent: 0, eqVatAmount: 0 }));
  }
  // Compra de un bien: en appFiscal el IVA va en el propio bien, así que su gasto no se envía aparte
  const compra = b => { const g = b.gastoId && porId('gastos', b.gastoId); return g && g.deducibleIRPF === false ? g : null; };
  function venta(f) {
    const c = cliDe(f), l = lineas(f), base = r2(l.reduce((a, x) => a + x.base, 0)), iva = r2(l.reduce((a, x) => a + x.vatAmount, 0)), ret = r2(f.retIRPF);
    return { id: id(f.id), source: 'manual', clientName: c.n, clientNif: c.nif, concept: f.concepto || '', date: f.fecha, fechaOperacion: f.fecha, invoiceNumber: f.numero || '', amount: base, vatRatePercent: l[0].ratePercent, vatAmount: iva, vatEqRatePercent: 0, vatEqAmount: 0, total: r2(base + iva), retencionPct: pct(ret, base), retencionImporte: ret, notes: [f.rectificaNum ? 'Rectifica la factura ' + f.rectificaNum : '', f.notas || ''].filter(Boolean).join('\n'), fileName: '', pdfDataUrl: '', needsReview: false, ...(l.length > 1 ? { ivaLines: l } : {}) };
  }
  function gasto(g) {
    const p = provDe(g), cuota = F.cuotaGasto(g), base = r2(g.base), iva = F.ivaDeducible(g) || !cuota ? 100 : 0, irpf = g.deducibleIRPF === false ? 0 : 100;
    return { id: id(g.id), source: g.amort ? 'bien_inversion' : 'manual', category: cat(g), providerName: p.n, providerNif: p.nif, date: g.fecha, dateRaw: g.fecha, fechaOperacion: g.fecha, fechaOperacionRaw: g.fecha, invoiceNumber: g.ref || '', base, vatRatePercent: +g.iva || 0, vatAmount: cuota, vatEqRatePercent: 0, vatEqAmount: 0, total: r2(base + cuota), retencionPct: 0, retencionImporte: 0, notes: [g.concepto || '', g.notas || ''].filter(Boolean).join('\n'), fileName: '', pdfDataUrl: '', templateId: '', needsReview: false, ...(iva < 100 || irpf < 100 ? { deduciblePercent: iva, deduciblePercentIrpf: irpf } : {}) };
  }
  function bien(b, t) {
    const g = compra(b), cuota = g && F.ivaDeducible(g) ? F.cuotaGasto(g) : 0, tri = AMORT.periodoDef(t) === 'T', sch = [], q0 = AMORT.cuadro(b);
    q0.forEach(({ y }) => (tri ? [1, 2, 3, 4] : [0]).forEach(q => {
      const am = AMORT.cuotaPer(b, y, q); if (!(am > 0)) return; const [ini, fin] = AMORT.rango(y, q), e = AMORT.gastoDe(b, y, q);
      sch.push({ periodKey: q ? y + '-T' + q : String(y), label: q ? q + 'T ' + y : String(y), start: ini, end: fin, amount: am, registered: !!e, expenseId: e ? id(e.id) : '', registeredAt: e ? e.fecha : '', sageAmortAsiento: '' });
    }));
    const f = (g && g.fecha) || b.fechaCompra || AMORT.inicio(b);
    return { id: id(b.id), code: b.codigo || '', name: b.nombre || '', serialNumber: b.numSerie || '', category: GRUPO[b.grupo] || 'Otro', date: f, fechaOperacion: f, amortStartDate: AMORT.inicio(b), base: r2(b.valor), vatRatePercent: cuota ? +g.iva || 0 : 0, vatAmount: cuota, total: r2(r2(b.valor) + cuota), residualValue: r2(b.residual), usefulLifeYears: +b.coef ? r2(100 / b.coef) : 0, frequency: tri ? 'quarterly' : 'annual', providerName: b.prov || (g ? provDe(g).n : ''), providerNif: b.provNif || (g ? provDe(g).nif : ''), invoiceNumber: b.ref || (g && g.ref) || '', bajaDate: b.fechaBaja || '', bajaMotivo: '', afectacionPct: 100, notes: b.notas || '', fileName: '', pdfDataUrl: '', schedule: sch };
  }
  function empresa(t) {
    const m = /^\s*(\d{5})?\s*[-·,]?\s*([^()]*?)\s*(?:\(([^)]*)\))?\s*$/.exec(t.loc || '') || [], a = t.aeat || {};
    const acts = PRES.actividades(t).filter(x => x.desc || x.epigrafe).map(x => ({ descripcion: x.desc, epigrafe: x.epigrafe, tipo: '', codigo: x.codigo, causa: 'alta', fechaCausa: '' }));
    return { id: id(t.id), name: t.nombre, vatNumber: t.nif, accountIds: [], address: t.dir || '', postalCode: m[1] || '', municipality: m[2] || '', province: m[3] || '', activities: acts, activity: acts.length ? acts[0].descripcion : '', regime: 'general', irpfModalidad: t.actividades.economica ? 'simplificada' : '', phone: t.tel || '', email: t.email || '', iban: a.iban || String(t.iban || '').replace(/[^A-Za-z0-9]/g, ''), aeatApellidos: a.apellidos || '', aeatNombre: a.nombre || '', aeat303Periodicidad: 'T', aeat303Exon390: (t.modelos || []).some(x => x.codigo === '390' && x.activo) ? '' : '1' };
  }
  // Sello de cada registro: la fecha solo cambia si cambió su contenido. Así appFiscal respeta lo que se haya editado allí después.
  const firma = o => { let h = 5381; const s = JSON.stringify(o); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length.toString(36); };
  function sellar(o, prev, sig, at) { const h = firma(o), p = prev[o.id], s = p && p.h === h ? p : { h, at }; sig[o.id] = s; return { ...o, savedAt: s.at, createdAt: s.at, updatedAt: s.at }; }
  const dataUrl = b => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
  function construir(t, at, sig) {
    const prev = t.expAppFiscal || {}, cid = id(t.id), s = o => sellar({ ...o, companyId: cid }, prev, sig, at);
    const bs = delT('bienes', t), fuera = new Set(bs.map(compra).filter(Boolean).map(g => g.id));
    const p = { formatVersion: 7, app: APP.id + ' ' + APP.version, savedAt: at, singleCompany: { id: cid, name: t.nombre, vatNumber: t.nif, app: APP.nombre }, companies: [sellar(empresa(t), prev, sig, at)], records: [], sageIncomes: delT('facturas', t).map(f => s(venta(f))), gastos: delT('gastos', t).filter(g => !fuera.has(g.id)).map(g => s(gasto(g))), settings: [], tombstones: [] };
    if (bs.length) p.bienes = bs.map(b => s(bien(b, t)));
    const sub = delT('subvenciones', t);
    if (sub.length) p.settings.push({ key: 'subvenciones_' + cid, value: { items: Object.fromEntries(sub.map(x => { const { adjunto, titularId, modificado, ...r } = x; const o = sellar({ ...r, id: id(x.id), bienId: x.bienId ? id(x.bienId) : '' }, prev, sig, at); return [o.id, { ...o, ts: o.updatedAt, usuario: APP.nombre, borrado: false }]; })) } });
    return p;
  }
  async function copia(t, conAdj) {
    const sig = {}, p = construir(t, ahora(), sig); let faltan = 0;
    if (conAdj) {
      const orig = [...delT('gastos', t), ...delT('bienes', t)], m = new Map([...p.gastos, ...(p.bienes || [])].map(x => [x.id, x]));
      for (const g of orig) { const o = m.get(id(g.id)); if (!o || !g.adjunto || !g.adjunto.adj) continue; const a = await ADJ.get(g.adjunto.adj); if (!a) { faltan++; continue; } o.fileName = g.adjunto.nombre || a.nombre; o.pdfDataUrl = await dataUrl(a.blob); }
    }
    return { p, sig, faltan };
  }
  const CV = 'fecha;numero_factura;cliente;nif_cliente;concepto;base;tipo_iva;cuota_iva;tipo_recargo;cuota_recargo;total;archivo;paginas;direccion;codigo_postal;poblacion;provincia;telefono;email'.split(';');
  const CG = 'fecha;numero_factura;proveedor;nif_proveedor;concepto;base;tipo_iva;cuota_iva;tipo_recargo;cuota_recargo;total;categoria;archivo;paginas;direccion;codigo_postal;poblacion;provincia;telefono;email'.split(';');
  const n = x => csvNum(x), uno = s => String(s || '').replace(/\s+/g, ' ').trim();
  const enPer = (x, y, q) => F.anioDe(x.fecha) === y && (!q || F.trimDe(x.fecha) === q);
  const filasV = (t, y, q) => delT('facturas', t).filter(f => enPer(f, y, q)).sort((a, b) => a.fecha.localeCompare(b.fecha)).flatMap(f => { const c = cliDe(f); return lineas(f).map(l => [f.fecha, f.numero, c.n, c.nif, uno(f.concepto), n(l.base), n(l.ratePercent), n(l.vatAmount), '0,00', '0,00', n(l.base + l.vatAmount), '', '', uno(c.dir), '', '', '', c.tel, c.email]); });
  const filasG = (t, y, q) => delT('gastos', t).filter(g => enPer(g, y, q) && !g.amort).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(g => { const p = provDe(g), c = F.cuotaGasto(g); return [g.fecha, g.ref || '', p.n, p.nif, uno(g.concepto), n(g.base), n(g.iva), n(c), '0,00', '0,00', n((+g.base || 0) + c), cat(g), '', '', '', '', '', '', '', '']; });
  return { construir, copia, filasV, filasG, CV, CG, delT, enPer };
})();

V.appfiscal = () => {
  const t = T(), c = k => EXPF.delT(k, t).length, y = +(S.ui.expAnio || new Date().getFullYear()), q = +(S.ui.expTrim || 0);
  const ret = EXPF.delT('facturas', t).some(f => EXPF.enPer(f, y, q) && +f.retIRPF), parc = EXPF.delT('gastos', t).filter(g => EXPF.enPer(g, y, q) && !g.amort && (g.deducibleIVA === false && F.cuotaGasto(g) || g.deducibleIRPF === false)).length;
  const u = (t.expAppFiscal || {})._ultimo;
  return cab('Enviar datos a appFiscal', 'Exporta los datos de este titular para Gestor Fiscal') + `<div class="grid g2">
  <div class="card"><h3>Copia de empresa <span class="bdg gold">recomendada</span></h3><p class="small">Lleva todos los años del titular: <b>${c('facturas')}</b> facturas con su retención, <b>${c('gastos')}</b> gastos, <b>${c('bienes')}</b> bienes amortizables y <b>${c('subvenciones')}</b> subvenciones. Repetir el envío actualiza los registros, no los duplica.</p>
    <label class="small"><input type="checkbox" id="expAdj"> Incluir los justificantes de gastos y bienes</label>
    <div class="toolbar" style="margin:12px 0 0"><button class="btn pri" onclick="exportarAppFiscal()">⬇ Descargar copia para appFiscal</button></div>
    <ol class="small pa-ol"><li>En appFiscal, abre <b>Configuración → Copias de seguridad → Restaurar copia de seguridad</b> y elige el archivo.</li><li>Si ya existe la empresa con ese NIF, acepta <b>unirla</b>.</li><li>Si propone eliminar registros que no están en la copia, elige <b>Restaurar sin eliminar nada</b>.</li><li>Si avisa de registros modificados allí después de la copia, <b>Conservar todo lo de este equipo</b> respeta lo que hayas cambiado en appFiscal.</li></ol>
    ${c('subvenciones') ? '<div class="aviso w small">Las subvenciones de la copia <b>sustituyen</b> a las que tenga esa empresa en appFiscal. Si allí has dado de alta otras, anótalas antes.</div>' : ''}
    <p class="hint">No se envían los modelos presentados, los trimestres cerrados ni los ajustes del 130 y del 303.${u ? ' Último envío: ' + fdt(u) + '.' : ''}</p></div>
  <div class="card"><h3>CSV de facturas</h3><p class="small">Para «Importar lote con IA» de appFiscal. Úsalo si allí ya has metido facturas a mano, porque revisa los duplicados antes de guardar.</p>
    <div class="toolbar"><select class="inp" onchange="S.ui.expAnio=this.value;pintar()">${aniosDe('facturas', 'gastos').map(a => `<option${a === y ? ' selected' : ''}>${a}</option>`).join('')}</select><select class="inp" onchange="S.ui.expTrim=this.value;pintar()">${[[0, 'Todo el año'], [1, '1T'], [2, '2T'], [3, '3T'], [4, '4T']].map(([v, l]) => `<option value="${v}"${v === q ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="toolbar"><button class="btn" onclick="exportarCsvAppFiscal('V',${y},${q})">⬇ Ventas (${EXPF.filasV(t, y, q).length} líneas)</button><button class="btn" onclick="exportarCsvAppFiscal('G',${y},${q})">⬇ Gastos (${EXPF.filasG(t, y, q).length} líneas)</button></div>
    ${ret ? '<div class="aviso w small">Este formato no lleva las <b>retenciones de IRPF</b> de tus facturas. Tendrías que añadirlas en appFiscal, o usar la copia de empresa.</div>' : ''}${parc ? `<div class="aviso w small">${parc} gasto(s) no deducibles en IVA o IRPF llegarían como deducibles. Revísalos en appFiscal.</div>` : ''}
    <p class="hint">No incluye amortizaciones, bienes ni subvenciones.</p></div></div>
  <p class="hint">Usa una sola vía por periodo: si envías la copia y además el CSV, las mismas facturas podrían quedar dos veces.</p>`;
};
async function exportarAppFiscal() {
  const t = T();
  try {
    const { p, sig, faltan } = await EXPF.copia(t, $('#expAdj').checked);
    descargar(new Blob([JSON.stringify(p)], { type: 'application/json' }), 'appFiscal_' + slug(t.nif + '_' + t.nombre) + '_' + hoy() + '.json');
    t.expAppFiscal = { ...sig, _ultimo: p.savedAt }; Store.save(); pintar();
    toast(faltan ? 'Copia descargada. Faltan ' + faltan + ' justificante(s) que no están en este equipo.' : 'Copia para appFiscal descargada.', faltan ? 'warn' : 'ok');
  } catch (e) { console.error(e); toast('No se ha podido crear la copia: ' + e.message, 'err'); }
}
function exportarCsvAppFiscal(que, y, q) {
  const t = T(), f = que === 'V' ? EXPF.filasV(t, y, q) : EXPF.filasG(t, y, q);
  if (!f.length) return toast('No hay registros en ese periodo.', 'warn');
  csv('appFiscal_' + (que === 'V' ? 'ventas' : 'gastos') + '_' + t.nif + '_' + y + (q ? '_' + q + 'T' : '') + '.csv', que === 'V' ? EXPF.CV : EXPF.CG, f);
}
