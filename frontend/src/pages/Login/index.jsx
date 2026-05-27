import { useState } from 'react'
import { LockKeyhole, UserPlus } from 'lucide-react'
import { criarUsuario, login } from '../../services/api'

const Login = ({ onLogin }) => {
  const [mode, setMode] = useState('login')
  const [nome, setNome] = useState('')
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const isCadastro = mode === 'cadastro'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (isCadastro && senha !== confirmacao) {
      setError('As senhas nao conferem.')
      return
    }

    try {
      setLoading(true)

      if (isCadastro) {
        await criarUsuario({ nome, usuario, senha })
      }

      const data = await login({ usuario, senha })
      onLogin(data)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  function toggleMode() {
    setMode((currentMode) =>
      currentMode === 'login' ? 'cadastro' : 'login',
    )
    setError('')
  }

  return (
    <form
      className="w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10"
      onSubmit={handleSubmit}
    >
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-lg bg-zinc-900 p-2 text-white dark:bg-zinc-100 dark:text-zinc-950">
          {isCadastro ? <UserPlus size={22} /> : <LockKeyhole size={22} />}
        </div>
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">
            Second Brain
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {isCadastro ? 'Crie seu acesso' : 'Acesse para continuar'}
          </p>
        </div>
      </div>

      {isCadastro && (
        <label className="mb-3 block">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            Nome
          </span>
          <input
            className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            onChange={(event) => setNome(event.target.value)}
            value={nome}
          />
        </label>
      )}

      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Usuario
        </span>
        <input
          className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          onChange={(event) => setUsuario(event.target.value)}
          value={usuario}
        />
      </label>

      <label className="mb-3 block">
        <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Senha
        </span>
        <input
          className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          onChange={(event) => setSenha(event.target.value)}
          type="password"
          value={senha}
        />
      </label>

      {isCadastro && (
        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium text-zinc-700 dark:text-zinc-200">
            Confirmar senha
          </span>
          <input
            className="h-10 w-full rounded-md border border-zinc-300 px-3 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            onChange={(event) => setConfirmacao(event.target.value)}
            type="password"
            value={confirmacao}
          />
        </label>
      )}

      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      )}

      <button
        className="h-10 w-full rounded-md bg-zinc-900 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-300"
        disabled={loading}
        type="submit"
      >
        {loading
          ? 'Aguarde...'
          : isCadastro
            ? 'Criar usuario'
            : 'Entrar'}
      </button>

      <button
        className="mt-3 h-10 w-full rounded-md text-sm font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
        onClick={toggleMode}
        type="button"
      >
        {isCadastro ? 'Ja tenho usuario' : 'Criar novo usuario'}
      </button>
    </form>
  )
}

export default Login
