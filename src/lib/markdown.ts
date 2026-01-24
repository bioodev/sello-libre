import { marked } from 'marked'

export async function markdownToHtml(markdown: string): Promise<string> {
  if (!markdown) return ''

  try {
    // marked() in v17+ returns a Promise when using async mode
    // Use marked.parse() for synchronous operation
    const result = await marked.parse(markdown)
    return result
  } catch (error) {
    console.error('Markdown compilation error:', error)
    return `<p>${markdown}</p>`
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
