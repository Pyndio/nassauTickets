import { useState } from 'react'
import { API, fetchAutenticado } from './auth'

// Data de hoje no formato AAAA-MM-DD (fuso do computador, não UTC)
function hojeLocal() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

const CARDS = [
  ['totalEmitidas', 'Senhas emitidas'],
  ['totalSP', 'Prioritárias (SP)'],
  ['totalSE', 'Retirada de exames (SE)'],
  ['totalSG', 'Gerais (SG)'],
  ['totalAtendidas', 'Atendimentos finalizados'],
  ['totalNaoCompareceu', 'Não compareceram'],
  ['totalAguardando', 'Aguardando'],
  ['totalEmAtendimento', 'Em atendimento']
]

function Relatorios() {
  const [dataInicial, setDataInicial] = useState(hojeLocal())
  const [dataFinal, setDataFinal] = useState(hojeLocal())
  const [indicadores, setIndicadores] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function consultar(evento) {
    evento.preventDefault()
    setErro('')
    setCarregando(true)

    try {
      const params = new URLSearchParams({ dataInicial, dataFinal })
      const resposta = await fetchAutenticado(`${API}/relatorios?${params}`)
      const dados = await resposta.json()

      if (!resposta.ok) throw new Error(dados.erro || 'Erro ao consultar relatório.')
      setIndicadores(dados.indicadores)
    } catch (e) {
      setIndicadores(null)
      setErro(e.message === 'Failed to fetch' ? 'Não foi possível conectar ao servidor.' : e.message)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <section className="relatorios-container">
      <div className="relatorios-cabecalho">
        <p className="auth-eyebrow">NASSAU TICKETS</p>
        <h1>Relatórios</h1>
        <p>Resumo das senhas e dos atendimentos no período selecionado.</p>
      </div>

      <form className="relatorios-filtros" onSubmit={consultar}>
        <label>
          Data inicial
          <input type="date" value={dataInicial} onChange={(e) => setDataInicial(e.target.value)} required />
        </label>

        <label>
          Data final
          <input type="date" value={dataFinal} onChange={(e) => setDataFinal(e.target.value)} required />
        </label>

        <button type="submit" disabled={carregando}>
          {carregando ? 'Consultando...' : 'Consultar'}
        </button>
      </form>

      {erro && <p className="auth-error">{erro}</p>}

      {indicadores ? (
        <div className="relatorios-grade">
          {CARDS.map(([chave, titulo]) => (
            <article className="relatorio-card" key={chave}>
              <span>{titulo}</span>
              <strong>{indicadores[chave] ?? 0}</strong>
            </article>
          ))}
        </div>
      ) : (
        !erro && <p className="relatorios-vazio">Selecione o período e clique em Consultar.</p>
      )}
    </section>
  )
}

export default Relatorios
