import { FileText, Folder, Plus } from 'lucide-react'

const Sidebar = ({
  folders,
  isLoading,
  notes,
  onCreateNote,
  onSelectNote,
  selectedNoteId,
}) => {
  return (
    <aside className="flex w-72 shrink-0 flex-col rounded-lg bg-white shadow-sm outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Arquivos
        </h2>
        <button
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          onClick={onCreateNote}
          title="Criar nota"
          type="button"
        >
          <Plus size={18} />
        </button>
      </div>

      <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-200">
          <Folder size={16} />
          Pastas
        </div>
        {folders.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhuma pasta criada.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {folders.map((folder) => (
              <span
                className="truncate rounded-md px-2 py-1 text-sm text-zinc-500"
                key={folder.ID_PASTA}
              >
                {folder.DESCRICAO}
              </span>
            ))}
          </div>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {isLoading ? (
          <p className="px-2 py-2 text-sm text-zinc-500">Carregando notas...</p>
        ) : notes.length === 0 ? (
          <p className="px-2 py-2 text-sm text-zinc-500">Crie sua primeira nota.</p>
        ) : (
          <div className="flex flex-col gap-1">
            {notes.map((note) => {
              const isSelected = note.ID_NOTA === selectedNoteId

              return (
                <button
                  className={`flex min-h-11 items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition ${
                    isSelected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                  key={note.ID_NOTA}
                  onClick={() => onSelectNote(note.ID_NOTA)}
                  type="button"
                >
                  <FileText size={16} />
                  <span className="truncate">{note.TITULO || 'Sem titulo'}</span>
                </button>
              )
            })}
          </div>
        )}
      </nav>
    </aside>
  )
}

export default Sidebar
