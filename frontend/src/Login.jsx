import { useState } from 'react'
import { login } from './auth'

function Login({ aoEntrar }) {
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function enviar(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)

    try {
      const atendente = await login(usuario, senha)
      aoEntrar(atendente)
    } catch (e) {
      setErro(e.message === 'Failed to fetch' ? 'Não foi possível conectar ao servidor.' : e.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="auth-container">
      <form className="auth-card" onSubmit={enviar}>
        <p className="auth-eyebrow">NASSAU TICKETS</p>
        <h1>Acesso do atendente</h1>
        <p className="auth-subtitle">Entre para acessar o guichê e os relatórios.</p>

        <label htmlFor="login-usuario">Usuário</label>
        <input
          id="login-usuario"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="login-senha">Senha</label>
        <input
          id="login-senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
          required
        />

        {erro && <p className="auth-error">{erro}</p>}

        <button className="auth-button" type="submit" disabled={carregando}>
          {carregando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}

export default Login
