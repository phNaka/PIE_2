import "./style.css";
import { api, limparToken, lerToken, salvarToken } from "./api.js";
import { aoEnviar, botao, campo, el, mensagem } from "./ui.js";
import { painel, historico, relatorio, categorias } from "./pages.js";

const app = document.querySelector("#app");
let usuario;
let aviso = "";
const paginas = {
  painel: { nome: "Visão geral", icone: "◫", render: painel },
  historico: { nome: "Lançamentos", icone: "⇄", render: historico },
  categorias: { nome: "Categorias", icone: "▦", render: categorias },
  relatorio: { nome: "Relatório mensal", icone: "▤", render: relatorio },
};

function marca() {
  return el("div", { class: "marca" }, el("span", { "aria-hidden": true }, "F"), "FinanceAI");
}

function telaAcesso(cadastro = false, texto = "", falha = false) {
  document.title = cadastro ? "Criar conta · FinanceAI" : "Entrar · FinanceAI";
  const email = el("input", {
    name: "email",
    type: "email",
    maxlength: 100,
    required: true,
    autocomplete: "username",
  });
  const senha = el("input", {
    name: "senha",
    type: "password",
    required: true,
    minlength: cadastro ? 8 : null,
    autocomplete: cadastro ? "new-password" : "current-password",
  });
  const retorno = el("p", { role: "status" });
  mensagem(retorno, texto, falha);
  const form = el(
    "form",
    { class: "empilhado" },
    cadastro
      ? campo(
          "Nome completo",
          el("input", { name: "nome", required: true, maxlength: 150, autocomplete: "name" }),
        )
      : null,
    campo("E-mail", email),
    campo("Senha", senha),
    el("button", { type: "submit", class: "primario" }, cadastro ? "Criar conta" : "Entrar"),
    retorno,
  );
  aoEnviar(form, async (campos) => {
    mensagem(retorno, cadastro ? "Criando conta…" : "Entrando…");
    try {
      const resultado = await api(cadastro ? "/auth/cadastro" : "/auth/login", {
        metodo: "POST",
        dados: Object.fromEntries(campos),
        autenticado: false,
      });
      if (cadastro) {
        telaAcesso(false, "Conta criada. Entre com seu e-mail e senha.");
        return;
      }
      salvarToken(resultado.token);
      usuario = await api("/auth/sessao");
      abrir("painel");
    } catch (erro) {
      mensagem(retorno, erro.message, true);
    }
  });
  app.replaceChildren(
    el(
      "main",
      { class: "acesso" },
      el(
        "section",
        { class: "acesso-apresentacao" },
        marca(),
        el(
          "div",
          {},
          el("h1", {}, "Suas finanças em um só lugar"),
          el("p", {}, "Acompanhe receitas, despesas e o saldo da sua família."),
        ),
      ),
      el(
        "section",
        { class: "acesso-form" },
        el(
          "div",
          { class: "acesso-conteudo" },
          el("h2", {}, cadastro ? "Criar conta" : "Acesse sua conta"),
          form,
          botao(
            cadastro ? "Voltar para o login" : "Criar uma conta",
            () => telaAcesso(!cadastro),
            "link",
          ),
          cadastro
            ? null
            : el(
                "details",
                { class: "demo" },
                el("summary", {}, "Conta de demonstração"),
                el("p", {}, "Use a conta de exemplo para explorar lançamentos fictícios."),
                botao(
                  "Preencher dados de demonstração",
                  () => {
                    email.value = "demo@financeai.example";
                    senha.value = "FinanceAI2026!";
                    email.focus();
                  },
                  "link",
                ),
              ),
        ),
      ),
    ),
  );
}

function sair(texto = "", falha = false) {
  usuario = undefined;
  limparToken();
  history.replaceState(null, "", "#/login");
  telaAcesso(false, texto, falha);
}

function abrir(pagina, texto = "") {
  aviso = texto;
  if (location.hash === `#/${pagina}`) mostrar();
  else location.hash = `/${pagina}`;
}

async function mostrar() {
  if (!usuario) return;
  const rota = location.hash.slice(2);
  const selecionada = Object.hasOwn(paginas, rota) ? rota : "painel";
  const pagina = paginas[selecionada];
  document.title = `${pagina.nome} · FinanceAI`;
  const conteudo = el("div", { class: "pagina" });
  const retorno = el("p", { class: "mensagem", role: "status" }, aviso);
  aviso = "";
  const menu = el(
    "nav",
    { "aria-label": "Menu principal" },
    Object.entries(paginas).map(([chave, item]) =>
      el(
        "a",
        {
          href: `#/${chave}`,
          "aria-current": chave === selecionada ? "page" : null,
        },
        el("span", { "aria-hidden": true }, item.icone),
        item.nome,
      ),
    ),
  );
  app.replaceChildren(
    el(
      "div",
      { class: "aplicacao" },
      el(
        "aside",
        { class: "lateral" },
        marca(),
        menu,
        el(
          "div",
          { class: "conta" },
          el("strong", {}, usuario.nome),
          botao("Sair", () => sair(), "sair"),
        ),
      ),
      el("main", { id: "conteudo", class: "conteudo" }, retorno, conteudo),
    ),
  );
  try {
    await pagina.render(conteudo, { abrir, usuario });
  } catch (erro) {
    conteudo.replaceChildren(
      el("h1", {}, pagina.nome),
      retorno,
      botao("Tentar novamente", mostrar),
    );
    mensagem(retorno, erro.message, true);
  }
}

window.addEventListener("financeai:sair", (evento) => sair(evento.detail, true));
window.addEventListener("hashchange", mostrar);

if (lerToken()) {
  app.append(el("p", { class: "carregando", role: "status" }, "Carregando FinanceAI…"));
  api("/auth/sessao")
    .then((sessao) => {
      usuario = sessao;
      mostrar();
    })
    .catch((erro) => sair(erro.message, true));
} else {
  sair();
}
