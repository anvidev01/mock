import { Document, Packer, Paragraph } from 'docx'

export async function makeDocx(text: string) {
  const doc = new Document({ sections: [{ children: text.split('\n').map((l) => new Paragraph(l)) }] })
  return Packer.toBuffer(doc)
}

/** Minimal valid single-page PDF with Helvetica text lines (correct xref offsets). */
export function makePdf(lines: string[]) {
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => '\\' + c)
  const content = 'BT /F1 10 Tf 14 TL 40 800 Td\n' + lines.map((l) => `(${esc(l)}) Tj T*`).join('\n') + '\nET'
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = Buffer.byteLength(out)
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}
