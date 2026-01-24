import { useEffect, useRef } from 'react'
import { MDXEditorField } from './MDXEditorField'

interface ReleaseDescriptionFormProps {
  initialData?: string
  labels?: {
    description: string
    placeholder: string
  }
}

export default function ReleaseDescriptionForm({ initialData, labels }: ReleaseDescriptionFormProps) {
  const hiddenInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (hiddenInputRef.current && initialData) {
      hiddenInputRef.current.value = initialData
    }
  }, [])

  const handleChange = (value: string) => {
    if (hiddenInputRef.current) {
      hiddenInputRef.current.value = value
    }
  }

  return (
    <div className="space-y-2">
      <MDXEditorField
        name="descriptionMarkdown"
        label={labels?.description || 'Description (Markdown)'}
        placeholder={labels?.placeholder || 'Describe this release...'}
        labels={{
          write: 'Write in Markdown...',
          preview: 'Preview',
          loading: 'Loading editor...',
          empty: 'Start typing...',
          error: 'Preview error',
          reference: 'Markdown Quick Reference'
        }}
        onExternalChange={handleChange}
      />
      <input
        ref={hiddenInputRef}
        type="hidden"
        id="descriptionMarkdown-input"
        name="descriptionMarkdown"
        value={initialData || ''}
      />
    </div>
  )
}
