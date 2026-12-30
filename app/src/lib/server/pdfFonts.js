import path from 'node:path';
import * as fontkit from 'fontkit';

const FONT_DIR = path.join(process.cwd(), 'assets', 'fonts');
const FILES = { noto: 'NotoSans-Regular.ttf', notoBold: 'NotoSans-Bold.ttf', wide: 'DejaVuSans.ttf', wideBold: 'DejaVuSans-Bold.ttf' };

export const registerFonts = (doc) => { for (const [name, file] of Object.entries(FILES)) doc.registerFont(name, path.join(FONT_DIR, file)); };

let coverage;
// Noto Sans has Latin and Hindi. DejaVu has more mathematical symbols.
export function fontFor(text, bold) {
  coverage ||= Object.fromEntries(['noto', 'wide'].map((f) => [f, new Set(fontkit.openSync(path.join(FONT_DIR, FILES[f])).characterSet)]));
  const missing = (f) => [...text].filter((c) => c > ' ' && !coverage[f].has(c.codePointAt(0))).length;
  const lost = missing('noto');
  return (lost && missing('wide') < lost ? 'wide' : 'noto') + (bold ? 'Bold' : '');
}
export const toBuffer = (doc) => new Promise((resolve, reject) => {
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  doc.on('error', reject);
});
