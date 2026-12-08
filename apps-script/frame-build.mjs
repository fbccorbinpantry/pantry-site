/* Grayscale frame art for the meat Doc. Black and gray only. */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const STROKE = [153, 153, 153, 255];
const STROKE2 = [187, 187, 187, 255];
const FILL = [221, 221, 221, 255];
const FILL2 = [238, 238, 238, 255];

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

function png(canvas) {
  const { w, h, data } = canvas;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4;
      const d = y * (w * 4 + 1) + 1 + x * 4;
      raw[d] = data[s];
      raw[d + 1] = data[s + 1];
      raw[d + 2] = data[s + 2];
      raw[d + 3] = data[s + 3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

function canvas(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}

function plot(c, x, y, color) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= c.w || iy >= c.h) return;
  const i = (iy * c.w + ix) * 4;
  const a = color[3] / 255;
  const oa = c.data[i + 3] / 255;
  const out = a + oa * (1 - a);
  if (!out) return;
  for (let k = 0; k < 3; k++) {
    c.data[i + k] = Math.round((color[k] * a + c.data[i + k] * oa * (1 - a)) / out);
  }
  c.data[i + 3] = Math.round(out * 255);
}

function fillCircle(c, cx, cy, r, color) {
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= cy + r; y++) {
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) plot(c, x, y, color);
    }
  }
}

function fillEllipse(c, cx, cy, rx, ry, angle, color) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const max = Math.ceil(Math.max(rx, ry) + 1);
  for (let y = -max; y <= max; y++) {
    for (let x = -max; x <= max; x++) {
      const lx = x * cos + y * sin;
      const ly = -x * sin + y * cos;
      if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) plot(c, cx + x, cy + y, color);
    }
  }
}

function line(c, x0, y0, x1, y1, weight, color) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(c, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, weight / 2, color);
  }
}

function snowflake(c, cx, cy, len, weight, color) {
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + Math.cos(a) * len;
    const y = cy + Math.sin(a) * len;
    line(c, cx, cy, x, y, weight, color);
    [0.42, 0.7].forEach((t) => {
      const bx = cx + Math.cos(a) * len * t;
      const by = cy + Math.sin(a) * len * t;
      const bl = len * 0.28;
      line(c, bx, by, bx + Math.cos(a + 0.7) * bl, by + Math.sin(a + 0.7) * bl, Math.max(2, weight * 0.7), color);
      line(c, bx, by, bx + Math.cos(a - 0.7) * bl, by + Math.sin(a - 0.7) * bl, Math.max(2, weight * 0.7), color);
    });
  }
  fillCircle(c, cx, cy, weight * 0.7, FILL);
}

function holly(c, cx, cy, scale, leaf, berry) {
  fillEllipse(c, cx - 16 * scale, cy + 6 * scale, 22 * scale, 9 * scale, -0.7, leaf);
  fillEllipse(c, cx + 16 * scale, cy + 6 * scale, 22 * scale, 9 * scale, 0.7, leaf);
  fillEllipse(c, cx, cy - 6 * scale, 20 * scale, 8 * scale, 0, leaf);
  fillCircle(c, cx, cy + 8 * scale, 6 * scale, berry);
  fillCircle(c, cx - 10 * scale, cy + 14 * scale, 5 * scale, berry);
  fillCircle(c, cx + 10 * scale, cy + 14 * scale, 5 * scale, berry);
}

function flower(c, cx, cy, scale) {
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    fillCircle(c, cx + Math.cos(a) * 18 * scale, cy + Math.sin(a) * 18 * scale, 12 * scale, FILL);
  }
  fillCircle(c, cx, cy, 8 * scale, STROKE2);
}

function sun(c, cx, cy, scale) {
  fillCircle(c, cx, cy, 16 * scale, FILL2);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI / 6) * i;
    line(c, cx + Math.cos(a) * 22 * scale, cy + Math.sin(a) * 22 * scale, cx + Math.cos(a) * 40 * scale, cy + Math.sin(a) * 40 * scale, 3 * scale, STROKE);
  }
}

