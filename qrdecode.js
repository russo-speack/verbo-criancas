/* Leitor de QR Code (modo byte, correção M, versões 1 a 10). Sem dependências.
   decodeQR(imageData) devolve o texto lido ou null. Usado pela equipe para ler o QR de retirada. */
(function () {
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], NB = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const EXP = new Array(512), LOG = new Array(256);
  (function () { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  const inv = a => EXP[255 - LOG[a]];
  const rawModules = v => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; };
  const alignPositions = v => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, res = [6]; for (let pos = v * 4 + 10; res.length < n; pos -= step) res.splice(1, 0, pos); return res; };

  // correção de erros Reed-Solomon (cw = dados + correção). Devolve false se não der.
  function rsCorrect(cw, nsym) {
    const n = cw.length, S = []; let bad = false;
    for (let i = 0; i < nsym; i++) { let s = 0; for (let j = 0; j < n; j++) s = mul(s, EXP[i]) ^ cw[j]; S.push(s); if (s) bad = true; }
    if (!bad) return true;
    let C = [1], B = [1], L = 0, m = 1, b = 1;
    for (let k = 0; k < nsym; k++) {
      let d = S[k]; for (let i = 1; i <= L; i++) d ^= mul(C[i] || 0, S[k - i]);
      if (d === 0) { m++; continue; }
      const coef = mul(d, inv(b)), T = C.slice();
      for (let i = 0; i < B.length; i++) C[i + m] = (C[i + m] || 0) ^ mul(coef, B[i]);
      if (2 * L <= k) { L = k + 1 - L; B = T; b = d; m = 1; } else m++;
    }
    if (L === 0 || L * 2 > nsym) return false;
    const pos = [];
    for (let p = 0; p < n; p++) { const k = n - 1 - p; let v = 0; for (let i = 0; i <= L; i++) v ^= mul(C[i] || 0, EXP[((255 - k) * i) % 255]); if (v === 0) pos.push(p); }
    if (pos.length !== L) return false;
    const omega = []; for (let i = 0; i < nsym; i++) { let v = 0; for (let j = 0; j <= i && j <= L; j++) v ^= mul(C[j] || 0, S[i - j]); omega.push(v); }
    for (const p of pos) {
      const k = n - 1 - p, xi = EXP[(255 - k) % 255]; let num = 0, den = 0;
      for (let i = 0; i < omega.length; i++) num ^= mul(omega[i], EXP[(LOG[xi] * i) % 255] || (i === 0 ? 1 : 0));
      for (let i = 1; i <= L; i += 2) den ^= mul(C[i] || 0, EXP[(LOG[xi] * (i - 1)) % 255] || (i - 1 === 0 ? 1 : 0));
      if (!den) return false;
      cw[p] ^= mul(mul(EXP[k % 255], num), inv(den));
    }
    for (let i = 0; i < nsym; i++) { let s = 0; for (let j = 0; j < n; j++) s = mul(s, EXP[i]) ^ cw[j]; if (s) return false; }
    return true;
  }

  const FORMATS = []; // todos os 32 formatos válidos (já com a máscara 0x5412)
  for (let d = 0; d < 32; d++) { let rem = d; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); FORMATS.push([((d << 10) | rem) ^ 0x5412, d]); }
  const ham = x => { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; };
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => (x * y) % 2 + (x * y) % 3 === 0, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];

  function fnMap(ver) {
    const size = 17 + 4 * ver, f = Array.from({ length: size }, () => new Uint8Array(size));
    const rect = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (y >= 0 && y < size && x >= 0 && x < size) f[y][x] = 1; };
    rect(0, 0, 9, 9); rect(size - 8, 0, 8, 9); rect(0, size - 8, 9, 8);
    for (let i = 0; i < size; i++) { f[6][i] = 1; f[i][6] = 1; }
    const ap = alignPositions(ver);
    ap.forEach((cy, i) => ap.forEach((cx, j) => { if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) return; rect(cx - 2, cy - 2, 5, 5); }));
    if (ver >= 7) { rect(size - 11, 0, 3, 6); rect(0, size - 11, 6, 3); }
    return f;
  }

  // lê a matriz (true = escuro) e devolve o texto
  function decodeMatrix(mod, ver) {
    const size = 17 + 4 * ver;
    const bit = (x, y) => (mod[y][x] ? 1 : 0);
    let a = 0, b = 0;
    for (let i = 0; i <= 5; i++) a |= bit(8, i) << i;
    a |= bit(8, 7) << 6; a |= bit(8, 8) << 7; a |= bit(7, 8) << 8;
    for (let i = 9; i < 15; i++) a |= bit(14 - i, 8) << i;
    for (let i = 0; i < 8; i++) b |= bit(size - 1 - i, 8) << i;
    for (let i = 8; i < 15; i++) b |= bit(8, size - 15 + i) << i;
    let best = null, bd = 99;
    for (const [code, d] of FORMATS) { const dist = Math.min(ham(code ^ a), ham(code ^ b)); if (dist < bd) { bd = dist; best = d; } }
    if (best === null || bd > 3 || (best >> 3) !== 0) return null; // só correção M
    const mask = best & 7, fn = fnMap(ver), raw = Math.floor(rawModules(ver) / 8), bits = [];
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!fn[y][x]) bits.push(bit(x, y) ^ (MASKS[mask](x, y) ? 1 : 0));
      }
    }
    const cw = []; for (let i = 0; i < raw; i++) { let v = 0; for (let k = 0; k < 8; k++) v = (v << 1) | (bits[i * 8 + k] || 0); cw.push(v); }
    const nb = NB[ver], ecc = EC[ver], shortBlocks = nb - raw % nb, shortLen = Math.floor(raw / nb), blocks = Array.from({ length: nb }, () => []);
    let p = 0;
    for (let i = 0; i < shortLen - ecc; i++) for (let j = 0; j < nb; j++) blocks[j].push(cw[p++]);
    for (let j = shortBlocks; j < nb; j++) blocks[j].push(cw[p++]);
    for (let i = 0; i < ecc; i++) for (let j = 0; j < nb; j++) blocks[j].push(cw[p++]);
    const data = [];
    for (const blk of blocks) { if (!rsCorrect(blk, ecc)) return null; data.push(...blk.slice(0, blk.length - ecc)); }
    // modo byte
    let bp = 0; const rd = n => { let v = 0; for (let i = 0; i < n; i++) { const byte = data[bp >> 3] || 0; v = (v << 1) | ((byte >> (7 - (bp & 7))) & 1); bp++; } return v; };
    if (rd(4) !== 4) return null;
    const len = rd(ver < 10 ? 8 : 16), out = []; if (len > data.length) return null;
    for (let i = 0; i < len; i++) out.push(rd(8));
    try { return new TextDecoder('utf-8').decode(new Uint8Array(out)); } catch (e) { return String.fromCharCode.apply(null, out); }
  }

  function binarize(img) {
    const w = img.width, h = img.height, d = img.data, g = new Uint8Array(w * h), I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, v = (d[o] * 299 + d[o + 1] * 587 + d[o + 2] * 114) / 1000; g[y * w + x] = v; row += v; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
    const s = Math.max(8, Math.round(Math.min(w, h) / 10)), bin = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - s), y1 = Math.min(h, y + s + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - s), x1 = Math.min(w, x + s + 1), area = (x1 - x0) * (y1 - y0);
        const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
        bin[y * w + x] = g[y * w + x] < sum / area * 0.9 ? 1 : 0;
      }
    }
    return bin;
  }

  const cross = c => {
    const t = c[0] + c[1] + c[2] + c[3] + c[4]; if (t < 7) return false;
    const m = t / 7, v = m * 0.65;
    return Math.abs(c[0] - m) < v && Math.abs(c[1] - m) < v && Math.abs(c[2] - 3 * m) < 3 * v && Math.abs(c[3] - m) < v && Math.abs(c[4] - m) < v;
  };

  function finders(bin, w, h) {
    const cands = [];
    const vertical = (cx, cy) => {
      const c = [0, 0, 0, 0, 0]; let y = cy;
      while (y >= 0 && bin[y * w + cx] === 1) { c[2]++; y--; } if (y < 0) return null;
      while (y >= 0 && bin[y * w + cx] === 0) { c[1]++; y--; } if (y < 0) return null;
      while (y >= 0 && bin[y * w + cx] === 1) { c[0]++; y--; }
      y = cy + 1;
      while (y < h && bin[y * w + cx] === 1) { c[2]++; y++; } if (y >= h) return null;
      while (y < h && bin[y * w + cx] === 0) { c[3]++; y++; } if (y >= h) return null;
      while (y < h && bin[y * w + cx] === 1) { c[4]++; y++; }
      return cross(c) ? { y: y - c[4] - c[3] - c[2] / 2, t: c[0] + c[1] + c[2] + c[3] + c[4] } : null;
    };
    const handle = (cx, y, c) => {
      cx = Math.round(cx); if (cx < 0 || cx >= w) return;
      const v = vertical(cx, y); if (!v) return;
      const m = (c[0] + c[1] + c[2] + c[3] + c[4] + v.t) / 14;
      for (const k of cands) if (Math.abs(k.x - cx) < m * 1.5 && Math.abs(k.y - v.y) < m * 1.5) { k.x = (k.x * k.n + cx) / (k.n + 1); k.y = (k.y * k.n + v.y) / (k.n + 1); k.m = (k.m * k.n + m) / (k.n + 1); k.n++; return; }
      cands.push({ x: cx, y: v.y, m, n: 1 });
    };
    for (let y = 0; y < h; y++) {
      let st = 0, c = [0, 0, 0, 0, 0];
      for (let x = 0; x <= w; x++) {
        const dark = x < w && bin[y * w + x] === 1;
        if (dark) { if (st & 1) st++; c[st]++; }
        else if (!(st & 1)) {
          if (st === 4) {
            if (cross(c)) { handle(x - c[4] - c[3] - c[2] / 2, y, c); st = 0; c = [0, 0, 0, 0, 0]; if (x >= w) break; continue; }
            c[0] = c[2]; c[1] = c[3]; c[2] = c[4]; c[3] = 1; c[4] = 0; st = 3;
          } else c[++st]++;
        } else c[st]++;
      }
    }
    return cands.filter(k => k.n >= 2).sort((p, q) => q.n - p.n).slice(0, 10);
  }

  function sample(bin, w, h, TL, TR, BL, ver) {
    const size = 17 + 4 * ver, ex = [(TR.x - TL.x) / (size - 7), (TR.y - TL.y) / (size - 7)], ey = [(BL.x - TL.x) / (size - 7), (BL.y - TL.y) / (size - 7)];
    const at = (px, py) => { const x = Math.round(px), y = Math.round(py); return x < 0 || y < 0 || x >= w || y >= h ? 0 : bin[y * w + x]; };
    const mod = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        const u = c - 3, v = r - 3, px = TL.x + u * ex[0] + v * ey[0], py = TL.y + u * ex[1] + v * ey[1], d = 0.25;
        const s = at(px, py) * 2 + at(px + d * (ex[0] + ey[0]), py + d * (ex[1] + ey[1])) + at(px - d * (ex[0] + ey[0]), py - d * (ex[1] + ey[1])) + at(px + d * (ex[0] - ey[0]), py + d * (ex[1] - ey[1])) + at(px - d * (ex[0] - ey[0]), py - d * (ex[1] - ey[1]));
        row.push(s >= 4);
      }
      mod.push(row);
    }
    return mod;
  }

  window.decodeQR = function (img) {
    const w = img.width, h = img.height, bin = binarize(img), f = finders(bin, w, h);
    if (f.length < 3) return null;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) for (let k = j + 1; k < f.length; k++) {
      const t = [f[i], f[j], f[k]], ms = t.map(q => q.m);
      if (Math.max(...ms) / Math.min(...ms) > 1.6) continue;
      // o vértice do ângulo reto é o canto superior esquerdo
      let tl = null, a, b;
      for (let q = 0; q < 3; q++) { const p = t[q], o1 = t[(q + 1) % 3], o2 = t[(q + 2) % 3], d1 = dist(p, o1), d2 = dist(p, o2), d3 = dist(o1, o2); if (Math.abs(d1 * d1 + d2 * d2 - d3 * d3) < 0.3 * d3 * d3 && Math.max(d1, d2) / Math.min(d1, d2) < 1.35) { tl = p; a = o1; b = o2; } }
      if (!tl) continue;
      let TR = a, BL = b; if ((TR.x - tl.x) * (BL.y - tl.y) - (TR.y - tl.y) * (BL.x - tl.x) < 0) { TR = b; BL = a; }
      const m = (tl.m + TR.m + BL.m) / 3, est = Math.round(((dist(tl, TR) + dist(tl, BL)) / 2 / m + 7 - 17) / 4);
      for (const ver of [est, est + 1, est - 1]) {
        if (ver < 1 || ver > 10) continue;
        try { const txt = decodeMatrix(sample(bin, w, h, tl, TR, BL, ver), ver); if (txt) return txt; } catch (e) { /* tenta o próximo */ }
      }
    }
    return null;
  };
})();
