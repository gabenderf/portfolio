/** Nota fictícia: cliente, CNPJ (com dígito verificador inválido de propósito) e endereço inventados. */
const SAMPLE: [label: string, value: string][] = [
  ["Razão social ou nome", "CLINICA EXEMPLO LTDA"],
  ["CNPJ ou CPF", "12345678000190"],
  ["Logradouro e número", "RUA DAS ACACIAS, 100"],
  ["Bairro", "CENTRO"],
  ["Cidade/UF", "CAMPINAS/SP"],
  ["Número da NF", "000123"],
  ["Volumes", "40"],
];

/**
 * Preenche o formulário de Etiquetas dentro do iframe (mesma origem), para as etiquetas aparecerem sem
 * precisar de um PDF. Usa o setter nativo e um evento `input`, como a digitação, para o React do app
 * aceitar o valor. Sem CEP de propósito: ele dispararia uma busca no ViaCEP.
 */
export function fillSampleInvoice(doc: Document) {
  const field = (text: string) => {
    const label = [...doc.querySelectorAll("label")].find((l) => l.textContent?.replace("*", "").trim() === text);
    return label?.htmlFor ? (doc.getElementById(label.htmlFor) as HTMLInputElement | null) : null;
  };
  const apply = () => {
    const first = field(SAMPLE[0][0]);
    if (!first) return false;
    if (first.value) return true; // a pessoa já começou a digitar
    for (const [text, value] of SAMPLE) {
      const input = field(text);
      if (!input) continue;
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set?.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return true;
  };
  if (apply()) return;
  const observer = new MutationObserver(() => {
    if (apply()) observer.disconnect();
  });
  observer.observe(doc.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 8000);
}
