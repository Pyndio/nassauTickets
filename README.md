# Nassau Tickets

Sistema web acadêmico de controle de atendimento e gerenciamento de filas, desenvolvido para a disciplina de Coding.

## 📌 Sobre o projeto

O **Nassau Tickets** foi desenvolvido com o objetivo de organizar o processo de emissão, gerenciamento e chamada de senhas em um ambiente de atendimento.

O sistema permite que o cliente retire uma senha, aguarde na fila e acompanhe sua chamada por meio de um painel público, enquanto o atendente controla o fluxo de atendimento pelo guichê.

## 🎯 Objetivo

Aplicar na prática conceitos de desenvolvimento de software, utilizando:

* Desenvolvimento Front-end
* Desenvolvimento Back-end
* Banco de dados
* API REST
* Controle de versão
* Componentização
* Documentação de software

## ⚙️ Funcionalidades

* Emissão de senhas.
* Tipos de atendimento SP, SE e SG.
* Gerenciamento da fila de atendimento.
* Chamada da próxima senha.
* Rechamada de senha.
* Início e finalização do atendimento.
* Registro de senhas atendidas.
* Registro de senhas que não compareceram.
* Painel público com as últimas chamadas.
* Login de atendentes (Guichê e Relatórios protegidos).
* Relatórios diário e mensal (ou por período): quantitativos de senhas emitidas e atendidas (geral e por prioridade), relatório detalhado, tempo médio de atendimento e relatório de auditoria.
* Numeração no formato `YYMMDD-PPSQ` (ex.: `261129-SP001`), com sequência por tipo e reinício a cada dia.
* Expediente das 7h às 17h (configurável): fora do horário não se emitem nem se chamam senhas, e as que sobram na fila são descartadas.

## 🎟️ Tipos de senha

| Código | Tipo |
| ------ | ---- |
| **SP** | Senha Prioritária |
| **SE** | Retirada de Exames |
| **SG** | Senha Geral |

A sequência principal de atendimento segue:

```text
SP → SE ou SG → SP → SE ou SG
```

As regras completas de atendimento estão documentadas na pasta `docs/requirements/`.

## 🛠️ Tecnologias

**Front-end**
- React
- JavaScript
- JSX
- CSS
- Vite

**Back-end**
- Node.js
- Express
- API REST
- JSON
- bcryptjs (hash de senhas)
- jsonwebtoken (login por token JWT)

**Banco de dados**
- MySQL 8.0
- mysql2

**Ferramentas**
- Git
- GitHub
- Visual Studio Code

## 🧩 Arquitetura

O sistema é dividido em três partes principais:

```
Frontend React
      ↓
API REST
      ↓
Backend Node.js + Express
      ↓
Banco de Dados MySQL
```

O Front-end possui as seguintes interfaces:

- Totem (público)
- Painel Público (público)
- Login do atendente
- Guichê (exige login)
- Relatórios (exige login)

A documentação técnica e os diagramas do projeto estão disponíveis na pasta `docs/`.

## 📂 Estrutura do projeto

```
nassauTickets/
├── backend/
│   ├── server.js
│   ├── middleware/        (autenticar.js)
│   ├── routes/            (auth.js, relatorios.js)
│   ├── scripts/           (criar-atendente.js)
│   ├── package.json
│   └── .env.example
│
├── database/
│   ├── nassau_tickets.sql      (banco novo)
│   └── atualizar_v2.sql        (atualiza um banco que já existia)
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── docs/
│   ├── branding/
│   ├── mer/
│   ├── mockups/
│   ├── models/
│   │   └── uml/
│   └── requirements/
│
├── .gitignore
├── LICENSE
└── README.md
```

## 🚀 Como executar o projeto

### 📋 Pré-requisitos

Para executar o Nassau Tickets em outra máquina, é necessário instalar:

- Node.js
- Git
- MySQL 8.0
- Visual Studio Code (opcional)

Após instalar os programas, siga os passos abaixo.

### 1. Clonar o repositório

```bash
git clone https://github.com/Pyndio/nassauTickets.git
cd nassauTickets
```

### 2. Configurar o banco de dados

O projeto possui um script SQL pronto para criar a estrutura do banco, localizado em:

```
database/nassau_tickets.sql
```

**Utilizando o MySQL Workbench:**

1. Abra o MySQL Workbench.
2. Conecte-se ao seu servidor MySQL.
3. Abra o arquivo `database/nassau_tickets.sql`.
4. Execute todo o script.

O script irá criar o banco `nassau_tickets` e as tabelas `senhas` e `atendentes`. Não é necessário criar as tabelas manualmente.

> **Banco já existente (versão anterior do projeto)?** Não use o `nassau_tickets.sql`. Execute **uma única vez** o arquivo `database/atualizar_v2.sql`: ele só aumenta a coluna do código, acrescenta o estado `DESCARTADA` e as colunas de auditoria. **Não apaga nenhuma senha.** (A tabela `atendentes` precisa existir antes.)

### 3. Configurar o Back-end

```bash
cd backend
npm install
```

**Criar o arquivo `.env`**

