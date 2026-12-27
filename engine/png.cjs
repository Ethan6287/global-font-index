const zlib = require('node:zlib');

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type);
  const header = Buffer.alloc(4);
  header.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([header, name, data, crc]);
}
function encode(width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4);
  header[8] = 8; header[9] = 6;
  const scanlines = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    Buffer.from(rgba.subarray(y * width * 4, (y + 1) * width * 4)).copy(scanlines, y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(scanlines)), chunk('IEND', Buffer.alloc(0))]);
}
function paeth(a, b, c) {
  const estimate = a + b - c;
  const distances = [Math.abs(estimate - a), Math.abs(estimate - b), Math.abs(estimate - c)];
  return distances[0] <= distances[1] && distances[0] <= distances[2] ? a : distances[1] <= distances[2] ? b : c;
}
function decode(bytes) {
  if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw Error('Expected a PNG reference');
  let width, height, channels, offset = 8;
  const data = [];
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset), kind = bytes.toString('ascii', offset + 4, offset + 8);
    if (offset + 12 + length > bytes.length) throw Error('Truncated PNG');
    const payload = bytes.subarray(offset + 8, offset + 8 + length);
    if (crc32(bytes.subarray(offset + 4, offset + 8 + length)) !== bytes.readUInt32BE(offset + 8 + length)) throw Error('PNG checksum failed');
    if (kind === 'IHDR') {
      width = payload.readUInt32BE(0); height = payload.readUInt32BE(4);
      channels = {0: 1, 2: 3, 4: 2, 6: 4}[payload[9]];
      if (payload[8] !== 8 || !channels || payload[12] || !width || !height || width > 4096 || height > 4096) {
        throw Error('Use a non-interlaced 8-bit PNG up to 4096 × 4096');
      }
    }
    if (kind === 'IDAT') data.push(payload);
    offset += length + 12;
    if (kind === 'IEND') break;
  }
  if (!channels || !data.length) throw Error('PNG header or image data missing');
  const stride = width * channels;
  const raw = zlib.inflateSync(Buffer.concat(data), {maxOutputLength: (stride + 1) * height});
  if (raw.length !== (stride + 1) * height) throw Error('Unexpected PNG data size');
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const type = raw[y * (stride + 1)];
    if (type > 4) throw Error('Unknown PNG filter');
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y ? pixels[(y - 1) * stride + x] : 0;
      const corner = y && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      const filter = [0, left, up, Math.floor((left + up) / 2), paeth(left, up, corner)][type];
      pixels[y * stride + x] = (raw[y * (stride + 1) + x + 1] + filter) & 255;
    }
  }
  const alpha = Uint8Array.from({length: width * height}, (_, i) =>
    channels === 4 || channels === 2 ? pixels[i * channels + channels - 1] : 255);
  if (!alpha.some(value => value < 255)) throw Error('Reference PNG needs a transparent background');
  return {width, height, alpha};
}
module.exports = {encode, decode};
