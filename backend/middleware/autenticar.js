const jwt = require('jsonwebtoken')

// Middleware: só deixa a requisição passar se vier com um token válido
// no cabeçalho  Authorization: Bearer <token>
function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || ''
  const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : null

  if (!token) {
    return res.status(401).json({ erro: 'Faça login para continuar.' })
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ erro: 'Autenticação não configurada no servidor.' })
  }

  try {
    req.atendente = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada. Faça login novamente.' })
  }
}

module.exports = autenticar
