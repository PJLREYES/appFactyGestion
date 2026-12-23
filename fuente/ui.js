/* ═══════════════════════════════════════════════════════════════════════════════════════
   UI · avisos, diálogos, formularios genéricos, tablas, visor/impresión, gráficos SVG
   ═══════════════════════════════════════════════════════════════════════════════════════ */
function toast(msg, tipo = 'ok', ms) {
  const el = document.createElement('div'); el.className = 'toast ' + (tipo === 'ok' ? '' : tipo);
  el.textContent = msg; $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms || (tipo === 'err' ? 7000 : 3800));
}
const UI = {
  modal({ titulo, cuerpo, botones, ancho, alCerrar, onOpen }) {
    return new Promise(res => {
      const ov = document.createElement('div'); ov.className = 'ov';
      ov.innerHTML = `<div class="modal ${ancho || ''}" role="dialog" aria-modal="true"><div class="mh"><h2>${esc(titulo)}</h2><button class="ib" data-x>✕</button></div><div class="mb"></div><div class="mf"></div></div>`;
      const mb = $('.mb', ov), mf = $('.mf', ov);
      if (typeof cuerpo === 'string') mb.innerHTML = cuerpo; else if (cuerpo) mb.appendChild(cuerpo);
      const cerrar = v => { ov.remove(); document.removeEventListener('keydown', kd); if (alCerrar) alCerrar(v); res(v); };
      const kd = e => { if (e.key === 'Escape' && document.body.lastElementChild === ov) cerrar(undefined); };
      document.addEventListener('keydown', kd);
      $('[data-x]', ov).onclick = () => cerrar(undefined);
      (botones || [{ t: 'Cerrar', v: undefined }]).forEach(b => {
        if (b.sp) { const s = document.createElement('div'); s.className = 'sp'; mf.appendChild(s); return; }
        const el = document.createElement('button'); el.className = 'btn ' + (b.cls || ''); el.textContent = b.t;
        el.onclick = async () => { if (b.fn) { const r = await b.fn(ov); if (r === false) return; cerrar(r === undefined ? b.v : r); } else cerrar(b.v); };
        mf.appendChild(el);
      });
      if (!(botones || []).length) mf.remove();
      document.body.appendChild(ov);
      if (onOpen) onOpen(ov, cerrar);
      setTimeout(() => { const f = $('input:not([type=hidden]):not([readonly]),select,textarea', mb); if (f) try { f.focus(); } catch (e) { } }, 40);
    });
  },
  confirmar(titulo, msg, ok = 'Confirmar', cls = 'red') { return UI.modal({ titulo, ancho: 'sm', cuerpo: `<p style="white-space:pre-line;margin:0">${esc(msg)}</p>`, botones: [{ t: 'Cancelar', v: false }, { t: ok, v: true, cls }] }); },
  aviso(titulo, html) { return UI.modal({ titulo, ancho: 'sm', cuerpo: html, botones: [{ t: 'Entendido', v: true, cls: 'pri' }] }); },
  async pedir(titulo, etiqueta, valor = '', tipo = 'text') {
    const v = await UI.form({ titulo, ancho: 'sm', campos: [{ k: 'v', l: etiqueta, t: tipo, c: 12 }], datos: { v: valor } });
    return v ? v.v : null;
  },

  /* ── Formulario genérico ──
     campo: {k, l, t: text|num|money|date|sel|area|chk|email|nif|iban|pass|adj|sep|html|ro, op:[[v,t]]|fn, c:col, req, help, ph, dis, on:fn} */
  campoHtml(f, d) {
    if (f.t === 'sep') return `<div class="sep">${esc(f.l)}</div>`;
    if (f.t === 'html') return `<div class="fld c${f.c || 12}">${typeof f.h === 'function' ? f.h(d) : f.h}</div>`;
    const v = d[f.k] ?? (f.def !== undefined ? f.def : ''), id = 'f_' + f.k, req = f.req ? ' <span class="req">*</span>' : '';
    const help = f.help ? `<div class="help">${f.help}</div>` : '', dis = f.dis ? ' disabled' : '', ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
    let inp;
    switch (f.t) {
      case 'area': inp = `<textarea class="inp" id="${id}" data-k="${f.k}"${ph}${dis}>${esc(v)}</textarea>`; break;
      case 'sel': { const ops = typeof f.op === 'function' ? f.op(d) : f.op || []; inp = `<select class="inp" id="${id}" data-k="${f.k}"${dis}>${ops.map(o => { const [ov, ot] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}"${String(ov) === String(v) ? ' selected' : ''}>${esc(ot)}</option>`; }).join('')}</select>`; break; }
      case 'chk': return `<div class="fld chk c${f.c || 6}"><input type="checkbox" id="${id}" data-k="${f.k}"${v ? ' checked' : ''}${dis}><label for="${id}" style="font-size:13px;color:var(--text)">${esc(f.l)}</label>${help}</div>`;
      case 'num': case 'money': inp = `<input class="inp num" type="number" step="${f.step || (f.t === 'money' ? '0.01' : 'any')}" id="${id}" data-k="${f.k}" value="${v === null ? '' : esc(v)}"${ph}${dis}>`; break;
      case 'date': inp = `<input class="inp" type="date" id="${id}" data-k="${f.k}" value="${esc(v)}"${dis}>`; break;
      case 'pass': inp = `<input class="inp" type="password" autocomplete="new-password" id="${id}" data-k="${f.k}" value=""${ph}>`; break;
      case 'adj': inp = `<div data-adj="${f.k}"></div>`; break;
      case 'ro': inp = `<div class="inp" style="background:var(--panel2)">${esc(v) || '—'}</div>`; break;
      default: inp = `<input class="inp" type="${f.t === 'email' ? 'email' : 'text'}" id="${id}" data-k="${f.k}" value="${esc(v)}"${ph}${dis}${f.t === 'nif' ? ' style="text-transform:uppercase"' : ''}>`;
    }
    return `<div class="fld c${f.c || 6}"><label for="${id}">${esc(f.l)}${req}</label>${inp}${help}</div>`;
  },
  leerCampos(root, campos, base) {
    const o = { ...base };
    campos.forEach(f => {
      if (!f.k || ['sep', 'html', 'ro', 'adj'].includes(f.t)) return;
      const el = $(`[data-k="${f.k}"]`, root); if (!el) return;
      if (f.t === 'chk') o[f.k] = el.checked;
      else if (f.t === 'num' || f.t === 'money') o[f.k] = el.value === '' ? null : +el.value;
      else if (f.t === 'nif') o[f.k] = el.value.trim().toUpperCase().replace(/[\s.\-]/g, '');
      else o[f.k] = el.value.trim ? el.value.trim() : el.value;
    });
    return o;
  },
  async form({ titulo, campos, datos = {}, ancho, validar, extra, onOpen, botonOk = 'Guardar', eliminar }) {
    const d = clone(datos || {});
    const adjEstado = {};   // k → ref
    campos.filter(f => f.t === 'adj').forEach(f => { adjEstado[f.k] = d[f.k] || null; });
    const html = `<div class="form">${campos.map(f => UI.campoHtml(f, d)).join('')}</div><div class="err small bad" style="margin-top:8px;min-height:16px"></div>`;
    const botones = [];
    if (eliminar) botones.push({ t: '🗑 Eliminar', cls: 'red', fn: async () => { if (await eliminar()) return { __borrado: true }; return false; } }, { sp: 1 });
    botones.push({ t: 'Cancelar', v: null }, {
      t: botonOk, cls: 'pri', fn: async ov => {
        const o = UI.leerCampos(ov, campos, d); Object.assign(o, adjEstado);
        const faltan = campos.filter(f => f.req && (o[f.k] === '' || o[f.k] == null)).map(f => f.l);
        const err = $('.err', ov);
        if (faltan.length) { err.textContent = 'Completa: ' + faltan.join(', ') + '.'; return false; }
        if (validar) { const m = await validar(o, ov); if (m) { err.textContent = m; return false; } }
        return o;
      }
    });
    const r = await UI.modal({
      titulo, cuerpo: html, ancho, botones, onOpen: (ov, cerrar) => {
        campos.filter(f => f.t === 'adj').forEach(f => UI.adjCampo($(`[data-adj="${f.k}"]`, ov), adjEstado[f.k], ref => { adjEstado[f.k] = ref; }));
        campos.filter(f => f.on).forEach(f => { const el = $(`[data-k="${f.k}"]`, ov); if (el) el.addEventListener(f.t === 'sel' || f.t === 'chk' ? 'change' : 'input', () => f.on(el, ov)); });
        if (onOpen) onOpen(ov, cerrar, adjEstado);
      }
    });
    return r;
  },
  /* Selector de adjunto con arrastrar y soltar */
  adjCampo(cont, ref, alCambiar) {
    const pintar = () => {
      cont.innerHTML = ref ? `<span class="att">📎 <a data-v>${esc(ref.nombre)}</a> <span class="muted xs">${sizeTxt(ref.size)}</span> <button data-q title="Quitar">✕</button></span>`
        : `<div class="drop">Arrastra aquí el archivo o <u>pulsa para elegirlo</u> (PDF, imagen…)</div><input type="file" hidden>`;
      if (ref) { $('[data-v]', cont).onclick = () => ADJ.abrir(ref); $('[data-q]', cont).onclick = () => { ref = null; alCambiar(null); pintar(); }; return; }
      const dz = $('.drop', cont), fi = $('input', cont);
      dz.onclick = () => fi.click();
      dz.ondragover = e => { e.preventDefault(); dz.classList.add('on'); }; dz.ondragleave = () => dz.classList.remove('on');
      dz.ondrop = async e => { e.preventDefault(); dz.classList.remove('on'); const f = e.dataTransfer.files[0]; if (f) { ref = await ADJ.desdeArchivo(f); alCambiar(ref); pintar(); } };
      fi.onchange = async () => { const f = fi.files[0]; if (f) { ref = await ADJ.desdeArchivo(f); alCambiar(ref); pintar(); } };
    };
    pintar();
  },
  attHtml(ref) { if (!ref) return ''; const i = UI._refs.push(ref) - 1; return `<span class="att">📎 <a onclick="ADJ.abrir(UI._refs[${i}])" title="${esc(ref.nombre)}">${esc(String(ref.nombre).length > 34 ? String(ref.nombre).slice(0, 32) + '…' : ref.nombre)}</a></span>`; },
  _refs: [],

  /* ── Tabla ── cols: [{h, v:fn(row)→html, r:bool, w, tot:fn(rows)→html}] */
  tabla(cols, rows, { vacio = 'Sin registros.', acciones, pie = false, id } = {}) {
    if (!rows.length) return `<div class="empty">${vacio}</div>`;
    const th = cols.map(c => `<th class="${c.r ? 'r' : ''}"${c.w ? ` style="width:${c.w}"` : ''}>${c.h}</th>`).join('') + (acciones ? '<th></th>' : '');
    const tb = rows.map((r, i) => `<tr>${cols.map(c => `<td class="${c.r ? 'r num' : ''}">${c.v(r, i)}</td>`).join('')}${acciones ? `<td class="acts">${acciones(r, i)}</td>` : ''}</tr>`).join('');
    const tf = pie ? `<tfoot><tr>${cols.map(c => `<td class="${c.r ? 'r num' : ''}">${c.tot ? c.tot(rows) : ''}</td>`).join('')}${acciones ? '<td></td>' : ''}</tr></tfoot>` : '';
    return `<div class="twrap"><table class="t"${id ? ` id="${id}"` : ''}><thead><tr>${th}</tr></thead><tbody>${tb}</tbody>${tf}</table></div>`;
  },

  /* ── Visor de documentos (HTML generado o archivo) con imprimir / descargar ── */
  visor(titulo, html, url, extraBtns) {
    const botones = [...(extraBtns || []), { sp: 1 }];
    if (html) botones.push({ t: '⬇ Descargar HTML', fn: () => { descargar(new Blob([html], { type: 'text/html' }), slug(titulo) + '.html'); return false; } });
    botones.push({ t: '🖨 Imprimir / PDF', cls: 'pri', fn: ov => { const w = $('iframe', ov).contentWindow; const old = document.title; document.title = titulo; try { w.focus(); w.print(); } catch (e) { if (url) window.open(url, '_blank'); } setTimeout(() => document.title = old, 800); return false; } });
    botones.push({ t: 'Cerrar', v: null });
    return UI.modal({ titulo, ancho: 'wide viewer', cuerpo: '<iframe></iframe>', botones, onOpen: ov => { const f = $('iframe', ov); if (html) f.srcdoc = html; else f.src = url; }, alCerrar: () => { if (url) setTimeout(() => URL.revokeObjectURL(url), 2000); } });
  },

  /* ── Gráfico de barras SVG (sin dependencias) ── series: [{n, c, d:[]}] */
  barras(etiquetas, series, { alto = 220 } = {}) {
    const W = 760, H = alto, pl = 56, pb = 26, pt = 10, n = etiquetas.length, all = series.flatMap(s => s.d);
    const mx = Math.max(1, ...all.map(v => Math.abs(+v || 0))), mn = Math.min(0, ...all), rango = mx - mn || 1;
    const y = v => pt + (H - pt - pb) * (1 - ((v - mn) / rango)), gw = (W - pl - 8) / n, bw = Math.max(4, (gw - 8) / series.length);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;
    for (let i = 0; i <= 4; i++) { const v = mn + rango * i / 4, yy = y(v); s += `<line x1="${pl}" x2="${W - 4}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/><text x="${pl - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="var(--muted)">${num(v, 0)}</text>`; }
    etiquetas.forEach((e, i) => {
      series.forEach((se, j) => { const v = +se.d[i] || 0, x = pl + i * gw + 4 + j * bw, y0 = y(0), y1 = y(v); s += `<rect x="${x}" y="${Math.min(y0, y1)}" width="${bw - 2}" height="${Math.max(1, Math.abs(y1 - y0))}" rx="2" fill="${se.c}"><title>${esc(se.n)} · ${esc(e)}: ${eur(v)}</title></rect>`; });
      s += `<text x="${pl + i * gw + gw / 2}" y="${H - 8}" font-size="10.5" text-anchor="middle" fill="var(--muted)">${esc(e)}</text>`;
    });
    s += '</svg>';
    return s + `<div class="toolbar" style="margin:6px 0 0;gap:14px">${series.map(se => `<span class="small"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${se.c};margin-right:5px"></span>${esc(se.n)}</span>`).join('')}</div>`;
  }
};

/* ── Documento imprimible (facturas, borradores, informes) ── */
const DOC = {
  css: `@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:12.5px/1.5 Georgia,'Times New Roman',serif;color:#111;background:#fff;max-width:840px;margin:24px auto;padding:0 24px}
  @media print{body{margin:0;padding:0;max-width:none}}
  .hd{display:flex;justify-content:space-between;gap:20px;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:16px}
  .tt{font:800 24px/1.1 Arial,sans-serif;letter-spacing:-.6px}.tt.rect{color:#991B1B;font-size:20px}.nn{font:700 14px Arial,sans-serif;color:#B45309;margin-top:3px}
  .sm{font-size:11px;color:#555;margin-top:4px}.em{text-align:right;max-width:320px;font-size:11px;color:#444}.em .n{font:700 14px Arial,sans-serif;color:#111}
  .box{background:#f5f6f8;border:1px solid #e5e7eb;border-radius:8px;padding:11px 13px;margin-bottom:14px}.box .l{font:700 9.5px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#666;margin-bottom:5px}.box .n{font-weight:700;font-size:13px}.box div{font-size:11.5px;color:#333}
  .rb{background:#FEF2F2;border:1px solid #FCA5A5;border-radius:8px;padding:9px 12px;margin-bottom:14px;font-size:11.5px;color:#7F1D1D}
  table{border-collapse:collapse;width:100%}th{background:#f4f6f8;padding:7px 9px;text-align:left;border:1px solid #ddd;font:700 10.5px Arial,sans-serif}td{padding:7px 9px;border:1px solid #eee;font-size:11.5px;vertical-align:top}
  .r{text-align:right}.pc{color:#888;font-size:10px}tfoot td{background:#fafafa;font-weight:600}.tot td{background:#eef7ff!important;font-size:13.5px}
  h2{font:700 10.5px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#555;margin:18px 0 6px;border-bottom:1px solid #e5e7eb;padding-bottom:3px}
  .kv td:first-child{width:62%;background:#fafafa;color:#444}.kv td:last-child{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
  .cas{font:700 10px Arial,sans-serif;color:#B45309;display:inline-block;min-width:34px}
  .ft{margin-top:16px;font-size:10px;color:#555;line-height:1.6;border-top:1px solid #e5e7eb;padding-top:10px}.wm{color:#B91C1C;font:700 11px Arial,sans-serif;border:1px dashed #FCA5A5;padding:6px 10px;border-radius:6px;margin-bottom:12px;text-align:center}`,
  envolver(titulo, cuerpo) { return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${DOC.css}</style></head><body>${cuerpo}</body></html>`; },
  emisor(e) { return `<div class="em"><div class="n">${esc(e.nombre || '')}</div>${e.nif ? `<div>NIF: ${esc(e.nif)}</div>` : ''}${e.dir ? `<div>${esc(e.dir)}</div>` : ''}${e.loc ? `<div>${esc(e.loc)}</div>` : ''}${e.tel ? `<div>Tel. ${esc(e.tel)}</div>` : ''}${e.email ? `<div>${esc(e.email)}</div>` : ''}</div>`; },
  informe(tit, titulo, sub, cuerpo, nota) {
    return DOC.envolver(titulo, `<div class="hd"><div><div class="tt">${esc(titulo)}</div>${sub ? `<div class="nn">${esc(sub)}</div>` : ''}<div class="sm">Generado el ${new Date().toLocaleString('es-ES')}</div></div>${DOC.emisor(tit)}</div>${cuerpo}${nota ? `<div class="ft">${nota}</div>` : ''}<div class="ft">${esc(APP.nombre)} ${APP.version} · documento informativo generado por la aplicación</div>`);
  }
};
