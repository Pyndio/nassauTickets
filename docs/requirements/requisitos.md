# Requisitos — Nassau Tickets

Sistema de controle de atendimento de um Laboratório de Análises Clínicas.
Baseado no documento "Sistema para controle de atendimento" e na atividade do projeto.

## 1. Agentes

| Sigla | Agente | Papel |
|---|---|---|
| AS | Agente Sistema | Executa as ações do sistema, emite senhas, grava no MySQL e atualiza o painel. |
| AA | Agente Atendente | Autentica-se, chama o próximo, inicia e finaliza o atendimento e consulta relatórios. |
| AC | Agente Cliente | Anônimo: retira a senha no totem e acompanha o painel. |

Tipos de senha: **SP** (Prioritária), **SE** (Retirada de Exames) e **SG** (Geral).

## 2. Requisitos funcionais

| ID | Requisito |
|---|---|
| RF01 | O AC deve poder emitir uma senha SP, SE ou SG no totem, sem login. |
| RF02 | Cada senha deve ter o código `YYMMDD-PPSQ` (ex.: `261129-SP001`). |
| RF03 | O sistema deve manter uma fila de espera, organizada por tipo e ordem de emissão. |
| RF04 | O AA deve poder chamar a próxima senha, respeitando a prioridade `[SP] → [SE|SG] → [SP] → [SE|SG]`. |
| RF05 | O AA deve poder chamar novamente uma senha. Após a segunda chamada sem comparecimento, ela passa a `NÃO COMPARECEU`. |
| RF06 | O AA deve poder iniciar o atendimento da senha chamada. |
| RF07 | O AA deve poder finalizar o atendimento. |
| RF08 | O painel público deve mostrar a senha chamada e as 5 últimas chamadas, sem exibir a próxima senha. |
| RF09 | O AA deve fazer login para acessar o Guichê e os Relatórios, e poder encerrar a sessão. Totem e Painel são públicos. |
| RF10 | O sistema deve gerar relatórios diário e mensal (ou por período) com o quantitativo de senhas emitidas e atendidas, geral e por prioridade. |
| RF11 | O sistema deve gerar o relatório detalhado: senha, tipo, data/hora de emissão, data/hora do atendimento e guichê (em branco se não atendida). |
| RF12 | O sistema deve calcular o tempo médio de atendimento (geral e por tipo). |
| RF13 | O sistema deve gerar o relatório de auditoria: atendente, guichê, senha, 1ª chamada, 2ª chamada, início e fim do atendimento. |
| RF14 | O sistema deve respeitar o expediente (padrão 7h às 17h) e descartar as senhas que sobrarem na fila. |

## 3. Requisitos não funcionais

| ID | Categoria | Requisito |
|---|---|---|
| RNF01 | Segurança | Senhas de atendentes armazenadas com hash bcrypt; login por token (JWT) com validade de 8 horas; rotas de atendimento e relatórios exigem token. |
| RNF02 | Segurança | Consultas SQL parametrizadas (sem concatenar dados do usuário); segredos no `backend/.env`, que não vai para o GitHub. |
| RNF03 | Segurança | Não há cadastro público: atendentes são criados por script no servidor. |
| RNF04 | Auditoria | Cada chamada registra atendente, guichê e horários (1ª chamada, 2ª chamada, início e fim). |
| RNF05 | Usabilidade e acessibilidade | Interface em contraste alto, fontes grandes e botões amplos, adequada ao totem. Recursos adicionais de acessibilidade (leitor de tela, ajuste de fonte) estão previstos para evolução. |
| RNF06 | Disponibilidade | Se o backend ou o banco estiver indisponível, o frontend informa "Não foi possível conectar ao servidor". Recuperação automática avançada não foi implementada. |
| RNF07 | Desempenho | Consultas simples sobre uma única tabela; relatórios limitados a 2000 linhas por consulta. |
| RNF08 | Compatibilidade | MySQL 8.0, Node.js LTS com Express e React, conforme a infraestrutura do laboratório. |
| RNF09 | LGPD | O cliente é anônimo: nenhum dado pessoal de clientes é coletado. De atendentes são guardados apenas nome, usuário e hash da senha. |
| RNF10 | Concorrência | O sistema impede duas senhas em atendimento ao mesmo tempo. O tratamento avançado de vários atendentes simultâneos não foi implementado. |

## 4. Regras de negócio

| ID | Regra |
|---|---|
| RN01 | Existem três tipos de senha: SP, SE e SG. |
| RN02 | A ordem de atendimento segue `[SP] → [SE|SG] → [SP] → [SE|SG]`; se uma fila estiver vazia, o sistema escolhe a próxima respeitando a prioridade. |
| RN03 | Qualquer guichê pode atender qualquer tipo de senha. |
| RN04 | Uma senha só pode ser rechamada se estiver `CHAMADA` ou `CHAMADA NOVAMENTE`. Após a segunda chamada sem comparecimento, vira `NÃO COMPARECEU`. |
| RN05 | Uma senha só pode iniciar atendimento se estiver `CHAMADA` ou `CHAMADA NOVAMENTE`. |
| RN06 | Uma senha só pode ser finalizada se estiver `EM ATENDIMENTO`. |
| RN07 | O painel exibe as 5 últimas senhas chamadas e nunca a próxima. |
| RN08 | O expediente vai das 7h às 17h: fora dele não se emitem nem se chamam senhas. Atendimentos iniciados devem ser concluídos. Senhas que sobrarem na fila são descartadas (`DESCARTADA`). |
| RN09 | O código segue `YYMMDD-PPSQ`: ano, mês e dia da emissão, tipo (2 letras) e sequência de 3 dígitos por tipo, com reinício diário. |
| RN10 | O Guichê e os Relatórios só podem ser usados por atendente autenticado. |

## 5. Máquina de estados da senha

`EMITIDA` → `AGUARDANDO` → `CHAMADA` → `CHAMADA NOVAMENTE` → `EM ATENDIMENTO` → `ATENDIDA`, com os desvios `NÃO COMPARECEU` (após as chamadas) e `DESCARTADA` (fim do expediente).
`EMITIDA` é o instante da emissão: no banco a senha já é gravada como `AGUARDANDO`. Diagrama em `docs/models/uml/`.

## 6. Casos de uso

| ID | Caso de uso | Agente | Resumo |
|---|---|---|---|
| UC01 | Emitir senha | AC | Escolhe o tipo no totem e recebe o código. |
| UC02 | Acompanhar painel | AC | Vê a senha chamada e as 5 últimas. |
| UC03 | Autenticar | AA | Informa usuário e senha; recebe sessão de 8 horas. |
| UC04 | Chamar próxima | AA | O sistema escolhe a senha pela regra de prioridade e registra guichê e atendente. |
| UC05 | Chamar novamente | AA | Repete a chamada; na segunda sem resposta, marca `NÃO COMPARECEU`. |
| UC06 | Iniciar atendimento | AA | Registra o horário de início. |
| UC07 | Finalizar atendimento | AA | Registra o horário de fim e marca `ATENDIDA`. |
| UC08 | Consultar relatórios | AA | Escolhe o período (ou diário/mensal) e vê quantitativos, detalhado, tempo médio e auditoria. |

## 7. Fora do escopo desta entrega

Áudio nas chamadas e "Última chamada", tratamento avançado de concorrência entre vários atendentes, proposta de desempenho e estratégias de recuperação de desastres (desafios opcionais da especificação).
