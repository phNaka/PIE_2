const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DINHEIRO = /^(?:0|[1-9]\d{0,7})(?:[.,]\d{1,2})?$/;
const DATA = /^[1-9]\d{3}-\d{2}-\d{2}$/;

export function texto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

export function emailValido(email) {
  return email.length <= 100 && EMAIL.test(email);
}

export function tipoValido(tipo) {
  return tipo === "receita" || tipo === "despesa";
}

export function dataValida(valor) {
  if (typeof valor !== "string" || !DATA.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

export function valorMonetario(valor) {
  const entrada = typeof valor === "number" ? String(valor) : texto(valor);
  if (!DINHEIRO.test(entrada)) return null;
  const decimal = entrada.replace(",", ".");
  return Number(decimal) > 0 ? decimal : null;
}
