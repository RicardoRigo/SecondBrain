import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, LogOut, Moon, Save, Sun, Trash2 } from 'lucide-react'
import { Editor, Sidebar, Spreadsheet } from '../../components'
import {
  atualizarAnotacao,
  atualizarColunaPlanilha,
  atualizarLinhaPlanilha,
  atualizarPasta,
  atualizarPlanilha,
  buscarPlanilha,
  criarAnotacao,
  criarColunaPlanilha,
  criarLinhaPlanilha,
  criarPasta,
  criarPlanilha,
  excluirAnotacao,
  excluirColunaPlanilha,
  excluirLinhaPlanilha,
  excluirPasta,
  excluirPlanilha,
  exportarPlanilha,
  importarPlanilha,
  listarAnotacoes,
  listarPastas,
  listarPlanilhas,
} from '../../services/api'

function getCsvDownloadName(descricao) {
  const name = (descricao || 'planilha')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')

  return `${name || 'planilha'}.csv`
}

function Home({ locked = false, onLogout, usuario }) {
  const [notes, setNotes] = useState([])
  const [spreadsheets, setSpreadsheets] = useState([])
  const [folders, setFolders] = useState([])
  const [selectedItem, setSelectedItem] = useState(null)
  const [selectedNote, setSelectedNote] = useState(null)
  const [selectedSpreadsheet, setSelectedSpreadsheet] = useState(null)
  const [selectedFolderId, setSelectedFolderId] = useState(null)
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(!locked)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [dirtyNoteId, setDirtyNoteId] = useState(null)
  const [dirtySpreadsheetId, setDirtySpreadsheetId] = useState(null)
  const latestNoteRef = useRef(null)
  const latestSpreadsheetRef = useRef(null)
  const importInputRef = useRef(null)
  const [theme, setTheme] = useState(() => {
    const storedTheme = localStorage.getItem('second-brain-theme')

    if (storedTheme) {
      return storedTheme
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  })

  useEffect(() => {
    latestNoteRef.current = selectedNote
  }, [selectedNote])

  useEffect(() => {
    latestSpreadsheetRef.current = selectedSpreadsheet
  }, [selectedSpreadsheet])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('second-brain-theme', theme)
  }, [theme])

  const handleRequestError = useCallback((requestError) => {
    if (requestError.status === 401) {
      onLogout?.()
      return
    }

    setError(requestError.message)
  }, [onLogout])

  const saveNote = useCallback(async (note, { silent = false } = {}) => {
    if (!note || locked) {
      return null
    }

    try {
      if (!silent) {
        setIsSaving(true)
      }

      const savedNote = await atualizarAnotacao(note.id, {
        titulo: note.titulo || 'Sem titulo',
        conteudo: note.conteudo || '<p></p>',
        id_pasta: note.id_pasta,
      })
      const currentNote = latestNoteRef.current
      const hasNewerDraft =
        currentNote?.id === note.id &&
        (currentNote.titulo !== note.titulo ||
          currentNote.conteudo !== note.conteudo ||
          currentNote.id_pasta !== note.id_pasta)

      setNotes((currentNotes) =>
        currentNotes.map((current) => {
          if (current.id !== savedNote.id) {
            return current
          }

          return hasNewerDraft ? currentNote : savedNote
        }),
      )

      if (!hasNewerDraft) {
        setSelectedNote((current) =>
          current?.id === savedNote.id ? savedNote : current,
        )
        setDirtyNoteId((currentId) =>
          currentId === savedNote.id ? null : currentId,
        )
      }

      return savedNote
    } catch (requestError) {
      handleRequestError(requestError)
      return null
    } finally {
      if (!silent) {
        setIsSaving(false)
      }
    }
  }, [handleRequestError, locked])

  const saveSpreadsheetInfo = useCallback(async (spreadsheet) => {
    if (!spreadsheet || locked) {
      return null
    }

    try {
      setIsSaving(true)
      const savedSpreadsheet = await atualizarPlanilha(spreadsheet.id, {
        descricao: spreadsheet.descricao || 'Sem titulo',
        id_pasta: spreadsheet.id_pasta,
      })
      const currentSpreadsheet = latestSpreadsheetRef.current
      const hasNewerDraft =
        currentSpreadsheet?.id === spreadsheet.id &&
        (currentSpreadsheet.descricao !== spreadsheet.descricao ||
          currentSpreadsheet.id_pasta !== spreadsheet.id_pasta)

      setSpreadsheets((currentSpreadsheets) =>
        currentSpreadsheets.map((current) => {
          if (current.id !== savedSpreadsheet.id) {
            return current
          }

          return hasNewerDraft ? currentSpreadsheet : savedSpreadsheet
        }),
      )

      if (!hasNewerDraft) {
        setSelectedSpreadsheet((current) =>
          current?.id === savedSpreadsheet.id ? savedSpreadsheet : current,
        )
        setDirtySpreadsheetId((currentId) =>
          currentId === savedSpreadsheet.id ? null : currentId,
        )
      }

      return savedSpreadsheet
    } catch (requestError) {
      handleRequestError(requestError)
      return null
    } finally {
      setIsSaving(false)
    }
  }, [handleRequestError, locked])

  const loadData = useCallback(async () => {
    if (locked) {
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError('')

      const [foldersData, notesData, spreadsheetsData] = await Promise.all([
        listarPastas(),
        listarAnotacoes({ busca: search }),
        listarPlanilhas(),
      ])

      setFolders(foldersData)
      setNotes(notesData)
      setSpreadsheets(spreadsheetsData)
    } catch (requestError) {
      handleRequestError(requestError)
    } finally {
      setIsLoading(false)
    }
  }, [handleRequestError, locked, search])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      loadData()
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [loadData])

  useEffect(() => {
    if (!dirtyNoteId || locked) {
      return undefined
    }

    const note = notes.find((currentNote) => currentNote.id === dirtyNoteId)

    if (!note) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      saveNote(note)
    }, 800)

    return () => window.clearTimeout(timeoutId)
  }, [dirtyNoteId, locked, notes, saveNote])

  useEffect(() => {
    if (!dirtySpreadsheetId || locked) {
      return undefined
    }

    const spreadsheet =
      latestSpreadsheetRef.current?.id === dirtySpreadsheetId
        ? latestSpreadsheetRef.current
        : spreadsheets.find((current) => current.id === dirtySpreadsheetId)

    if (!spreadsheet) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      saveSpreadsheetInfo(spreadsheet)
    }, 800)

    return () => window.clearTimeout(timeoutId)
  }, [dirtySpreadsheetId, locked, saveSpreadsheetInfo, spreadsheets])

  function updateSelectedNoteLocal(changes) {
    const currentNote = latestNoteRef.current

    if (!currentNote) {
      return
    }

    const updatedNote = {
      ...currentNote,
      ...changes,
    }

    latestNoteRef.current = updatedNote
    setSelectedNote(updatedNote)
    setNotes((currentNotes) =>
      currentNotes.map((note) => (note.id === updatedNote.id ? updatedNote : note)),
    )
    setDirtyNoteId(updatedNote.id)
  }

  function updateSelectedSpreadsheetLocal(changes) {
    const currentSpreadsheet = latestSpreadsheetRef.current

    if (!currentSpreadsheet) {
      return
    }

    const updatedSpreadsheet = {
      ...currentSpreadsheet,
      ...changes,
    }

    latestSpreadsheetRef.current = updatedSpreadsheet
    setSelectedSpreadsheet(updatedSpreadsheet)
    setSpreadsheets((currentSpreadsheets) =>
      currentSpreadsheets.map((spreadsheet) =>
        spreadsheet.id === updatedSpreadsheet.id
          ? { ...spreadsheet, ...changes }
          : spreadsheet,
      ),
    )
    setDirtySpreadsheetId(updatedSpreadsheet.id)
  }

  async function flushDrafts() {
    if (dirtyNoteId && latestNoteRef.current?.id === dirtyNoteId) {
      await saveNote(latestNoteRef.current, { silent: true })
    }

    if (
      dirtySpreadsheetId &&
      latestSpreadsheetRef.current?.id === dirtySpreadsheetId
    ) {
      await saveSpreadsheetInfo(latestSpreadsheetRef.current)
    }
  }

  async function handleSelectItem(type, item) {
    await flushDrafts()
    setError('')
    setSelectedItem({ type, id: item.id })
    setSelectedFolderId(item.id_pasta || null)

    if (type === 'anotacao') {
      setSelectedNote(item)
      setSelectedSpreadsheet(null)
      return
    }

    try {
      setIsLoading(true)
      const spreadsheet = await buscarPlanilha(item.id)

      setSelectedSpreadsheet(spreadsheet)
      setSelectedNote(null)
    } catch (requestError) {
      handleRequestError(requestError)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreateNote() {
    try {
      await flushDrafts()
      setError('')
      const note = await criarAnotacao({
        titulo: 'Nova anotacao',
        conteudo: '<p></p>',
        id_pasta: selectedFolderId,
      })

      setNotes((currentNotes) => [note, ...currentNotes])
      handleSelectItem('anotacao', note)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleCreateSpreadsheet() {
    try {
      await flushDrafts()
      setError('')
      const spreadsheet = await criarPlanilha({
        descricao: 'Nova planilha',
        id_pasta: selectedFolderId,
      })

      setSpreadsheets((currentSpreadsheets) => [
        spreadsheet,
        ...currentSpreadsheets,
      ])
      setSelectedItem({ type: 'planilha', id: spreadsheet.id })
      setSelectedSpreadsheet(spreadsheet)
      setSelectedNote(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  function handleOpenImportSpreadsheet() {
    if (locked) {
      return
    }

    importInputRef.current?.click()
  }

  async function handleImportSpreadsheet(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    try {
      await flushDrafts()
      setIsSaving(true)
      setError('')

      const spreadsheet = await importarPlanilha(file, {
        id_pasta: selectedFolderId,
      })

      setSpreadsheets((currentSpreadsheets) => [
        spreadsheet,
        ...currentSpreadsheets,
      ])
      setSelectedItem({ type: 'planilha', id: spreadsheet.id })
      setSelectedFolderId(spreadsheet.id_pasta || null)
      setSelectedSpreadsheet(spreadsheet)
      setSelectedNote(null)
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleExportSpreadsheet() {
    if (!selectedSpreadsheet) {
      return
    }

    try {
      await flushDrafts()
      setError('')

      const blob = await exportarPlanilha(selectedSpreadsheet.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = getCsvDownloadName(selectedSpreadsheet.descricao)
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleCreateFolder() {
    const descricao = window.prompt('Nome da pasta')

    if (!descricao?.trim()) {
      return
    }

    try {
      setError('')
      const folder = await criarPasta({
        descricao: descricao.trim(),
        id_pasta_originaria: selectedFolderId,
      })

      setFolders((currentFolders) => [...currentFolders, folder])
      setSelectedFolderId(folder.id)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleRenameFolder(folder) {
    const descricao = window.prompt('Novo nome da pasta', folder.descricao)

    if (!descricao?.trim() || descricao.trim() === folder.descricao) {
      return
    }

    try {
      const updatedFolder = await atualizarPasta(folder.id, {
        descricao: descricao.trim(),
      })

      setFolders((currentFolders) =>
        currentFolders.map((currentFolder) =>
          currentFolder.id === updatedFolder.id ? updatedFolder : currentFolder,
        ),
      )
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleDeleteFolder(folder) {
    const confirmar = window.confirm(
      `Excluir a pasta "${folder.descricao}"? Os itens dela serao movidos para Sem pasta.`,
    )

    if (!confirmar) {
      return
    }

    try {
      await excluirPasta(folder.id, { moverItens: true })
      setFolders((currentFolders) =>
        currentFolders
          .filter((currentFolder) => currentFolder.id !== folder.id)
          .map((currentFolder) =>
            currentFolder.id_pasta_originaria === folder.id
              ? { ...currentFolder, id_pasta_originaria: null }
              : currentFolder,
          ),
      )
      setNotes((currentNotes) =>
        currentNotes.map((note) =>
          note.id_pasta === folder.id ? { ...note, id_pasta: null } : note,
        ),
      )
      setSpreadsheets((currentSpreadsheets) =>
        currentSpreadsheets.map((spreadsheet) =>
          spreadsheet.id_pasta === folder.id
            ? { ...spreadsheet, id_pasta: null }
            : spreadsheet,
        ),
      )

      if (selectedFolderId === folder.id) {
        setSelectedFolderId(null)
      }
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleMoveItem(item, folderId) {
    try {
      if (item.type === 'anotacao') {
        const note = notes.find((currentNote) => currentNote.id === item.id)
        const updatedNote = await atualizarAnotacao(item.id, {
          titulo: note?.titulo || 'Sem titulo',
          conteudo: note?.conteudo || '<p></p>',
          id_pasta: folderId,
        })

        setNotes((currentNotes) =>
          currentNotes.map((currentNote) =>
            currentNote.id === updatedNote.id ? updatedNote : currentNote,
          ),
        )
        setSelectedNote((currentNote) =>
          currentNote?.id === updatedNote.id ? updatedNote : currentNote,
        )
        return
      }

      const spreadsheet = spreadsheets.find((current) => current.id === item.id)
      const updatedSpreadsheet = await atualizarPlanilha(item.id, {
        descricao: spreadsheet?.descricao || 'Sem titulo',
        id_pasta: folderId,
      })

      setSpreadsheets((currentSpreadsheets) =>
        currentSpreadsheets.map((current) =>
          current.id === updatedSpreadsheet.id ? updatedSpreadsheet : current,
        ),
      )
      setSelectedSpreadsheet((current) =>
        current?.id === updatedSpreadsheet.id ? updatedSpreadsheet : current,
      )
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleSave() {
    if (selectedItem?.type === 'anotacao') {
      await saveNote(selectedNote)
    }

    if (selectedItem?.type === 'planilha') {
      await saveSpreadsheetInfo(selectedSpreadsheet)
    }
  }

  async function handleDeleteSelected() {
    if (!selectedItem) {
      return
    }

    const label =
      selectedItem.type === 'anotacao'
        ? selectedNote?.titulo
        : selectedSpreadsheet?.descricao
    const confirmar = window.confirm(`Excluir "${label || 'Sem titulo'}"?`)

    if (!confirmar) {
      return
    }

    try {
      if (selectedItem.type === 'anotacao') {
        await excluirAnotacao(selectedItem.id)
        setNotes((currentNotes) =>
          currentNotes.filter((note) => note.id !== selectedItem.id),
        )
      } else {
        await excluirPlanilha(selectedItem.id)
        setSpreadsheets((currentSpreadsheets) =>
          currentSpreadsheets.filter(
            (spreadsheet) => spreadsheet.id !== selectedItem.id,
          ),
        )
      }

      setSelectedItem(null)
      setSelectedNote(null)
      setSelectedSpreadsheet(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleAddColumn() {
    if (!selectedSpreadsheet) {
      return
    }

    try {
      const column = await criarColunaPlanilha(selectedSpreadsheet.id, {
        titulo: 'Nova coluna',
        tipo: 'texto',
      })

      updateSelectedSpreadsheetLocal({
        colunas: [...selectedSpreadsheet.colunas, column],
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleRenameColumn(column, title) {
    if (!selectedSpreadsheet || !title.trim()) {
      return
    }

    try {
      const updatedColumn = await atualizarColunaPlanilha(
        selectedSpreadsheet.id,
        column.id,
        {
          titulo: title.trim(),
          tipo: column.tipo,
        },
      )

      updateSelectedSpreadsheetLocal({
        colunas: selectedSpreadsheet.colunas.map((currentColumn) =>
          currentColumn.id === updatedColumn.id ? updatedColumn : currentColumn,
        ),
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleChangeColumnType(column, type) {
    if (!selectedSpreadsheet || type === column.tipo) {
      return
    }

    try {
      const updatedColumn = await atualizarColunaPlanilha(
        selectedSpreadsheet.id,
        column.id,
        {
          titulo: column.titulo,
          tipo: type,
        },
      )

      updateSelectedSpreadsheetLocal({
        colunas: selectedSpreadsheet.colunas.map((currentColumn) =>
          currentColumn.id === updatedColumn.id ? updatedColumn : currentColumn,
        ),
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleDeleteColumn(column) {
    if (!selectedSpreadsheet) {
      return
    }

    try {
      await excluirColunaPlanilha(selectedSpreadsheet.id, column.id)
      updateSelectedSpreadsheetLocal({
        colunas: selectedSpreadsheet.colunas.filter(
          (currentColumn) => currentColumn.id !== column.id,
        ),
        linhas: selectedSpreadsheet.linhas.map((row) => {
          const dados = { ...row.dados }
          delete dados[String(column.id)]
          return { ...row, dados }
        }),
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleAddRow() {
    if (!selectedSpreadsheet) {
      return
    }

    try {
      const row = await criarLinhaPlanilha(selectedSpreadsheet.id)
      updateSelectedSpreadsheetLocal({
        linhas: [...selectedSpreadsheet.linhas, row],
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  const handleUpdateRow = useCallback(async (row) => {
    const spreadsheet = latestSpreadsheetRef.current

    if (!spreadsheet) {
      return
    }

    try {
      const updatedRow = await atualizarLinhaPlanilha(
        spreadsheet.id,
        row.id,
        { dados: row.dados },
      )

      setSelectedSpreadsheet((currentSpreadsheet) =>
        currentSpreadsheet?.id === spreadsheet.id
          ? {
              ...currentSpreadsheet,
              linhas: currentSpreadsheet.linhas.map((currentRow) =>
                currentRow.id === updatedRow.id ? updatedRow : currentRow,
              ),
            }
          : currentSpreadsheet,
      )
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }, [handleRequestError])

  async function handleDeleteRow(row) {
    if (!selectedSpreadsheet) {
      return
    }

    try {
      await excluirLinhaPlanilha(selectedSpreadsheet.id, row.id)
      updateSelectedSpreadsheetLocal({
        linhas: selectedSpreadsheet.linhas.filter(
          (currentRow) => currentRow.id !== row.id,
        ),
      })
      setDirtySpreadsheetId(null)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  const titleValue =
    selectedItem?.type === 'anotacao'
      ? selectedNote?.titulo || ''
      : selectedSpreadsheet?.descricao || ''

  return (
    <div className="flex h-screen gap-4 bg-stone-100 p-4 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      <input
        accept=".csv,text/csv"
        className="hidden"
        onChange={handleImportSpreadsheet}
        ref={importInputRef}
        type="file"
      />
      <Sidebar
        folders={folders}
        isLoading={isLoading}
        notes={notes}
        onCreateFolder={handleCreateFolder}
        onCreateNote={handleCreateNote}
        onCreateSpreadsheet={handleCreateSpreadsheet}
        onDeleteFolder={handleDeleteFolder}
        onMoveItem={handleMoveItem}
        onRenameFolder={handleRenameFolder}
        onSearchChange={setSearch}
        onSelectFolder={setSelectedFolderId}
        onSelectItem={handleSelectItem}
        selectedFolderId={selectedFolderId}
        selectedItem={selectedItem}
        spreadsheets={spreadsheets}
      />

      <main className="flex min-w-0 flex-1 flex-col rounded-lg bg-white shadow-sm outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10">
        <header className="flex items-center gap-3 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <input
            aria-label="Titulo do arquivo"
            className="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none"
            disabled={!selectedItem || locked}
            maxLength={100}
            onChange={(event) => {
              if (selectedItem?.type === 'anotacao') {
                updateSelectedNoteLocal({ titulo: event.target.value })
              } else {
                updateSelectedSpreadsheetLocal({
                  descricao: event.target.value,
                })
              }
            }}
            placeholder="Sem titulo"
            value={titleValue}
          />

          <button
            className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-300"
            disabled={!selectedItem || isSaving || locked}
            onClick={handleSave}
            type="button"
          >
            <Save size={16} />
            {isSaving ? 'Salvando' : 'Salvar'}
          </button>

          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-950/40"
            disabled={!selectedItem || locked}
            onClick={handleDeleteSelected}
            title="Excluir arquivo"
            type="button"
          >
            <Trash2 size={18} />
          </button>

          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === 'dark' ? 'light' : 'dark',
              )
            }
            title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            type="button"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {usuario && (
            <button
              className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              onClick={onLogout}
              type="button"
            >
              <LogOut size={16} />
              {usuario.usuario}
            </button>
          )}
        </header>

        {error && !locked && (
          <div className="mx-5 mt-4 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {selectedItem?.type === 'anotacao' && selectedNote && (
            <Editor
              content={selectedNote.conteudo || '<p></p>'}
              onChange={(content) =>
                updateSelectedNoteLocal({ conteudo: content })
              }
            />
          )}

          {selectedItem?.type === 'planilha' && (
            <Spreadsheet
              isSaving={isSaving}
              onAddColumn={handleAddColumn}
              onAddRow={handleAddRow}
              onChangeColumnType={handleChangeColumnType}
              onDeleteColumn={handleDeleteColumn}
              onDeleteRow={handleDeleteRow}
              onExport={handleExportSpreadsheet}
              onImportClick={handleOpenImportSpreadsheet}
              onRenameColumn={handleRenameColumn}
              onUpdateRow={handleUpdateRow}
              planilha={selectedSpreadsheet}
            />
          )}

          {!selectedItem && (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center text-zinc-500">
              <p className="text-lg font-medium text-zinc-700 dark:text-zinc-200">
                Nenhum arquivo selecionado
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  className="inline-flex h-10 items-center rounded-md bg-zinc-900 px-3 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950"
                  onClick={handleCreateNote}
                  type="button"
                >
                  Criar nota
                </button>
                <button
                  className="inline-flex h-10 items-center rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  onClick={handleCreateSpreadsheet}
                  type="button"
                >
                  Criar planilha
                </button>
                <button
                  className="inline-flex h-10 items-center rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  onClick={handleOpenImportSpreadsheet}
                  type="button"
                >
                  Importar CSV
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default Home