Dentro da pasta `backend`, existe o arquivo `.env.example`. Crie uma cópia dele e renomeie para `.env`:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=SUA_SENHA_DO_MYSQL
DB_NAME=nassau_tickets
PORT=3000
JWT_SECRET=COLE_AQUI_UM_SEGREDO_LONGO
HORA_ABERTURA=7
HORA_FECHAMENTO=17
```

`HORA_ABERTURA` e `HORA_FECHAMENTO` definem o expediente (padrão 7h às 17h). Para testar ou gravar uma demonstração fora do horário, use `HORA_ABERTURA=0` e `HORA_FECHAMENTO=24` e reinicie o backend.

Substitua `SUA_SENHA_DO_MYSQL` pela senha utilizada no seu MySQL.

Para gerar o `JWT_SECRET` (segredo que assina o login), rode no terminal:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copie o resultado para o `.env`. Nunca publique esse arquivo.

**Criar o primeiro atendente**

Não existe cadastro público. Crie o usuário pelo terminal (dentro de `backend`):

```bash
npm run criar-atendente
```

Informe nome, usuário e senha (mínimo 8 caracteres). A senha é guardada como hash bcrypt. Rodar o comando de novo com o mesmo usuário atualiza a senha. Não há senha padrão: use a que você escolher para demonstração.

**Iniciar o Back-end**

```bash
node server.js
```

> Se o `package.json` do backend tiver um script `"start": "node server.js"` configurado, `npm start` também funciona. Caso contrário, use `node server.js` diretamente.

Se estiver tudo correto, aparecerá:

```
Servidor rodando em http://localhost:3000
MySQL conectado com sucesso!
```

Não feche esse terminal — o backend precisa continuar executando enquanto o sistema estiver sendo utilizado.

### 4. Executar o Front-end

Abra outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O Vite exibirá um endereço semelhante a `http://localhost:5173`. Abra esse endereço no navegador.

### 5. Executando o sistema

Para o sistema funcionar corretamente, os dois servidores precisam estar ativos:

```bash
# Terminal 1 — Back-end
cd backend
node server.js
```

```bash
# Terminal 2 — Front-end
cd frontend
npm run dev
```

Depois acesse `http://localhost:5173`.

### 6. Publicar online (opcional)

Para o frontend falar com um backend que não está em `localhost:3000`, crie `frontend/.env.production` (ou configure no serviço de hospedagem) com:

```env
VITE_API_URL=https://endereco-do-seu-backend
```

e rode `npm run build` no frontend. O backend precisa das mesmas variáveis do `.env` (incluindo `JWT_SECRET`) configuradas no serviço de hospedagem, além de um MySQL acessível.

## 🖥️ Interfaces do sistema

### Totem

Utilizado pelo Cliente (AC) para emissão das senhas. O usuário escolhe entre:

- **SP** — Atendimento Prioritário
- **SE** — Retirada de Exames
- **SG** — Atendimento Geral

### Login

Tela exibida ao tentar abrir Guichê ou Relatórios sem estar autenticado. A sessão dura 8 horas e o botão **SAIR** a encerra.

### Guichê

Utilizado pelo Atendente (AA), após o login, para:

- Visualizar a fila;
- Chamar a próxima senha;
- Rechamar;
- Iniciar atendimento;
- Finalizar atendimento.

### Painel Público

Exibe:

- Senha chamada;
- Últimas cinco senhas chamadas.

### Relatórios

Utilizado pelo atendente autenticado. Há os botões **Relatório diário** (hoje) e **Relatório mensal** (mês atual) e também a escolha livre de data inicial e final (pela data de emissão da senha). Mostra:

- senhas emitidas (geral e por prioridade);
- senhas atendidas (geral e por prioridade), não compareceram, descartadas, aguardando e em atendimento;
- tempo médio de atendimento (geral e por tipo);
- relatório detalhado: senha, tipo, situação, emissão, atendimento e guichê (em branco quando a senha não foi atendida);
- relatório de auditoria: atendente, guichê, senha, 1ª chamada, 2ª chamada, início e fim do atendimento.

## 🔌 Rotas da API

| Rota | Acesso |
| --- | --- |
| `POST /auth/login` | Público |
| `GET /auth/me` | Exige login |
| `GET /relatorios?dataInicial=&dataFinal=` | Exige login |
| `POST /fila/proxima`, `/fila/rechamar`, `/fila/iniciar`, `/fila/finalizar` | Exigem login |
| `POST /senhas`, `GET /senhas/ultima`, `GET /fila`, `GET /fila/atendimento-atual`, `GET /fila/historico` | Públicas (Totem e Painel) |

## 🗄️ Banco de dados

O sistema utiliza o banco `nassau_tickets`, com as tabelas `senhas` e `atendentes`.

A tabela armazena:

