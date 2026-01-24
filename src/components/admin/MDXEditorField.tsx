import { useState, useEffect, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import {
  MDXEditor,
  headingsPlugin,
  listsPlugin,
  quotePlugin,
  thematicBreakPlugin,
  linkPlugin,
  imagePlugin,
  codeBlockPlugin,
  codeMirrorPlugin,
  markdownShortcutPlugin,
  UndoRedo,
  BoldItalicUnderlineToggles,
  toolbarPlugin,
  InsertCodeBlock,
  BlockTypeSelect,
  CreateLink,
  ListsToggle
} from '@mdxeditor/editor'
import '@mdxeditor/editor/style.css'
import { cn } from '@/lib/utils'

// Custom styles for dark mode support
const mdxEditorStyles = `
  /* Light mode (default) */
  .mdx-editor {
    --color-base: #000000;
    --color-bg: #ffffff;
    --color-border: #e5e7eb;
    --color-accent: #000000;
  }

  /* Dark mode */
  .dark .mdx-editor,
  [data-theme="dark"] .mdx-editor {
    --color-base: #ffffff;
    --color-bg: #1a1a1a;
    --color-border: #333333;
    --color-accent: #ffffff;
  }

  .mdx-editor .cm-editor {
    color: var(--color-base) !important;
    background-color: var(--color-bg) !important;
  }

  .mdx-editor .cm-content {
    color: var(--color-base) !important;
    background-color: var(--color-bg) !important;
  }

  .mdx-editor .cm-placeholder {
    color: #9ca3af;
  }

  /* Toolbar styles */
  .mdx-editor .toolbar {
    background-color: var(--color-bg) !important;
    border-color: var(--color-border) !important;
  }

  .mdx-editor .toolbar-button {
    color: var(--color-base) !important;
  }

  .mdx-editor .toolbar-button:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }

  .dark .mdx-editor .toolbar-button:hover,
  [data-theme="dark"] .mdx-editor .toolbar-button:hover {
    background-color: rgba(255, 255, 255, 0.1);
  }

  /* Ensure text is visible in both modes */
  .mdx-editor strong {
    font-weight: 700;
  }

  .mdx-editor em {
    font-style: italic;
  }

  /* Headings styling */
  .mdx-editor h1,
  .mdx-editor h2,
  .mdx-editor h3 {
    font-weight: 700;
    margin-top: 0.5em;
    margin-bottom: 0.5em;
  }

  .mdx-editor h1 {
    font-size: 1.5rem;
  }

  .mdx-editor h2 {
    font-size: 1.25rem;
  }

  .mdx-editor h3 {
    font-size: 1.1rem;
  }
`

interface MDXEditorFieldProps {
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
  onExternalChange?: (value: string) => void
}

export function MDXEditorField({
  name,
  label,
  placeholder,
  className,
  labels = {
    write: 'Write in Markdown...',
    preview: 'Preview',
    loading: 'Loading editor...',
    empty: 'Start typing...',
    error: 'Error',
    reference: 'Markdown Quick Reference'
  },
  onExternalChange
}: MDXEditorFieldProps) {
  // Try to use form context, but handle case when it's not available
  let formContext = null
  try {
    formContext = useFormContext()
  } catch {
    // Not inside a FormProvider, will use standalone mode
  }

  const watch = formContext?.watch
  const setValue = formContext?.setValue

  // In standalone mode, we rely only on onExternalChange for updates
  const formValue = watch ? (watch(name) || '') : ''

  // Use local state for the editor content
  const [localContent, setLocalContent] = useState(formValue)
  const [isReady, setIsReady] = useState(false)
  const [isDark, setIsDark] = useState(false)

  // Update local content when form value changes (external updates)
  useEffect(() => {
    if (formValue !== localContent) {
      setLocalContent(formValue)
    }
  }, [formValue])

  // Sync with form on mount and detect dark mode
  useEffect(() => {
    setIsReady(true)
    setLocalContent(formValue)

    const checkDark = () => {
      const isDarkMode = document.documentElement.classList.contains('dark')
      setIsDark(isDarkMode)
    }
    checkDark()

    // Listen for theme changes
    const observer = new MutationObserver(checkDark)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    })

    return () => observer.disconnect()
  }, [])

  // Inject styles
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = mdxEditorStyles
    document.head.appendChild(style)
    return () => style.remove()
  }, [])

  // Handle content changes
  const handleChange = useCallback((value: string) => {
    setLocalContent(value)
    if (setValue) {
      setValue(name, value, { shouldDirty: true })
    }
    if (onExternalChange) {
      onExternalChange(value)
    }
  }, [name, setValue, onExternalChange])

  // Use key to force re-render when form value changes externally
  const editorKey = `${name}-${formValue.slice(0, 20)}`

  return (
    <div className={cn('space-y-2', className)}>
      <label className="block text-sm font-bold uppercase">{label}</label>

      {!isReady ? (
        <div className="w-full h-64 border border-black p-4 bg-white dark:bg-gray-900 flex items-center justify-center">
          <p className="text-gray-400 italic">{labels.loading}</p>
        </div>
      ) : (
        <div className={cn('border border-black rounded overflow-visible', isDark && 'dark')}>
          <MDXEditor
            key={editorKey}
            markdown={localContent}
            onChange={handleChange}
            plugins={[
              headingsPlugin(),
              listsPlugin(),
              quotePlugin(),
              thematicBreakPlugin(),
              linkPlugin(),
              imagePlugin(),
              codeBlockPlugin(),
              codeMirrorPlugin({
                codeBlockLanguages: {
                  css: 'CSS',
                  html: 'HTML',
                  js: 'JavaScript',
                  ts: 'TypeScript',
                  txt: 'Plain Text',
                  py: 'Python',
                  rs: 'Rust',
                  go: 'Go',
                  java: 'Java',
                  sh: 'Shell',
                  sql: 'SQL',
                  json: 'JSON',
                  yaml: 'YAML',
                  md: 'Markdown'
                }
              }),
              markdownShortcutPlugin(),
              toolbarPlugin({
                toolbarContents: () => (
                  <>
                    <UndoRedo />
                    <BlockTypeSelect />
                    <BoldItalicUnderlineToggles />
                    <ListsToggle />
                    <CreateLink />
                    <InsertCodeBlock />
                  </>
                )
              })
            ]}
            placeholder={placeholder || labels.write}
            className="mdx-editor"
          />
        </div>
      )}

      {/* Markdown hints */}
      <details className="text-xs">
        <summary className="cursor-pointer font-bold">{labels.reference}</summary>
        <div className="mt-2 p-2 bg-gray-100 dark:bg-gray-800 font-mono text-xs">
          <p># Heading 1</p>
          <p>## Heading 2</p>
          <p>**bold** and *italic*</p>
          <p>[link text](https://example.com)</p>
          <p>- List item</p>
          <p>1. Numbered item</p>
          <p>```code block```</p>
        </div>
      </details>
    </div>
  )
}
