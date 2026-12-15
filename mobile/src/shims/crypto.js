// Stand-in for the one Node `crypto` function the Parse SDK needs: a random version 4 UUID.
const bytes = () => {
  const out = new Uint8Array(16);
  const g = globalThis.crypto;
  if (g && g.getRandomValues) g.getRandomValues(out);
  else for (let i = 0; i < 16; i++) out[i] = Math.floor(Math.random() * 256);
  return out;
};

exports.randomUUID = () => {
  const b = bytes();
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
