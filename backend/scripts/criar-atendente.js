// Cria (ou atualiza) um atendente. Uso:  npm run criar-atendente
require('dotenv').config()
const mysql = require('mysql2/promise')
const bcrypt = require('bcryptjs')
const readline = require('readline')

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const perguntar = (texto) => new Promise((resolve) => rl.question(texto, resolve))

async function main() {
  let conexao
  try {
    const nome = (await perguntar('Nome do atendente: ')).trim()
    const usuario = (await perguntar('Usuário para login: ')).trim()
    const senha = await perguntar('Senha (mínimo 8 caracteres): ')

    if (!nome || !usuario || !senha) throw new Error('Todos os campos são obrigatórios.')
    if (senha.length < 8) throw new Error('Use uma senha com pelo menos 8 caracteres.')

    conexao = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    })

    const hash = await bcrypt.hash(senha, 12)

    await conexao.query(
      `INSERT INTO atendentes (nome, usuario, senha_hash, ativo)
       VALUES (?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE nome = VALUES(nome), senha_hash = VALUES(senha_hash), ativo = 1`,
      [nome, usuario, hash]
    )

    console.log(`Atendente "${usuario}" criado/atualizado com sucesso.`)
  } catch (erro) {
    console.error('Não foi possível criar o atendente:', erro.message)
    process.exitCode = 1
  } finally {
    if (conexao) await conexao.end()
    rl.close()
  }
}

main()
