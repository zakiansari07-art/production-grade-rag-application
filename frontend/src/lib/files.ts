import { MIME_BY_EXTENSION, SUPPORTED_EXTENSIONS, type SupportedExtension } from './constants'

export interface FileValidationSuccess {
  ok: true
  extension: SupportedExtension
  mimeType: string
}

export interface FileValidationFailure {
  ok: false
  message: string
}

export type FileValidation = FileValidationSuccess | FileValidationFailure

export function getExtension(fileName: string): string | null {
  const lastDot = fileName.lastIndexOf('.')
  if (lastDot <= 0 || lastDot === fileName.length - 1) return null
  return fileName.slice(lastDot + 1).toLowerCase()
}

export function validateFile(file: File, maxUploadMb: number): FileValidation {
  const extension = getExtension(file.name)

  if (!extension) {
    return {
      ok: false,
      message: 'Choose a file with a supported extension: PDF, TXT, CSV, MD, or JSON.',
    }
  }

  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(extension)) {
    return {
      ok: false,
      message: 'This file type is not supported. Use PDF, TXT, CSV, MD, or JSON.',
    }
  }

  if (file.size === 0) {
    return { ok: false, message: 'This file is empty.' }
  }

  const maxBytes = maxUploadMb * 1024 * 1024
  if (file.size > maxBytes) {
    return {
      ok: false,
      message: `This file is too large. The limit is ${maxUploadMb} MB.`,
    }
  }

  const supported = extension as SupportedExtension
  return {
    ok: true,
    extension: supported,
    mimeType: MIME_BY_EXTENSION[supported],
  }
}

export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize)
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary)
}

export function acceptAttribute(): string {
  return SUPPORTED_EXTENSIONS.map((extension) => `.${extension}`).join(',')
}
