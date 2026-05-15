import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'

const Editor = () => {
    const editor = useEditor({
        extensions: [StarterKit],
        content: `
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit...</p>
            <p class="mt-4">Suspendisse vitae enim elit. Curabitur lobortis, augue eget ornare posuere...</p>
        `,
        editorProps: {
            attributes: {
                class: 'outline-none prose dark:prose-invert text-gray-600 dark:text-gray-400 leading-relaxed',
            },
        },
    })

    return (
        <EditorContent className="max-w-3xl text-gray-600 dark:text-gray-300" 
        editor={editor}
        />
    );
};

export default Editor;


