import { api, consulta } from "./api.js";
import {
  aoEnviar,
  botao,
  campo,
  centavos,
  dataVisivel,
  el,
  hoje,
  mensagem,
  mesRelativo,
  nomeMes,
  periodoMensal,
  reais,
  rotulos,
  siglaMes,
} from "./ui.js";

function cabecalho(titulo, descricao, acao) {
  return el(
    "header",
    { class: "cabecalho" },
    el("div", {}, el("h1", {}, titulo), el("p", {}, descricao)),
    acao,
  );
}

function resumo(grupos) {
  const totais = { receita: 0, despesa: 0 };
  for (const grupo of grupos) totais[grupo.tipo] += centavos(grupo.total);
  return totais;
}

function indicadores({ receita, despesa }) {
  return el(
    "section",
    { class: "indicadores", "aria-label": "Resumo financeiro" },
    [
      ["Receitas", receita, "receita", "↗"],
      ["Despesas", despesa, "despesa", "↘"],
      ["Saldo", receita - despesa, "saldo", "="],
    ].map(([nome, valor, tipo, sinal]) =>
      el(
        "article",
        { class: `cartao indicador ${tipo}` },
        el("span", { class: "sinal", "aria-hidden": true }, sinal),
        el("span", {}, nome),
        el("strong", {}, reais(valor / 100)),
      ),
    ),
  );
}

function grade(lancamentos) {
  if (!lancamentos.length) return el("p", { class: "vazio" }, "Nenhum lançamento neste período.");
  return el(
    "div",
    { class: "tabela" },
    el(
      "table",
      {},
      el(
        "thead",
        {},
        el(
          "tr",
          {},
          ["Descrição", "Categoria", "Data", "Valor"].map((titulo) =>
            el("th", { scope: "col" }, titulo),
          ),
        ),
      ),
      el(
        "tbody",
        {},
        lancamentos.map((item) =>
          el(
            "tr",
            {},
            el("th", { scope: "row" }, item.descricao),
            el("td", {}, item.categoria),
            el("td", {}, el("time", { datetime: item.data }, dataVisivel(item.data))),
            el(
              "td",
              { class: `valor ${item.tipo}` },
              `${item.tipo === "despesa" ? "−" : "+"} ${reais(item.valor)}`,
            ),
          ),
        ),
      ),
    ),
  );
}

function grafico(meses, grupos) {
  const dados = meses.map((mes) => resumo(grupos.filter((grupo) => grupo.mes === mes)));
  const maximo = Math.max(1, ...dados.flatMap(({ receita, despesa }) => [receita, despesa]));
  const barras = meses.map((mes, indice) => {
    const { receita, despesa } = dados[indice];
    const legenda = `${nomeMes(mes)}. Receitas: ${reais(receita / 100)}. Despesas: ${reais(despesa / 100)}.`;
    return el(
      "li",
      { title: legenda },
      el("span", { class: "sr-only" }, legenda),
      el(
        "div",
        { class: "barras", "aria-hidden": true },
        el("span", { class: "barra receita", style: `height:${(receita / maximo) * 100}%` }),
        el("span", { class: "barra despesa", style: `height:${(despesa / maximo) * 100}%` }),
      ),
      el("span", { class: "nome-mes", "aria-hidden": true }, siglaMes(mes)),
    );
  });
  return el(
    "section",
    { class: "cartao bloco" },
    el(
      "div",
      { class: "linha-titulo" },
      el("h2", {}, "Evolução mensal"),
      el(
        "div",
        { class: "legenda" },
        el("span", { class: "receita" }, "Receitas"),
        el("span", { class: "despesa" }, "Despesas"),
      ),
    ),
    el("ol", { class: "grafico", "aria-label": "Receitas e despesas por mês" }, barras),
  );
}

export async function painel(raiz, { usuario }) {
  const meses = Array.from({ length: 6 }, (_, indice) => mesRelativo(indice - 5));
  const filtros = { inicio: `${meses[0]}-01`, fim: periodoMensal(meses.at(-1)).fim };
  const titulo = cabecalho(
    "Visão geral",
    `Olá, ${usuario.nome.split(" ")[0]}. Confira os últimos seis meses.`,
    el("a", { href: "#/historico", class: "primario" }, "+ Novo lançamento"),
  );
  raiz.append(titulo, el("p", { class: "carregando", role: "status" }, "Carregando resumo…"));
  const [grupos, recentes] = await Promise.all([
    consulta("/financas/resumo", filtros),
    api("/financas/lancamentos"),
  ]);
  raiz.replaceChildren(
    titulo,
    indicadores(resumo(grupos)),
    grafico(meses, grupos),
    el(
      "section",
      { class: "cartao bloco" },
      el(
        "div",
        { class: "linha-titulo" },
        el("h2", {}, "Lançamentos recentes"),
        el("a", { class: "link", href: "#/historico" }, "Ver histórico"),
      ),
      grade(recentes.itens.slice(0, 5)),
    ),
  );
}

