import { Router } from "express";
import db from "../db.js";
import { texto, tipoValido } from "../validacao.js";

const router = Router();

router.param("id", (req, res, next, valor) => {
  const id = Number(valor);
  if (!/^[1-9]\d*$/.test(valor) || id > 2_147_483_647) {
    return res.status(400).json({ erro: "Identificador de categoria inválido." });
  }
  req.idCategoria = id;
  return next();
});

router.get("/", async (req, res) => {
  const [categorias] = await db.execute(
    `SELECT id_categoria, nome, tipo, id_usuario IS NOT NULL AS personalizada
     FROM categoria
     WHERE id_usuario IS NULL OR id_usuario = ?
     ORDER BY tipo, nome, id_categoria`,
    [req.usuario.id_usuario],
  );
  res.json(categorias);
});

router.post("/", async (req, res) => {
  const nome = texto(req.body?.nome);
  const tipo = req.body?.tipo;
  if (!nome || nome.length > 100 || !tipoValido(tipo)) {
    return res
      .status(400)
      .json({ erro: "Informe um nome de até 100 caracteres e um tipo válido." });
  }
  try {
    const [resultado] = await db.execute(
      "INSERT INTO categoria (nome, tipo, id_usuario) VALUES (?, ?, ?)",
      [nome, tipo, req.usuario.id_usuario],
    );
    return res.status(201).json({ id_categoria: resultado.insertId, nome, tipo, personalizada: 1 });
  } catch (erro) {
    if (erro.code === "ER_DUP_ENTRY")
      return res.status(409).json({ erro: "Categoria já cadastrada." });
    throw erro;
  }
});

router.put("/:id", async (req, res) => {
  const nome = texto(req.body?.nome);
  if (!nome || nome.length > 100) {
    return res.status(400).json({ erro: "Informe um nome de até 100 caracteres." });
  }
  try {
    const [resultado] = await db.execute(
      "UPDATE categoria SET nome = ? WHERE id_categoria = ? AND id_usuario = ?",
      [nome, req.idCategoria, req.usuario.id_usuario],
    );
    if (!resultado.affectedRows)
      return res.status(404).json({ erro: "Categoria pessoal não encontrada." });
    return res.status(204).end();
  } catch (erro) {
    if (erro.code === "ER_DUP_ENTRY")
      return res.status(409).json({ erro: "Categoria já cadastrada." });
    throw erro;
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const [resultado] = await db.execute(
      "DELETE FROM categoria WHERE id_categoria = ? AND id_usuario = ?",
      [req.idCategoria, req.usuario.id_usuario],
    );
    if (!resultado.affectedRows)
      return res.status(404).json({ erro: "Categoria pessoal não encontrada." });
    return res.status(204).end();
  } catch (erro) {
    if (erro.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({ erro: "Esta categoria tem lançamentos vinculados." });
    }
    throw erro;
  }
});

export default router;
