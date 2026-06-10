import { useEffect, useState } from 'react'
import { Download, Plus, Trash2, Upload } from 'lucide-react'

const COLUMN_TYPES = [
  { label: 'Texto', value: 'texto' },
  { label: 'Numero', value: 'numero' },
  { label: 'Data', value: 'data' },
]

const INPUT_TYPES_BY_COLUMN_TYPE = {
  data: 'date',
  numero: 'text',
  texto: 'text',
}

function getColumnType(tipo) {
  return COLUMN_TYPES.some((columnType) => columnType.value === tipo)
    ? tipo
    : 'texto'
}

function sanitizeNumberValue(value) {
  const rawValue = String(value ?? '')
  const decimalValue = rawValue.includes(',')
    ? rawValue.replace(/\./g, '')
    : rawValue.replace(/\./g, ',')
  const isNegative = decimalValue.trimStart().startsWith('-')
  const sanitizedValue = decimalValue.replace(/[^0-9,]/g, '')
  const [integerPart, ...decimalParts] = sanitizedValue.split(',')
  const decimalPart = decimalParts.join('')

  return `${isNegative ? '-' : ''}${integerPart}${
    decimalParts.length > 0 ? `,${decimalPart}` : ''
  }`
}

const Spreadsheet = ({
  isSaving,
  onAddColumn,
  onAddRow,
  onChangeColumnType,
  onDeleteColumn,
  onDeleteRow,
  onExport,
  onImportClick,
  onRenameColumn,
  onUpdateRow,
  planilha,
}) => {
  const [rows, setRows] = useState(planilha?.linhas || [])
  const [dirtyRowId, setDirtyRowId] = useState(null)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setRows(planilha?.linhas || [])
      setDirtyRowId(null)
    }, 0)

    return () => window.clearTimeout(timeoutId)
  }, [planilha])

  useEffect(() => {
    if (!dirtyRowId) {
      return undefined
    }

    const row = rows.find((currentRow) => currentRow.id === dirtyRowId)

    if (!row) {
      return undefined
    }

    const timeoutId = window.setTimeout(() => {
      onUpdateRow(row)
      setDirtyRowId(null)
    }, 700)

    return () => window.clearTimeout(timeoutId)
  }, [dirtyRowId, onUpdateRow, rows])

  function updateCell(rowId, column, value) {
    const columnType = getColumnType(column.tipo)
    const nextValue =
      columnType === 'numero' ? sanitizeNumberValue(value) : value

    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              dados: {
                ...row.dados,
                [String(column.id)]: nextValue,
              },
            }
          : row,
      ),
    )
    setDirtyRowId(rowId)
  }

  if (!planilha) {
    return (
      <div className="flex h-full items-center justify-center text-zinc-500">
        Selecione ou crie uma planilha.
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          className="inline-flex h-10 items-center gap-2 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white transition hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-300"
          onClick={onAddRow}
          type="button"
        >
          <Plus size={16} />
          Linha
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          onClick={onAddColumn}
          type="button"
        >
          <Plus size={16} />
          Coluna
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          disabled={isSaving}
          onClick={onImportClick}
          type="button"
        >
          <Upload size={16} />
          Importar CSV
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-md border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          disabled={isSaving}
          onClick={onExport}
          type="button"
        >
          <Download size={16} />
          Exportar CSV
        </button>
        {isSaving && (
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            Salvando...
          </span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-zinc-100 dark:bg-zinc-950">
            <tr>
              <th className="w-12 border-b border-r border-zinc-200 px-2 py-2 text-left font-medium text-zinc-500 dark:border-zinc-800">
                #
              </th>
              {planilha.colunas.map((coluna) => (
                <th
                  className="min-w-40 border-b border-r border-zinc-200 px-2 py-2 text-left dark:border-zinc-800"
                  key={coluna.id}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <input
                        className="min-w-0 flex-1 bg-transparent font-medium text-zinc-800 outline-none dark:text-zinc-100"
                        defaultValue={coluna.titulo}
                        onBlur={(event) => {
                          if (event.target.value !== coluna.titulo) {
                            onRenameColumn(coluna, event.target.value)
                          }
                        }}
                      />
                      <select
                        aria-label={`Tipo da coluna ${coluna.titulo}`}
                        className="h-8 w-full rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-600 outline-none transition focus:border-blue-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                        onChange={(event) =>
                          onChangeColumnType(coluna, event.target.value)
                        }
                        title="Tipo de dados da coluna"
                        value={getColumnType(coluna.tipo)}
                      >
                        {COLUMN_TYPES.map((columnType) => (
                          <option
                            key={columnType.value}
                            value={columnType.value}
                          >
                            {columnType.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      className="rounded p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      onClick={() => onDeleteColumn(coluna)}
                      title="Excluir coluna"
                      type="button"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </th>
              ))}
              <th className="w-12 border-b border-zinc-200 dark:border-zinc-800" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                className="odd:bg-white even:bg-zinc-50 dark:odd:bg-zinc-900 dark:even:bg-zinc-900/60"
                key={row.id}
              >
                <td className="border-r border-zinc-200 px-2 py-2 text-zinc-400 dark:border-zinc-800">
                  {rowIndex + 1}
                </td>
                {planilha.colunas.map((coluna) => (
                  <td
                    className="border-r border-zinc-200 p-0 dark:border-zinc-800"
                    key={coluna.id}
                  >
                    <input
                      inputMode={
                        getColumnType(coluna.tipo) === 'numero'
                          ? 'decimal'
                          : undefined
                      }
                      className="h-10 w-full bg-transparent px-2 text-zinc-800 outline-none focus:bg-blue-50 dark:text-zinc-100 dark:focus:bg-blue-950/30"
                      onChange={(event) =>
                        updateCell(row.id, coluna, event.target.value)
                      }
                      pattern={
                        getColumnType(coluna.tipo) === 'numero'
                          ? '-?[0-9]*,?[0-9]*'
                          : undefined
                      }
                      type={
                        INPUT_TYPES_BY_COLUMN_TYPE[getColumnType(coluna.tipo)]
                      }
                      value={
                        getColumnType(coluna.tipo) === 'numero'
                          ? sanitizeNumberValue(row.dados?.[String(coluna.id)])
                          : row.dados?.[String(coluna.id)] || ''
                      }
                    />
                  </td>
                ))}
                <td className="px-2 py-1 text-center">
                  <button
                    className="rounded p-1 text-zinc-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    onClick={() => onDeleteRow(row)}
                    title="Excluir linha"
                    type="button"
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {rows.length === 0 && (
          <div className="flex h-40 items-center justify-center text-zinc-500">
            Nenhuma linha criada.
          </div>
        )}
      </div>
    </div>
  )
}

export default Spreadsheet
