// Wandelt rohe Audiodaten in MP3 um (läuft im Hintergrund, damit die App flüssig bleibt)
importScripts('lame.min.js');
onmessage = (e) => {
  try {
    const { sr, chans, kbps } = e.data;
    const nch = Math.min(chans.length, 2);
    const enc = new lamejs.Mp3Encoder(nch, sr, kbps || 192);
    const len = chans[0].length, block = 1152, parts = [];
    const toI16 = (f, a, b) => {
      const o = new Int16Array(b - a);
      for (let i = a; i < b; i++) { let s = f[i]; s = s < -1 ? -1 : s > 1 ? 1 : s; o[i - a] = s < 0 ? s * 32768 : s * 32767; }
      return o;
    };
    let last = 0;
    for (let i = 0; i < len; i += block) {
      const end = Math.min(i + block, len);
      const L = toI16(chans[0], i, end);
      const buf = nch === 2 ? enc.encodeBuffer(L, toI16(chans[1], i, end)) : enc.encodeBuffer(L);
      if (buf.length) parts.push(new Uint8Array(buf));
      const p = end / len;
      if (p - last > 0.01) { last = p; postMessage({ t: 'p', p }); }
    }
    const f = enc.flush(); if (f.length) parts.push(new Uint8Array(f));
    postMessage({ t: 'done', parts });
  } catch (err) { postMessage({ t: 'err', msg: String(err && err.message || err) }); }
};
