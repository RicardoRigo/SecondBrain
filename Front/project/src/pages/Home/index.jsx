

import { Editor, Toolbar, Sidebar } from '../../components'

function Home() {
  return (
    <div class="flex h-screen bg-gray-100 dark:bg-slate-900 p-6 gap-4">
      

    <Toolbar />
    <Sidebar />

      {/* Nota */}
      <main class="flex-1 flex flex-col min-w-0">
        <div class="flex-1 rounded-xl bg-white p-8 shadow-lg outline outline-black/5 dark:bg-slate-800 dark:outline-white/10 overflow-y-auto">
          <Editor />{/* futuramente será a nota */}
        </div>
      </main>

    </div>
  )
}

export default Home