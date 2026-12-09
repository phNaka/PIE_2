-- PIE2 - FinanceAI · seed.sql
-- Dados de exemplo, rode depois de schema.sql

SET NAMES utf8mb4;
USE financeai;
START TRANSACTION;

INSERT INTO categoria (nome, tipo) VALUES
    ('Salário', 'receita'),
    ('Freelance', 'receita'),
    ('Investimentos', 'receita'),
    ('Aluguel recebido', 'receita'),
    ('Outras receitas', 'receita'),
    ('Moradia', 'despesa'),
    ('Alimentação', 'despesa'),
    ('Transporte', 'despesa'),
    ('Saúde', 'despesa'),
    ('Educação', 'despesa'),
    ('Lazer', 'despesa'),
    ('Serviços e contas', 'despesa');

-- A senha FinanceAI2026! destina-se à conta local de demonstração.
SET @hash_demo = '$2b$12$AFdGHJUVzfaNrp6tMOqK4..xlIVCmvjwT5NZbpYklLlL0YwTSxh6m';
INSERT INTO usuario (nome, email, senha_hash, data_cadastro, ativo) VALUES
    ('Mariana Silva', 'demo@financeai.example', @hash_demo, '2026-01-10', TRUE),
    ('Lucas Oliveira', 'lucas@example.com', @hash_demo, '2026-02-15', FALSE),
    ('Fernanda Costa', 'fernanda@example.com', @hash_demo, '2026-03-20', FALSE),
    ('Pedro Santos', 'pedro@example.com', @hash_demo, '2026-04-05', FALSE),
    ('Juliana Almeida', 'juliana@example.com', @hash_demo, '2026-05-12', FALSE);

INSERT INTO receita (id_usuario, id_categoria, descricao, valor, data_receita) VALUES
    (1, 1, 'Salário de novembro', 5200.00, '2026-11-05'),
    (1, 2, 'Projeto de design', 850.00, '2026-11-12'),
    (1, 3, 'Rendimento de aplicação', 125.50, '2026-11-20'),
    (2, 1, 'Salário de novembro', 3800.00, '2026-11-05'),
    (2, 2, 'Desenvolvimento de site', 1200.00, '2026-11-15'),
    (2, 5, 'Venda de bicicleta', 450.00, '2026-11-21'),
    (3, 1, 'Salário de novembro', 6800.00, '2026-11-05'),
    (3, 4, 'Aluguel de apartamento', 1500.00, '2026-11-10'),
    (3, 3, 'Rendimento de investimentos', 280.75, '2026-11-22'),
    (4, 1, 'Salário de novembro', 2900.00, '2026-11-05'),
    (4, 2, 'Serviço de manutenção', 600.00, '2026-11-14'),
    (4, 5, 'Venda de móveis usados', 350.00, '2026-11-23'),
    (5, 1, 'Salário de novembro', 4600.00, '2026-11-05'),
    (5, 2, 'Consultoria particular', 950.00, '2026-11-16'),
    (5, 3, 'Rendimento de renda fixa', 180.20, '2026-11-24');

INSERT INTO despesa (id_usuario, id_categoria, descricao, valor, data_despesa) VALUES
    (1, 6, 'Aluguel residencial', 1500.00, '2026-11-06'),
    (1, 7, 'Compras de supermercado', 680.35, '2026-11-08'),
    (1, 8, 'Combustível', 250.00, '2026-11-10'),
    (1, 9, 'Plano de saúde', 420.00, '2026-11-15'),
    (1, 11, 'Cinema e restaurante', 185.90, '2026-11-21'),
    (2, 6, 'Aluguel residencial', 1100.00, '2026-11-06'),
    (2, 7, 'Compras de supermercado', 540.80, '2026-11-09'),
    (2, 8, 'Transporte público', 220.00, '2026-11-10'),
    (2, 10, 'Mensalidade da faculdade', 490.00, '2026-11-12'),
    (2, 12, 'Internet residencial', 109.90, '2026-11-18'),
    (3, 6, 'Prestação do financiamento', 2100.00, '2026-11-07'),
    (3, 7, 'Compras de supermercado', 920.45, '2026-11-09'),
    (3, 9, 'Consulta médica', 350.00, '2026-11-13'),
    (3, 12, 'Conta de energia', 285.70, '2026-11-17'),
    (3, 11, 'Passeio em família', 480.00, '2026-11-22'),
    (4, 6, 'Aluguel residencial', 950.00, '2026-11-06'),
    (4, 7, 'Compras de supermercado', 450.60, '2026-11-08'),
    (4, 8, 'Combustível', 180.00, '2026-11-11'),
    (4, 12, 'Conta de água', 85.40, '2026-11-16'),
    (4, 10, 'Curso profissionalizante', 199.90, '2026-11-20'),
    (5, 6, 'Aluguel residencial', 1300.00, '2026-11-06'),
    (5, 7, 'Compras de supermercado', 710.25, '2026-11-09'),
    (5, 9, 'Medicamentos', 145.80, '2026-11-12'),
    (5, 10, 'Curso de idiomas', 320.00, '2026-11-18'),
    (5, 11, 'Restaurante', 210.50, '2026-11-25');

INSERT INTO meta_financeira (id_usuario, descricao, valor_meta, prazo, status_meta) VALUES
    (1, 'Montar reserva de emergência', 15000.00, '2027-12-31', 'Em andamento'),
    (1, 'Comprar notebook', 4500.00, '2027-03-31', 'Em andamento'),
    (2, 'Comprar motocicleta', 12000.00, '2027-10-31', 'Em andamento'),
    (2, 'Quitar dívida do cartão', 1800.00, '2026-10-31', 'Concluída'),
    (3, 'Entrada de imóvel', 80000.00, '2028-12-31', 'Em andamento'),
    (3, 'Viagem internacional', 18000.00, '2027-07-31', 'Em andamento'),
    (4, 'Criar reserva financeira', 6000.00, '2027-12-31', 'Em andamento'),
    (4, 'Comprar celular', 2200.00, '2026-09-30', 'Cancelada'),
    (5, 'Fazer pós-graduação', 12000.00, '2027-08-31', 'Em andamento'),
    (5, 'Comprar móveis', 5000.00, '2026-11-20', 'Concluída');

COMMIT;
