import { Folder, Home, Search, Settings } from 'lucide-react'

const Toolbar = () => {
  return (
    <aside className="flex w-14 shrink-0 flex-col items-center gap-4 rounded-lg bg-white py-4 shadow-sm outline outline-black/10 dark:bg-zinc-900 dark:outline-white/10">
      <button
        className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
        title="Inicio"
        type="button"
      >
        <Home size={20} />
      </button>
      <button
        className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        title="Pastas"
        type="button"
      >
        <Folder size={20} />
      </button>
      <button
        className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        title="Buscar"
        type="button"
      >
        <Search size={20} />
      </button>
      <button
        className="mt-auto inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
        title="Configuracoes"
        type="button"
      >
        <Settings size={20} />
      </button>
    </aside>
  )
}

export default Toolbar
