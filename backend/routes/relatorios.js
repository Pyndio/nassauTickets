const express = require('express')
const autenticar = require('../middleware/autenticar')

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/

// GET /relatorios?dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD  (exige login)
// Devolve: indicadores, tempo médio, relatório detalhado e relatório de auditoria.
module.exports = function criarRotasRelatorios(banco) {
  const router = express.Router()

  router.get('/', autenticar, async (req, res, next) => {
    try {
      const { dataInicial, dataFinal } = req.query

      if (!FORMATO_DATA.test(dataInicial || '') || !FORMATO_DATA.test(dataFinal || '')) {
        return res.status(400).json({ erro: 'Informe dataInicial e dataFinal no formato AAAA-MM-DD.' })
      }

      if (dataInicial > dataFinal) {
        return res.status(400).json({ erro: 'A data inicial não pode ser posterior à data final.' })
      }

      // As datas entram sempre como parâmetros (?), nunca concatenadas no SQL.
      // O período considera o dia de emissão da senha (data_criacao).
      const periodo = [dataInicial, dataFinal]

      // 1) Quantitativos gerais e por prioridade
      const [linhasIndicadores] = await banco.query(
        `SELECT
           COUNT(*)                                                                         AS totalEmitidas,
           COALESCE(SUM(tipo = 'SP'), 0)                                                    AS totalSP,
           COALESCE(SUM(tipo = 'SE'), 0)                                                    AS totalSE,
           COALESCE(SUM(tipo = 'SG'), 0)                                                    AS totalSG,
           COALESCE(SUM(status = 'ATENDIDA'), 0)                                            AS totalAtendidas,
           COALESCE(SUM(status = 'ATENDIDA' AND tipo = 'SP'), 0)                            AS atendidasSP,
           COALESCE(SUM(status = 'ATENDIDA' AND tipo = 'SE'), 0)                            AS atendidasSE,
           COALESCE(SUM(status = 'ATENDIDA' AND tipo = 'SG'), 0)                            AS atendidasSG,
           COALESCE(SUM(status = 'NÃO COMPARECEU'), 0)                                      AS totalNaoCompareceu,
           COALESCE(SUM(status = 'DESCARTADA'), 0)                                          AS totalDescartadas,
           COALESCE(SUM(status = 'AGUARDANDO'), 0)                                          AS totalAguardando,
           COALESCE(SUM(status IN ('CHAMADA', 'CHAMADA NOVAMENTE', 'EM ATENDIMENTO')), 0)   AS totalEmAtendimento
         FROM senhas
         WHERE DATE(data_criacao) BETWEEN ? AND ?`,
        periodo
      )

      // 2) Tempo médio de atendimento (início → fim), em segundos, por tipo
      const [linhasTempo] = await banco.query(
        `SELECT tipo,
                COUNT(*) AS quantidade,
                AVG(TIMESTAMPDIFF(SECOND, data_inicio_atendimento, data_fim_atendimento)) AS segundos
         FROM senhas
         WHERE DATE(data_criacao) BETWEEN ? AND ?
           AND status = 'ATENDIDA'
           AND data_inicio_atendimento IS NOT NULL
           AND data_fim_atendimento IS NOT NULL
         GROUP BY tipo`,
        periodo
      )

      // 3) Relatório detalhado (campos de atendimento ficam em branco se não foi atendida)
      const [detalhado] = await banco.query(
        `SELECT codigo, tipo, status,
                data_criacao AS emissao,
                IF(status = 'ATENDIDA', data_inicio_atendimento, NULL) AS atendimento,
                IF(status = 'ATENDIDA', guiche, NULL)                  AS guiche
         FROM senhas
         WHERE DATE(data_criacao) BETWEEN ? AND ?
         ORDER BY data_criacao ASC, id ASC
         LIMIT 2000`,
        periodo
      )

      // 4) Relatório de auditoria
      const [auditoria] = await banco.query(
        `SELECT s.codigo,
                a.nome                    AS atendente,
                s.guiche                  AS guiche,
                s.data_primeira_chamada   AS primeiraChamada,
                s.data_segunda_chamada    AS segundaChamada,
                s.data_inicio_atendimento AS inicioAtendimento,
                s.data_fim_atendimento    AS fimAtendimento
         FROM senhas s
         LEFT JOIN atendentes a ON a.id = s.atendente_id
         WHERE DATE(s.data_criacao) BETWEEN ? AND ?
           AND s.data_primeira_chamada IS NOT NULL
         ORDER BY s.data_primeira_chamada ASC, s.id ASC
         LIMIT 2000`,
        periodo
      )

      // ---- montagem da resposta ----
      const r = linhasIndicadores[0]
      const indicadores = {}
      for (const chave of Object.keys(r)) indicadores[chave] = Number(r[chave])

      const tempoMedio = { geral: null, SP: null, SE: null, SG: null }
      let somaSegundos = 0
      let somaQuantidade = 0

      for (const linha of linhasTempo) {
        const quantidade = Number(linha.quantidade)
        const segundos = Number(linha.segundos)
        tempoMedio[linha.tipo] = Math.round(segundos)
        somaSegundos += segundos * quantidade
        somaQuantidade += quantidade
      }

      if (somaQuantidade > 0) tempoMedio.geral = Math.round(somaSegundos / somaQuantidade)

      res.json({
        periodo: { dataInicial, dataFinal },
        indicadores,
        tempoMedio,
        detalhado,
        auditoria
      })
    } catch (erro) {
      next(erro)
    }
  })

  return router
}
