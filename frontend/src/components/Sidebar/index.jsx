import {
  FileText,
  Folder,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
} from 'lucide-react'

const Sidebar = ({
  folders,
  isLoading,
  notes,
  onCreateFolder,
  onCreateNote,
  onCreateSpreadsheet,
  onDeleteFolder,
  onMoveItem,
  onRenameFolder,
  onSearchChange,
  onSelectFolder,
  onSelectItem,
  selectedFolderId,
  selectedItem,
  spreadsheets,
}) => {
  const rootFolders = folders.filter((folder) => !folder.id_pasta_originaria)
  const looseNotes = notes.filter((note) => !note.id_pasta)
  const looseSheets = spreadsheets.filter((sheet) => !sheet.id_pasta)

  function handleDrop(event, folderId) {
    event.preventDefault()

    const payload = event.dataTransfer.getData('application/json')

    if (!payload) {
      return
    }

    onMoveItem(JSON.parse(payload), folderId)
  }

  function renderItem(item, type, level = 0) {
    const isSelected = selectedItem?.type === type && selectedItem?.id === item.id
    const label = type === 'anotacao' ? item.titulo : item.descricao
    const Icon = type === 'anotacao' ? FileText : Table2

    return (
      <button
        className={`flex min-h-10 items-center gap-2 rounded-md py-2 pr-2 text-left text-sm transition ${
          isSelected
            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
            : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
        }`}
        draggable
        key={`${type}-${item.id}`}
        onClick={() => onSelectItem(type, item)}
        onDragStart={(event) =>
          event.dataTransfer.setData(
            'application/json',
            JSON.stringify({ id: item.id, type }),
          )
        }
        style={{ paddingLeft: `${12 + level * 14}px` }}
        type="button"
      >
        <Icon size={16} />
        <span className="truncate">{label || 'Sem titulo'}</span>
      </button>
    )
  }

  function renderFolder(folder, level = 0) {
    const childFolders = folders.filter(
      (currentFolder) => currentFolder.id_pasta_originaria === folder.id,
    )
    const folderNotes = notes.filter((note) => note.id_pasta === folder.id)
    const folderSheets = spreadsheets.filter((sheet) => sheet.id_pasta === folder.id)
    const isSelected = selectedFolderId === folder.id

    return (
      <div key={folder.id}>
        <div
          className={`group mt-1 flex items-center gap-1 rounded-md ${
            isSelected
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }`}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDrop(event, folder.id)}
        >
          <button
            className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-2 text-left text-sm"
            onClick={() => onSelectFolder(folder.id)}
            style={{ paddingLeft: `${10 + level * 14}px` }}
            type="button"
          >
            <Folder size={16} />
            <span className="truncate">{folder.descricao}</span>
          </button>
          <button
            className="rounded p-1 text-zinc-400 opacity-0 transition hover:text-blue-600 group-hover:opacity-100"
            onClick={() => onRenameFolder(folder)}
            title="Renomear pasta"
            type="button"
          >
            <Pencil size={14} />
          </button>
          <button
            className="mr-2 rounded p-1 text-zinc-400 opacity-0 transition hover:text-red-600 group-hover:opacity-100"
            onClick={() => onDeleteFolder(folder)}
            title="Excluir pasta"
            type="button"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {folderNotes.map((note) => renderItem(note, 'anotacao', level + 1))}
        {folderSheets.map((sheet) => renderItem(sheet, 'planilha', level + 1))}
        {childFolders.map((childFolder) => renderFolder(childFolder, level + 1))}
      </div>
    )
  }

  return (
    <aside className="flex w-80 shrink-0 flex-col rounded-lg bg-white shadow-sm outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10">
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Arquivos
        </h2>
        <div className="flex items-center gap-1">
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            onClick={onCreateFolder}
            title="Criar pasta"
            type="button"
          >
            <FolderPlus size={18} />
          </button>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            onClick={onCreateSpreadsheet}
            title="Criar planilha"
            type="button"
          >
            <Table2 size={18} />
          </button>
          <button
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            onClick={onCreateNote}
            title="Criar nota"
            type="button"
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <label className="flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-zinc-500 dark:border-zinc-700">
          <Search size={16} />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar"
          />
        </label>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <button
          className={`mb-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition ${
            selectedFolderId === null
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
              : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
          }`}
          onClick={() => onSelectFolder(null)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => handleDrop(event, null)}
          type="button"
        >
          <Folder size={16} />
          Sem pasta
        </button>

        {looseNotes.map((note) => renderItem(note, 'anotacao', 1))}
        {looseSheets.map((sheet) => renderItem(sheet, 'planilha', 1))}
        {rootFolders.map((folder) => renderFolder(folder))}

        {isLoading && (
          <p className="px-2 py-2 text-sm text-zinc-500">Carregando...</p>
        )}

        {!isLoading &&
          notes.length === 0 &&
          spreadsheets.length === 0 &&
          folders.length === 0 && (
            <p className="px-2 py-2 text-sm text-zinc-500">
              Crie sua primeira nota ou planilha.
            </p>
          )}
      </nav>
    </aside>
  )
}

export default Sidebar
