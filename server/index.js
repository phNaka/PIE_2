import "dotenv/config";
import express from "express";
import db from "./db.js";
import auth, { autenticar } from "./auth.js";
import categorias from "./routes/categorias.js";
import financas from "./routes/financas.js";
const app = express();
app.use(express.json());
app.get("/api/health", async (req, res) => {
  let banco = "ok";
  try {
    await db.query("SELECT 1");
  } catch {
    banco = "sem conexão";
  }
  res.json({
    status: "ok",
    banco,
    app: "FinanceAI",
    hora: new Date().toISOString(),
  });
});
app.use("/api/auth", auth);
app.use("/api/categorias", autenticar, categorias);
app.use("/api/financas", autenticar, financas);
app.use("/api", (_req, res) => res.status(404).json({ erro: "Rota não encontrada" }));
// Tratamento final de erros: qualquer erro não tratado nas rotas chega aqui.
app.use((erro, req, res, _next) => {
  if (erro.type === "entity.parse.failed") {
    return res.status(400).json({ erro: "JSON inválido no corpo da requisição" });
  }
  console.error(erro);
  res.status(500).json({ erro: "Erro interno no servidor" });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, "127.0.0.1", () => {
  console.log(`API rodando em http://127.0.0.1:${PORT}`);
});
