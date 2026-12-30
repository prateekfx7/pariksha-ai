import PDFDocument from 'pdfkit';
import { fontFor, registerFonts, toBuffer } from './pdfFonts.js';

const [W, H] = [841.89, 595.28];

export function buildCertificate({ name, role, parikshaId, levels, date }) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0, info: { Title: 'Pariksha AI skill certificate', Creator: 'Pariksha AI' } });
  const finished = toBuffer(doc);
  registerFonts(doc);
  const put = (text, x, y, size, { bold = false, color = '#1a0e08', width = W - 140, align = 'left' } = {}) => {
    doc.font(fontFor(text, bold)).fontSize(size).fillColor(color).text(text, x, y, { width, align });
    return doc.y;
  };

  const band = doc.linearGradient(0, 0, 0, H).stop(0, '#1a0c06').stop(0.6, '#7a2306').stop(1, '#ff7a2e');
  doc.rect(0, 0, 26, H).fill(band);
  put('Pariksha AI', 70, 54, 15, { bold: true, color: '#b0410a' });
  put('Skill certificate', 70, 54, 12, { color: '#6b5f58', align: 'right' });
  let nameSize = 40;
  while (nameSize > 18 && doc.font(fontFor(name, true)).fontSize(nameSize).widthOfString(name) > W - 140) nameSize -= 2;
  let y = put(name, 70, 112, nameSize, { bold: true });
  y = put(`met all six skill targets for the role of ${role}.`, 70, y + 6, 17, { color: '#4a3b32' }) + 28;

  const column = (W - 140 - 40) / 2;
  levels.forEach((g, i) => {
    const x = 70 + (i % 2) * (column + 40);
    const top = y + Math.floor(i / 2) * 58;
    put(g.skill, x, top, 12, { bold: true, width: column });
    put(`${g.current} of 100, target ${g.target}`, x, top, 11, { color: '#6b5f58', width: column, align: 'right' });
    doc.roundedRect(x, top + 23, column, 7, 3.5).fill('#ffe3cf');
    doc.roundedRect(x, top + 23, (column * g.current) / 100, 7, 3.5).fill('#e8641b');
  });

  put(`Pariksha ID  ${parikshaId}`, 70, H - 112, 12, { bold: true });
  put(`Last test: ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}`, 70, H - 112, 12, { align: 'right' });
  put('Issued by Pariksha AI, a student project. Based on online tests taken without supervision. The targets are set by Pariksha AI. This is not a certificate from the Government of India, MoSPI or iGOT Karmayogi.', 70, H - 78, 9.5, { color: '#6b5f58' });
  doc.end();
  return finished;
}