function seletorTipo(incluirTodos = false) {
  return el(
    "select",
    { name: "tipo", required: !incluirTodos },
    incluirTodos ? el("option", { value: "" }, "Todos os tipos") : null,
    el("option", { value: "receita" }, "Receita"),
    el("option", { value: "despesa" }, "Despesa"),
  );
}

function formularioLancamento(todas, aoSalvar, retorno) {
  const tipo = seletorTipo();
  const categoria = el("select", { name: "id_categoria", required: true });
  const preencherCategorias = () => {
    categoria.replaceChildren(
      el("option", { value: "" }, "Selecione"),
      ...todas
        .filter((item) => item.tipo === tipo.value)
        .map((item) => el("option", { value: item.id_categoria }, item.nome)),
    );
  };
  tipo.addEventListener("change", preencherCategorias);
  preencherCategorias();
  const form = el(
    "form",
    { class: "formulario" },
    campo("Tipo", tipo),
    campo("Categoria", categoria),
    campo("Descrição", el("input", { name: "descricao", required: true, maxlength: 255 })),
    campo(
      "Valor (R$)",
      el("input", {
        name: "valor",
        inputmode: "decimal",
        required: true,
        placeholder: "0,00",
        maxlength: 11,
      }),
    ),
    campo("Data", el("input", { name: "data", type: "date", value: hoje(), required: true })),
    el("button", { class: "primario", type: "submit" }, "Salvar lançamento"),
  );
  aoEnviar(form, async (campos) => {
    mensagem(retorno, "Salvando…");
    const dados = Object.fromEntries(campos);
    dados.id_categoria = Number(dados.id_categoria);
    try {
      await api("/financas/lancamentos", { metodo: "POST", dados });
      form.reset();
      preencherCategorias();
      await aoSalvar();
      mensagem(retorno, `${rotulos[dados.tipo]} registrada.`);
    } catch (erro) {
      mensagem(retorno, erro.message, true);
    }
  });
  return form;
}

export async function historico(raiz) {
  const titulo = cabecalho("Lançamentos", "Registre receitas e despesas e consulte seu histórico.");
  const retorno = el("p", { role: "status" });
  const listagem = el("div", { role: "region", "aria-label": "Resultados do histórico" });
  const paginaAtual = el("span", { class: "pagina-atual" });
  let filtros = {};
  let numeroPagina = 1;
  let requisicao = 0;
  const nav = el("div", { class: "paginacao", hidden: true });
  const anterior = botao("Anterior", () => carregar(numeroPagina - 1));
  const proxima = botao("Próxima", () => carregar(numeroPagina + 1));
  nav.append(anterior, paginaAtual, proxima);

  async function carregar(pagina = 1) {
    const id = ++requisicao;
    nav.hidden = true;
    listagem.replaceChildren(
      el("p", { class: "carregando", role: "status" }, "Carregando lançamentos…"),
    );
    try {
      const resultado = await consulta("/financas/lancamentos", { ...filtros, pagina });
      if (id !== requisicao) return;
      numeroPagina = resultado.pagina;
      listagem.replaceChildren(grade(resultado.itens));
      anterior.disabled = numeroPagina === 1;
      proxima.disabled = !resultado.temMais;
      paginaAtual.textContent = `Página ${numeroPagina}`;
      nav.hidden = numeroPagina === 1 && !resultado.temMais;
    } catch (erro) {
      if (id === requisicao)
        listagem.replaceChildren(el("p", { class: "mensagem erro", role: "alert" }, erro.message));
    }
  }

  raiz.append(titulo, el("p", { class: "carregando", role: "status" }, "Carregando categorias…"));
  const todas = await api("/categorias");
  const form = el(
    "form",
    { class: "formulario filtros" },
    campo("De", el("input", { name: "inicio", type: "date" })),
    campo("Até", el("input", { name: "fim", type: "date" })),
    campo("Tipo", seletorTipo(true)),
    el("button", { class: "secundario", type: "submit" }, "Filtrar"),
  );
  aoEnviar(form, async (campos) => {
    filtros = Object.fromEntries(campos);
    await carregar();
  });
  raiz.replaceChildren(
    titulo,
    el(
      "section",
      { class: "cartao bloco" },
      el("h2", {}, "Novo lançamento"),
      formularioLancamento(
        todas,
        () => {
          form.reset();
          filtros = {};
          return carregar();
        },
        retorno,
      ),
      retorno,
    ),
    el(
      "section",
      { class: "cartao bloco" },
      el("h2", {}, "Histórico financeiro"),
      form,
      listagem,
      nav,
    ),
  );
  await carregar();
}

function totaisCategorias(grupos) {
  if (!grupos.length) return el("p", { class: "vazio" }, "Nenhum lançamento neste mês.");
  return el(
    "div",
    { class: "tabela" },
    el(
      "table",
      {},
      el(
        "thead",
        {},
        el(
          "tr",
          {},
          ["Categoria", "Tipo", "Lançamentos", "Total"].map((titulo) =>
            el("th", { scope: "col" }, titulo),
          ),
        ),
      ),
      el(
        "tbody",
        {},
        grupos.map((grupo) =>
          el(
            "tr",
            {},
            el("th", { scope: "row" }, grupo.categoria),
            el("td", {}, rotulos[grupo.tipo]),
            el("td", {}, grupo.quantidade),
            el("td", {}, reais(grupo.total)),
          ),
        ),
      ),
    ),
  );
}

