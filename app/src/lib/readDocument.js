import { normalizeText } from './generation';

const MAX_MB = 50;

// Reads a PDF or text file in the browser. The file is never uploaded.
export async function readDocument(file) {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`This file is over ${MAX_MB} MB. Split it and upload one part.`);
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf && !/\.(txt|md|csv)$/i.test(file.name)) throw new Error('Choose a PDF, TXT, MD or CSV file.');

  let raw;
  let pages = null;
  if (isPdf) {
    const { extractText } = await import('unpdf');
    try {
      const result = await extractText(new Uint8Array(await file.arrayBuffer()), { mergePages: true });
      raw = result.text;
      pages = result.totalPages;
    } catch (err) {
      throw new Error(/password/i.test(`${err?.name} ${err?.message}`)
        ? 'This PDF is locked with a password. Remove it and upload again.'
        : 'This PDF could not be opened. It may be damaged.');
    }
  } else {
    raw = await file.text();
  }

  const text = normalizeText(raw);
  if (text.length < 200) {
    throw new Error(isPdf
      ? 'No readable text found. This looks like a scanned PDF, which is not supported yet.'
      : 'This file has too little text to build questions from.');
  }
  return { name: file.name, pages, text, words: text.split(/\s+/).length };
}
