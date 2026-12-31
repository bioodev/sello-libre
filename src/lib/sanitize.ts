import * as xssNs from 'xss'

// El paquete exporta la función y, como propiedades, FilterXSS y escapeAttrValue
const xss: any = (xssNs as any).default ?? xssNs

/**
 * Sanea HTML producido por markdown o importado de terceros (archive.org).
 * Lista blanca de etiquetas de texto; sin scripts, estilos ni manejadores de eventos;
 * solo enlaces http(s)/mailto y, en imágenes, http(s).
 */
const filter = new xss.FilterXSS({
  whiteList: {
    a: ['href', 'title', 'target', 'rel'],
    abbr: ['title'],
    b: [],
    blockquote: [],
    br: [],
    code: ['class'],
    dd: [],
    del: [],
    dl: [],
    dt: [],
    em: [],
    h1: [],
    h2: [],
    h3: [],
    h4: [],
    h5: [],
    h6: [],
    hr: [],
    i: [],
    img: ['src', 'alt', 'title', 'width', 'height'],
    li: [],
    mark: [],
    ol: [],
    p: [],
    pre: [],
    s: [],
    strong: [],
    sub: [],
    sup: [],
    table: [],
    tbody: [],
    td: ['align'],
    th: ['align'],
    thead: [],
    tr: [],
    u: [],
    ul: [],
  },
  stripIgnoreTag: false, // escapa (no elimina) lo que no está en la lista
  stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math'],
  allowCommentTag: false,
  onTagAttr(tag: string, name: string, value: string) {
    if (name === 'href' || name === 'src') {
      const v = value.trim().replace(/[\u0000- ]/g, '')
      const ok =
        /^https?:\/\//i.test(v) ||
        (tag === 'a' && (/^mailto:/i.test(v) || v.startsWith('/') || v.startsWith('#'))) ||
        (tag === 'img' && v.startsWith('/') && !v.startsWith('//'))
      return ok ? `${name}="${xss.escapeAttrValue(value)}"` : ''
    }
    return undefined
  },
})

export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return ''
  const clean = filter.process(html)
  // Los enlaces externos no deben poder manipular window.opener
  return clean.replace(/<a (?![^>]*\brel=)/g, '<a rel="noopener noreferrer" ')
}
