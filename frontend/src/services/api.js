const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'
const TOKEN_KEY = 'second-brain-auth-token'
const USER_KEY = 'second-brain-user'

export function getStoredUser() {
  const user = localStorage.getItem(USER_KEY)

  try {
    return user ? JSON.parse(user) : null
  } catch {
    logout()
    return null
  }
}

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem('second-brain-user-id')
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken()

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) {
    return null
  }

  const data = await response.json()

  if (!response.ok) {
    const error = new Error(data.error || 'Erro ao comunicar com a API.')
    error.status = response.status
    throw error
  }

  return data
}

export function listarAnotacoes({ busca = '', idPasta = null } = {}) {
  const params = new URLSearchParams()

  if (busca) {
    params.set('q', busca)
  }

  if (idPasta) {
    params.set('id_pasta', idPasta)
  }

  const query = params.toString()
  return apiRequest(`/anotacoes${query ? `?${query}` : ''}`)
}

export function criarAnotacao(anotacao) {
  return apiRequest('/anotacoes', {
    method: 'POST',
    body: JSON.stringify(anotacao),
  })
}

export function atualizarAnotacao(id, anotacao) {
  return apiRequest(`/anotacoes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(anotacao),
  })
}

export function excluirAnotacao(id) {
  return apiRequest(`/anotacoes/${id}`, {
    method: 'DELETE',
  })
}

export function listarPastas() {
  return apiRequest('/pastas')
}

export function criarPasta(pasta) {
  return apiRequest('/pastas', {
    method: 'POST',
    body: JSON.stringify(pasta),
  })
}

export function atualizarPasta(id, pasta) {
  return apiRequest(`/pastas/${id}`, {
    method: 'PUT',
    body: JSON.stringify(pasta),
  })
}

export function excluirPasta(id, { moverItens = false } = {}) {
  const query = moverItens ? '?mover_itens=true' : ''

  return apiRequest(`/pastas/${id}${query}`, {
    method: 'DELETE',
  })
}

export function criarUsuario({ nome, usuario, senha }) {
  return apiRequest('/usuarios', {
    method: 'POST',
    body: JSON.stringify({ nome, usuario, senha }),
  })
}

export function login({ usuario, senha }) {
  return apiRequest('/login', {
    method: 'POST',
    body: JSON.stringify({ usuario, senha }),
  }).then((data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario))
    return data
  })
}
