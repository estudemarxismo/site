/**
 * Serialização segura de dados estruturados (JSON-LD) para uso em `<script>`.
 *
 * `JSON.stringify` **não** escapa `<`: um título editorial contendo
 * `</script><script>…</script>` fecharia o bloco `application/ld+json` e
 * executaria código na página (achado S1 do review `site-publico`). Este módulo
 * aplica os escapes JSON equivalentes (`\u003c`, `\u003e`, `\u0026`, `\u2028`,
 * `\u2029`) — o valor continua JSON válido e idêntico após `JSON.parse`.
 *
 * @module json-ld
 */

/** Escapes aplicados: inofensivos em JSON, inertes dentro de `<script>`. */
const JSON_LD_ESCAPES: Readonly<Record<string, string>> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

const UNSAFE_IN_SCRIPT = /[<>&\u2028\u2029]/g;

/**
 * Serializa um objeto JSON-LD em texto inerte para `<script type="application/ld+json">`.
 *
 * Os caracteres `<`, `>`, `&`, U+2028 e U+2029 viram escapes `\uXXXX`, de modo
 * que nenhuma sequência do payload consegue fechar a tag `<script>`. O texto
 * resultante permanece JSON válido (`JSON.parse` devolve o objeto original).
 *
 * @param schema Objeto (ou grafo de objetos) JSON-LD a serializar.
 * @returns O JSON serializado, sem `<`/`>`/`&` literais.
 * @throws {TypeError} Quando o valor não é serializável (ex.: `undefined`),
 * em vez de emitir a string `"undefined"` no HTML.
 * @example
 * ```ts
 * serializeJsonLd({ headline: '</script><script>alert(1)</script>' });
 * // '{"headline":"\\u003c/script\\u003e\\u003cscript\\u003ealert(1)\\u003c/script\\u003e"}'
 * ```
 */
export function serializeJsonLd(schema: unknown): string {
  const json = JSON.stringify(schema);
  if (json === undefined) {
    throw new TypeError('serializeJsonLd: valor não serializável (use objeto/array JSON)');
  }
  return json.replace(UNSAFE_IN_SCRIPT, (char) => JSON_LD_ESCAPES[char] ?? char);
}
