# -*- coding: utf-8 -*-
"""appFactyGestión V14 -> V15 · Ficha del titular: persona física (apellidos y nombre) o sociedad (razón social)
Uso: python parche_V15.py entrada.html salida.html
Mismos campos que la ficha de empresa de appFiscal (v342): tipoTitular ('pf'|'pj'), apellido1, apellido2, nombrePila.
En persona física, nombre = «Nombre Apellido1 Apellido2»; titular.aeat.apellidos/nombre es lo que leen los ficheros de la AEAT.
Las fichas anteriores no cambian solas: se propone el reparto y no se graba hasta Guardar.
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


rep('<meta name="pjlr-version" content="V14">', '<meta name="pjlr-version" content="V15">')
rep('<title>appFactyGestión · PJLR V14</title>', '<title>appFactyGestión · PJLR V15</title>')
rep("version: 'V14', fecha: '23/12/2026'", "version: 'V15', fecha: '23/12/2026'")

# Módulo (portado de appFiscal v342)
rep('/* ═══ DATOS DEL TITULAR ═══ */', r"""/* ═══ TIPO DE TITULAR Y NOMBRE POR PARTES (V15, como la ficha de empresa de appFiscal) ═══ */
const TIT = (() => {
  const PART = ['de', 'del', 'la', 'las', 'los', 'y', 'i', 'da', 'das', 'do', 'dos', 'van', 'von', 'der', 'san', 'santa'];
  const RE_PF = /^(\d{8}[A-Z]|[KLMXYZ]\d{7}[A-Z])$/, RE_PJ = /^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/;
  const RE_ENT = /(^|[\s,.])(S\.?\s?L\.?\s?U?\.?|S\.?\s?A\.?\s?U?\.?|S\.?\s?C\.?|C\.?\s?B\.?|S\.?\s?COOP\.?|SOCIEDAD|ASOCIACI[OÓ]N|FUNDACI[OÓ]N|COMUNIDAD|COOPERATIVA)(?=$|[\s,.])/i;
  const lim = v => String(v || '').trim().replace(/\s+/g, ' '), nif = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ES(?=[0-9A-Z]{9}$)/, '');
  const porNif = n => RE_PF.test(nif(n)) ? 'pf' : RE_PJ.test(nif(n)) ? 'pj' : '';
  const componer = (nom, a1, a2) => [nom, a1, a2].map(lim).filter(Boolean).join(' ');
  function partir(txt) {
    const g = []; let b = [];
    lim(txt).split(' ').filter(Boolean).forEach(x => { b.push(x); if (!PART.includes(x.toLowerCase())) { g.push(b.join(' ')); b = []; } });
    if (b.length) { if (g.length) g[g.length - 1] += ' ' + b.join(' '); else g.push(b.join(' ')); }
    return { ap1: g[0] || '', ap2: g.slice(1).join(' ') };
  }
  function datos(t) {
    t = t || {};
    if (t.tipoTitular === 'pf' || t.tipoTitular === 'pj') return { tipo: t.tipoTitular, ap1: t.apellido1 || '', ap2: t.apellido2 || '', nombre: t.nombrePila || '', propuesta: false };
    const tipo = porNif(t.nif) || (RE_ENT.test(t.nombre || '') ? 'pj' : 'pf'), a = t.aeat || {};
    if (tipo === 'pj') return { tipo, ap1: '', ap2: '', nombre: '', propuesta: true };
    const p = a.apellidos && a.nombre ? a : PRES.propuestaNombre(t.nombre), x = partir(p.apellidos);
    return { tipo, ap1: x.ap1, ap2: x.ap2, nombre: p.nombre, propuesta: true };
  }
  function error(o) {
    if (o.tipoTitular === 'pf') {
      if (!lim(o.apellido1) || !lim(o.nombrePila)) return 'Persona física: escribe al menos el primer apellido y el nombre.';
      if (componer(o.apellido1, o.apellido2).length > 60) return 'Los apellidos no pueden pasar de 60 caracteres.';
      if (lim(o.nombrePila).length > 20) return 'El nombre no puede pasar de 20 caracteres: es el máximo de la AEAT.';
      if (porNif(o.nif) === 'pj') return 'El NIF ' + o.nif + ' es de una sociedad o entidad: cambia el tipo de titular o corrige el NIF.';
    } else {
      if (!lim(o.nombre)) return 'Escribe la razón social.';
      if (porNif(o.nif) === 'pf') return 'El NIF ' + o.nif + ' es de una persona física: cambia el tipo de titular o corrige el NIF.';
    }
    return '';
  }
  // Deja la ficha y los datos de la AEAT con el mismo nombre
  function aplicar(t) {
    const a = { ...(t.aeat || {}) };
    if (t.tipoTitular === 'pf') {
      ['apellido1', 'apellido2', 'nombrePila'].forEach(k => { t[k] = lim(t[k]); });
      t.nombre = componer(t.nombrePila, t.apellido1, t.apellido2); a.apellidos = componer(t.apellido1, t.apellido2); a.nombre = t.nombrePila;
    } else { t.nombre = lim(t.nombre); t.apellido1 = t.apellido2 = t.nombrePila = a.apellidos = a.nombre = ''; }
    t.aeat = a; return t;
  }
  // El asistente de la AEAT guarda los apellidos juntos: se reparten de nuevo en la ficha
  function desdeAeat(t) {
    if (t.tipoTitular !== 'pf' || !(t.aeat || {}).apellidos || !t.aeat.nombre) return;
    if (componer(t.apellido1, t.apellido2) !== lim(t.aeat.apellidos)) { const x = partir(t.aeat.apellidos); t.apellido1 = x.ap1; t.apellido2 = x.ap2; }
    t.nombrePila = lim(t.aeat.nombre); t.nombre = componer(t.nombrePila, t.apellido1, t.apellido2);
  }
  // Nombre en el orden de la AEAT: APELLIDOS NOMBRE, o la razón social
  function fiscal(t) { const a = t.aeat || {}; return porNif(t.nif) !== 'pj' && t.tipoTitular !== 'pj' && a.apellidos && a.nombre ? a.apellidos + ' ' + a.nombre : t.nombre; }
  const aviso = t => t && !t.tipoTitular ? `<div class="aviso w"><b>Revisa el nombre del titular.</b> La ficha es anterior a la separación entre persona física y sociedad. Comprueba el reparto propuesto y guárdalo: así saldrá bien en la AEAT y en appFiscal. <button class="btn sm" onclick="editarTitular('${t.id}')">Revisar la ficha</button></div>` : '';
  function mostrar(ov) {
    const s = $('[data-k="tipoTitular"]', ov), pf = s.value === 'pf';
    [['apellido1', pf], ['apellido2', pf], ['nombrePila', pf], ['nombre', !pf]].forEach(([k, v]) => { $(`[data-k="${k}"]`, ov).closest('.fld').style.display = v ? '' : 'none'; });
  }
  return { datos, error, aplicar, desdeAeat, fiscal, aviso, mostrar, porNif, partir, componer };
})();