export async function relatorio(raiz) {
  const mes = el("input", { type: "month", name: "mes", required: true, value: mesRelativo(0) });
  const area = el("div", { class: "resultado-relatorio" });
  const exportar = botao("Salvar como PDF", () => window.print());
  async function gerar(referencia) {
    exportar.disabled = true;
    area.replaceChildren(el("p", { class: "carregando", role: "status" }, "Gerando relatório…"));
    try {
      const grupos = await consulta("/financas/resumo", periodoMensal(referencia));
      area.replaceChildren(
        el("h2", { class: "periodo-relatorio" }, nomeMes(referencia)),
        indicadores(resumo(grupos)),
        el(
          "section",
          { class: "cartao bloco" },
          el("h2", {}, "Totais por categoria"),
          totaisCategorias(grupos),
        ),
      );
      exportar.disabled = false;
    } catch (erro) {
      area.replaceChildren(el("p", { class: "mensagem erro", role: "alert" }, erro.message));
    }
  }
  const form = el(
    "form",
    { class: "formulario filtros" },
    campo("Mês de referência", mes),
    el("button", { class: "primario", type: "submit" }, "Gerar relatório"),
  );
  aoEnviar(form, (campos) => gerar(campos.get("mes")));
  raiz.append(
    cabecalho("Relatório mensal", "Confira o saldo e os totais por categoria.", exportar),
    el("section", { class: "cartao bloco opcoes-relatorio" }, form),
    area,
  );
  await gerar(mes.value);
}

export async function categorias(raiz) {
  const retorno = el("p", { role: "status" });
  const lista = el("div", { class: "grupos-categorias" });
  const form = el(
    "form",
    { class: "formulario filtros" },
    campo("Nome", el("input", { name: "nome", maxlength: 100, required: true })),
    campo("Tipo", seletorTipo()),
    el("button", { type: "submit", class: "primario" }, "Adicionar categoria"),
  );

  async function carregar() {
    const dados = await api("/categorias");
    lista.replaceChildren(
      ...Object.entries(rotulos).map(([tipo, rotulo]) =>
        el(
          "section",
          { class: "cartao bloco" },
          el("h2", {}, `${rotulo}s`),
          el(
            "ul",
            { class: "lista-categorias" },
            dados
              .filter((item) => item.tipo === tipo)
              .map((item) =>
                el(
                  "li",
                  {},
                  el("span", {}, item.nome),
                  item.personalizada
                    ? el(
                        "div",
                        { class: "acoes" },
                        botao("Editar", () => editar(item), "link"),
                        botao(
                          "Excluir",
                          async () => {
                            if (!window.confirm(`Excluir a categoria “${item.nome}”?`)) return;
                            try {
                              await api(`/categorias/${item.id_categoria}`, { metodo: "DELETE" });
                              await carregar();
                              mensagem(retorno, "Categoria excluída.");
                            } catch (erro) {
                              mensagem(retorno, erro.message, true);
                            }
                          },
                          "link perigoso",
                        ),
                      )
                    : el("small", {}, "Padrão"),
                ),
              ),
          ),
        ),
      ),
    );
  }

  function editar(item) {
    const erroEdicao = el("p", { role: "status" });
    const nome = el("input", { name: "nome", value: item.nome, maxlength: 100, required: true });
    const formEdicao = el(
      "form",
      { class: "empilhado" },
      el("h2", {}, "Editar categoria"),
      campo("Nome", nome),
      erroEdicao,
      el(
        "div",
        { class: "acoes" },
        botao("Cancelar", () => dialogo.close()),
        el("button", { type: "submit", class: "primario" }, "Salvar"),
      ),
    );
    const dialogo = el(
      "dialog",
      { close: () => dialogo.remove(), "aria-label": "Editar categoria" },
      formEdicao,
    );
    aoEnviar(formEdicao, async (campos) => {
      try {
        await api(`/categorias/${item.id_categoria}`, {
          metodo: "PUT",
          dados: Object.fromEntries(campos),
        });
        await carregar();
        dialogo.close();
        mensagem(retorno, "Categoria atualizada.");
      } catch (erro) {
        mensagem(erroEdicao, erro.message, true);
      }
    });
    raiz.append(dialogo);
    dialogo.showModal();
    nome.select();
  }

  aoEnviar(form, async (campos) => {
    try {
      await api("/categorias", { metodo: "POST", dados: Object.fromEntries(campos) });
      form.reset();
      await carregar();
      mensagem(retorno, "Categoria criada.");
    } catch (erro) {
      mensagem(retorno, erro.message, true);
    }
  });
  raiz.append(
    cabecalho("Categorias", "Organize seus lançamentos com categorias pessoais."),
    el("section", { class: "cartao bloco" }, el("h2", {}, "Nova categoria"), form, retorno),
    lista,
  );
  await carregar();
}
