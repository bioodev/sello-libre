import { marked } from 'marked'
import { sanitizeHtml } from '@/lib/sanitize'
import { escapeHtml } from '@/lib/security'

export async function markdownToHtml(markdown: string): Promise<string> {
  if (!markdown) return ''

  try {
    // marked() in v17+ returns a Promise when using async mode
    // Use marked.parse() for synchronous operation
    const result = await marked.parse(markdown)
    // marked deja pasar HTML crudo: siempre se sanea antes de mostrarlo
    return sanitizeHtml(result)
  } catch (error) {
    console.error('Markdown compilation error:', error)
    return `<p>${escapeHtml(markdown)}</p>`
  }
}

export function stripMarkdown(markdown: string): string {
  return markdown
    .replace(/^#+\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/__/g, '')
    .replace(/_/g, '')
    .replace(/`/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n+/g, ' ')
    .trim()
}
