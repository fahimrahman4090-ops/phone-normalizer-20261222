// Fastest Phone Normalizer: one pass over the input bytes, no per-line strings.
// Each line is read by the seven steps of the brief: drop a well-formed extension
// tail, strip noise, take at most one international prefix, match one of the 46
// calling codes, drop one trunk 0 where the table has one, then check the national
// number's length and first digit. Anything else is INVALID.
//
// The table packs each calling code into one integer: bit L is set when a national
// number of L digits is allowed, and bit 16 marks a trunk prefix of 0.
//   1:10  20:0/8,9,10  27:0/9  30:10  31:0/9  32:0/8,9  33:0/9  34:9
//   39:6-11  40:0/9  41:0/9  44:0/9,10  45:8  46:0/7,8,9  47:8  48:9
//   49:0/6-11  51:0/8,9  52:10  55:0/10,11  56:9  60:0/8,9,10  61:0/9
//   64:0/8,9,10  65:8  66:0/8,9  81:0/9,10  82:0/8,9,10  84:0/9,10
//   86:0/10,11  90:0/10  91:0/10  92:0/9,10  94:0/9  212:0/9  234:0/8,10
//   254:0/9  351:9  353:0/7,8,9  380:0/9  420:9  852:8  886:0/8,9
//   966:0/9  971:0/8,9  972:0/8,9
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const TABLE = {
  1: 1024, 20: 67328, 27: 66048, 30: 1024, 31: 66048, 32: 66304, 33: 66048,
  34: 512, 39: 4032, 40: 66048, 41: 66048, 44: 67072, 45: 256, 46: 66432,
  47: 256, 48: 512, 49: 69568, 51: 66304, 52: 1024, 55: 68608, 56: 512,
  60: 67328, 61: 66048, 64: 67328, 65: 256, 66: 66304, 81: 67072, 82: 67328,
  84: 67072, 86: 68608, 90: 66560, 91: 66560, 92: 67072, 94: 66048,
  212: 66048, 234: 66816, 254: 66048, 351: 512, 353: 66432, 380: 66048,
  420: 512, 852: 256, 886: 66304, 966: 66048, 971: 66304, 972: 66304,
};
const INVALID = [73, 78, 86, 65, 76, 73, 68, 10]; // "INVALID\n"

// The one file in /input names the case; argv overrides exist only for local runs.
let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const name = readdirSync('/input').find((n) => n.endsWith('.in'));
  inPath = '/input/' + name;
  outPath = '/output/' + name.slice(0, -3) + '.out';
  mkdirSync('/output', { recursive: true });
}
const buf = readFileSync(inPath);

let out = new Uint8Array(buf.length * 2 + 64);
let op = 0;
const digits = new Int8Array(64);

function grow(need) {
  if (op + need <= out.length) return;
  const next = new Uint8Array(Math.max(out.length * 2, op + need));
  next.set(out.subarray(0, op));
  out = next;
}
function writeInvalid() {
  grow(8);
  for (let i = 0; i < 8; i++) out[op++] = INVALID[i];
}

// Case-insensitive match of a lowercase marker at buf[pos..end).
function markerAt(pos, end, word) {
  if (pos + word.length > end) return false;
  for (let i = 0; i < word.length; i++) {
    if ((buf[pos + i] | 32) !== word.charCodeAt(i)) return false;
  }
  return true;
}

// Validate the extension tail buf[t..end); return the number part's end, or -1.
function extensionEnd(t, end) {
  let p;
  if (buf[t] === 35) p = t + 1; // '#'
  else if (markerAt(t, end, 'extension')) p = t + 9;
  else if (markerAt(t, end, 'ext.')) p = t + 4;
  else if (markerAt(t, end, 'ext')) p = t + 3;
  else if (markerAt(t, end, 'x')) p = t + 1;
  else return -1;
  while (p < end && (buf[p] === 32 || buf[p] === 9)) p++;
  let n = 0;
  while (p < end && buf[p] >= 48 && buf[p] <= 57) { p++; n++; }
  if (n < 1 || n > 6) return -1;
  while (p < end && (buf[p] === 32 || buf[p] === 9)) p++;
  return p === end ? t : -1;
}

function processLine(start, end) {
  // Step 1: the extension. First letter or '#' starts the tail.
  let numEnd = end;
  for (let i = start; i < end; i++) {
    const c = buf[i];
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 35) {
      numEnd = extensionEnd(i, end);
      if (numEnd < 0) return writeInvalid();
      break;
    }
  }
  // Step 2: characters. Digits, one '+' before any digit, and noise only.
  let nd = 0;
  let plus = false;
  for (let i = start; i < numEnd; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) digits[nd++] = c - 48;
    else if (c === 43) { // '+'
      if (plus || nd > 0) return writeInvalid();
      plus = true;
    } else if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 || c === 40 || c === 41) {
      // noise: space, tab, hyphen, dot, slash, brackets
    } else return writeInvalid();
  }
  if (nd === 0) return writeInvalid();

  // Step 3: the international prefix, first case that fits.
  let s = 0;
  if (!plus) {
    if (digits[0] === 0 && digits[1] === 0) s = 2;
    else if (digits[0] === 0 && digits[1] === 1 && digits[2] === 1) s = 3;
    else if (digits[0] === 0) return writeInvalid();
    else if (nd === 10 && digits[0] >= 2) {
      // Ten digits, first 2-9: a North American national number.
      grow(13);
      out[op++] = 43; out[op++] = 49; // "+1"
      for (let i = 0; i < 10; i++) out[op++] = digits[i] + 48;
      out[op++] = 10;
      return;
    }
  }
  if (nd - s < 2 || digits[s] === 0) return writeInvalid();

  // Step 4: the calling code. No code begins with another, so one lookup decides.
  let code, codeLen, packed;
  if (digits[s] === 1) { code = 1; codeLen = 1; packed = TABLE[1]; }
  else {
    code = digits[s] * 10 + digits[s + 1];
    packed = TABLE[code];
    codeLen = 2;
    if (packed === undefined) {
      if (nd - s < 3) return writeInvalid();
      code = code * 10 + digits[s + 2];
      packed = TABLE[code];
      codeLen = 3;
      if (packed === undefined) return writeInvalid();
    }
  }
  // Step 5: one trunk 0, only where the table gives one.
  let n = s + codeLen;
  if ((packed & 65536) && digits[n] === 0) n++;
  // Step 6: length and first digit of the national number.
  const natLen = nd - n;
  if (natLen < 0 || !(packed & (1 << natLen))) return writeInvalid();
  if (code === 1) { if (digits[n] < 2) return writeInvalid(); }
  else if (code !== 39 && digits[n] === 0) return writeInvalid();
  // Step 7: '+' then calling code and national number (trunk 0 already skipped).
  grow(codeLen + natLen + 2);
  out[op++] = 43;
  for (let i = s; i < s + codeLen; i++) out[op++] = digits[i] + 48;
  for (let i = n; i < nd; i++) out[op++] = digits[i] + 48;
  out[op++] = 10;
}

let lineStart = 0;
for (let i = 0; i < buf.length; i++) {
  if (buf[i] === 10) {
    let end = i;
    if (end > lineStart && buf[end - 1] === 13) end--; // CR of a CR LF end
    processLine(lineStart, end);
    lineStart = i + 1;
  }
}
if (lineStart < buf.length) processLine(lineStart, buf.length);

writeFileSync(outPath, out.subarray(0, op));
