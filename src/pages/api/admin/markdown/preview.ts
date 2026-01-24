import { markdownToHtml } from '@/lib/markdown'
import type { APIRoute } from 'astro'

export const POST: APIRoute = async ({ request }) => {
  try {
    const { markdown } = await request.json()

    if (typeof markdown !== 'string') {
      return new Response('Invalid markdown', { status: 400 })
    }

    const html = await markdownToHtml(markdown)

    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    })
  } catch (error) {
    console.error('Markdown preview error:', error)
    return new Response('Error processing markdown', { status: 500 })
  }
}
