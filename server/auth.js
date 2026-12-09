import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";
import { emailValido, texto } from "./validacao.js";

const router = Router();
const segredo = process.env.JWT_SECRET;
const expiracao = process.env.JWT_EXPIRES_IN || "8h";
const emissor = "financeai";

if (!segredo || segredo.length < 32) {
  throw new Error("Defina JWT_SECRET no .env com pelo menos 32 caracteres.");
}

const hashDeComparacao = await bcrypt.hash("financeai-verificacao", 12);

function lerCredenciais(corpo = {}) {
  return {
    email: texto(corpo?.email).toLowerCase(),
    senha: typeof corpo?.senha === "string" ? corpo.senha : "",
  };
}

router.post("/cadastro", async (req, res) => {
  const nome = texto(req.body?.nome);
  const { email, senha } = lerCredenciais(req.body);
  if (!nome || nome.length > 150 || !emailValido(email)) {
    return res
      .status(400)
      .json({ erro: "Informe um nome de até 150 caracteres e um e-mail válido." });
  }
  if (senha.length < 8 || Buffer.byteLength(senha, "utf8") > 72) {
    return res
      .status(400)
      .json({ erro: "A senha deve ter pelo menos 8 caracteres e até 72 bytes." });
  }
  try {
    const hash = await bcrypt.hash(senha, 12);
    await db.execute(
      "INSERT INTO usuario (nome, email, senha_hash, data_cadastro) VALUES (?, ?, ?, CURRENT_DATE)",
      [nome, email, hash],
    );
    return res.status(201).json({ nome, email });
  } catch (erro) {
    if (erro.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }
    throw erro;
  }
});

router.post("/login", async (req, res) => {
  const { email, senha } = lerCredenciais(req.body);
  if (!emailValido(email) || !senha || Buffer.byteLength(senha, "utf8") > 72) {
    return res.status(400).json({ erro: "Informe e-mail e senha válidos." });
  }
  const [[usuario]] = await db.execute(
    "SELECT id_usuario, senha_hash, ativo FROM usuario WHERE email = ?",
    [email],
  );
  const confere = await bcrypt.compare(senha, usuario?.senha_hash ?? hashDeComparacao);
  if (!usuario?.ativo || !confere) {
    return res.status(401).json({ erro: "E-mail ou senha inválidos." });
  }
  const token = jwt.sign({}, segredo, {
    algorithm: "HS256",
    issuer: emissor,
    subject: String(usuario.id_usuario),
    expiresIn: expiracao,
  });
  return res.json({ token });
});

export async function autenticar(req, res, next) {
  const [tipo, token, extra] = (req.get("Authorization") || "").split(" ");
  if (tipo?.toLowerCase() !== "bearer" || !token || extra !== undefined) {
    return res.status(401).json({ erro: "Entre para acessar o FinanceAI." });
  }
  let id;
  try {
    const dados = jwt.verify(token, segredo, { algorithms: ["HS256"], issuer: emissor });
    id = Number(dados.sub);
    if (!Number.isSafeInteger(id) || id < 1) throw new Error("Identificador inválido");
  } catch {
    return res.status(401).json({ erro: "Sessão inválida ou expirada. Entre novamente." });
  }
  const [[usuario]] = await db.execute(
    "SELECT id_usuario, nome, email FROM usuario WHERE id_usuario = ? AND ativo = TRUE",
    [id],
  );
  if (!usuario) return res.status(401).json({ erro: "Conta indisponível." });
  req.usuario = usuario;
  return next();
}

router.get("/sessao", autenticar, (req, res) => res.json(req.usuario));

export default router;
