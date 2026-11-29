# Modelo Entidade-Relacionamento (MER) — Nassau Tickets

## 1. Visão geral

A modelagem de dados possui duas entidades:

- `SENHAS`: concentra as informações necessárias para controlar todo o ciclo de vida de uma senha (emissão, fila, chamadas e atendimento).
- `ATENDENTES`: guarda os usuários que podem entrar no Guichê e nos Relatórios (login).

As duas tabelas se relacionam: **um atendente pode chamar várias senhas** (1:N). A coluna `senhas.atendente_id` é chave estrangeira para `atendentes.id` e permite montar o relatório de auditoria.

## 2. Diagrama

```mermaid
erDiagram
    SENHAS {
        int id PK "Identificador único, auto incremento"
        varchar codigo "Código da senha. Ex: 261129-SP001"
        varchar tipo "SP, SE ou SG"
        varchar status "Estado atual da senha"
        int numero_chamadas "Quantidade de vezes chamada"
        datetime data_criacao "Data e hora da emissão"
        datetime data_ultima_chamada "Data e hora da última chamada"
        varchar guiche "Guichê que chamou a senha"
        int atendente_id FK "Atendente que chamou a senha"
        datetime data_primeira_chamada "Horário da 1ª chamada"
        datetime data_segunda_chamada "Horário da 2ª chamada, se houver"
        datetime data_inicio_atendimento "Início do atendimento"
        datetime data_fim_atendimento "Fim do atendimento"
    }

    ATENDENTES {
        int id PK "Identificador único, auto incremento"
        varchar nome "Nome do atendente"
        varchar usuario UK "Nome de usuário para login (único)"
        varchar senha_hash "Hash bcrypt da senha"
        tinyint ativo "1 = ativo, 0 = bloqueado"
        datetime data_criacao "Data e hora do cadastro"
    }

    ATENDENTES ||--o{ SENHAS : "chama"
```

## 3. Dicionário de dados

| Atributo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único do registro. |
| `codigo` | VARCHAR(20) | NOT NULL | Código visível da senha, no formato `YYMMDD-PPSQ` (ex: `261129-SP001`, `261129-SE014`). |
| `tipo` | VARCHAR | NOT NULL | Um dos três valores: `SP` (Prioritária), `SE` (Retirada de Exames) ou `SG` (Geral). |
| `status` | ENUM | NOT NULL | Estado atual da senha: `AGUARDANDO`, `CHAMADA`, `CHAMADA NOVAMENTE`, `EM ATENDIMENTO`, `ATENDIDA`, `NÃO COMPARECEU` ou `DESCARTADA` (ver `docs/models/uml/`). |
| `numero_chamadas` | INT | DEFAULT 0 | Quantas vezes a senha já foi chamada — usado para decidir quando marcar como `NÃO COMPARECEU`. |
| `data_criacao` | DATETIME | DEFAULT NOW() | Momento da emissão da senha. Usado para calcular a numeração diária e ordenar a fila (FIFO por tipo). |
| `data_ultima_chamada` | DATETIME | NULL | Momento da última chamada. Usado para saber qual senha está em atendimento no momento. |
| `guiche` | VARCHAR(20) | NULL | Guichê que chamou a senha (relatórios detalhado e de auditoria). |
| `atendente_id` | INT | FK, NULL | Atendente que chamou a senha (`atendentes.id`). |
| `data_primeira_chamada` | DATETIME | NULL | Horário da primeira chamada (auditoria). |
| `data_segunda_chamada` | DATETIME | NULL | Horário da segunda chamada, se houver (auditoria). |
| `data_inicio_atendimento` | DATETIME | NULL | Início do atendimento (relatórios e tempo médio). |
| `data_fim_atendimento` | DATETIME | NULL | Fim do atendimento (relatórios e tempo médio). |

### Tabela `ATENDENTES`

| Atributo | Tipo | Restrições | Descrição |
|---|---|---|---|
| `id` | INT | PK, AUTO_INCREMENT | Identificador único do atendente. |
| `nome` | VARCHAR(120) | NOT NULL | Nome exibido no sistema. |
| `usuario` | VARCHAR(60) | NOT NULL, UNIQUE | Nome de usuário usado no login. |
| `senha_hash` | VARCHAR(255) | NOT NULL | Senha armazenada como hash bcrypt (nunca em texto puro). |
| `ativo` | TINYINT(1) | DEFAULT 1 | Se 0, o usuário não consegue entrar. |
| `data_criacao` | DATETIME | DEFAULT NOW() | Data e hora do cadastro. |

Os atendentes são criados apenas pelo script `backend/scripts/criar-atendente.js` (`npm run criar-atendente`). Não existe cadastro público.

## 4. Regras de negócio refletidas no modelo

- A numeração (`codigo`) é **reiniciada diariamente por tipo**: o prefixo `YYMMDD` carrega a data, e o backend consulta o maior sequencial já usado com aquele prefixo e tipo antes de gerar uma nova senha (RN09 do documento de requisitos).
- Não existe uma tabela separada de "fila": a fila é uma **consulta** (`SELECT ... WHERE status = 'AGUARDANDO'`), não uma estrutura de dados própria.
- O "atendimento atual" também é derivado por consulta, buscando a senha com status em `CHAMADA`, `CHAMADA NOVAMENTE` ou `EM ATENDIMENTO`.

## 5. Evolução prevista

Conforme a seção "Funcionalidades previstas para evolução" do documento de requisitos, o modelo deve crescer para contemplar novas entidades quando essas funcionalidades forem implementadas:

| Entidade futura | Motivo |
|---|---|
| Relação `ATENDENTES` → `SENHAS` | Registrar qual atendente realizou cada chamada (hoje `ATENDENTES` existe só para o login). |
| `GUICHES` | Necessária caso o sistema passe a identificar formalmente qual guichê atendeu cada senha. |
| `AUDITORIA` | Necessária para o relatório de auditoria (primeira chamada, segunda chamada, início e fim do atendimento). |

Essas evoluções **não fazem parte da versão atual** e serão adicionadas a este diagrama quando entrarem em desenvolvimento.
