import { useState } from 'react'
import { API, fetchAutenticado } from './auth'

function doisDigitos(n) {
  return String(n).padStart(2, '0')
}

// Data no formato AAAA-MM-DD (fuso do computador, não UTC)
function formatarData(d) {
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

function formatarDataHora(valor) {
  if (!valor) return ''
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('pt-BR')
}

function formatarDuracao(segundos) {
  if (segundos === null || segundos === undefined) return '—'
  const minutos = Math.floor(segundos / 60)
  return `${minutos}min ${doisDigitos(segundos % 60)}s`
}

const CARDS_SENHAS = [
  ['totalEmitidas', 'Senhas emitidas'],
  ['totalSP', 'Emitidas SP (prioritárias)'],
  ['totalSE', 'Emitidas SE (exames)'],
  ['totalSG', 'Emitidas SG (gerais)']
]

const CARDS_ATENDIMENTOS = [
  ['totalAtendidas', 'Atendimentos finalizados'],
  ['atendidasSP', 'Atendidas SP'],
  ['atendidasSE', 'Atendidas SE'],
  ['atendidasSG', 'Atendidas SG'],
  ['totalNaoCompareceu', 'Não compareceram'],
  ['totalDescartadas', 'Descartadas (fim do expediente)'],
  ['totalAguardando', 'Aguardando'],
  ['totalEmAtendimento', 'Em atendimento']
]

const CARDS_TEMPO = [
  ['geral', 'Geral'],
  ['SP', 'SP (prioritárias)'],
  ['SE', 'SE (exames)'],
  ['SG', 'SG (gerais)']
]

function Relatorios() {
  const hoje = formatarData(new Date())

  const [dataInicial, setDataInicial] = useState(hoje)
  const [dataFinal, setDataFinal] = useState(hoje)
  const [relatorio, setRelatorio] = useState(null)
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function consultarPeriodo(inicial, final) {
    setErro('')
    setCarregando(true)

    try {
      const params = new URLSearchParams({ dataInicial: inicial, dataFinal: final })
      const resposta = await fetchAutenticado(`${API}/relatorios?${params}`)
      const dados = await resposta.json()

      if (!resposta.ok) throw new Error(dados.erro || 'Erro ao consultar relatório.')
      setRelatorio(dados)
    } catch (e) {
      setRelatorio(null)
      setErro(e.message === 'Failed to fetch' ? 'Não foi possível conectar ao servidor.' : e.message)
    } finally {
      setCarregando(false)
    }
  }

  function aoEnviar(evento) {
    evento.preventDefault()
    consultarPeriodo(dataInicial, dataFinal)
  }

  // Relatório diário: só o dia de hoje
  function usarHoje() {
    setDataInicial(hoje)
    setDataFinal(hoje)
    consultarPeriodo(hoje, hoje)
  }

  // Relatório mensal: do dia 1 ao último dia do mês atual
  function usarMes() {
    const agora = new Date()
    const inicial = formatarData(new Date(agora.getFullYear(), agora.getMonth(), 1))
    const final = formatarData(new Date(agora.getFullYear(), agora.getMonth() + 1, 0))
    setDataInicial(inicial)
    setDataFinal(final)
    consultarPeriodo(inicial, final)
  }

  const indicadores = relatorio?.indicadores

  return (
    <section className="relatorios-container">
      <div className="relatorios-cabecalho">
        <p className="auth-eyebrow">NASSAU TICKETS</p>
        <h1>Relatórios</h1>
        <p>Resumo das senhas e dos atendimentos no período selecionado.</p>
      </div>

      <form className="relatorios-filtros" onSubmit={aoEnviar}>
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

        <button type="button" className="botao-secundario" onClick={usarHoje} disabled={carregando}>
          Relatório diário (hoje)
        </button>

        <button type="button" className="botao-secundario" onClick={usarMes} disabled={carregando}>
          Relatório mensal (mês atual)
        </button>
      </form>

      {erro && <p className="auth-error">{erro}</p>}

      {!relatorio && !erro && (
        <p className="relatorios-vazio">Selecione o período e clique em Consultar.</p>
      )}

      {relatorio && (
        <>
          <h2 className="relatorios-titulo-secao">Senhas emitidas</h2>
          <div className="relatorios-grade">
            {CARDS_SENHAS.map(([chave, titulo]) => (
              <article className="relatorio-card" key={chave}>
                <span>{titulo}</span>
                <strong>{indicadores[chave] ?? 0}</strong>
              </article>
            ))}
          </div>

          <h2 className="relatorios-titulo-secao">Atendimentos</h2>
          <div className="relatorios-grade">
            {CARDS_ATENDIMENTOS.map(([chave, titulo]) => (
              <article className="relatorio-card" key={chave}>
                <span>{titulo}</span>
                <strong>{indicadores[chave] ?? 0}</strong>
              </article>
            ))}
          </div>

          <h2 className="relatorios-titulo-secao">Tempo médio de atendimento</h2>
          <div className="relatorios-grade">
            {CARDS_TEMPO.map(([chave, titulo]) => (
              <article className="relatorio-card" key={chave}>
                <span>{titulo}</span>
                <strong>{formatarDuracao(relatorio.tempoMedio[chave])}</strong>
              </article>
            ))}
          </div>

          <h2 className="relatorios-titulo-secao">Relatório detalhado das senhas</h2>
          <div className="relatorios-tabela-container">
            <table className="relatorios-tabela">
              <thead>
                <tr>
                  <th>Senha</th>
                  <th>Tipo</th>
                  <th>Situação</th>
                  <th>Emissão</th>
                  <th>Atendimento</th>
                  <th>Guichê</th>
                </tr>
              </thead>
              <tbody>
                {relatorio.detalhado.length === 0 ? (
                  <tr>
                    <td colSpan="6">Nenhuma senha no período.</td>
                  </tr>
                ) : (
                  relatorio.detalhado.map((linha, i) => (
                    <tr key={`${linha.codigo}-${i}`}>
                      <td>{linha.codigo}</td>
                      <td>{linha.tipo}</td>
                      <td>{linha.status}</td>
                      <td>{formatarDataHora(linha.emissao)}</td>
                      <td>{formatarDataHora(linha.atendimento)}</td>
                      <td>{linha.guiche || ''}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h2 className="relatorios-titulo-secao">Relatório de auditoria</h2>
          <div className="relatorios-tabela-container">
            <table className="relatorios-tabela">
              <thead>
                <tr>
                  <th>Atendente</th>
                  <th>Guichê</th>
                  <th>Senha</th>
                  <th>1ª chamada</th>
                  <th>2ª chamada</th>
                  <th>Início do atendimento</th>
                  <th>Fim do atendimento</th>
                </tr>
              </thead>
              <tbody>
                {relatorio.auditoria.length === 0 ? (
                  <tr>
                    <td colSpan="7">Nenhuma chamada registrada no período.</td>
                  </tr>
                ) : (
                  relatorio.auditoria.map((linha, i) => (
                    <tr key={`${linha.codigo}-${i}`}>
                      <td>{linha.atendente || ''}</td>
                      <td>{linha.guiche || ''}</td>
                      <td>{linha.codigo}</td>
                      <td>{formatarDataHora(linha.primeiraChamada)}</td>
                      <td>{formatarDataHora(linha.segundaChamada)}</td>
                      <td>{formatarDataHora(linha.inicioAtendimento)}</td>
                      <td>{formatarDataHora(linha.fimAtendimento)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  )
}

export default Relatorios
