// Custom CSS sanitiser for tenant themes (PDF §9): drop @import, external url(), expression(), script-ish
// constructs, and scope every selector under .t-{tenantId}. The CSS is only ever shown/stored as text here.

export const MAX_CSS_BYTES = 100 * 1024;

export interface SanitizeResult { css: string; removed: string[]; tooLarge: boolean }

function prefixSelectors(selectors: string, scope: string) {
  return selectors.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    if (/^(html|body|:root)\b/.test(s)) return s.replace(/^(html|body|:root)/, scope);
    return `${scope} ${s}`;
  }).join(", ");
}

/** Walks top-level rules with brace matching; recurses into @media/@supports, keeps @keyframes/@font-face bodies unprefixed. */
function scopeRules(css: string, scope: string): string {
  let out = "";
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf("{", i);
    if (open < 0) break;
    const head = css.slice(i, open).trim();
    let depth = 1, j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === "{") depth++;
      else if (css[j] === "}") depth--;
      j++;
    }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports|container|layer)\b/i.test(head)) out += `${head} {\n${scopeRules(body, scope)}}\n`;
    else if (/^@(-\w+-)?keyframes\b|^@font-face\b|^@page\b/i.test(head)) out += `${head} {${body}}\n`;
    else if (head && !head.startsWith("@")) out += `${prefixSelectors(head, scope)} {${body.trim() ? ` ${body.trim()} ` : ""}}\n`;
    i = j;
  }
  return out;
}

export function sanitizeCss(input: string, tenantId: string): SanitizeResult {
  const removed: string[] = [];
  const tooLarge = new Blob([input]).size > MAX_CSS_BYTES;
  const note = (label: string) => (m: string) => { removed.push(`${label}: ${m.trim().slice(0, 80)}`); return ""; };
  let css = input
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/<\/?\s*style[^>]*>/gi, note("HTML tag"))
    .replace(/@import[^;]*;?/gi, note("@import"))
    .replace(/@charset[^;]*;?/gi, "")
    .replace(/url\(\s*(['"]?)\s*(?:https?:|\/\/|javascript:|data:(?!image\/(?:png|jpe?g|webp|gif)))[^)]*\)/gi, note("external url()"))
    .replace(/expression\s*\([^)]*\)/gi, note("expression()"))
    .replace(/(?:-moz-binding|behavior)\s*:[^;}]*;?/gi, note("behavior"))
    .replace(/javascript:/gi, note("javascript:"));
  css = scopeRules(css, `.t-${tenantId.replace(/[^\w-]/g, "")}`);
  return { css: css.trim(), removed, tooLarge };
}
