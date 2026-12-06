/* Draws small grayscale line-art PNGs. No clip art. */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const SIZE = 48;

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(8 + body.length);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), 4 + body.length);
  return out;
}

function png(pixels) {
  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    raw[y * (SIZE * 4 + 1)] = 0;
    for (let x = 0; x < SIZE; x++) {
      const v = pixels[y * SIZE + x];
      const i = y * (SIZE * 4 + 1) + 1 + x * 4;
      raw[i] = raw[i + 1] = raw[i + 2] = v;
      raw[i + 3] = v > 245 ? 0 : 180;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0))
  ]).toString("base64");
}

function blank() {
  return new Array(SIZE * SIZE).fill(255);
}

function dot(px, x, y, shade) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 1 || iy < 1 || ix >= SIZE - 1 || iy >= SIZE - 1) return;
  px[iy * SIZE + ix] = Math.min(px[iy * SIZE + ix], shade);
}

function line(px, x0, y0, x1, y1) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    dot(px, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 150);
  }
}

function oval(px, cx, cy, rx, ry) {
  for (let a = 0; a < 360; a++) {
    const r = a * Math.PI / 180;
    dot(px, cx + Math.cos(r) * rx, cy + Math.sin(r) * ry, 140);
  }
}

function flower(px, cx, cy) {
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    oval(px, cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 5, 5);
  }
  oval(px, cx, cy, 3, 3);
}

function scenes() {
  const easter = blank();
  oval(easter, 16, 24, 8, 11);
  flower(easter, 34, 22);
  const halloween = blank();
  oval(halloween, 24, 26, 14, 12);
  line(halloween, 24, 14, 24, 8);
  line(halloween, 16, 26, 14, 28);
  line(halloween, 32, 26, 34, 28);
  const thanksgiving = blank();
  line(thanksgiving, 24, 40, 24, 10);
  line(thanksgiving, 24, 16, 12, 22);
  line(thanksgiving, 24, 16, 36, 22);
  line(thanksgiving, 24, 24, 10, 30);
  line(thanksgiving, 24, 24, 38, 30);
  const winter = blank();
  line(winter, 16, 8, 16, 40);
  line(winter, 4, 24, 28, 24);
  line(winter, 8, 12, 24, 36);
  line(winter, 24, 12, 8, 36);
  line(winter, 36, 40, 44, 16);
  line(winter, 32, 28, 46, 28);
  line(winter, 34, 34, 46, 22);
  const spring = blank();
  flower(spring, 24, 24);
  const summer = blank();
  oval(summer, 24, 24, 6, 6);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(summer, 24 + Math.cos(a) * 8, 24 + Math.sin(a) * 8, 24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18);
  }
  return { easter, halloween, thanksgiving, winter, spring, summer };
}

const art = {};
const dir = new URL("../images/meats/", import.meta.url);
mkdirSync(dir, { recursive: true });
Object.entries(scenes()).forEach(([name, px]) => {
  const encoded = png(px);
  art[name] = encoded;
  writeFileSync(new URL(name + ".png", dir), Buffer.from(encoded, "base64"));
});
const body = "var PANTRY_ART = " + JSON.stringify(art) + ";\n";
if (/[^\n\t\x20-\x7E]/.test(body)) {
  console.error("art is not ASCII");
  process.exit(1);
}
writeFileSync(new URL("./art.js", import.meta.url), body);
console.log("art bytes", body.length);
