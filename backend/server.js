require('dotenv').config()

const express = require('express')
const cors = require('cors')
const mysql = require('mysql2/promise')
const autenticar = require('./middleware/autenticar')
const criarRotasAuth = require('./routes/auth')
const criarRotasRelatorios = require('./routes/relatorios')

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

const banco = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
})

// Testa a conexão ao subir o servidor (mesmo comportamento do .connect() original)
;(async () => {
  try {
    const conexao = await banco.getConnection()
    conexao.release()
    console.log('MySQL conectado com sucesso!')
  } catch (erro) {
    console.error('Erro ao conectar ao MySQL:', erro.message)
  }
})()

if (!process.env.JWT_SECRET) {
  console.warn('ATENÇÃO: JWT_SECRET não definido no backend/.env — o login não vai funcionar.')
}

// ==========================================
// EXPEDIENTE (padrão 7h às 17h — configurável no .env)
// ==========================================

function lerHora(valor, padrao) {
  if (valor === undefined || String(valor).trim() === '' || Number.isNaN(Number(valor))) return padrao
  return Number(valor)
}

const HORA_ABERTURA = lerHora(process.env.HORA_ABERTURA, 7)
const HORA_FECHAMENTO = lerHora(process.env.HORA_FECHAMENTO, 17)
const GUICHE = 'GUICHÊ 01'

function dentroDoExpediente() {
  const hora = new Date().getHours()
  return hora >= HORA_ABERTURA && hora < HORA_FECHAMENTO
}

function mensagemForaDoExpediente() {
  const h = (n) => String(n).padStart(2, '0')
  return `Fora do horário de atendimento (${h(HORA_ABERTURA)}h às ${h(HORA_FECHAMENTO)}h).`
}

// Senhas que sobraram na fila no fim do expediente (ou de dias anteriores) são descartadas.
async function descartarSenhasExpiradas() {
  const encerrado = new Date().getHours() >= HORA_FECHAMENTO ? 1 : 0

  await banco.query(
    `UPDATE senhas SET status = 'DESCARTADA'
     WHERE status = 'AGUARDANDO' AND (DATE(data_criacao) < CURDATE() OR ? = 1)`,
    [encerrado]
  )
}

// Envolve rotas async para mandar qualquer erro direto pro middleware de erro no final
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next)

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

async function obterFila() {
  await descartarSenhasExpiradas()

  const [linhas] = await banco.query(
    `SELECT id, codigo, tipo FROM senhas WHERE status = 'AGUARDANDO' ORDER BY data_criacao ASC, id ASC`
  )
  return linhas
}

async function obterAtendimentoAtual() {
  const [linhas] = await banco.query(
    `SELECT id, codigo, tipo, status, numero_chamadas, data_ultima_chamada
     FROM senhas
     WHERE status IN ('CHAMADA', 'CHAMADA NOVAMENTE', 'EM ATENDIMENTO')
     ORDER BY data_ultima_chamada DESC
     LIMIT 1`
  )
  return linhas[0] || null
}

// ==========================================
// ROTA INICIAL
// ==========================================

app.get('/', (req, res) => {
  res.json({ mensagem: 'Nassau Tickets API funcionando!' })
})

// ==========================================
// LOGIN E RELATÓRIOS (arquivos em routes/)
// ==========================================

app.use('/auth', criarRotasAuth(banco))
app.use('/relatorios', criarRotasRelatorios(banco))

// ==========================================
// GERAR SENHA
// ==========================================

