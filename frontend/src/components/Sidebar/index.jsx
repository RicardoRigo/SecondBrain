import { useMemo } from 'react'
import {
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'

const Sidebar = ({
  anotacoes,
  pastas,
  selectedNoteId,
  selectedFolderId,
  search,
  loading,
  onCreateFolder,
  onCreateNote,
  onDeleteFolder,
  onMoveNote,
  onRenameFolder,
  onSearchChange,
  onSelectFolder,
  onSelectNote,
}) => {
  const { foldersByParent, notesByFolder, notesWithoutFolder } = useMemo(() => {
    const folderMap = new Map()
    const noteMap = new Map()
    const looseNotes = []

    pastas.forEach((pasta) => {
      const parentId = pasta.id_pasta_originaria || null
      const siblings = folderMap.get(parentId) || []

      folderMap.set(parentId, [...siblings, pasta])
    })

    anotacoes.forEach((anotacao) => {
      if (!anotacao.id_pasta) {
        looseNotes.push(anotacao)
        return
      }

      const notes = noteMap.get(anotacao.id_pasta) || []
      noteMap.set(anotacao.id_pasta, [...notes, anotacao])
    })

    return {
      foldersByParent: folderMap,
      notesByFolder: noteMap,
      notesWithoutFolder: looseNotes,
    }
  }, [anotacoes, pastas])

  function handleDrop(event, idPasta) {
    event.preventDefault()

    const idNota = Number(event.dataTransfer.getData('text/plain'))
    const anotacao = anotacoes.find((nota) => nota.id === idNota)

    if (anotacao && anotacao.id_pasta !== idPasta) {
      onMoveNote(anotacao, idPasta)
    }
  }

  function renderNote(anotacao, level = 0) {
    return (
      <button
        className={`flex w-full items-center gap-2 rounded-lg py-2 pr-3 text-left text-sm ${
          selectedNoteId === anotacao.id
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
            : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700'
        }`}
        draggable
        key={anotacao.id}
        onClick={() => onSelectNote(anotacao)}
        onDragStart={(event) =>
          event.dataTransfer.setData('text/plain', String(anotacao.id))
        }
        style={{ paddingLeft: `${20 + level * 16}px` }}
        type="button"
      >
        <FileText size={16} />
        <span className="truncate">{anotacao.titulo}</span>
      </button>
    )
  }

  function renderFolder(pasta, level = 0) {
    const children = foldersByParent.get(pasta.id) || []
    const notes = notesByFolder.get(pasta.id) || []
    const isSelected = selectedFolderId === pasta.id

    return (
      <div key={pasta.id}>
        <div
          className={`group mt-1 flex items-center gap-1 rounded-lg ${
            isSelected
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700'
          }`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDrop(event, pasta.id)}
        >
          <button
            className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2 text-left text-sm"
            onClick={() => onSelectFolder(pasta.id)}
            style={{ paddingLeft: `${12 + level * 16}px` }}
            type="button"
          >
            {isSelected ? <FolderOpen size={16} /> : <Folder size={16} />}
            <span className="truncate">{pasta.descricao}</span>
          </button>
          <button
            className="rounded-md p-1 text-gray-400 opacity-0 hover:text-blue-600 group-hover:opacity-100 dark:hover:text-blue-300"
            onClick={() => onRenameFolder(pasta)}
            title="Renomear pasta"
            type="button"
          >
            <Pencil size={14} />
          </button>
          <button
            className="mr-2 rounded-md p-1 text-gray-400 opacity-0 hover:text-red-600 group-hover:opacity-100 dark:hover:text-red-300"
            onClick={() => onDeleteFolder(pasta)}
            title="Excluir pasta"
            type="button"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {notes.map((anotacao) => renderNote(anotacao, level + 1))}
        {children.map((child) => renderFolder(child, level + 1))}
      </div>
    )
  }

  return (
    <aside className="w-80 shrink-0 overflow-hidden rounded-xl bg-white p-4 shadow-lg outline outline-black/5 dark:bg-slate-800 dark:outline-white/10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-black dark:text-white">Arquivos</h2>
        <div className="flex gap-1">
          <button
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700"
            onClick={onCreateFolder}
            title="Nova pasta"
            type="button"
          >
            <FolderPlus size={18} />
          </button>
          <button
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700"
            onClick={onCreateNote}
            title="Nova anotacao"
            type="button"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-500 dark:border-slate-700 dark:bg-slate-900 dark:text-gray-300">
        <Search size={16} />
        <input
          className="w-full bg-transparent text-sm outline-none"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar"
          value={search}
        />
      </label>

      <nav className="mt-5 flex max-h-[calc(100vh-185px)] flex-col gap-1 overflow-y-auto pr-1">
        <button
          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
            selectedFolderId === null
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300'
              : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-slate-700'
          }`}
          onClick={() => onSelectFolder(null)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDrop(event, null)}
          type="button"
        >
          <Folder size={16} />
          Sem pasta
        </button>

        {notesWithoutFolder.map((anotacao) => renderNote(anotacao, 1))}
        {(foldersByParent.get(null) || []).map((pasta) => renderFolder(pasta))}

        {loading && (
          <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
            Carregando...
          </p>
        )}

        {!loading && anotacoes.length === 0 && pastas.length === 0 && (
          <p className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
            Nenhum arquivo encontrado.
          </p>
        )}
      </nav>
    </aside>
  )
}

export default Sidebar
