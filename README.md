# FinanceAI

Organizador financeiro familiar do Projeto Integrador Extensionista II de ADS. O MVP inclui cadastro e autenticação de usuários, lançamentos de receitas e despesas, categorias pessoais, painel, histórico com filtros e relatório mensal com opção de salvar em PDF.

O escopo e o MER vêm do PIE I. Esta implementação usa JavaScript com Vite+, Node.js com Express e MySQL/MariaDB, conforme a stack de referência do PIE II e a estrutura inicial deste repositório.

## Pré-requisitos

- Git, Node.js 22 ou superior e Vite+ (comando `vp`).
- MySQL 8 ou MariaDB com suporte a restrições `CHECK`. A opção MySQL do XAMPP também pode ser usada.

## Executar localmente

1. Clone o repositório e instale as dependências.

   ```powershell
   git clone https://github.com/phNaka/PIE_2.git
   cd PIE_2
   vp install
   ```

2. Inicie o MySQL/MariaDB. Abra o cliente do banco a partir da raiz do projeto e execute, nessa ordem.

   ```sql
   SOURCE database/schema.sql;
   SOURCE database/seed.sql;
   ```

   No phpMyAdmin, também é possível importar os dois arquivos na ordem acima. O schema recria a base `financeai` e apaga seus dados anteriores.

3. Crie o `.env` e gere um segredo.

   ```powershell
   Copy-Item .env.example .env
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

   Cole o resultado em `JWT_SECRET` no `.env`. Ajuste `DB_USER`, `DB_PASSWORD` e `DB_PORT` conforme a instalação local. Os padrões são `127.0.0.1:3306` e banco `financeai`.

4. No primeiro terminal, execute `vp run api`. No segundo, execute `vp dev`. Abra [localhost:5173](http://localhost:5173). O proxy local encaminha `/api` para a porta 3000.

## Usuário de demonstração

| Campo  | Valor                    |
| ------ | ------------------------ |
| E-mail | `demo@financeai.example` |
| Senha  | `FinanceAI2026!`         |

Abra **Conta de demonstração** na tela de login para preencher os campos. O histórico contém exemplos fictícios de novembro de 2026. Selecione esse mês no relatório para conferi-los. Contas criadas pela interface começam com o catálogo padrão e um histórico vazio.

Para testar o relatório, crie um lançamento e selecione o mês correspondente. **Salvar como PDF** abre o diálogo de impressão do navegador. Selecione a opção **Salvar como PDF** como destino.

## API e verificação

- `GET /api/health` verifica o serviço e a conexão com o banco.
- `POST /api/auth/cadastro` cria uma conta e `POST /api/auth/login` emite o JWT.
- Rotas de sessão, categorias, lançamentos e resumo exigem `Authorization: Bearer <token>`. A API usa a conta autenticada para filtrar seus registros.
- O contrato completo está em [openapi.yaml](openapi.yaml). As requisições para teste manual estão em [api.http](api.http).
- Execute `vp check` para verificar o código e `vp build` para gerar o frontend em `dist/`.

## Backup local

```powershell
mysqldump -u root -p --result-file=backup-financeai.sql financeai
Get-Content -Raw backup-financeai.sql | mysql -u root -p financeai
```

A restauração deve ser feita na base de destino já criada. O Git ignora `.env` e `backup*.sql`.
