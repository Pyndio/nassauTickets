const express = require('express')
const autenticar = require('../middleware/autenticar')

const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/

// GET /relatorios?dataInicial=AAAA-MM-DD&dataFinal=AAAA-MM-DD  (exige login)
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

      // As datas entram como parâmetros (?), nunca concatenadas no SQL.
      // O período considera o dia de emissão da senha (data_criacao).
      const [linhas] = await banco.query(
        `SELECT
           COUNT(*)                                                                    AS totalEmitidas,
           COALESCE(SUM(tipo = 'SP'), 0)                                               AS totalSP,
           COALESCE(SUM(tipo = 'SE'), 0)                                               AS totalSE,
           COALESCE(SUM(tipo = 'SG'), 0)                                               AS totalSG,
           COALESCE(SUM(status = 'ATENDIDA'), 0)                                       AS totalAtendidas,
           COALESCE(SUM(status = 'NÃO COMPARECEU'), 0)                                 AS totalNaoCompareceu,
           COALESCE(SUM(status = 'AGUARDANDO'), 0)                                     AS totalAguardando,
           COALESCE(SUM(status IN ('CHAMADA', 'CHAMADA NOVAMENTE', 'EM ATENDIMENTO')), 0) AS totalEmAtendimento
         FROM senhas
         WHERE DATE(data_criacao) BETWEEN ? AND ?`,
        [dataInicial, dataFinal]
      )

      const r = linhas[0]

      res.json({
        periodo: { dataInicial, dataFinal },
        indicadores: {
          totalEmitidas: Number(r.totalEmitidas),
          totalSP: Number(r.totalSP),
          totalSE: Number(r.totalSE),
          totalSG: Number(r.totalSG),
          totalAtendidas: Number(r.totalAtendidas),
          totalNaoCompareceu: Number(r.totalNaoCompareceu),
          totalAguardando: Number(r.totalAguardando),
          totalEmAtendimento: Number(r.totalEmAtendimento)
        }
      })
    } catch (erro) {
      next(erro)
    }
  })

  return router
}
