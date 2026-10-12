const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// PNG CRC32 table
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(4 + 4 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const toCrc = buf.subarray(4, 8 + len);
  buf.writeUInt32BE(crc32(toCrc), 8 + len);
  return buf;
}

function generatePng(size, isMaskable = false) {
  // Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Deflate
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const ihdrChunk = createChunk('IHDR', ihdr);

  // Generate image pixels (RGBA)
  const rawData = Buffer.alloc(size * (1 + size * 4));
  let offset = 0;

  const center = size / 2;
  const radius = isMaskable ? size / 2 : size * 0.44;

  for (let y = 0; y < size; y++) {
    rawData[offset++] = 0; // Filter byte: None

    for (let x = 0; x < size; x++) {
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let r = 0, g = 102, b = 204, a = 255; // #0066CC default blue

      // Background gradient
      const grad = y / size;
      r = Math.round(10 * (1 - grad) + 0 * grad);
      g = Math.round(120 * (1 - grad) + 80 * grad);
      b = Math.round(230 * (1 - grad) + 180 * grad);

      if (!isMaskable && dist > radius) {
        // Rounded corners for standard icon
        const cornerDist = Math.max(Math.abs(dx), Math.abs(dy)) - (size * 0.36);
        if (dist > size * 0.46) {
          a = 0; // Transparent outside
        }
      }

      // Draw white medical cross / emblem inside
      const inCrossH = Math.abs(dy) <= size * 0.12 && Math.abs(dx) <= size * 0.28;
      const inCrossV = Math.abs(dx) <= size * 0.12 && Math.abs(dy) <= size * 0.28;

      if (a > 0 && (inCrossH || inCrossV)) {
        // Medical cross
        r = 255;
        g = 255;
        b = 255;
        a = 255;
      }

      // Heart pulse line in the center of the cross (LifeLink theme)
      if (Math.abs(dy) <= size * 0.03 && Math.abs(dx) <= size * 0.24) {
        // Red pulse line
        r = 225;
        g = 29;
        b = 72;
        a = 255;
      }

      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const iconsDir = path.join(__dirname, '..', 'client', 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), generatePng(192, false));
fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), generatePng(512, false));
fs.writeFileSync(path.join(iconsDir, 'icon-maskable-512.png'), generatePng(512, true));

console.log('Successfully generated PWA PNG icons!');
