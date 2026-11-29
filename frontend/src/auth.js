// Endereço da API. Em produção, defina VITE_API_URL (ver README).
export const API = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export function obterToken() {
  return sessionStorage.getItem('nassau_token')
}

export function salvarSessao(token, atendente) {
  sessionStorage.setItem('nassau_token', token)
  sessionStorage.setItem('nassau_atendente', JSON.stringify(atendente))
}

export function encerrarSessao() {
  sessionStorage.removeItem('nassau_token')
  sessionStorage.removeItem('nassau_atendente')
}

export function obterAtendente() {
  try {
    return JSON.parse(sessionStorage.getItem('nassau_atendente') || 'null')
  } catch {
    return null
  }
}

export async function login(usuario, senha) {
  const resposta = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usuario, senha })
  })

  const dados = await resposta.json()
  if (!resposta.ok) throw new Error(dados.erro || 'Falha no login.')

  salvarSessao(dados.token, dados.atendente)
  return dados.atendente
}

// Igual ao fetch, mas já envia o token. Se o servidor responder 401
// (sessão inválida/expirada), encerra a sessão e avisa o App.
export async function fetchAutenticado(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    headers: {
      ...(opcoes.headers || {}),
      Authorization: `Bearer ${obterToken()}`
    }
  })

  if (resposta.status === 401) {
    encerrarSessao()
    window.dispatchEvent(new Event('nassau-sessao-expirada'))
  }

  return resposta
}
