/* =====================================================================
   Código QR mínimo (modo byte, corrección L, versiones 1 a 5, máscara 0)
   Para mostrar la liga del visor VR y escanearla con el celular.
   Basado en el estándar ISO/IEC 18004 (mismo método que la biblioteca de Nayuki).
   ===================================================================== */
const QR = (() => {
  const DATOS = [0, 19, 34, 55, 80, 108], EC = [0, 7, 10, 15, 20, 26];
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 255; };
  function divisor(g) { const r = new Array(g).fill(0); r[g - 1] = 1; let raiz = 1;
    for (let i = 0; i < g; i++) { for (let j = 0; j < g; j++) { r[j] = mul(r[j], raiz); if (j + 1 < g) r[j] ^= r[j + 1]; } raiz = mul(raiz, 2); } return r; }
  function residuo(datos, div) { const r = new Array(div.length).fill(0);
    for (const b of datos) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => r[i] ^= mul(c, f)); } return r; }

  function generar(texto) {
    const bytes = Array.from(new TextEncoder().encode(texto));
    let v = 1; while (v <= 5 && 12 + 8 * bytes.length > DATOS[v] * 8) v++;
    if (v > 5) return null;
    const cap = DATOS[v] * 8, bits = [];
    const poner = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    poner(4, 4); poner(bytes.length, 8); bytes.forEach(b => poner(b, 8));
    poner(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
    for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) poner(p, 8);
    const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    const todo = cw.concat(residuo(cw, divisor(EC[v])));

    const n = 17 + 4 * v, m = [...Array(n)].map(() => Array(n).fill(false)), fn = [...Array(n)].map(() => Array(n).fill(false));
    const fijar = (x, y, osc) => { m[y][x] = osc; fn[y][x] = true; };
    for (let i = 0; i < n; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([x, y]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy; if (xx >= 0 && xx < n && yy >= 0 && yy < n) fijar(xx, yy, d !== 2 && d !== 4); } });
    if (v >= 2) { const c = n - 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijar(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
    const formato = () => { // corrección L (01) y máscara 0
      const dato = (1 << 3) | 0; let r = dato; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((dato << 10) | r) ^ 0x5412, bit = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) fijar(8, i, bit(i));
      fijar(8, 7, bit(6)); fijar(8, 8, bit(7)); fijar(7, 8, bit(8));
      for (let i = 9; i < 15; i++) fijar(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) fijar(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) fijar(8, n - 15 + i, bit(i));
      fijar(8, n - 8, true);
    };
    formato();
    let i = 0;
    for (let der = n - 1; der >= 1; der -= 2) {
      if (der === 6) der = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++) {
        const x = der - j, sube = ((der + 1) & 2) === 0, y = sube ? n - 1 - vert : vert;
        if (!fn[y][x] && i < todo.length * 8) { m[y][x] = ((todo[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && (x + y) % 2 === 0) m[y][x] = !m[y][x];
    return m;
  }
  function svg(texto, px = 4) {
    const m = generar(texto); if (!m) return "";
    const n = m.length, b = 4, t = (n + 2 * b) * px; let r = "";
    m.forEach((f, y) => f.forEach((o, x) => { if (o) r += `M${(x + b) * px},${(y + b) * px}h${px}v${px}h-${px}z`; }));
    return `<svg class="qr" viewBox="0 0 ${t} ${t}" width="${t}" height="${t}" role="img" aria-label="Código QR: ${texto}"><rect width="100%" height="100%" fill="#fff"/><path d="${r}" fill="#000"/></svg>`;
  }
  return { generar, svg };
})();
