import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

process.umask(0o022);

// A run that must change: two or more spaces, any run holding a tab,
// a lone space before a line end, or a run at the start of a line.
// Single internal spaces never match. On a latin1 string each byte is
// one character, so UTF-8 bytes and the byte-order mark pass through.
const BAD_RUN = / {2,}|[ \t]*\t[ \t]*| (?=\n|$)|(^|\n)[ \t]+/g;

// One pass over the bytes, in place: the output is never longer than
// the input, so the write index never passes the read index. A blank
// run after content writes one space at once; if a line end (or the
// end of the file) follows, that space is taken back. State 0 is the
// start of a line, 1 is content, 2 is a run after content. Only the
// space byte, the tab byte, and the line-feed byte are special; every
// other byte, including UTF-8 continuation bytes, is content.
function squeezeBytes(buf) {
  let w = 0;
  let state = 0;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b > 32) {
      buf[w++] = b;
      state = 1;
    } else if (b === 32 || b === 9) {
      if (state === 1) {
        buf[w++] = 32;
        state = 2;
      }
    } else if (b === 10) {
      if (state === 2) w--;
      buf[w++] = 10;
      state = 0;
    } else {
      buf[w++] = b;
      state = 1;
    }
  }
  if (state === 2) w--;
  return buf.subarray(0, w);
}

// The regular-expression path below is fast only when runs that must
// change are rare, because each one costs a callback. Sample 64
// windows spread over the file, aligned to line starts when a line
// feed is near, and count such runs in each window. Stop as soon as
// the count passes a conservative threshold; dirty files are decided
// from the first window or two. Windows that could not be aligned
// have their edge blanks trimmed so a run cut by the window edge is
// not counted as a line-edge run.
function looksClean(buf) {
  const n = buf.length;
  if (n < 262144) return false;
  let bad = 0;
  for (let k = 0; k < 64; k++) {
    let start = Math.floor((k + 0.5) * n / 64) - 512;
    if (start < 0) start = 0;
    const lf = buf.indexOf(10, start);
    if (lf !== -1 && lf - start < 4096) start = lf + 1;
    let end = Math.min(n, start + 1024);
    if (end < n) {
      const lf2 = buf.indexOf(10, end);
      if (lf2 !== -1 && lf2 - end < 4096) end = lf2 + 1;
    }
    if (start > 0 && buf[start - 1] !== 10) {
      while (start < end && (buf[start] === 32 || buf[start] === 9)) start++;
    }
    if (end < n && buf[end] !== 10) {
      while (end > start && (buf[end - 1] === 32 || buf[end - 1] === 9)) end--;
    }
    const sample = buf.toString('latin1', start, end);
    BAD_RUN.lastIndex = 0;
    while (BAD_RUN.exec(sample) !== null) {
      bad++;
      if (bad > 24) return false;
    }
  }
  return true;
}

// For a file whose blanks are almost all single internal spaces, one
// replace pass in the regex engine copies the clean stretches whole
// and only the rare runs that must change reach the callback. A lone
// space match is a trailing space and goes; a match starting with a
// line feed is a leading run and keeps only the line feed; any other
// match is a run, kept as one space only when content stands on both
// sides of the whole run.
function squeezeClean(buf) {
  const text = buf.toString('latin1');
  BAD_RUN.lastIndex = 0;
  const squeezed = text.replace(BAD_RUN, (match, _group, offset) => {
    if (match === ' ') return '';
    if (match.charCodeAt(0) === 10) return '\n';
    if (offset === 0) return '';
    const before = text.charCodeAt(offset - 1);
    if (before === 10 || before === 32 || before === 9) return '';
    let j = offset + match.length;
    while (j < text.length && (text.charCodeAt(j) === 32 || text.charCodeAt(j) === 9)) j++;
    if (j >= text.length || text.charCodeAt(j) === 10) return '';
    return ' ';
  });
  return Buffer.from(squeezed, 'latin1');
}

const name = readdirSync('/input')[0];
const input = readFileSync('/input/' + name);
mkdirSync('/output', { recursive: true, mode: 0o755 });
const outName = name.endsWith('.in') ? name.slice(0, -2) + 'out' : name + '.out';
writeFileSync('/output/' + outName, looksClean(input) ? squeezeClean(input) : squeezeBytes(input));
