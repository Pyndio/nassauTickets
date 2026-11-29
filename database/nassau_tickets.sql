CREATE DATABASE IF NOT EXISTS nassau_tickets;

USE nassau_tickets;

-- ==========================================
-- ATENDENTES (login)
-- ==========================================
CREATE TABLE IF NOT EXISTS atendentes (
    id INT AUTO_INCREMENT PRIMARY KEY,

    nome VARCHAR(120) NOT NULL,

    usuario VARCHAR(60) NOT NULL UNIQUE,

    -- hash bcrypt da senha (nunca a senha em texto puro)
    senha_hash VARCHAR(255) NOT NULL,

    ativo TINYINT(1) NOT NULL DEFAULT 1,

    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- SENHAS
-- ==========================================
CREATE TABLE IF NOT EXISTS senhas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    -- formato YYMMDD-PPSQ  (ex.: 261128-SP001)
    codigo VARCHAR(20) NOT NULL,

    tipo ENUM('SP', 'SE', 'SG') NOT NULL,

    status ENUM(
        'AGUARDANDO',
        'CHAMADA',
        'CHAMADA NOVAMENTE',
        'EM ATENDIMENTO',
        'ATENDIDA',
        'NÃO COMPARECEU',
        'DESCARTADA'
    ) NOT NULL DEFAULT 'AGUARDANDO',

    numero_chamadas INT NOT NULL DEFAULT 0,

    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    data_ultima_chamada DATETIME NULL,

    -- dados para relatório detalhado, tempo médio e auditoria
    guiche VARCHAR(20) NULL,
    atendente_id INT NULL,
    data_primeira_chamada DATETIME NULL,
    data_segunda_chamada DATETIME NULL,
    data_inicio_atendimento DATETIME NULL,
    data_fim_atendimento DATETIME NULL,

    CONSTRAINT fk_senhas_atendente
        FOREIGN KEY (atendente_id) REFERENCES atendentes(id)
);
