-- ==========================================================
-- ATUALIZAÇÃO PARA BANCOS QUE JÁ EXISTIAM (rodar UMA ÚNICA VEZ)
-- Não apaga nenhuma senha: só aumenta a coluna do código, acrescenta
-- o estado DESCARTADA e cria as colunas usadas nos relatórios.
-- Pré-requisito: a tabela atendentes já deve existir.
-- Em banco novo NÃO use este arquivo: use nassau_tickets.sql.
-- ==========================================================
USE nassau_tickets;

ALTER TABLE senhas
    MODIFY codigo VARCHAR(20) NOT NULL,
    MODIFY status ENUM(
        'AGUARDANDO',
        'CHAMADA',
        'CHAMADA NOVAMENTE',
        'EM ATENDIMENTO',
        'ATENDIDA',
        'NÃO COMPARECEU',
        'DESCARTADA'
    ) NOT NULL DEFAULT 'AGUARDANDO',
    ADD COLUMN guiche VARCHAR(20) NULL,
    ADD COLUMN atendente_id INT NULL,
    ADD COLUMN data_primeira_chamada DATETIME NULL,
    ADD COLUMN data_segunda_chamada DATETIME NULL,
    ADD COLUMN data_inicio_atendimento DATETIME NULL,
    ADD COLUMN data_fim_atendimento DATETIME NULL,
    ADD CONSTRAINT fk_senhas_atendente
        FOREIGN KEY (atendente_id) REFERENCES atendentes(id);

DESCRIBE senhas;
