const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const autenticar = require('../middleware/autenticar')

// Rotas de autenticação. Recebe o pool do MySQL criado no server.js.
module.exports = function criarRotasAuth(banco) {
  const router = express.Router()

  // POST /auth/login  { usuario, senha }
  router.post('/login', async (req, res, next) => {
    try {
      const { usuario, senha } = req.body || {}

      if (!usuario || !senha) {
        return res.status(400).json({ erro: 'Informe usuário e senha.' })
      }

      if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET não configurado no backend/.env')
        return res.status(500).json({ erro: 'Autenticação não configurada no servidor.' })
      }

      const [linhas] = await banco.query(
        'SELECT id, nome, usuario, senha_hash, ativo FROM atendentes WHERE usuario = ? LIMIT 1',
        [String(usuario).trim()]
      )

      const atendente = linhas[0]

      // Mesma mensagem para "usuário não existe" e "senha errada",
      // para não revelar quais usuários existem.
      if (!atendente || !atendente.ativo) {
        return res.status(401).json({ erro: 'Usuário ou senha inválidos.' })
      }

      const senhaCorreta = await bcrypt.compare(String(senha), atendente.senha_hash)
      if (!senhaCorreta) {
        return res.status(401).json({ erro: 'Usuário ou senha inválidos.' })
      }

      const token = jwt.sign(
        { id: atendente.id, nome: atendente.nome, usuario: atendente.usuario },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      )

      res.json({
        token,
        atendente: { id: atendente.id, nome: atendente.nome, usuario: atendente.usuario }
      })
    } catch (erro) {
      next(erro)
    }
  })

  // GET /auth/me  — confirma se o token ainda é válido e devolve o atendente
  router.get('/me', autenticar, async (req, res, next) => {
    try {
      const [linhas] = await banco.query(
        'SELECT id, nome, usuario, ativo FROM atendentes WHERE id = ? LIMIT 1',
        [req.atendente.id]
      )

      const atendente = linhas[0]
      if (!atendente || !atendente.ativo) {
        return res.status(401).json({ erro: 'Usuário inativo ou inexistente.' })
      }

      res.json({ atendente: { id: atendente.id, nome: atendente.nome, usuario: atendente.usuario } })
    } catch (erro) {
      next(erro)
    }
  })

  return router
}
