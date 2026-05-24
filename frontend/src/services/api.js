const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error || 'Nao foi possivel concluir a operacao.')
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export const api = {
  listNotes: () => request('/notes'),
  createNote: (payload) =>
    request('/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNote: (id, payload) =>
    request(`/notes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteNote: (id) =>
    request(`/notes/${id}`, {
      method: 'DELETE',
    }),
  listFolders: () => request('/folders'),
  createFolder: (payload) =>
    request('/folders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
