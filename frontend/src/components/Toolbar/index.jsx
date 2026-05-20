import { Home, Folder, Settings, Search } from 'lucide-react' // Exemplo de biblioteca de ícones

const Toolbar = () => {
    return (
        < aside class="w-16 flex flex-col items-center bg-white dark:bg-slate-800 py-4 shadow-lg outline outline-black/5 dark:outline-white/10 rounded-xl gap-6" >
        <div class="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
          <Home size={24} />
        </div>
        <div class="p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
          <Folder size={24} />
        </div>
        <div class="p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
          <Search size={24} />
        </div>
        <div class="mt-auto p-2 text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-700 rounded-lg cursor-pointer">
          <Settings size={24} />
        </div>
      </aside >
  )}

export default Toolbar