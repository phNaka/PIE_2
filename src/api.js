const CHAVE = "financeai.token";

export const lerToken = () => sessionStorage.getItem(CHAVE);
export const salvarToken = (token) => sessionStorage.setItem(CHAVE, token);
export const limparToken = () => sessionStorage.removeItem(CHAVE);

export async function api(caminho, { metodo = "GET", dados, autenticado = true } = {}) {
  const headers = { Accept: "application/json" };
  const token = autenticado && lerToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (dados !== undefined) headers["Content-Type"] = "application/json";
  let resposta;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: metodo,
      headers,
      body: dados === undefined ? undefined : JSON.stringify(dados),
    });
  } catch {
    throw new Error("Não foi possível conectar à API. Tente novamente.");
  }
  if (resposta.status === 204) return;
  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok || !corpo) {
    const mensagem = corpo?.erro || "O servidor não conseguiu concluir a solicitação.";
    if (resposta.status === 401 && token && token === lerToken()) {
      limparToken();
      window.dispatchEvent(new CustomEvent("financeai:sair", { detail: mensagem }));
    }
    throw new Error(mensagem);
  }
  return corpo;
}

export function consulta(caminho, filtros) {
  const parametros = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor));
  return api(`${caminho}?${parametros}`);
}
