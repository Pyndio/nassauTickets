import { useEffect, useState } from 'react'
import Totem from './pages/Totem'
import Guiche from './pages/Guiche'
import PainelPublico from './pages/PainelPublico'
import Login from './Login'
import Relatorios from './Relatorios'
import {
  API,
  obterToken,
  obterAtendente,
  encerrarSessao,
  fetchAutenticado
} from './auth'

function App() {
  // Controla qual tela está visível: 'totem', 'guiche', 'painel' ou 'relatorios'.
  const [telaAtual, setTelaAtual] = useState('totem')

  // Atendente logado (null = ninguém logado). Guichê e Relatórios exigem login.
  const [atendenteLogado, setAtendenteLogado] = useState(obterAtendente())

  // Estado compartilhado entre as telas, vindo do backend.
  const [senha, setSenha] = useState('')                      // última senha emitida (Totem)
  const [fila, setFila] = useState([])                        // lista de códigos aguardando (Guichê)
  const [ultimaChamada, setUltimaChamada] = useState('')      // senha em atendimento agora
  const [status, setStatus] = useState('')                    // status da senha em atendimento
  const [historicoChamadas, setHistoricoChamadas] = useState([]) // últimas 5 chamadas (Painel)

  // ==========================================
  // FUNÇÕES DE APOIO PARA CHAMAR A API
  // ==========================================

  // GET — usada para carregar dados na tela. Se falhar, só loga no console
  // e não atualiza nada (comportamento igual ao original: falha silenciosa).
  async function buscar(rota) {
    try {
      const resposta = await fetch(`${API}${rota}`)
      const dados = await resposta.json()
      return resposta.ok ? dados : null
    } catch (erro) {
      console.error(erro)
      return null
    }
  }

  // POST — usada pelas ações do atendente/totem. Se a API recusar (erro de
  // regra de negócio) ou a conexão falhar, mostra um alert() pro usuário.
  // Quando `autenticado` é true, envia o token do atendente (ações do Guichê).
  async function enviar(rota, opcoes = { method: 'POST' }, autenticado = false) {
    try {
      const requisicao = autenticado ? fetchAutenticado : fetch
      const resposta = await requisicao(`${API}${rota}`, opcoes)
      const dados = await resposta.json()

      if (!resposta.ok) {
        alert(dados.erro)
        return null
      }

      return dados
    } catch (erro) {
      console.error(erro)
      alert('Não foi possível conectar ao servidor.')
      return null
    }
  }

  // ==========================================
  // CARREGAMENTO DE DADOS (GET)
  // ==========================================

  async function carregarFila() {
    const dados = await buscar('/fila')
    if (dados) setFila(dados.fila)
  }

  async function carregarUltimaSenha() {
    const dados = await buscar('/senhas/ultima')
    if (dados?.senha) setSenha(dados.senha)
  }

  async function carregarAtendimentoAtual() {
    const dados = await buscar('/fila/atendimento-atual')
    if (!dados) return

    if (dados.atendimento) {
      setUltimaChamada(dados.atendimento.codigo)
      setStatus(dados.atendimento.status)
    } else {
      setUltimaChamada('')
      setStatus('')
    }
  }

  async function carregarHistorico() {
    const dados = await buscar('/fila/historico')
    if (dados) setHistoricoChamadas(dados.historico)
  }

  async function carregarEstado() {
    await Promise.all([
      carregarFila(),
      carregarUltimaSenha(),
      carregarAtendimentoAtual(),
      carregarHistorico()
    ])
  }

  useEffect(() => {
    carregarEstado()
  }, [])

  // Ao abrir o sistema, confirma com o backend se a sessão guardada ainda vale.
  useEffect(() => {
    async function verificarSessao() {
      if (!obterToken()) {
        setAtendenteLogado(null)
        return
      }

      try {
        const resposta = await fetchAutenticado(`${API}/auth/me`)
        if (resposta.ok) {
          const dados = await resposta.json()
          setAtendenteLogado(dados.atendente)
        }
        // Se for 401, o fetchAutenticado já encerra a sessão (evento abaixo).
      } catch (erro) {
        console.error(erro)
      }
    }

    verificarSessao()
  }, [])

  // Se o token expirar durante o uso, volta para o login.
  useEffect(() => {
    function aoExpirar() {
      setAtendenteLogado(null)
    }

    window.addEventListener('nassau-sessao-expirada', aoExpirar)
    return () => window.removeEventListener('nassau-sessao-expirada', aoExpirar)
  }, [])

  function aoEntrar(atendente) {
    setAtendenteLogado(atendente)
    carregarEstado()
  }

  function sair() {
    encerrarSessao()
    setAtendenteLogado(null)
    setTelaAtual('totem')
  }

  // ==========================================
  // AÇÕES (POST)
  // ==========================================

  async function gerarSenha(tipo) {
    const dados = await enviar('/senhas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo })
    })

    if (!dados) return

    setSenha(dados.senha)
    await carregarFila()
  }

  async function chamarProxima() {
    const dados = await enviar('/fila/proxima', { method: 'POST' }, true)
    if (!dados) return

    setUltimaChamada(dados.senha)
    setStatus(dados.status)

    await Promise.all([
      carregarFila(),
      carregarAtendimentoAtual(),
      carregarHistorico()
    ])
  }

  async function rechamar() {
    const dados = await enviar('/fila/rechamar', { method: 'POST' }, true)
    if (!dados) return

    setStatus(dados.status)

    if (dados.status === 'NÃO COMPARECEU') {
      setUltimaChamada('')
    }

    await Promise.all([
      carregarAtendimentoAtual(),
      carregarHistorico()
    ])
  }

  async function iniciarAtendimento() {
    const dados = await enviar('/fila/iniciar', { method: 'POST' }, true)
    if (!dados) return

    setStatus(dados.status)
    await carregarAtendimentoAtual()
  }

  async function finalizarAtendimento() {
    const dados = await enviar('/fila/finalizar', { method: 'POST' }, true)
    if (!dados) return

    setStatus(dados.status)
    setUltimaChamada('')

    await Promise.all([
      carregarAtendimentoAtual(),
      carregarHistorico()
    ])
  }

  // ==========================================
  // TELAS
  // ==========================================

  return (
    <>
      <nav className="navegacao-telas">
        <button onClick={() => setTelaAtual('totem')}>TOTEM</button>
        <button onClick={() => setTelaAtual('guiche')}>GUICHÊ</button>
        <button onClick={() => setTelaAtual('painel')}>PAINEL</button>
        <button onClick={() => setTelaAtual('relatorios')}>RELATÓRIOS</button>
        {atendenteLogado && <button onClick={sair}>SAIR</button>}
      </nav>

      {telaAtual === 'totem' && (
        <Totem gerarSenha={gerarSenha} senha={senha} />
      )}

      {(telaAtual === 'guiche' || telaAtual === 'relatorios') && !atendenteLogado && (
        <Login aoEntrar={aoEntrar} />
      )}

      {telaAtual === 'guiche' && atendenteLogado && (
        <Guiche
          fila={fila}
          ultimaChamada={ultimaChamada}
          status={status}
          chamarProxima={chamarProxima}
          rechamar={rechamar}
          iniciarAtendimento={iniciarAtendimento}
          finalizarAtendimento={finalizarAtendimento}
        />
      )}

      {telaAtual === 'relatorios' && atendenteLogado && <Relatorios />}

      {telaAtual === 'painel' && (
        <PainelPublico
          ultimaChamada={ultimaChamada}
          historicoChamadas={historicoChamadas}
        />
      )}
    </>
  )
}

export default App