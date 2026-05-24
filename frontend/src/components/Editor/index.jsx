import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

const Editor = ({ content, onChange }) => {
  const editor = useEditor({
    extensions: [StarterKit],
    content,
    editorProps: {
      attributes: {
        class:
          'min-h-[420px] outline-none text-gray-700 dark:text-gray-200 leading-relaxed',
      },
    },
    onUpdate({ editor: activeEditor }) {
      onChange(activeEditor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor || editor.getHTML() === content) {
      return
    }

    editor.commands.setContent(content || '')
  }, [content, editor])

  return (
    <EditorContent
      className="max-w-4xl text-gray-700 dark:text-gray-200"
      editor={editor}
    />
  )
}

export default Editor
