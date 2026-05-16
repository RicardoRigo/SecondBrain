import { useState } from 'react'
import { Home, Folder, Settings, Search, FileText } from 'lucide-react' // Exemplo de biblioteca de ícones
import Editor from './components/Editor' // Componente de editor de texto (Markdown)

function App() {
  return (
    <div class="flex h-screen bg-gray-100 dark:bg-slate-900 p-6 gap-4">
      
      {/* 1. TOOLBAR (Estilo Obsidian) */}
      <aside class="w-16 flex flex-col items-center bg-white dark:bg-slate-800 py-4 shadow-lg outline outline-black/5 dark:outline-white/10 rounded-xl gap-6">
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
      </aside>

      {/* 2. SIDEBAR (Menu) */}
      <aside class="w-60 bg-white dark:bg-slate-800 shadow-lg outline outline-black/5 dark:outline-white/10 p-6 rounded-xl">
        <h2 class="text-lg font-bold text-black dark:text-white mb-4">Arquivos</h2>
        <nav class="flex flex-col gap-3">
          <div class="flex items-center gap-2 text-gray-600 dark:text-gray-300 cursor-pointer">
            <FileText size={16} /> <span>Notas de Aula</span>
          </div>
          <div class="flex items-center gap-2 text-gray-600 dark:text-gray-300 cursor-pointer">
            <FileText size={16} /> <span>Projeto Final</span>
          </div>
        </nav>
      </aside>

      {/* 3. CONTEÚDO PRINCIPAL (Card) */}
      <main class="flex-1 flex flex-col min-w-0">
        <div class="flex-1 rounded-xl bg-white p-8 shadow-lg outline outline-black/5 dark:bg-slate-800 dark:outline-white/10 overflow-y-auto">
          <Editor />
        </div>
      </main>

    </div>
  )
}

export default App