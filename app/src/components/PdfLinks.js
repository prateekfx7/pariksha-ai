import { Download } from 'lucide-react';

export default function PdfLinks({ id }) {
  return (
    <span className="pdf-links">
      <a className="btn btn-light btn-sm" href={`/api/quizzes/${id}/pdf`} download><Download size={15} aria-hidden="true" />Question paper</a>
      <a className="btn btn-light btn-sm" href={`/api/quizzes/${id}/pdf?answers=1`} download><Download size={15} aria-hidden="true" />With answers</a>
    </span>
  );
}
