import { useState, useEffect } from 'react'
import { useFormContext } from 'react-hook-form'
import { cn } from '@/lib/utils'

interface MarkdownEditorProps {
  name: string
  label: string
  placeholder?: string
  className?: string
  labels?: {
    write: string
    preview: string
    loading: string
    empty: string
    error: string
    reference: string
  }
}

export function MarkdownEditor({
  name,
  label,
  placeholder,
  className,
  labels = {
    write: 'Write in Markdown...',
    preview: 'Preview',
    loading: 'Loading preview...',
    empty: 'Preview will appear here...',
    error: 'Preview error',
    reference: 'Markdown Quick Reference'
  }
}: MarkdownEditorProps) {
  const { register, watch } = useFormContext()
  const content = watch(name) || ''
  const [preview, setPreview] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (content.trim()) {
        setIsLoading(true)
        try {
          const response = await fetch('/api/admin/markdown/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ markdown: content })
          })
          const html = await response.text()
          setPreview(html)
        } catch {
          setPreview(`<p class="text-red-500">${labels.error}</p>`)
        } finally {
          setIsLoading(false)
        }
      } else {
        setPreview(`<p class="text-gray-400 italic">${labels.empty}</p>`)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [content, labels])

  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', className)}>
      {/* Editor */}
      <div>
        <label className="block text-sm font-bold mb-1 uppercase">{label}</label>
        <textarea
          {...register(name)}
          placeholder={placeholder || labels.write}
          className="w-full h-64 border border-black p-2 font-mono text-sm resize-y focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
        />
      </div>

      {/* Preview */}
      <div>
        <label className="block text-sm font-bold mb-1 uppercase">{labels.preview}</label>
        <div className="w-full h-64 border border-black p-4 overflow-auto bg-gray-50">
          {isLoading ? (
            <p className="text-gray-400 italic">{labels.loading}</p>
          ) : (
            <div
              className="prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: preview }}
            />
          )}
        </div>
      </div>

      {/* Markdown hints */}
      <div className="md:col-span-2">
        <details className="text-xs">
          <summary className="cursor-pointer font-bold">{labels.reference}</summary>
          <div className="mt-2 p-2 bg-gray-100 font-mono">
            <p># Heading 1</p>
            <p>## Heading 2</p>
            <p>**bold** and *italic*</p>
            <p>[link text](https://example.com)</p>
            <p>- List item</p>
            <p>1. Numbered item</p>
          </div>
        </details>
      </div>
    </div>
  )
}
