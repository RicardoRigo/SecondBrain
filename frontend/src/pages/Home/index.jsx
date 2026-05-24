import { useCallback, useEffect, useRef, useState } from 'react'
import { LogOut, Moon, Save, Sun, Trash2 } from 'lucide-react'
import { Editor, Sidebar } from '../../components'
import {
  atualizarAnotacao,
  atualizarPasta,
  criarAnotacao,
  criarPasta,
  excluirAnotacao,
  excluirPasta,
  listarAnotacoes,
  listarPastas,
} from '../../services/api'

function Home({ locked = false, onLogout, usuario }) {
  const [anotacoes, setAnotacoes] = useState([])
  const [pastas, setPastas] = useState([])
  const [selectedNote, setSelectedNote] = useState(null)
  const [selectedFolderId, setSelectedFolderId] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(!locked)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [dirtyNoteId, setDirtyNoteId] = useState(null)
  const latestSelectedNoteRef = useRef(null)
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
    latestSelectedNoteRef.current = selectedNote
  }, [selectedNote])

  const handleRequestError = useCallback((requestError) => {
    if (requestError.status === 401) {
      onLogout?.()
      return
    }

    setError(requestError.message)
  }, [onLogout])

  const saveNote = useCallback(async (nota, { silent = false } = {}) => {
    if (!nota || locked) {
      return null
    }

    try {
      if (!silent) {
        setSaving(true)
      }

      setError('')
      const notaSalva = await atualizarAnotacao(nota.id, {
        titulo: nota.titulo,
        conteudo: nota.conteudo,
        id_pasta: nota.id_pasta,
      })
      const notaAtualNaTela = latestSelectedNoteRef.current
      const telaTemAlteracaoMaisNova =
        notaAtualNaTela?.id === nota.id &&
        (notaAtualNaTela.titulo !== nota.titulo ||
          notaAtualNaTela.conteudo !== nota.conteudo ||
          notaAtualNaTela.id_pasta !== nota.id_pasta)

      setAnotacoes((notasAtuais) =>
        notasAtuais.map((notaAtual) => {
          if (notaAtual.id !== notaSalva.id) {
            return notaAtual
          }

          return telaTemAlteracaoMaisNova ? notaAtualNaTela : notaSalva
        }),
      )

      if (!telaTemAlteracaoMaisNova) {
        setSelectedNote((notaAtual) =>
          notaAtual?.id === notaSalva.id ? notaSalva : notaAtual,
        )

        if (notaAtualNaTela?.id === notaSalva.id) {
          latestSelectedNoteRef.current = notaSalva
        }
      }

      setDirtyNoteId((idAtual) =>
        idAtual === nota.id && !telaTemAlteracaoMaisNova ? null : idAtual,
      )

      return notaSalva
    } catch (requestError) {
      handleRequestError(requestError)
      return null
    } finally {
      if (!silent) {
        setSaving(false)
      }
    }
  }, [handleRequestError, locked])

  function updateSelectedNoteLocal(changes) {
    const notaAtual = latestSelectedNoteRef.current

    if (!notaAtual) {
      return
    }

    const notaAtualizada = {
      ...notaAtual,
      ...changes,
    }

    latestSelectedNoteRef.current = notaAtualizada
    setSelectedNote(notaAtualizada)
    setAnotacoes((notasAtuais) =>
      notasAtuais.map((nota) =>
        nota.id === notaAtualizada.id ? notaAtualizada : nota,
      ),
    )
    setDirtyNoteId(notaAtualizada.id)
  }

  async function handleSelectNote(anotacao) {
    const notaAtual = latestSelectedNoteRef.current

    if (dirtyNoteId && notaAtual?.id === dirtyNoteId) {
      await saveNote(notaAtual, { silent: true })
    }

    latestSelectedNoteRef.current = anotacao
    setSelectedNote(anotacao)
    setSelectedFolderId(anotacao.id_pasta || null)
  }

  const carregarDados = useCallback(async () => {
    if (locked) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const [pastasResponse, anotacoesResponse] = await Promise.all([
        listarPastas(),
        listarAnotacoes({ busca: search }),
      ])

      setPastas(pastasResponse)
      setAnotacoes(anotacoesResponse)

      setSelectedNote((notaAtual) => {
        const notaAtualizada = anotacoesResponse.find(
          (anotacao) => anotacao.id === notaAtual?.id,
        )

        return notaAtualizada || anotacoesResponse[0] || null
      })
    } catch (requestError) {
      handleRequestError(requestError)
    } finally {
      setLoading(false)
    }
  }, [handleRequestError, locked, search])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('second-brain-theme', theme)
  }, [theme])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      carregarDados()
    }, 250)

    return () => window.clearTimeout(timeoutId)
  }, [carregarDados])

  useEffect(() => {
    if (!dirtyNoteId || locked) {
      return undefined
    }

    const notaParaSalvar = anotacoes.find((nota) => nota.id === dirtyNoteId)

    if (!notaParaSalvar) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      saveNote(notaParaSalvar)
    }, 800)

    return () => window.clearTimeout(timeoutId)
  }, [anotacoes, dirtyNoteId, locked, saveNote])

  async function handleCreateNote() {
    try {
      setError('')

      if (dirtyNoteId && selectedNote?.id === dirtyNoteId) {
        await saveNote(selectedNote, { silent: true })
      }

      const novaNota = await criarAnotacao({
        titulo: 'Nova anotacao',
        conteudo: '<p></p>',
        id_pasta: selectedFolderId,
      })

      setAnotacoes((notasAtuais) => [novaNota, ...notasAtuais])
      setSelectedNote(novaNota)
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
      const novaPasta = await criarPasta({
        descricao: descricao.trim(),
        id_pasta_originaria: selectedFolderId,
      })

      setPastas((pastasAtuais) => [...pastasAtuais, novaPasta])
      setSelectedFolderId(novaPasta.id)
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleRenameFolder(pasta) {
    const descricao = window.prompt('Novo nome da pasta', pasta.descricao)

    if (!descricao?.trim() || descricao.trim() === pasta.descricao) {
      return
    }

    try {
      setError('')
      const pastaAtualizada = await atualizarPasta(pasta.id, {
        descricao: descricao.trim(),
      })

      setPastas((pastasAtuais) =>
        pastasAtuais.map((pastaAtual) =>
          pastaAtual.id === pastaAtualizada.id ? pastaAtualizada : pastaAtual,
        ),
      )
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleDeleteFolder(pasta) {
    const confirmar = window.confirm(
      `Excluir a pasta "${pasta.descricao}"? As anotacoes dela serao movidas para Sem pasta.`,
    )

    if (!confirmar) {
      return
    }

    try {
      setError('')
      await excluirPasta(pasta.id, { moverItens: true })
      setPastas((pastasAtuais) =>
        pastasAtuais
          .filter((pastaAtual) => pastaAtual.id !== pasta.id)
          .map((pastaAtual) =>
            pastaAtual.id_pasta_originaria === pasta.id
              ? { ...pastaAtual, id_pasta_originaria: null }
              : pastaAtual,
          ),
      )
      setAnotacoes((notasAtuais) =>
        notasAtuais.map((nota) =>
          nota.id_pasta === pasta.id ? { ...nota, id_pasta: null } : nota,
        ),
      )

      if (selectedFolderId === pasta.id) {
        setSelectedFolderId(null)
      }
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleMoveNote(anotacao, idPasta) {
    try {
      setError('')
      const notaAtualizada = await atualizarAnotacao(anotacao.id, {
        titulo: anotacao.titulo,
        conteudo: anotacao.conteudo,
        id_pasta: idPasta,
      })

      setAnotacoes((notasAtuais) =>
        notasAtuais.map((nota) =>
          nota.id === notaAtualizada.id ? notaAtualizada : nota,
        ),
      )
      setSelectedNote((notaAtual) =>
        notaAtual?.id === notaAtualizada.id ? notaAtualizada : notaAtual,
      )
      setDirtyNoteId((idAtual) =>
        idAtual === notaAtualizada.id ? null : idAtual,
      )
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  async function handleSave() {
    await saveNote(selectedNote)
  }

  async function handleDelete() {
    if (!selectedNote) {
      return
    }

    const confirmar = window.confirm(
      `Excluir a anotacao "${selectedNote.titulo}"?`,
    )

    if (!confirmar) {
      return
    }

    try {
      setError('')
      await excluirAnotacao(selectedNote.id)
      setAnotacoes((notasAtuais) => {
        const notasFiltradas = notasAtuais.filter(
          (nota) => nota.id !== selectedNote.id,
        )
        setSelectedNote(notasFiltradas[0] || null)
        return notasFiltradas
      })
    } catch (requestError) {
      handleRequestError(requestError)
    }
  }

  return (
    <div className="flex h-screen gap-4 bg-gray-100 p-6 dark:bg-slate-900">
      <Sidebar
        anotacoes={anotacoes}
        loading={loading}
        onCreateFolder={handleCreateFolder}
        onCreateNote={handleCreateNote}
        onDeleteFolder={handleDeleteFolder}
        onMoveNote={handleMoveNote}
        onRenameFolder={handleRenameFolder}
        onSearchChange={setSearch}
        onSelectFolder={setSelectedFolderId}
        onSelectNote={handleSelectNote}
        pastas={pastas}
        search={search}
        selectedFolderId={selectedFolderId}
        selectedNoteId={selectedNote?.id}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="mb-4 flex flex-wrap items-center gap-3">
          <input
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-4 py-3 text-xl font-semibold text-gray-900 outline-none focus:border-blue-400 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            disabled={!selectedNote || locked}
            maxLength={100}
            onChange={(event) =>
              updateSelectedNoteLocal({ titulo: event.target.value })
            }
            placeholder="Selecione ou crie uma anotacao"
            value={selectedNote?.titulo || ''}
          />

          <button
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!selectedNote || saving || locked}
            onClick={handleSave}
            type="button"
          >
            <Save className="mr-2" size={18} />
            {saving ? 'Salvando' : 'Salvar'}
          </button>

          <button
            className="inline-flex items-center justify-center rounded-lg border border-red-200 px-3 py-3 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/40 dark:hover:bg-red-500/10"
            disabled={!selectedNote || locked}
            onClick={handleDelete}
            title="Excluir anotacao"
            type="button"
          >
            <Trash2 size={18} />
          </button>

          <button
            className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white px-3 py-3 text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700"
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
              className="inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white px-3 py-3 text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-gray-200 dark:hover:bg-slate-700"
              onClick={onLogout}
              title={`Sair de ${usuario.usuario}`}
              type="button"
            >
              <LogOut size={18} />
            </button>
          )}
        </header>

        {error && !locked && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto rounded-xl bg-white p-8 shadow-lg outline outline-black/5 dark:bg-slate-800 dark:outline-white/10">
          {selectedNote ? (
            <Editor
              content={selectedNote.conteudo || ''}
              onChange={(conteudo) => updateSelectedNoteLocal({ conteudo })}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-500 dark:text-gray-400">
              Crie uma anotacao para comecar.
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default Home
