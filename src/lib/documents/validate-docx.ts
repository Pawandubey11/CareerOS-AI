import { open } from "node:fs/promises";
import yauzl from "yauzl";

const MAX_ENTRIES = 200;
const MAX_UNCOMPRESSED = 20 * 1024 * 1024;

export async function isValidDocx(buffer: Buffer): Promise<boolean> {
  if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) return false;
  return new Promise((resolve) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true, validateEntrySizes: true }, (error, zip) => {
      if (error || !zip) return resolve(false);
      let count = 0;
      let total = 0;
      let hasTypes = false;
      let hasDocument = false;
      let finished = false;
      const done = (valid: boolean) => {
        if (finished) return;
        finished = true;
        zip.close();
        resolve(valid);
      };
      zip.on("error", () => done(false));
      zip.on("entry", (entry) => {
        count += 1;
        total += entry.uncompressedSize;
        if (count > MAX_ENTRIES || total > MAX_UNCOMPRESSED || entry.uncompressedSize > MAX_UNCOMPRESSED) return done(false);
        if (entry.fileName === "[Content_Types].xml") hasTypes = true;
        if (entry.fileName === "word/document.xml") hasDocument = true;
        zip.readEntry();
      });
      zip.on("end", () => done(hasTypes && hasDocument));
      zip.readEntry();
    });
  });
}