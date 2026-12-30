import { normalizeText } from '../generation.js';
import { fetchPublic, SourceError } from './fetchPublic.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', times: '×', le: '≤', ge: '≥', plusmn: '±' };
const decode = (s) => s.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (all, name) => {
  if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? all;
  const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
});

const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'nav', 'header', 'footer', 'aside', 'form', 'button', 'select', 'head', 'iframe']);
const INLINE = new Set(['a', 'abbr', 'b', 'cite', 'code', 'em', 'i', 'mark', 'q', 'small', 'span', 'strong', 'sub', 'sup', 'u']);

// One pass over the page, so a broken or hostile page cannot make it slow.
export function htmlToText(html) {
  const lower = html.toLowerCase();
  const unclosed = new Set();
  let out = '';
  let at = 0;
  while (at < html.length) {
    const open = html.indexOf('<', at);
    if (open < 0) { out += html.slice(at); break; }
    out += html.slice(at, open);
    if (lower.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open);
      if (end < 0) break;
      at = end + 3;
      continue;
    }
    const tag = /^<(\/?)([a-z][a-z0-9]*)/.exec(lower.slice(open, open + 24));
    if (!tag && !lower.startsWith('<!', open) && !lower.startsWith('<?', open)) { out += '<'; at = open + 1; continue; }
    if (tag && !tag[1] && SKIP.has(tag[2])) {
      const end = unclosed.has(tag[2]) ? -1 : lower.indexOf(`</${tag[2]}`, open);
      if (end < 0) unclosed.add(tag[2]);
      at = Math.max(open, end);
    } else at = open;
    const close = html.indexOf('>', at);
    if (close < 0) break;
    at = close + 1;
    if (!tag || !INLINE.has(tag[2])) out += '\n';
  }
  return normalizeText(decode(out));
}

const metaContent = (html, name) => {
  for (const [tag] of html.slice(0, 300_000).matchAll(/<meta\s[^>]{1,2000}>/gi)) {
    if (new RegExp(`(?:name|property)\\s*=\\s*["']${name}["']`, 'i').test(tag)) return decode(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag)?.slice(1).find(Boolean) || '').trim();
  }
  return '';
};

function mainPart(html) {
  const lower = html.toLowerCase();
  for (const tag of ['article', 'main']) {
    const start = lower.indexOf(`<${tag}`);
    const end = lower.lastIndexOf(`</${tag}`);
    if (start >= 0 && end - start > 3000) return html.slice(start, end);
  }
  return html;
}

async function readPdf(file, name) {
  const { extractText, getMeta } = await import('unpdf');
  let result;
  let title = '';
  try {
    title = String((await getMeta(new Uint8Array(file.body)).catch(() => null))?.info?.Title || '').trim();
    result = await extractText(new Uint8Array(file.body), { mergePages: true });
  } catch { throw new SourceError('The PDF at this link could not be opened. It may be locked or damaged.'); }
  return { name: name || title || decodeURIComponent(new URL(file.url).pathname.split('/').pop() || 'Paper'), pages: result.totalPages, text: normalizeText(result.text) };
}

const isPdf = (file) => file.type.includes('pdf') || file.body.subarray(0, 5).toString('latin1') === '%PDF-';

// Reads a paper from a link: a PDF, a journal page that names its PDF, or an article page.
export async function readSource(link, options) {
  // The arXiv abstract page names both the title and the PDF.
  const address = link.trim().replace(/^(?!https?:\/\/)(?=[\w-]+(\.[\w-]+)+(\/|$))/i, 'https://').replace(/^(https?:\/\/(?:www\.)?arxiv\.org)\/pdf\/([^?#]+?)(?:\.pdf)?$/i, '$1/abs/$2');
  const file = await fetchPublic(address, options);
  let doc;
  if (isPdf(file)) doc = await readPdf(file);
  else if (/html|xml/.test(file.type)) {
    const html = file.body.subarray(0, 5_000_000).toString('utf8');
    const title = metaContent(html, 'citation_title') || metaContent(html, 'og:title') || decode(/<title[^>]*>([^<]{1,500})/i.exec(html)?.[1] || '').trim();
    const pdf = metaContent(html, 'citation_pdf_url');
    if (pdf) {
      try {
        const paper = await fetchPublic(new URL(pdf, file.url).href, options);
        if (isPdf(paper)) doc = await readPdf(paper, title);
      } catch { /* use the page itself */ }
    }
    doc ||= { name: title || new URL(file.url).hostname, pages: null, text: htmlToText(mainPart(html)) };
  } else if (/^text\//.test(file.type)) doc = { name: decodeURIComponent(new URL(file.url).pathname.split('/').pop() || 'Text'), pages: null, text: normalizeText(file.body.toString('utf8')) };
  else throw new SourceError('This link is not a PDF or a readable page.');

  if (doc.text.length < 1000) throw new SourceError('This link has too little text to make questions from. If the paper is a PDF, download it and upload it here.');
  return { ...doc, name: doc.name.replace(/\s+/g, ' ').slice(0, 200), text: doc.text.slice(0, 1_500_000), url: file.url };
}
