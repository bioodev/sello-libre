import { useState, useEffect, useCallback } from 'react'
import { useFormContext } from 'react-hook-form'
import { cn } from '@/lib/utils'

// Lazy load MDXEditor to avoid huge bundle in main chunk
// This reduces the initial bundle size from ~2.6MB to a few KB
let MDXEditorModule: any = null
const loadMDXEditor = async () => {
  if (!MDXEditorModule) {
    MDXEditorModule = await import('@mdxeditor/editor')
    // Also lazy load the CSS
    await import('@mdxeditor/editor/style.css')
  }
  return MDXEditorModule
}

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

  .mdx-editor .cm-placeholder,
  .mdx-editor [class*="_placeholder_"] {
    color: #595959 !important; /* >= 4,5:1 sobre blanco */
  }
  .dark .mdx-editor .cm-placeholder,
  .dark .mdx-editor [class*="_placeholder_"] {
    color: #a3a3a3 !important; /* >= 4,5:1 sobre #0a0a0a */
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
    write: 'Write in Markdown…',
    preview: 'Preview',
    loading: 'Loading editor…',
    empty: 'Start typing…',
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
  const [editorLoaded, setEditorLoaded] = useState(false)

  // Update local content when form value changes (external updates)
  useEffect(() => {
    if (formValue !== localContent) {
      setLocalContent(formValue)
    }
  }, [formValue])

  // Load MDXEditor module on mount
  useEffect(() => {
    loadMDXEditor().then(() => {
      setEditorLoaded(true)
      setIsReady(true)
    }).catch(err => {
      console.error('Failed to load MDXEditor:', err)
      setIsReady(true) // Still set ready to show error state
    })
  }, [])

  // Sync with form on mount and detect dark mode
  useEffect(() => {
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

  // Destructure components from loaded module
  const Editor = editorLoaded && MDXEditorModule ? MDXEditorModule.MDXEditor : null
  const plugins = editorLoaded && MDXEditorModule ? {
    headingsPlugin: MDXEditorModule.headingsPlugin,
    listsPlugin: MDXEditorModule.listsPlugin,
    quotePlugin: MDXEditorModule.quotePlugin,
    thematicBreakPlugin: MDXEditorModule.thematicBreakPlugin,
    linkPlugin: MDXEditorModule.linkPlugin,
    imagePlugin: MDXEditorModule.imagePlugin,
    codeBlockPlugin: MDXEditorModule.codeBlockPlugin,
    codeMirrorPlugin: MDXEditorModule.codeMirrorPlugin,
    markdownShortcutPlugin: MDXEditorModule.markdownShortcutPlugin,
    toolbarPlugin: MDXEditorModule.toolbarPlugin,
  } : null
  const components = editorLoaded && MDXEditorModule ? {
    UndoRedo: MDXEditorModule.UndoRedo,
    BlockTypeSelect: MDXEditorModule.BlockTypeSelect,
    BoldItalicUnderlineToggles: MDXEditorModule.BoldItalicUnderlineToggles,
    ListsToggle: MDXEditorModule.ListsToggle,
    CreateLink: MDXEditorModule.CreateLink,
    InsertCodeBlock: MDXEditorModule.InsertCodeBlock,
  } : null

  return (
    <div className={cn('space-y-2', className)}>
      <span className="adm-label">{label}</span>

      {!isReady || !editorLoaded || !Editor ? (
        <div className="w-full h-64 border-2 border-(--border-color) p-4 bg-(--surface) flex items-center justify-center">
          <p className="text-(--text-secondary) italic">{labels.loading}</p>
        </div>
      ) : (
        <div className={cn('border-2 border-(--border-color) overflow-x-auto', isDark && 'dark')}>
          <Editor
            key={editorKey}
            markdown={localContent}
            onChange={handleChange}
            plugins={[
              plugins.headingsPlugin(),
              plugins.listsPlugin(),
              plugins.quotePlugin(),
              plugins.thematicBreakPlugin(),
              plugins.linkPlugin(),
              plugins.imagePlugin(),
              plugins.codeBlockPlugin(),
              plugins.codeMirrorPlugin({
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
              plugins.markdownShortcutPlugin(),
              plugins.toolbarPlugin({
                toolbarContents: () => (
                  <>
                    <components.UndoRedo />
                    <components.BlockTypeSelect />
                    <components.BoldItalicUnderlineToggles />
                    <components.ListsToggle />
                    <components.CreateLink />
                    <components.InsertCodeBlock />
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
        <summary className="cursor-pointer font-bold py-1 focus-visible:outline-3 focus-visible:outline-(--accent)">{labels.reference}</summary>
        <div className="mt-2 p-2 bg-(--bg-secondary) font-mono text-xs">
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
