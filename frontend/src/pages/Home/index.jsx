import { useEffect, useState } from 'react'
import { AlertCircle, Plus, Save, Trash2 } from 'lucide-react'
import { Editor, Sidebar, Toolbar } from '../../components'
import { api } from '../../services/api'

const emptyNote = {
  ID_NOTA: null,
  TITULO: '',
  CONTEUDO: '<p></p>',
  ID_PASTA: null,
}

function Home() {
  const [notes, setNotes] = useState([])
  const [folders, setFolders] = useState([])
  const [selectedNoteId, setSelectedNoteId] = useState(null)
  const [draft, setDraft] = useState(emptyNote)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        const [notesData, foldersData] = await Promise.all([
          api.listNotes(),
          api.listFolders(),
        ])

        setNotes(notesData)
        setFolders(foldersData)

        if (notesData.length > 0) {
          selectNote(notesData[0])
        }
      } catch (loadError) {
        setError(loadError.message)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  function selectNote(note) {
    setSelectedNoteId(note.ID_NOTA)
    setDraft(note)
  }

  function handleSelectNote(noteId) {
    const note = notes.find((currentNote) => currentNote.ID_NOTA === noteId)

    if (note) {
      selectNote(note)
    }
  }

  async function handleCreateNote() {
    try {
      setError('')
      const note = await api.createNote({
        titulo: 'Nova nota',
        conteudo: '<p>Comece a escrever...</p>',
      })

      setNotes((currentNotes) => [note, ...currentNotes])
      setSelectedNoteId(note.ID_NOTA)
    } catch (createError) {
      setError(createError.message)
    }
  }

  async function handleSaveNote() {
    if (!draft.ID_NOTA) {
      return
    }

    try {
      setIsSaving(true)
      setError('')
      const updatedNote = await api.updateNote(draft.ID_NOTA, {
        titulo: draft.TITULO || 'Sem titulo',
        conteudo: draft.CONTEUDO,
        id_pasta: draft.ID_PASTA,
      })

      setNotes((currentNotes) =>
        currentNotes.map((note) =>
          note.ID_NOTA === updatedNote.ID_NOTA ? updatedNote : note,
        ),
      )
      setDraft(updatedNote)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteNote() {
    if (!draft.ID_NOTA) {
      return
    }

    try {
      setError('')
      await api.deleteNote(draft.ID_NOTA)

      const remainingNotes = notes.filter((note) => note.ID_NOTA !== draft.ID_NOTA)
      setNotes(remainingNotes)

      if (remainingNotes.length > 0) {
        selectNote(remainingNotes[0])
      } else {
        setSelectedNoteId(null)
        setDraft(emptyNote)
      }
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  return (
    <div className="flex h-screen gap-4 bg-stone-100 p-4 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <Toolbar />
      <Sidebar
        folders={folders}
        isLoading={isLoading}
        notes={notes}
        onCreateNote={handleCreateNote}
        onSelectNote={handleSelectNote}
        selectedNoteId={selectedNoteId}
      />

      <main className="flex min-w-0 flex-1 flex-col rounded-lg bg-white shadow-sm outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10">
        <header className="flex items-center gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <input
            aria-label="Titulo da nota"
            className="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none"
            maxLength={30}
            onChange={(event) =>
              setDraft((currentDraft) => ({
                ...currentDraft,
                TITULO: event.target.value,
              }))
            }
            placeholder="Sem titulo"
            value={draft.TITULO || ''}
          />

          <button
            className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-300"
            disabled={!draft.ID_NOTA || isSaving}
            onClick={handleSaveNote}
            type="button"
          >
            <Save size={16} />
            {isSaving ? 'Salvando' : 'Salvar'}
          </button>

          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-950/40"
            disabled={!draft.ID_NOTA}
            onClick={handleDeleteNote}
            title="Excluir nota"
            type="button"
          >
            <Trash2 size={18} />
          </button>
        </header>

        {error && (
          <div className="mx-5 mt-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {draft.ID_NOTA ? (
            <Editor
              content={draft.CONTEUDO}
              onChange={(content) =>
                setDraft((currentDraft) => ({
                  ...currentDraft,
                  CONTEUDO: content,
                }))
              }
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-zinc-500">
              <p className="text-lg font-medium text-zinc-700 dark:text-zinc-200">
                Nenhuma nota selecionada
              </p>
              <button
                className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950"
                onClick={handleCreateNote}
                type="button"
              >
                <Plus size={16} />
                Criar nota
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default Home
