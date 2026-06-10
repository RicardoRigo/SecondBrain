const API_URL = import.meta.env.VITE_API_URL || '/api'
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
}

async function apiRequest(path, options = {}) {
  const token = getAuthToken()
  const isFormData = options.body instanceof FormData

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (response.status === 204) {
    return null
  }

  const responseText = await response.text()
  let data = null

  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      data = { error: responseText }
    }
  }

  if (!response.ok) {
    const error = new Error(data?.error || 'Erro ao comunicar com a API.')
    error.status = response.status
    throw error
  }

  if (!data) {
    throw new Error('A API retornou uma resposta vazia.')
  }

  return data
}

async function apiFileRequest(path, options = {}) {
  const token = getAuthToken()

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = 'Erro ao comunicar com a API.'

    try {
      const data = await response.json()
      message = data.error || message
    } catch {
      // Download responses may not include JSON error details.
    }

    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return response.blob()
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

export function listarAnotacoes({ busca = '' } = {}) {
  const params = new URLSearchParams()

  if (busca) {
    params.set('q', busca)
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

export function listarPlanilhas() {
  return apiRequest('/planilhas')
}

export function criarPlanilha(planilha) {
  return apiRequest('/planilhas', {
    method: 'POST',
    body: JSON.stringify(planilha),
  })
}

export function buscarPlanilha(id) {
  return apiRequest(`/planilhas/${id}`)
}

export function atualizarPlanilha(id, planilha) {
  return apiRequest(`/planilhas/${id}`, {
    method: 'PUT',
    body: JSON.stringify(planilha),
  })
}

export function excluirPlanilha(id) {
  return apiRequest(`/planilhas/${id}`, {
    method: 'DELETE',
  })
}

export function importarPlanilha(file, { id_pasta } = {}) {
  const formData = new FormData()
  formData.append('arquivo', file)

  if (id_pasta) {
    formData.append('id_pasta', id_pasta)
  }

  return apiRequest('/planilhas/importar', {
    method: 'POST',
    body: formData,
  })
}

export function exportarPlanilha(id) {
  return apiFileRequest(`/planilhas/${id}/exportar`)
}

export function criarColunaPlanilha(idPlanilha, coluna) {
  return apiRequest(`/planilhas/${idPlanilha}/colunas`, {
    method: 'POST',
    body: JSON.stringify(coluna),
  })
}

export function atualizarColunaPlanilha(idPlanilha, idColuna, coluna) {
  return apiRequest(`/planilhas/${idPlanilha}/colunas/${idColuna}`, {
    method: 'PUT',
    body: JSON.stringify(coluna),
  })
}

export function excluirColunaPlanilha(idPlanilha, idColuna) {
  return apiRequest(`/planilhas/${idPlanilha}/colunas/${idColuna}`, {
    method: 'DELETE',
  })
}

export function criarLinhaPlanilha(idPlanilha, linha = {}) {
  return apiRequest(`/planilhas/${idPlanilha}/linhas`, {
    method: 'POST',
    body: JSON.stringify(linha),
  })
}

export function atualizarLinhaPlanilha(idPlanilha, idLinha, linha) {
  return apiRequest(`/planilhas/${idPlanilha}/linhas/${idLinha}`, {
    method: 'PUT',
    body: JSON.stringify(linha),
  })
}

export function excluirLinhaPlanilha(idPlanilha, idLinha) {
  return apiRequest(`/planilhas/${idPlanilha}/linhas/${idLinha}`, {
    method: 'DELETE',
  })
}