| Campo | Descrição |
| --- | --- |
| `id` | Identificador da senha |
| `codigo` | Código da senha no formato `YYMMDD-PPSQ`, como `261129-SP001` |
| `tipo` | SP, SE ou SG |
| `status` | Estado atual da senha |
| `numero_chamadas` | Quantidade de chamadas realizadas |
| `data_criacao` | Data e hora de emissão |
| `data_ultima_chamada` | Data e hora da última chamada |
| `guiche` | Guichê que chamou a senha |
| `atendente_id` | Atendente que chamou a senha (chave estrangeira para `atendentes`) |
| `data_primeira_chamada` / `data_segunda_chamada` | Horários das chamadas |
| `data_inicio_atendimento` / `data_fim_atendimento` | Início e fim do atendimento |

Estados da senha: `AGUARDANDO`, `CHAMADA`, `CHAMADA NOVAMENTE`, `EM ATENDIMENTO`, `ATENDIDA`, `NÃO COMPARECEU` e `DESCARTADA` (senha que sobrou na fila ao fim do expediente). O estado `EMITIDA` da especificação é o instante da emissão: a senha já é gravada como `AGUARDANDO`.

A tabela `atendentes` guarda `id`, `nome`, `usuario` (único), `senha_hash` (bcrypt), `ativo` e `data_criacao`.

O script para criação do banco está disponível em `database/nassau_tickets.sql`.

## 🔐 Configuração e segurança

As informações de acesso ao banco e o `JWT_SECRET` ficam no arquivo `backend/.env`. Esse arquivo **não deve ser enviado para o GitHub**, pois contém informações privadas.

Por isso, o projeto disponibiliza `backend/.env.example`, que serve apenas como modelo de configuração, sem valores reais.

## 🌿 Controle de versão

O projeto utiliza Git e GitHub para controle de versão. A branch `dev` é utilizada para desenvolvimento e testes. Após a validação das alterações, a versão final é integrada à branch `main`.

```
dev
 ↓
desenvolvimento
 ↓
testes
 ↓
main
```

## 🧭 Por que Node.js + Express no backend?

O documento do projeto permite Node.js LTS 22 com Express, Java 21 com Spring Boot ou Python 3.14 com Flask/FastAPI. Escolhemos **Node.js + Express** porque:

- o front-end já é JavaScript (React): o grupo usa uma só linguagem nas duas pontas, o que reduz a curva de aprendizado e facilita a integração por JSON;
- o Express resolve com poucas linhas uma API REST simples como a deste sistema (senhas, fila, login e relatórios);
- o driver `mysql2` conecta ao MySQL 8.0 exigido pelo laboratório e permite consultas parametrizadas, evitando injeção de SQL;
- a infraestrutura do laboratório já suporta Node.js, e o `npm` facilita instalar e executar o projeto em qualquer máquina.

## Membros

| Nome | Matrícula | Papel |
| --- | --- | --- |
| Pedro Pereira | 01927476 | Scrum Master / Desenvolvedor (Back-end, Banco de Dados e Integração) |
| Virginia Ratis | 01927477 | Desenvolvedora (Front-end) / Documentadora |
| Rayana Brasil | 01889319 | Testadora / Documentadora |

## ⚠️ Fora do escopo desta entrega

Não foram implementados os desafios opcionais da especificação: áudio nas chamadas e "Última chamada", tratamento avançado de concorrência entre vários atendentes, proposta de desempenho e estratégias de recuperação de desastres. O sistema trabalha com um único guichê (`GUICHÊ 01`) e um atendente.

## 📚 Documentação

A documentação complementar está organizada na pasta `docs/`, incluindo materiais relacionados a:

- Requisitos funcionais, não funcionais e regras de negócio (`docs/requirements/requisitos.md`);
- Modelagem de dados (MER);
- Diagramas UML;
- Mockups;
- Identidade visual (branding).

## 🧪 Testes

O fluxo principal do sistema foi testado com:

- Login com credenciais corretas e incorretas;
- Bloqueio do Guichê e dos Relatórios sem login;
- Relatórios por período;
- Geração de senhas;
- Entrada na fila;
- Chamada de senha;
- Rechamada;
- Registro de não comparecimento;
- Início do atendimento;
- Finalização do atendimento;
- Atualização do painel;
- Histórico de chamadas;
- Persistência dos dados no MySQL;
- Numeração `YYMMDD-PPSQ` independente por tipo e com reinício diário;
- Bloqueio de emissão e chamada fora do expediente;
- Relatórios: quantitativos, detalhado, tempo médio e auditoria, conferidos com consultas diretas no MySQL.
- o fluxo feito de teste foi feito como nao tinha nada para mudar, apenas foi feito o pull para a maquina, testado e comitado, tudo funcionando corretamente.

## ❗ Solução de problemas

**O backend não conecta ao MySQL**

Verifique:
- Se o MySQL está em execução.
- Se o banco `nassau_tickets` foi criado.
- Se o arquivo `backend/.env` existe.
- Se usuário, senha e nome do banco estão corretos.

**O frontend não consegue acessar o backend**

Verifique se o backend está rodando em `http://localhost:3000` e se o terminal do backend continua aberto.

**`npm` não é reconhecido**

Isso normalmente significa que o Node.js não está instalado corretamente ou não foi adicionado ao PATH do sistema. Instale o Node.js e abra um novo terminal.

## 📜 Licença

Este projeto está licenciado sob a licença MIT. Consulte o arquivo `LICENSE` para mais informações.
