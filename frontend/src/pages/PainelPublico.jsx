function PainelPublico({
  ultimaChamada,
  historicoChamadas
}) {

  // Código no formato YYMMDD-PPSQ (ex.: 261128-SP001). Também aceita o formato antigo (SP001).
  function tipoDaSenha(senha) {
    return senha.includes('-') ? senha.split('-')[1].slice(0, 2) : senha.slice(0, 2)
  }

  function classeDaSenha(senha) {
    const tipo = tipoDaSenha(senha)

    if (tipo === 'SP') {
      return 'senha-preferencial'
    }

    if (tipo === 'SE') {
      return 'senha-exames'
    }

    return 'senha-geral'
  }

  return (
    <main className="painel-publico">

      <header className="topo-painel">

        <div>
          <strong>Nassau Tickets</strong>
          <span>Painel de Atendimento</span>
        </div>

        <div className="status-painel">
          SISTEMA ONLINE
        </div>

      </header>

      <section className="chamada-atual">

        <span>Senha chamada</span>

        <strong
          className={
            ultimaChamada
              ? classeDaSenha(ultimaChamada)
              : ''
          }
        >
          {ultimaChamada || '---'}
        </strong>

        {ultimaChamada && (
          <div className="guiche-chamada">
            GUICHÊ 01
          </div>
        )}

        <p>
          {ultimaChamada
            ? 'Dirija-se ao guichê indicado.'
            : 'Aguardando próxima chamada.'
          }
        </p>

      </section>

      <section className="historico-painel">

        <h2>Últimas senhas chamadas</h2>

        <div className="senhas-painel-publico">

          {historicoChamadas.length === 0 ? (
            <span>Nenhuma senha chamada.</span>
          ) : (
            historicoChamadas.map((senha, index) => (
              <span
                className={`senha-painel-publico ${classeDaSenha(senha)}`}
                key={index}
              >
                {senha}
              </span>
            ))
          )}

        </div>

      </section>

    </main>
  )
}

export default PainelPublico