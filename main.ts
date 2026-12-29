// CSV field counter — the brief's scanner, taken to the letter.
//
// One single pass over the input bytes (valid UTF-8, so no multibyte
// byte ever equals 0x2C / 0x22 / 0x0A and byte scanning is exact):
//   - lines split ONLY on LF (0x0A); an empty line has 1 field;
//   - a double-quote toggles the in-quotes flag, EXCEPT a quote
//     immediately followed by another quote while inside quotes
//     consumes both as one literal quote and leaves the flag on;
//   - a comma while the flag is off ends the current field;
//   - a quote never closed keeps the flag on to end of line; the
//     next line starts with the flag off again;
//   - only 0x2C and 0x22 mean anything; backslash escapes nothing.
// Output: one plain decimal integer + LF per input line, byte for byte.

const fs = require('node:fs');
const path = require('node:path');

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const files = fs.readdirSync(inputDir);
const inFile = files.find((f) => f.endsWith('.in'));
if (!inFile) {
  process.exit(1);
}
const id = inFile.slice(0, -3);
const buf = fs.readFileSync(path.join(inputDir, inFile));

const COMMA = 0x2c;
const QUOTE = 0x22;
const LF = 0x0a;

let out = [];
let fields = 1;
let inQuotes = false;
const data = buf; // hoisted locals: the hot loop touches only these.
const len = data.length;

for (let i = 0; i < len; i++) {
  const b = data[i];
  if (b === LF) {
    out.push(String(fields));
    fields = 1;
    inQuotes = false;
  } else if (b === QUOTE) {
    if (inQuotes && data[i + 1] === QUOTE) {
      i++;
    } else {
      inQuotes = !inQuotes;
    }
  } else if (b === COMMA && !inQuotes) {
    fields++;
  }
}

// Final line with no trailing LF: emit its count if the file is
// non-empty and does not end with LF.
if (buf.length > 0 && buf[buf.length - 1] !== LF) {
  out.push(String(fields));
}

fs.writeFileSync(path.join(outputDir, id + '.out'), out.join('\n') + (out.length ? '\n' : ''));
