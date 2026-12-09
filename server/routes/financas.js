import { Router } from "express";
import db from "../db.js";
import { dataValida, texto, tipoValido, valorMonetario } from "../validacao.js";

const router = Router();
const tipos = ["receita", "despesa"];

function lerFiltros({ inicio, fim, tipo }) {
  if ((inicio !== undefined && !dataValida(inicio)) || (fim !== undefined && !dataValida(fim))) {
    return { erro: "Informe datas válidas no formato AAAA-MM-DD." };
  }
  if (inicio && fim && inicio > fim) return { erro: "A data inicial deve vir antes da final." };
  if (tipo !== undefined && !tipoValido(tipo)) return { erro: "Tipo de lançamento inválido." };
  return { inicio, fim, tipo };
}

function consultaLancamentos(usuario, { inicio, fim, tipo }) {
  const parametros = [];
  const consulta = (tipoAtual) => {
    const filtros = ["l.id_usuario = ?"];
    parametros.push(usuario);
    if (inicio) {
      filtros.push(`l.data_${tipoAtual} >= ?`);
      parametros.push(inicio);
    }
    if (fim) {
      filtros.push(`l.data_${tipoAtual} <= ?`);
      parametros.push(fim);
    }
    return `SELECT l.id_${tipoAtual} AS id, '${tipoAtual}' AS tipo, l.descricao,
              l.valor, l.data_${tipoAtual} AS data, c.id_categoria, c.nome AS categoria
            FROM ${tipoAtual} l JOIN categoria c ON c.id_categoria = l.id_categoria
            WHERE ${filtros.join(" AND ")}`;
  };
  return { sql: (tipo ? [tipo] : tipos).map(consulta).join(" UNION ALL "), parametros };
}

router.get("/lancamentos", async (req, res) => {
  const filtros = lerFiltros(req.query);
  if (filtros.erro) return res.status(400).json({ erro: filtros.erro });
  const pagina = Number(req.query.pagina ?? 1);
  if (!Number.isInteger(pagina) || pagina < 1 || pagina > 1_000_000) {
    return res.status(400).json({ erro: "Página inválida." });
  }
  const limite = 25;
  const { sql, parametros } = consultaLancamentos(req.usuario.id_usuario, filtros);
  const [linhas] = await db.execute(`${sql} ORDER BY data DESC, tipo, id DESC LIMIT ? OFFSET ?`, [
    ...parametros,
    limite + 1,
    (pagina - 1) * limite,
  ]);
  return res.json({ itens: linhas.slice(0, limite), pagina, temMais: linhas.length > limite });
});

router.post("/lancamentos", async (req, res) => {
  const { tipo, id_categoria, data } = req.body ?? {};
  const descricao = texto(req.body?.descricao);
  const valor = valorMonetario(req.body?.valor);
  if (!tipoValido(tipo) || !Number.isSafeInteger(id_categoria) || id_categoria < 1) {
    return res.status(400).json({ erro: "Selecione o tipo e a categoria do lançamento." });
  }
  if (!descricao || descricao.length > 255 || !dataValida(data) || !valor) {
    return res.status(400).json({
      erro: "Informe uma descrição de até 255 caracteres, uma data válida e um valor positivo com até duas casas decimais.",
    });
  }
  const idUsuario = req.usuario.id_usuario;
  const [resultado] = await db.execute(
    `INSERT INTO ${tipo} (id_usuario, id_categoria, descricao, valor, data_${tipo})
     SELECT ?, id_categoria, ?, ?, ? FROM categoria
     WHERE id_categoria = ? AND tipo = ? AND (id_usuario IS NULL OR id_usuario = ?)`,
    [idUsuario, descricao, valor, data, id_categoria, tipo, idUsuario],
  );
  if (!resultado.affectedRows) {
    return res
      .status(400)
      .json({ erro: "Selecione uma categoria disponível para este tipo de lançamento." });
  }
  return res
    .status(201)
    .json({ id: resultado.insertId, tipo, id_categoria, descricao, valor, data });
});

router.get("/resumo", async (req, res) => {
  const filtros = lerFiltros(req.query);
  if (filtros.erro) return res.status(400).json({ erro: filtros.erro });
  const { sql, parametros } = consultaLancamentos(req.usuario.id_usuario, filtros);
  const [grupos] = await db.execute(
    `SELECT DATE_FORMAT(data, '%Y-%m') AS mes, tipo, id_categoria, categoria,
            SUM(valor) AS total, COUNT(*) AS quantidade
     FROM (${sql}) AS lancamentos
     GROUP BY mes, tipo, id_categoria, categoria
     ORDER BY mes, tipo, categoria`,
    parametros,
  );
  return res.json(grupos);
});

export default router;
