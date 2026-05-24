import { Folder, Home, RefreshCw, Settings } from 'lucide-react'

const Toolbar = ({ onRefresh }) => {
  return (
    <aside className="flex w-16 shrink-0 flex-col items-center gap-6 rounded-xl bg-white py-4 shadow-lg outline outline-black/5 dark:bg-slate-800 dark:outline-white/10">
      <button
        className="rounded-lg p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-700"
        title="Inicio"
        type="button"
      >
        <Home size={24} />
      </button>
      <button
        className="rounded-lg p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700"
        title="Pastas"
        type="button"
      >
        <Folder size={24} />
      </button>
      <button
        className="rounded-lg p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700"
        onClick={onRefresh}
        title="Atualizar"
        type="button"
      >
        <RefreshCw size={24} />
      </button>
      <button
        className="mt-auto rounded-lg p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700"
        title="Configuracoes"
        type="button"
      >
        <Settings size={24} />
      </button>
    </aside>
  )
}

export default Toolbar
