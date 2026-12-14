import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createIconPng(size) {
  const width = size;
  const height = size;
  const raw = Buffer.alloc((width * 4 + 1) * height);

  const cx = width / 2;
  const cy = height / 2;
  const rOuter = width * 0.44;
  const rInner = width * 0.40;

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Deep navy base #070B19 -> #111A3A gradient
      const t = (x + y) / (width + height);
      let r = Math.round(7 + t * 10);
      let g = Math.round(11 + t * 15);
      let b = Math.round(25 + t * 33);
      let a = 255;

      // Neon ring
      if (dist <= rOuter && dist >= rInner) {
        r = 34;
        g = 211;
        b = 238;
      }

      // Stylized shuttlecock / badge diamond in center
      const nx = Math.abs(dx) / (width * 0.25);
      const ny = (dy + height * 0.04) / (height * 0.25);
      if (ny >= -0.8 && ny <= 0.6 && nx <= 0.85 - (ny + 0.8) * 0.35) {
        if (Math.abs(nx - (0.85 - (ny + 0.8) * 0.35)) < 0.14 || Math.abs(nx) < 0.08) {
          r = 232;
          g = 121;
          b = 249;
        }
      }
      // Lime cork base
      if (ny > 0.6 && ny <= 0.88 && nx <= 0.36) {
        r = 163;
        g = 230;
        b = 53;
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync('public/icons', { recursive: true });
fs.writeFileSync(path.resolve('public/icons/icon-192.png'), createIconPng(192));
fs.writeFileSync(path.resolve('public/icons/icon-512.png'), createIconPng(512));
console.log('Generated icon-192.png and icon-512.png');
