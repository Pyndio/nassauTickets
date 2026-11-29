CREATE DATABASE IF NOT EXISTS nassau_tickets;

USE nassau_tickets;

CREATE TABLE IF NOT EXISTS senhas (
    id INT AUTO_INCREMENT PRIMARY KEY,

    codigo VARCHAR(10) NOT NULL,

    tipo ENUM('SP', 'SE', 'SG') NOT NULL,

    status ENUM(
        'AGUARDANDO',
        'CHAMADA',
        'CHAMADA NOVAMENTE',
        'EM ATENDIMENTO',
        'ATENDIDA',
        'NÃO COMPARECEU'
    ) NOT NULL DEFAULT 'AGUARDANDO',

    numero_chamadas INT NOT NULL DEFAULT 0,

    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    data_ultima_chamada DATETIME NULL
);

-- ==========================================
-- LOGIN: atendentes (pode rodar de novo sem apagar nada)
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
