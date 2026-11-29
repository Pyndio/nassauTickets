# Mockups — Nassau Tickets

## 1. Sobre este documento

Este arquivo apresenta os wireframes funcionais das telas do sistema (Totem, Guichê, Painel Público, Login e Relatórios), refletindo exatamente os componentes e ações implementados em `frontend/src/App.jsx` e nas páginas `Totem`, `Guiche` e `PainelPublico`.

> Imagens de alta fidelidade (protótipo visual) podem ser adicionadas nesta pasta futuramente. Este documento serve como referência funcional de cada tela enquanto isso.

## 2. Tela Totem

Usada pelo Cliente (AC) para emitir a senha.

```
┌───────────────────────────────────────┐
│              NASSAU TICKETS            │
│                                         │
│         Escolha seu atendimento        │
│                                         │
│   [ SP - Prioritária ]                 │
│   [ SE - Retirada de exames ]          │
│   [ SG - Geral ]                       │
│                                         │
│   Senha gerada: SP003                  │
└───────────────────────────────────────┘
```

**Ações disponíveis:** escolher o tipo de senha (`gerarSenha(tipo)`), que dispara `POST /senhas` e exibe o código gerado na tela.

## 3. Tela Guichê

Usada pelo Atendente (AA) para controlar a fila e o atendimento.

```
┌───────────────────────────────────────┐
│                 GUICHÊ                 │
│                                         │
│  Fila de atendimento:                  │
│  SP002 - SE001 - SG003 - SG004         │
│                                         │
│  Senha em atendimento: 261129-SP001           │
│  Status: CHAMADA                       │
│                                         │
│  [ Chamar próxima ]                    │
│  [ Rechamar ]                          │
│  [ Iniciar atendimento ]               │
│  [ Finalizar atendimento ]             │
└───────────────────────────────────────┘
```

**Ações disponíveis:** `chamarProxima`, `rechamar`, `iniciarAtendimento`, `finalizarAtendimento` — cada uma chama sua respectiva rota (`POST /fila/...`) e atualiza a fila, o status e o histórico na tela.

**Regra visual importante:** os botões ficam habilitados/desabilitados de acordo com o `status` atual da senha (ex: "Chamar próxima" fica bloqueado enquanto já existir uma senha em atendimento), evitando ações fora de ordem.

## 4. Tela Painel Público

Usada pelo Cliente (AC) para acompanhar as chamadas, sem interação — somente leitura.

```
┌───────────────────────────────────────┐
│              PAINEL PÚBLICO            │
│                                         │
│           SENHA CHAMADA                │
│              261129-SP001                     │
│                                         │
│         Últimas chamadas:              │
│         🟡 261129-SP001                       │
│         🔴 SE003                       │
│         🔵 SG002                       │
│         🟡 SP002                       │
│         🔵 SG001                       │
└───────────────────────────────────────┘
```

**Dados exibidos:** `ultimaChamada` (a senha em atendimento no momento) e `historicoChamadas` (as últimas 5 senhas chamadas), ambos vindos do backend via `GET /fila/atendimento-atual` e `GET /fila/historico`.

**Regra importante (RN07):** o painel nunca exibe a *próxima* senha a ser chamada — apenas a que já foi chamada — porque uma nova senha pode ser emitida entre a finalização de um atendimento e o próximo acionamento do atendente.

## 5. Tela de Login (atendente)

Exibida ao tentar abrir **Guichê** ou **Relatórios** sem estar autenticado.

```
┌───────────────────────────────────────┐
│             NASSAU TICKETS             │
│        Acesso do atendente             │
│  Entre para acessar o guichê e os      │
│  relatórios.                           │
│                                         │
│  Usuário  [______________________]     │
│  Senha    [______________________]     │
│                                         │
│  (mensagem de erro, se houver)         │
│  [ Entrar ]                            │
└───────────────────────────────────────┘
```

**Ações:** `POST /auth/login`. Credenciais erradas mostram "Usuário ou senha inválidos.". Não há cadastro público.

## 6. Tela de Relatórios

Acessível apenas ao atendente autenticado.

```
┌──────────────────────────────────────────────────────────────────────┐
│ NASSAU TICKETS · Relatórios                                           │
│ Data inicial [__/__/____]  Data final [__/__/____]                    │
│ [ Consultar ] [ Relatório diário (hoje) ] [ Relatório mensal ]        │
│                                                                        │
│ Senhas emitidas      [Emitidas] [SP] [SE] [SG]                         │
│ Atendimentos         [Finalizados] [SP] [SE] [SG] [Não compareceram]   │
│                      [Descartadas] [Aguardando] [Em atendimento]       │
│ Tempo médio          [Geral] [SP] [SE] [SG]                            │
│                                                                        │
│ Relatório detalhado                                                    │
│ Senha | Tipo | Situação | Emissão | Atendimento | Guichê               │
│ ...                                                                    │
│                                                                        │
│ Relatório de auditoria                                                 │
│ Atendente | Guichê | Senha | 1ª chamada | 2ª chamada | Início | Fim    │
│ ...                                                                    │
└──────────────────────────────────────────────────────────────────────┘
```

**Ações:** `GET /relatorios?dataInicial=...&dataFinal=...` com o token do atendente. Os botões "diário" e "mensal" preenchem o período (hoje / mês atual) e consultam.

## 7. Navegação entre telas

```
┌──────────────────────────────────────────────────────────────┐
│  [ TOTEM ]  [ GUICHÊ ]  [ PAINEL ]  [ RELATÓRIOS ]  [ SAIR ] │
└──────────────────────────────────────────────────────────────┘
```

O botão **SAIR** só aparece com o atendente logado. Totem e Painel não exigem login.

As telas convivem no mesmo app React, alternadas por um menu simples no topo (`telaAtual`), sem necessidade de rotas separadas nesta fase do projeto.
