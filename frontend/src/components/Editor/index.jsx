import { useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

const Editor = ({ content, onChange }) => {
  const editor = useEditor({
    extensions: [StarterKit],
    content,
    editorProps: {
      attributes: {
        class:
          'min-h-[calc(100vh-9rem)] outline-none text-zinc-700 dark:text-zinc-200 leading-relaxed',
      },
    },
    onUpdate({ editor: currentEditor }) {
      onChange(currentEditor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor || editor.getHTML() === content) {
      return
    }

    editor.commands.setContent(content || '<p></p>', false)
  }, [content, editor])

  return (
    <EditorContent
      className="mx-auto max-w-3xl text-base [&_h1]:mb-4 [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mb-3"
      editor={editor}
    />
  )
}

export default Editor
