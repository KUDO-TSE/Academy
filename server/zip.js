// One small ZIP reader for the Word files the Academy reads (.docx transcripts, release-note bundles). A .docx is a
// ZIP archive. Every limit is checked, so a crafted file can't fill the memory of the shared server: each file inside
// is inflated with a ceiling, all of them together have a ceiling, and records that point outside the file or twice
// at the same place are refused.
import zlib from 'node:zlib';

export const MAX_ENTRY = 32 * 1024 * 1024;
export const MAX_TOTAL = 64 * 1024 * 1024;
const MAX_FILES = 2000;

class ZipError extends Error {}
const fail = (msg) => { throw new ZipError(msg); };

/** Files of a .zip by name. only(name) picks which ones to inflate (all by default). */
export function readZip(buf, { only = () => true, maxEntry = MAX_ENTRY, maxTotal = MAX_TOTAL, message = 'This Word file could not be read.' } = {}) {
  try {
    if (!Buffer.isBuffer(buf) || buf.length < 22) fail(message);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) fail(message);
    const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
    if (n > MAX_FILES) fail(message);
    const out = new Map(), seen = new Set(); let total = 0;
    for (let k = 0; k < n; k++) {
      if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) fail(message);
      const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
      const nameLen = buf.readUInt16LE(p + 28), extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
      if (p + 46 + nameLen > buf.length) fail(message);
      const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
      p += 46 + nameLen + extra + comment;
      if (!only(name)) continue;
      // Two records for the same bytes (a known zip-bomb trick) or a record outside the file: refused.
      if (seen.has(local) || local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) fail(message);
      seen.add(local);
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      if (start + csize > buf.length) fail(message);
      const raw = buf.subarray(start, start + csize);
      const room = Math.min(maxEntry, maxTotal - total);
      if (room <= 0 || (method === 0 && csize > room) || usize > maxEntry) fail('This Word file is too large to read.');
      let data;
      if (method === 8) {
        try { data = zlib.inflateRawSync(raw, { maxOutputLength: room }); } catch { fail('This Word file is too large to read.'); }
      } else if (method === 0) data = Buffer.from(raw);
      else continue;
      total += data.length;
      out.set(name, data);
    }
    return out;
  } catch (e) {
    if (e instanceof ZipError) throw new Error(e.message);
    throw new Error(message);
  }
}
