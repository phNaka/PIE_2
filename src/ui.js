const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const mesCurto = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const mesCompleto = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export const rotulos = { receita: "Receita", despesa: "Despesa" };
export const reais = (valor) => moeda.format(valor);
export const centavos = (valor) => Math.round(Number(valor) * 100);
export const dataVisivel = (data) => data.split("-").reverse().join("/");
export const nomeMes = (mes) => mesCompleto.format(new Date(`${mes}-01T00:00:00Z`));
export const siglaMes = (mes) => mesCurto.format(new Date(`${mes}-01T00:00:00Z`)).replace(".", "");

export function el(tag, atributos = {}, ...filhos) {
  const no = document.createElement(tag);
  for (const [atributo, valor] of Object.entries(atributos)) {
    if (typeof valor === "function") no.addEventListener(atributo, valor);
    else if (typeof valor === "boolean" && atributo.startsWith("aria-"))
      no.setAttribute(atributo, String(valor));
    else if (valor !== false && valor != null)
      no.setAttribute(atributo, valor === true ? "" : valor);
  }
  for (const filho of filhos.flat()) {
    if (filho !== null && filho !== undefined) no.append(filho);
  }
  return no;
}

export function hoje() {
  const data = new Date();
  return [
    data.getFullYear(),
    String(data.getMonth() + 1).padStart(2, "0"),
    String(data.getDate()).padStart(2, "0"),
  ].join("-");
}

export function mesRelativo(deslocamento) {
  const atual = new Date();
  const data = new Date(atual.getFullYear(), atual.getMonth() + deslocamento, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

export function periodoMensal(mes) {
  if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(mes)) {
    throw new Error("Informe um mês válido.");
  }
  const [ano, numero] = mes.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(ano, numero, 0)).getUTCDate();
  return { inicio: `${mes}-01`, fim: `${mes}-${ultimoDia}` };
}

let quantidadeCampos = 0;

export function campo(rotulo, controle) {
  controle.id = `campo-${++quantidadeCampos}`;
  return el("div", { class: "campo" }, el("label", { for: controle.id }, rotulo), controle);
}

export function mensagem(no, texto = "", falha = false) {
  no.className = falha ? "mensagem erro" : "mensagem";
  no.textContent = texto;
}

export function aoEnviar(form, tarefa) {
  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const botao = evento.submitter || form.querySelector('[type="submit"]');
    if (botao.disabled) return;
    botao.disabled = true;
    try {
      await tarefa(new FormData(form));
    } finally {
      botao.disabled = false;
    }
  });
}

export const botao = (rotulo, acao, classe = "secundario") =>
  el("button", { type: "button", class: classe, click: acao }, rotulo);
