/**
 * O link de cada participante carrega o resultado do sorteio: "quem tira" e "quem foi tirado".
 *
 * O texto vai embaralhado para o nome não ficar legível no link, mas isso não é criptografia:
 * a chave está aqui, e o repositório é público. O que protege o sorteio é ele não ficar salvo
 * em lugar nenhum além dos links, e cada pessoa receber só o seu.
 *
 * Todos os links de um sorteio têm o mesmo tamanho (o texto é completado com zeros até
 * `payloadSize`): se cada link tivesse o tamanho dos nomes, dava para adivinhar quem tirou quem
 * só olhando a lista de links.
 *
 * Este arquivo também é importado pelo script de sorteio (Node, sem build): só sintaxe que o
 * Node consegue apagar (nada de enum ou namespace) e nenhum import.
 */

export interface Draw {
  giver: string;
  receiver: string;
}

const VERSION = 2;
const NONCE_BYTES = 3;
const SALT = "amigo-secreto/papelzinho";
const SEPARATOR = "\n";

export function fnv1a(bytes: Uint8Array, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function keystream(nonce: Uint8Array, length: number): Uint8Array {
  let state = fnv1a(nonce, fnv1a(new TextEncoder().encode(SALT)));
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out[i] = (t ^ (t >>> 14)) & 0xff;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4);
  try {
    return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/**
 * Tamanho do texto de cada link para uma lista de nomes: cabe a combinação dos dois nomes mais
 * longos, então não depende de quem tirou quem.
 */
export function payloadSize(names: string[]): number {
  const longest = Math.max(1, ...names.map((n) => new TextEncoder().encode(n).length));
  return Math.ceil((longest * 2 + SEPARATOR.length) / 8) * 8;
}

/**
 * `nonce` precisa ter 3 bytes aleatórios: faz dois links com os mesmos nomes saírem diferentes.
 * `size` é o mesmo para todos os links do sorteio (veja `payloadSize`).
 */
export function encodeDraw(draw: Draw, nonce: Uint8Array, size: number): string {
  if (nonce.length !== NONCE_BYTES) throw new Error(`nonce precisa ter ${NONCE_BYTES} bytes`);
  const text = new TextEncoder().encode(draw.giver + SEPARATOR + draw.receiver);
  if (text.length > size) throw new Error(`"${draw.giver}" e "${draw.receiver}" não cabem em ${size} bytes`);
  const payload = new Uint8Array(size);
  payload.set(text);
  const ks = keystream(nonce, payload.length);
  const sum = fnv1a(payload) & 0xffff;
  const out = new Uint8Array(1 + NONCE_BYTES + payload.length + 2);
  out[0] = VERSION;
  out.set(nonce, 1);
  for (let i = 0; i < payload.length; i++) out[1 + NONCE_BYTES + i] = payload[i] ^ ks[i];
  out[out.length - 2] = sum >> 8;
  out[out.length - 1] = sum & 0xff;
  return toBase64Url(out);
}

/** Devolve `null` para link cortado, alterado ou de outra versão. */
export function decodeDraw(token: string): Draw | null {
  const bytes = fromBase64Url(token.trim());
  if (!bytes || bytes.length < 1 + NONCE_BYTES + 3 + 2 || bytes[0] !== VERSION) return null;
  const nonce = bytes.subarray(1, 1 + NONCE_BYTES);
  const cipher = bytes.subarray(1 + NONCE_BYTES, bytes.length - 2);
  const ks = keystream(nonce, cipher.length);
  const payload = cipher.map((b, i) => b ^ ks[i]);
  const sum = (bytes[bytes.length - 2] << 8) | bytes[bytes.length - 1];
  if ((fnv1a(payload) & 0xffff) !== sum) return null;
  const end = payload.indexOf(0) === -1 ? payload.length : payload.indexOf(0);
  if (payload.subarray(end).some((b) => b !== 0)) return null;
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(payload.subarray(0, end));
  } catch {
    return null;
  }
  const parts = text.split(SEPARATOR);
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return { giver: parts[0], receiver: parts[1] };
}