app.post('/senhas', wrap(async (req, res) => {
  const { tipo } = req.body

  if (!['SP', 'SE', 'SG'].includes(tipo)) {
    return res.status(400).json({ erro: 'Tipo de senha inválido. Use SP, SE ou SG.' })
  }

  if (!dentroDoExpediente()) {
    return res.status(403).json({ erro: mensagemForaDoExpediente() })
  }

  // Formato YYMMDD-PPSQ (ex.: 261128-SP001). A sequência reinicia todo dia, por tipo.
  const [[{ prefixo }]] = await banco.query(`SELECT DATE_FORMAT(NOW(), '%y%m%d') AS prefixo`)

  const [[{ ultimo }]] = await banco.query(
    `SELECT COALESCE(MAX(CAST(RIGHT(codigo, 3) AS UNSIGNED)), 0) AS ultimo
     FROM senhas
     WHERE codigo LIKE ?`,
    [`${prefixo}-${tipo}%`]
  )

  const numero = Number(ultimo) + 1
  const senha = `${prefixo}-${tipo}${String(numero).padStart(3, '0')}`

  await banco.query(
    `INSERT INTO senhas (codigo, tipo, status, numero_chamadas) VALUES (?, ?, 'AGUARDANDO', 0)`,
    [senha, tipo]
  )

  res.status(201).json({ mensagem: 'Senha gerada com sucesso!', senha })
}))

// ==========================================
// ÚLTIMA SENHA EMITIDA
// ==========================================

app.get('/senhas/ultima', wrap(async (req, res) => {
  const [linhas] = await banco.query(`SELECT codigo FROM senhas ORDER BY id DESC LIMIT 1`)
  res.json({ senha: linhas[0]?.codigo ?? null })
}))

// ==========================================
// CONSULTAR FILA
// ==========================================

app.get('/fila', wrap(async (req, res) => {
  const fila = await obterFila()
  res.json({ fila: fila.map((s) => s.codigo) })
}))

// ==========================================
// CHAMAR PRÓXIMA SENHA
// ==========================================

app.post('/fila/proxima', autenticar, wrap(async (req, res) => {
  if (!dentroDoExpediente()) {
    return res.status(403).json({ erro: mensagemForaDoExpediente() })
  }

  const atual = await obterAtendimentoAtual()

  if (atual) {
    return res.status(409).json({ erro: 'Já existe uma senha em atendimento.' })
  }

  const fila = await obterFila()

  if (fila.length === 0) {
    return res.status(404).json({ erro: 'Não existem senhas aguardando.' })
  }

  const filaSP = fila.find((s) => s.tipo === 'SP')
  const filaSE = fila.find((s) => s.tipo === 'SE')
  const filaSG = fila.find((s) => s.tipo === 'SG')

  const [[{ total }]] = await banco.query(
    `SELECT COUNT(*) AS total FROM senhas
     WHERE numero_chamadas >= 1 AND DATE(data_ultima_chamada) = CURDATE()`
  )

  let senhaParaChamar = null

  if (Number(total) % 2 === 0) {
    if (filaSP) senhaParaChamar = filaSP
  } else if (filaSE) {
    senhaParaChamar = filaSE
  } else if (filaSG) {
    senhaParaChamar = filaSG
  }

  if (!senhaParaChamar) senhaParaChamar = fila[0]

  const [resultado] = await banco.query(
    `UPDATE senhas
     SET status = 'CHAMADA', numero_chamadas = 1, data_ultima_chamada = NOW(),
         data_primeira_chamada = NOW(), guiche = ?, atendente_id = ?
     WHERE id = ? AND status = 'AGUARDANDO'`,
    [GUICHE, req.atendente.id, senhaParaChamar.id]
  )

  if (resultado.affectedRows === 0) {
    return res.status(409).json({ erro: 'A senha não está mais disponível para chamada.' })
  }

  res.json({
    mensagem: 'Senha chamada com sucesso!',
    senha: senhaParaChamar.codigo,
    status: 'CHAMADA'
  })
}))

// ==========================================
// RECHAMAR
// ==========================================

