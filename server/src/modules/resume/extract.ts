import { badRequest } from '../../lib/errors.js'

export type FileKind = 'pdf' | 'docx' | 'txt'

/** Detect file type from magic bytes; the declared MIME type and extension must agree. */
export function detectKind(buf: Buffer, filename: string): FileKind {
  const ext = filename.toLowerCase().split('.').pop()
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') {
    if (ext !== 'pdf') throw badRequest('File extension does not match its content (PDF).', 'unsupported_file')
    return 'pdf'
  }
  if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    if (ext !== 'docx' || !buf.includes(Buffer.from('word/'))) throw badRequest('Only .docx Word files are supported.', 'unsupported_file')
    return 'docx'
  }
  if (ext === 'txt' && isProbablyText(buf)) return 'txt'
  throw badRequest('Upload a PDF, DOCX or TXT file.', 'unsupported_file')
}

function isProbablyText(buf: Buffer) {
  if (buf.includes(0)) return false
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buf)
    return true
  } catch {
    return false
  }
}

export async function extractText(buf: Buffer, kind: FileKind): Promise<string> {
  let text: string
  if (kind === 'txt') text = buf.toString('utf8')
  else if (kind === 'docx') {
    const mammoth = await import('mammoth')
    text = (await mammoth.default.extractRawText({ buffer: buf })).value
  } else {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: new Uint8Array(buf) })
    try {
      text = (await parser.getText()).text
    } finally {
      await parser.destroy()
    }
  }
  text = text.replace(/\r\n?/g, '\n').replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (text.length < 50) throw badRequest('Could not extract readable text from this file. Scanned PDFs are not supported.', 'no_text')
  return text
}

export const mimeFor: Record<FileKind, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
}