function egg(c, cx, cy, scale) {
  fillEllipse(c, cx, cy + 4 * scale, 28 * scale, 40 * scale, 0, FILL2);
  line(c, cx - 26 * scale, cy, cx + 26 * scale, cy, 3 * scale, STROKE);
  line(c, cx - 22 * scale, cy + 14 * scale, cx + 22 * scale, cy + 14 * scale, 2.5 * scale, STROKE2);
}

function pumpkin(c, cx, cy, scale) {
  fillEllipse(c, cx, cy + 6 * scale, 36 * scale, 30 * scale, 0, FILL);
  line(c, cx, cy - 24 * scale, cx, cy + 34 * scale, 3 * scale, STROKE);
  line(c, cx - 14 * scale, cy - 20 * scale, cx - 14 * scale, cy + 32 * scale, 2.5 * scale, STROKE2);
  line(c, cx + 14 * scale, cy - 20 * scale, cx + 14 * scale, cy + 32 * scale, 2.5 * scale, STROKE2);
  line(c, cx, cy - 24 * scale, cx + 16 * scale, cy - 36 * scale, 3 * scale, STROKE);
}

function leaf(c, cx, cy, scale) {
  fillEllipse(c, cx, cy, 18 * scale, 40 * scale, 0.4, FILL);
  line(c, cx - 10 * scale, cy + 24 * scale, cx + 16 * scale, cy - 28 * scale, 3 * scale, STROKE);
}

function motif(c, season, cx, cy, scale) {
  if (season === "winter") {
    snowflake(c, cx, cy - 8 * scale, 34 * scale, 4 * scale, STROKE);
    holly(c, cx, cy + 28 * scale, scale, FILL, STROKE);
  } else if (season === "spring") flower(c, cx, cy, scale);
  else if (season === "summer") sun(c, cx, cy, scale);
  else if (season === "easter") egg(c, cx, cy, scale);
  else if (season === "halloween") pumpkin(c, cx, cy, scale);
  else leaf(c, cx, cy, scale);
}

function rules(c, horizontal) {
  if (horizontal) {
    for (let x = 0; x < c.w; x++) {
      for (let t = 0; t < 6; t++) plot(c, x, 22 + t, STROKE);
      for (let t = 0; t < 3; t++) plot(c, x, 34 + t, STROKE2);
    }
  } else {
    for (let y = 0; y < c.h; y++) {
      for (let t = 0; t < 6; t++) plot(c, 22 + t, y, STROKE);
      for (let t = 0; t < 3; t++) plot(c, 34 + t, y, STROKE2);
    }
  }
}

function cornerArt(season) {
  const c = canvas(220, 220);
  motif(c, season, 110, 100, 1.7);
  return c;
}

function edgeArt(season, horizontal) {
  const c = horizontal ? canvas(640, 120) : canvas(120, 640);
  rules(c, horizontal);
  const span = horizontal ? c.w : c.h;
  for (let at = 70; at < span - 40; at += 90) {
    if (horizontal) motif(c, season, at, 82, 0.55);
    else motif(c, season, 78, at, 0.55);
  }
  return c;
}

export function writeFrame() {
  const seasons = ["winter", "spring", "summer", "easter", "halloween", "thanksgiving"];
  const art = {};
  const dir = new URL("../images/meats/frame/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  seasons.forEach((season) => {
    const pieces = {
      corner: png(cornerArt(season)),
      edgeH: png(edgeArt(season, true)),
      edgeV: png(edgeArt(season, false))
    };
    art[season] = {
      corner: pieces.corner.toString("base64"),
      edgeH: pieces.edgeH.toString("base64"),
      edgeV: pieces.edgeV.toString("base64")
    };
    writeFileSync(new URL(season + "-corner.png", dir), pieces.corner);
    writeFileSync(new URL(season + "-edge-h.png", dir), pieces.edgeH);
    writeFileSync(new URL(season + "-edge-v.png", dir), pieces.edgeV);
  });
  const body = "var PANTRY_FRAME = " + JSON.stringify(art) + ";\n";
  if (/[^\n\t\x20-\x7E]/.test(body)) throw new Error("frame art is not ASCII");
  writeFileSync(new URL("./frame.js", import.meta.url), body);
  return body.length;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("Wrote frame art", writeFrame());
}
