import { FileText } from 'lucide-react' // Exemplo de biblioteca de ícones

const Sidebar = () => {
    return (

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
    )
}

export default Sidebar