/* ═══ DATOS DEL TITULAR ═══ */""")

# Ficha: consulta
rep("""onclick="editarTitular('${t.id}')">✎ Editar datos</button>`) +
    `<div class="grid g2">""", """onclick="editarTitular('${t.id}')">✎ Editar datos</button>`) + TIT.aviso(t) +
    `<div class="grid g2">""")
rep("['Nombre / razón social', t.nombre], ['NIF', t.nif + (", "...(t.tipoTitular === 'pf' ? [['Tipo de titular', 'Persona física'], ['Apellidos', TIT.componer(t.apellido1, t.apellido2)], ['Nombre', t.nombrePila]] : t.tipoTitular === 'pj' ? [['Tipo de titular', 'Sociedad o entidad'], ['Razón social', t.nombre]] : [['Nombre / razón social', t.nombre]]), ['NIF', t.nif + (")

# Ficha: edición
rep("  const d = prev ? { ...prev, ...Object.fromEntries(Object.entries(prev.fact)", "  const n0 = TIT.datos(prev || { tipoTitular: 'pf' }), partes = { tipoTitular: n0.tipo, apellido1: n0.ap1, apellido2: n0.ap2, nombrePila: n0.nombre };\n  const d = prev ? { ...prev, ...partes, ...Object.fromEntries(Object.entries(prev.fact)")
rep(": { color: '#E0A43B', eco: true,", ": { ...partes, color: '#E0A43B', eco: true,")
rep("c: 4, req: 1 }, { k: 'nombre', l: 'Nombre o razón social', c: 5, req: 1 }, { k: 'nif', l: 'NIF', t: 'nif', c: 3, req: 1 },",
    """c: 4, req: 1 }, { k: 'nif', l: 'NIF', t: 'nif', c: 3, req: 1, on: (el, ov) => { const x = TIT.porNif(el.value), s = $('[data-k="tipoTitular"]', ov); if (x && s.value !== x) { s.value = x; TIT.mostrar(ov); } } },
    { k: 'tipoTitular', l: 'Tipo de titular', t: 'sel', op: [['pf', 'Persona física'], ['pj', 'Sociedad o entidad']], c: 4, on: (el, ov) => TIT.mostrar(ov) },
    { k: 'apellido1', l: 'Primer apellido', c: 4 }, { k: 'apellido2', l: 'Segundo apellido', c: 4 }, { k: 'nombrePila', l: 'Nombre', c: 4 }, { k: 'nombre', l: 'Razón social', c: 12 },
    ...(prev && n0.propuesta ? [{ t: 'html', h: '<div class="aviso w small">Reparto propuesto a partir de «' + esc(prev.nombre) + '». Compruébalo: no cambia nada hasta que pulses Guardar.</div>' }] : []),""")
rep("validar: o => (o.nif && !validNif(o.nif) ? (toast('Aviso: NIF con dígito de control no válido.', 'warn'), '') : '') });\n  if (!r) return;",
    "onOpen: ov => TIT.mostrar(ov), validar: o => TIT.error(o) || (o.nif && !validNif(o.nif) ? (toast('Aviso: NIF con dígito de control no válido.', 'warn'), '') : '') });\n  if (!r) return;\n  TIT.aplicar(r);")

# Asistente de la AEAT
rep("if (v('iban') !== undefined) a.iban = iban;", "TIT.desdeAeat(t); if (v('iban') !== undefined) a.iban = iban;")
rep("<div>Titular</div><div>${esc(d.t.nombre)}</div><div>NIF</div><div>${esc(d.decl.nif || '—')}</div>", "<div>${esPF(d.decl.nif) ? 'Apellidos y nombre' : 'Razón social'}</div><div>${esc(TIT.fiscal(d.t))}</div><div>NIF</div><div>${esc(d.decl.nif || '—')}</div>")
rep("  function paso2(d) {\n    const D = d.D, pr = propuestaNombre(d.t.nombre),", "  function paso2(d) {\n    const D = d.D, px = TIT.datos(d.t), pr = { apellidos: TIT.componer(px.ap1, px.ap2), nombre: px.nombre },")

# Borradores con el nombre en el orden de la AEAT
rep("['Apellidos y nombre o razón social', t.nombre, 'w3']", "['Apellidos y nombre o razón social', TIT.fiscal(t), 'w3']")

# Exportación a appFiscal: los mismos campos de su ficha
rep("aeatNombre: a.nombre || '', aeat303Periodicidad: 'T',", "aeatNombre: a.nombre || '', ...(t.tipoTitular ? { tipoTitular: t.tipoTitular, apellido1: t.apellido1 || '', apellido2: t.apellido2 || '', nombrePila: t.nombrePila || '' } : {}), aeat303Periodicidad: 'T',")
rep("'Exporta los datos de este titular para Gestor Fiscal') + `", "'Exporta los datos de este titular para Gestor Fiscal') + TIT.aviso(t) + `")

rep('  <div class="card"><h3>Novedades de la V14 ·', """  <div class="card"><h3>Novedades de la V15 · Apellidos, nombre y razón social</h3><ul class="small" style="margin:0;padding-left:18px;line-height:1.8">
  <li>La ficha del titular distingue entre <b>persona física</b> (primer apellido, segundo apellido y nombre) y <b>sociedad o entidad</b> (razón social), igual que appFiscal. El tipo se propone según el NIF.</li>
  <li>Los ficheros y borradores de la AEAT llevan los apellidos delante del nombre, y la copia para appFiscal envía los datos ya separados.</li>
  <li>En las fichas que ya existían se propone el reparto. No cambia nada hasta que lo revises y pulses Guardar.</li></ul></div>
  <div class="card"><h3>Novedades de la V14 ·""")

if crlf:
    h = h.replace('\n', '\r\n')
open(dst, 'w', encoding='utf-8', newline='').write(h)
print('OK', len(h))
