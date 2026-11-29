# Diagramas UML — Nassau Tickets

## 1. Diagrama de Estados da Senha

Reflete exatamente a máquina de estados implementada nas rotas `/fila/proxima`, `/fila/rechamar`, `/fila/iniciar` e `/fila/finalizar` do backend.

```mermaid
stateDiagram-v2
    [*] --> EMITIDA : cliente retira a senha no totem
    EMITIDA --> AGUARDANDO : senha entra na fila

    state "CHAMADA NOVAMENTE" as CHAMADA_NOVAMENTE
    state "EM ATENDIMENTO" as EM_ATENDIMENTO
    state "NÃO COMPARECEU" as NAO_COMPARECEU

    AGUARDANDO --> CHAMADA : atendente aciona "Chamar próxima"
    CHAMADA --> CHAMADA_NOVAMENTE : atendente aciona "Rechamar"
    CHAMADA --> EM_ATENDIMENTO : atendente aciona "Iniciar atendimento"
    CHAMADA_NOVAMENTE --> EM_ATENDIMENTO : atendente aciona "Iniciar atendimento"
    CHAMADA_NOVAMENTE --> NAO_COMPARECEU : atendente aciona "Rechamar" novamente
    EM_ATENDIMENTO --> ATENDIDA : atendente aciona "Finalizar atendimento"

    ATENDIDA --> [*]
    NAO_COMPARECEU --> [*]
    AGUARDANDO --> DESCARTADA : fim do expediente (17h)
    DESCARTADA --> [*]
```

**Regras aplicadas em cada transição** (RN04, RN05 e RN06 do documento de requisitos):

- Uma senha só pode ser rechamada se estiver em `CHAMADA` ou `CHAMADA NOVAMENTE`.
- Uma senha só pode iniciar atendimento se estiver em `CHAMADA` ou `CHAMADA NOVAMENTE`.
- Uma senha só pode ser finalizada se estiver em `EM ATENDIMENTO`.
- Após a segunda chamada sem resposta, a senha vai direto para `NÃO COMPARECEU` e sai do fluxo.
- `EMITIDA` é o instante da emissão: no banco a senha já nasce como `AGUARDANDO`.
- Senhas que continuam `AGUARDANDO` após o fim do expediente (ou de dias anteriores) passam a `DESCARTADA` (RN08).

## 2. Diagrama de Sequência — Emissão e Chamada de Senha

Mostra a interação entre os três agentes do sistema (AC, AA, AS) e os componentes técnicos.

```mermaid
sequenceDiagram
    actor AC as Cliente (AC)
    participant Totem
    participant API as Backend / API REST
    participant DB as MySQL

    actor AA as Atendente (AA)
    participant Guiche as Guichê
    participant Painel as Painel Público

    AC->>Totem: Escolhe tipo de atendimento (SP/SE/SG)
    Totem->>API: POST /senhas { tipo }
    API->>DB: INSERT INTO senhas (status = AGUARDANDO)
    DB-->>API: senha criada
    API-->>Totem: código da senha (ex: SP003)

    AA->>Guiche: Clica em "Chamar próxima"
    Guiche->>API: POST /fila/proxima
    API->>DB: SELECT fila (AGUARDANDO) + regra de prioridade
    API->>DB: UPDATE status = CHAMADA
    DB-->>API: senha chamada
    API-->>Guiche: código + status CHAMADA

    Painel->>API: GET /fila/historico (a cada atualização)
    API->>DB: SELECT últimas 5 chamadas
    DB-->>API: histórico
    API-->>Painel: lista de senhas chamadas
```

## 3. Diagrama de Sequência — Login e Relatórios

```mermaid
sequenceDiagram
    actor AA as Atendente (AA)
    participant Front as Frontend (React)
    participant API as Backend / API REST
    participant DB as MySQL

    AA->>Front: Abre GUICHÊ ou RELATÓRIOS
    Front->>Front: Não há sessão → exibe tela de Login
    AA->>Front: Informa usuário e senha
    Front->>API: POST /auth/login { usuario, senha }
    API->>DB: SELECT em atendentes WHERE usuario = ?
    DB-->>API: registro (senha_hash, ativo)
    API->>API: bcrypt.compare(senha, senha_hash)
    alt credenciais válidas
        API-->>Front: 200 { token (8h), atendente }
        Front->>Front: guarda o token na sessão e libera a tela
        AA->>Front: Consulta relatório (data inicial e final)
        Front->>API: GET /relatorios?dataInicial&dataFinal (Bearer token)
        API->>DB: SELECT COUNT/SUM em senhas no período
        DB-->>API: indicadores
        API-->>Front: indicadores
    else credenciais inválidas
        API-->>Front: 401 "Usuário ou senha inválidos."
    end
    AA->>Front: Clica em SAIR
    Front->>Front: apaga o token e volta ao Totem
```

As rotas `POST /fila/proxima`, `/fila/rechamar`, `/fila/iniciar`, `/fila/finalizar` e `GET /relatorios` exigem o token (`Authorization: Bearer ...`). Sem token válido, o backend responde `401`. Totem, Painel Público e as consultas públicas continuam sem login.

## 4. Diagrama de Componentes — Arquitetura do Sistema

```mermaid
flowchart LR
    subgraph Frontend [Frontend React]
        Totem
        Guiche[Guichê]
        Painel[Painel Público]
        Login[Login]
        Relatorios[Relatórios]
    end

    subgraph Backend [Backend Node.js + Express]
        API[API REST]
    end

    DB[(MySQL 8.0)]

    Totem -->|fetch| API
    Guiche -->|fetch| API
    Painel -->|fetch| API
    Login -->|fetch| API
    Relatorios -->|fetch + token| API
    API --> DB
```

Cada tela do frontend se comunica com o backend de forma independente, via `fetch`, consumindo os mesmos endpoints REST descritos no README principal do projeto.

## 5. Legenda dos agentes (conforme especificação do sistema)

| Sigla | Agente | Papel |
|---|---|---|
| AS | Agente Sistema | O backend (Node.js + Express) e o banco de dados (MySQL) — processa regras, persiste dados e responde às requisições. |
| AA | Agente Atendente | Pessoa que opera a tela do Guichê: chama, rechama, inicia e finaliza atendimentos. |
| AC | Agente Cliente | Pessoa que interage com o Totem para emitir sua senha e acompanha o Painel Público. |