app.post('/fila/rechamar', autenticar, wrap(async (req, res) => {
  const atual = await obterAtendimentoAtual()

  if (!atual) {
    return res.status(404).json({ erro: 'Não existe uma senha em atendimento.' })
  }

  if (atual.status === 'CHAMADA') {
    await banco.query(
      `UPDATE senhas
       SET status = 'CHAMADA NOVAMENTE', numero_chamadas = 2, data_ultima_chamada = NOW(),
           data_segunda_chamada = NOW()
       WHERE id = ?`,
      [atual.id]
    )

    return res.json({
      mensagem: 'Senha rechamada.',
      senha: atual.codigo,
      status: 'CHAMADA NOVAMENTE'
    })
  }

  if (atual.status === 'CHAMADA NOVAMENTE') {
    await banco.query(`UPDATE senhas SET status = 'NÃO COMPARECEU' WHERE id = ?`, [atual.id])

    return res.json({
      mensagem: 'Senha registrada como não compareceu.',
      senha: atual.codigo,
      status: 'NÃO COMPARECEU'
    })
  }

  res.status(409).json({ erro: 'Essa senha não pode ser rechamada neste momento.' })
}))

// ==========================================
// INICIAR ATENDIMENTO
// ==========================================

app.post('/fila/iniciar', autenticar, wrap(async (req, res) => {
  const atual = await obterAtendimentoAtual()

  if (!atual) {
    return res.status(404).json({ erro: 'Não existe uma senha em atendimento.' })
  }

  if (atual.status !== 'CHAMADA' && atual.status !== 'CHAMADA NOVAMENTE') {
    return res.status(409).json({ erro: 'Essa senha não pode iniciar atendimento.' })
  }

  await banco.query(
    `UPDATE senhas SET status = 'EM ATENDIMENTO', data_inicio_atendimento = NOW() WHERE id = ?`,
    [atual.id]
  )

  res.json({ mensagem: 'Atendimento iniciado.', senha: atual.codigo, status: 'EM ATENDIMENTO' })
}))

// ==========================================
// FINALIZAR ATENDIMENTO
// ==========================================

app.post('/fila/finalizar', autenticar, wrap(async (req, res) => {
  const atual = await obterAtendimentoAtual()

  if (!atual) {
    return res.status(404).json({ erro: 'Não existe uma senha em atendimento.' })
  }

  if (atual.status !== 'EM ATENDIMENTO') {
    return res.status(409).json({ erro: 'Essa senha não está em atendimento.' })
  }

  await banco.query(
    `UPDATE senhas SET status = 'ATENDIDA', data_fim_atendimento = NOW() WHERE id = ?`,
    [atual.id]
  )

  res.json({ mensagem: 'Atendimento finalizado.', senha: atual.codigo, status: 'ATENDIDA' })
}))

// ==========================================
// ATENDIMENTO ATUAL
// ==========================================

app.get('/fila/atendimento-atual', wrap(async (req, res) => {
  const atendimento = await obterAtendimentoAtual()
  res.json({ atendimento })
}))

// ==========================================
// HISTÓRICO DO PAINEL
// ==========================================

app.get('/fila/historico', wrap(async (req, res) => {
  const [linhas] = await banco.query(
    `SELECT codigo FROM senhas WHERE numero_chamadas >= 1 ORDER BY data_ultima_chamada DESC LIMIT 5`
  )
  res.json({ historico: linhas.map((s) => s.codigo) })
}))

// ==========================================
// MIDDLEWARE DE ERRO (centraliza log + resposta 500 de todas as rotas)
// ==========================================

app.use((erro, req, res, next) => {
  console.error('Erro na API:', erro.message)
  res.status(500).json({ erro: 'Erro interno no servidor. Tente novamente.' })
})

// ==========================================
// SERVIDOR
// ==========================================

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`)
  console.log(`Expediente: ${HORA_ABERTURA}h às ${HORA_FECHAMENTO}h`)

  // A cada minuto, descarta as senhas que sobraram depois do expediente
  setInterval(() => {
    descartarSenhasExpiradas().catch((erro) => console.error('Erro ao descartar senhas:', erro.message))
  }, 60000)
})