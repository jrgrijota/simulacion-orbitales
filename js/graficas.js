// Orbitales atómicos · gráficas en SVG con lectura al pasar el cursor o el dedo.
'use strict';
function pasoBonito(rango, cuantos) { const b = rango / cuantos, e = Math.pow(10, Math.floor(Math.log10(b))), m = b / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; }
const numEje = (v) => { const a = Math.abs(v); return a === 0 ? '0' : a >= 100 ? coma(v, 0) : a >= 1 ? coma(v, +(v % 1 !== 0)) : cifras(v, 2); };
// o = { w, h, xm, x0, log, xl, yl, curvas: [{f, col, rel, lw, dash, nom}], marcas: [{x, col, t, nodo, c, lado}], bandas: [{x, t}], lee: (r) => texto, alPasar: (r|null) => {} }
function montaGrafica(cont, o) {
    const w = o.w || 330, h = o.h || 130, L = w > 500 ? 60 : 44, Rr = 10, T = o.bandas ? 22 : 10, B = 24, W = w - L - Rr, H = h - T - B, N = o.n || 320, fs = o.fs || 13.5;
    const X = (x) => L + (o.log ? Math.log(x / o.x0) / Math.log(o.xm / o.x0) : x / o.xm) * W;
    const Xinv = (px) => { const u = Math.min(1, Math.max(0, (px - L) / W)); return o.log ? o.x0 * Math.pow(o.xm / o.x0, u) : u * o.xm; };
    let lo = 0, hi = 0;
    o.curvas.forEach(c => { c.P = []; for (let i = 0; i <= N; i++) { const x = o.log ? o.x0 * Math.pow(o.xm / o.x0, i / N) : o.xm * i / N, y = c.f(x); c.P.push([x, y]); if (y > hi) hi = y; if (y < lo) lo = y; } });
    if (hi === 0 && lo === 0) hi = 1;
    const pad = (hi - lo) * 0.08; hi += pad; if (lo < 0) lo -= pad;
    const Y = (y) => T + H - (y - lo) / (hi - lo) * H;
    let g = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${o.aria || tr('Gráfica')}" font-size="${fs}">`;
    // rejilla y ejes
    const pasoX = o.log ? 0 : pasoBonito(o.xm, o.w > 500 ? 10 : 4);
    const tx = []; if (o.log) { for (let e = Math.ceil(Math.log10(o.x0) - 1e-9); Math.pow(10, e) <= o.xm * 1.0001; e++) tx.push(Math.pow(10, e)); } else for (let x = 0; x <= o.xm * 1.0001; x += pasoX) tx.push(x);
    tx.forEach(t => { g += `<line x1="${X(t).toFixed(1)}" y1="${T}" x2="${X(t).toFixed(1)}" y2="${T + H}" stroke="#e3e9ee"/><text x="${X(t).toFixed(1)}" y="${T + H + 16}" fill="#4a5b68" text-anchor="middle">${numEje(+t.toPrecision(6))}</text>`; });
    const pasoY = pasoBonito(hi - lo, o.h > 300 ? 6 : 3);
    for (let y = Math.ceil(lo / pasoY) * pasoY; y <= hi; y += pasoY) { const yy = Y(y).toFixed(1); g += `<line x1="${L}" y1="${yy}" x2="${L + W}" y2="${yy}" stroke="${Math.abs(y) < pasoY / 1e6 ? '#8a9aa6' : '#eef2f5'}"/><text x="${L - 5}" y="${+yy + 4.5}" fill="#4a5b68" text-anchor="end">${numEje(+y.toPrecision(6))}</text>`; }
    g += `<line x1="${L}" y1="${T}" x2="${L}" y2="${T + H}" stroke="#8a9aa6"/><line x1="${L}" y1="${T + H}" x2="${L + W}" y2="${T + H}" stroke="#8a9aa6"/>`;
    (o.bandas || []).forEach(b => { g += `<text x="${X(b.x).toFixed(1)}" y="14" fill="#4a5b68" text-anchor="middle" font-weight="650">${b.t}</text>`; });
    o.curvas.forEach(c => {
        const d = c.P.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
        if (c.rel) g += `<path d="${d}L${X(c.P[N][0]).toFixed(1)} ${Y(0).toFixed(1)}L${X(c.P[0][0]).toFixed(1)} ${Y(0).toFixed(1)}Z" fill="${c.col}" opacity="${c.rel}"/>`;
        g += `<path d="${d}" fill="none" stroke="${c.col}" stroke-width="${c.lw || 2}" stroke-linejoin="round" ${c.dash ? `stroke-dasharray="${c.dash}"` : ''}/>`;
    });
    (o.marcas || []).forEach(m => {
        const xx = X(m.x), yy = m.c != null ? Y(o.curvas[m.c].f(m.x)) : Y(0);
        if (m.nodo) g += `<circle cx="${xx.toFixed(1)}" cy="${Y(0).toFixed(1)}" r="4" fill="#fff" stroke="${m.col}" stroke-width="2"/>`;
        else g += `<line x1="${xx.toFixed(1)}" y1="${Y(0).toFixed(1)}" x2="${xx.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${m.col}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
        if (m.t) { const der = m.lado === 'der' || (m.lado === 'izq' ? xx < L + 84 : xx < L + W * 0.72); g += `<text x="${(xx + (m.nodo ? 0 : der ? 5 : -5)).toFixed(1)}" y="${(m.y != null ? T + m.y : m.nodo ? Y(0) - 9 : Math.max(T + 11, yy - 5)).toFixed(1)}" fill="${m.col}" text-anchor="${m.nodo ? 'middle' : der ? 'start' : 'end'}" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="3">${m.t}</text>`; }
    });
    g += `<text x="${L + W}" y="${T + H - 6}" fill="#4a5b68" text-anchor="end" font-style="italic" paint-order="stroke" stroke="#fff" stroke-width="3">${o.xl || 'r / a₀'}</text>`;
    if (o.yl) g += `<text x="${L + 6}" y="${T + 11}" fill="#4a5b68" font-style="italic" paint-order="stroke" stroke="#fff" stroke-width="3">${o.yl}</text>`;
    g += `<g class="cur" visibility="hidden"><line y1="${T}" y2="${T + H}" stroke="#14212d" stroke-width="1"/>${o.curvas.map(c => `<circle r="4" fill="${c.col}" stroke="#fff" stroke-width="1.5"/>`).join('')}<rect y="${T}" height="20" rx="4" fill="#14212d"/><text y="${T + 14.5}" fill="#fff" font-weight="600"></text></g>`;
    g += `<rect class="zona" x="${L}" y="${T}" width="${W}" height="${H}" fill="transparent" style="pointer-events:all;cursor:crosshair"/></svg>`;
    cont.innerHTML = g;
    const svg = cont.firstChild, cur = svg.querySelector('.cur'), lin = cur.querySelector('line'), pts = [...cur.querySelectorAll('circle')], caja = cur.querySelector('rect'), txt = cur.querySelector('text');
    const mueve = (ev) => {
        const r0 = svg.getBoundingClientRect(), r = Xinv((ev.clientX - r0.left) / r0.width * w), xx = X(r);
        cur.setAttribute('visibility', 'visible'); lin.setAttribute('x1', xx); lin.setAttribute('x2', xx);
        o.curvas.forEach((c, i) => { pts[i].setAttribute('cx', xx); pts[i].setAttribute('cy', Y(c.f(r))); });
        txt.textContent = o.lee ? o.lee(r) : cifras(r, 3) + ' a₀';
        const tw = txt.getComputedTextLength() + 14, bx = Math.min(L + W - tw, Math.max(L, xx - tw / 2));
        caja.setAttribute('x', bx); caja.setAttribute('width', tw); txt.setAttribute('x', bx + 7);
        if (o.alPasar) o.alPasar(r);
    };
    const sale = () => { cur.setAttribute('visibility', 'hidden'); if (o.alPasar) o.alPasar(null); };
    svg.addEventListener('pointermove', mueve); svg.addEventListener('pointerdown', mueve); svg.addEventListener('pointerleave', sale); svg.addEventListener('pointercancel', sale);
}
