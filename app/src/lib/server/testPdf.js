import PDFDocument from 'pdfkit';
import { fontFor, registerFonts, toBuffer } from './pdfFonts.js';

const INK = '#1a0e08';
const MUTED = '#6b5f58';
const ACCENT = '#b0410a';
const LETTERS = ['A', 'B', 'C', 'D'];
const LEFT = 50;
const WIDTH = 495; // A4 minus both margins
const BOTTOM = 780;

export function buildTestPdf({ title, skill, sourceName, questions }, { answers = false } = {}) {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 40, left: LEFT, right: 50 }, bufferPages: true, info: { Title: title, Creator: 'Pariksha AI' } });
  const finished = toBuffer(doc);
  registerFonts(doc);

  const style = (text, { size = 10.5, bold = false, color = INK } = {}) => doc.font(fontFor(text, bold)).fontSize(size).fillColor(color);
  const height = (text, opts = {}, width = WIDTH) => style(text, opts).heightOfString(text, { width });
  const put = (text, x, y, opts = {}, width = WIDTH) => { style(text, opts).text(text, x, y, { width, align: opts.align }); return doc.y; };
  const rule = (y, color = '#d9cdc1') => doc.moveTo(LEFT, y).lineTo(LEFT + WIDTH, y).lineWidth(0.75).strokeColor(color).stroke();
  let y = 50;
  const room = (needed) => { if (y + needed > BOTTOM) { doc.addPage(); y = 50; } };
  const heading = (text) => { room(90); y = put(text, LEFT, y, { size: 13, bold: true, color: ACCENT }) + 4; rule(y); y += 12; };

  // Grouped by difficulty, numbered straight through.
  const groups = ['Easy', 'Medium', 'Hard']
    .map((level) => ({ level, items: questions.filter((q) => (q.difficulty || 'Medium') === level) }))
    .filter((g) => g.items.length);
  const ordered = groups.flatMap((g) => g.items);

  put('Pariksha AI', LEFT, y, { size: 10, bold: true, color: ACCENT });
  y = put(answers ? 'Question paper with answers' : 'Question paper', LEFT, y, { size: 10, color: MUTED, align: 'right' }) + 10;
  y = put(title, LEFT, y, { size: 20, bold: true }) + 6;
  y = put([skill, `${questions.length} questions`, `${Math.ceil(questions.length * 1.5)} minutes`, groups.map((g) => `${g.items.length} ${g.level.toLowerCase()}`).join(', ')].join('   |   '), LEFT, y, { color: MUTED }) + 4;
  if (sourceName) y = put(`Source: ${sourceName}`, LEFT, y, { size: 9, color: MUTED }) + 4;
  y += 10;
  for (const [label, x, w] of [['Name', LEFT, 200], ['Pariksha ID', 270, 130], ['Date', 420, 125]]) {
    put(label, x, y, { size: 9, color: MUTED }, w);
    doc.moveTo(x, y + 32).lineTo(x + w, y + 32).lineWidth(0.75).strokeColor(MUTED).stroke();
  }
  y += 44;
  y = put('Choose one answer for each question. Each question carries one mark.', LEFT, y, { size: 9.5, color: MUTED }) + 16;

  let number = 0;
  for (const [g, group] of groups.entries()) {
    heading(`Section ${LETTERS[g]}: ${group.level} questions`);
    for (const q of group.items) {
      number += 1;
      const inner = WIDTH - 28;
      const half = inner / 2 - 8;
      const lines = q.options.map((o, i) => `${LETTERS[i]}.  ${o}`);
      const twoColumns = lines.every((l) => style(l).widthOfString(l) < half);
      const heights = lines.map((l) => height(l, {}, twoColumns ? half : inner) + 4);
      const optionsHeight = twoColumns ? Math.max(heights[0], heights[1]) + Math.max(heights[2], heights[3]) : heights.reduce((a, b) => a + b, 0);
      room(height(q.question, { bold: true }, inner) + optionsHeight + 20);
      put(`${number}.`, LEFT, y, { bold: true }, 28);
      y = put(q.question, LEFT + 28, y, { bold: true }, inner) + 5;
      if (twoColumns) {
        for (const row of [0, 2]) {
          put(lines[row], LEFT + 28, y, {}, half);
          put(lines[row + 1], LEFT + 28 + inner / 2, y, {}, half);
          y += Math.max(heights[row], heights[row + 1]);
        }
      } else {
        for (const [i, line] of lines.entries()) { room(heights[i]); put(line, LEFT + 28, y, {}, inner); y += heights[i]; }
      }
      y += 12;
    }
  }

  if (answers) {
    doc.addPage();
    y = 50;
    heading('Answer key');
    const cell = WIDTH / 10;
    ordered.forEach((q, i) => {
      if (i % 10 === 0) { if (i) y += 20; room(20); }
      put(`${i + 1}. ${LETTERS[q.correctAnswer]}`, LEFT + (i % 10) * cell, y, { bold: true }, cell);
    });
    y += 38;
    heading('Explanations');
    ordered.forEach((q, i) => {
      const answer = `${LETTERS[q.correctAnswer]}.  ${q.options[q.correctAnswer]}`;
      const inner = WIDTH - 28;
      room(height(answer, { bold: true }, inner) + (q.explanation ? height(q.explanation, { size: 10 }, inner) : 0) + 12);
      put(`${i + 1}.`, LEFT, y, { bold: true }, 28);
      y = put(answer, LEFT + 28, y, { bold: true }, inner) + 1;
      if (q.explanation) y = put(q.explanation, LEFT + 28, y, { size: 10, color: MUTED }, inner);
      y += 9;
    });
  }

  const { count } = doc.bufferedPageRange();
  for (let i = 0; i < count; i++) {
    doc.switchToPage(i);
    doc.page.margins.bottom = 0; // text this low would otherwise start a new page
    put('Check every question before official use.', LEFT, 806, { size: 8, color: MUTED });
    put(`Page ${i + 1} of ${count}`, LEFT, 806, { size: 8, color: MUTED, align: 'right' });
  }
  doc.end();
  return finished;
}
