/** Code in a window, with the name of the file and a Copy button. website/hooks.py writes the same for the docs. */

const KEYWORDS = new Set(
  (
    "as async await boolean break case catch class const continue def default del echo elif else enum except export extends false final finally fn for " +
    "foreach from fun func function if impl import in int is lambda let loop match mod mut namespace new none not null or and package pass private protected " +
    "pub public raise return self static struct super switch this throw trait true try type undefined use using val var void where while with yield"
  ).split(" "),
);

const STRING = /"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/.source;
const REST = /(?<number>\b\d[\w.]*)|(?<variable>\$\w+)|(?<call>[A-Za-z_]\w*(?=!?\())|(?<word>[A-Za-z_]\w*)/.source;
const hash = new RegExp(`(?<comment>#(?!\\[).*)|(?<string>${STRING})|${REST}`, "g");
const slash = new RegExp(`(?<comment>\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/)|(?<string>${STRING})|${REST}`, "g");
const both = new RegExp(`(?<comment>\\/\\/.*|#(?!\\[).*|\\/\\*[\\s\\S]*?\\*\\/)|(?<string>${STRING})|${REST}`, "g");
const shell = new RegExp(`(?<comment>(?<=^|\\s)#.*)|(?<string>${STRING})|(?<call>^[\\w-]+)`, "gm");
const json = /(?<call>"(?:\\.|[^"\\])*"(?=\s*:))|(?<string>"(?:\\.|[^"\\])*")|(?<number>-?\b\d[\d.]*)|(?<word>\b(?:true|false|null)\b)/g;
// Inside < > and {{ }}.
const tag = /(?<call>(?<=^<\/?)[\w:-]+)|(?<string>"[^"]*"|'[^']*')|(?<variable>[@:\w.-]+(?==))/g;
const template = new RegExp(`(?<comment>\\{#[\\s\\S]*?#\\})|(?<string>${STRING})|(?<filter>(?<=\\||\\{%-?\\s*)\\w+)|${REST}`, "g");

const markup =
  /(?<note><!--[\s\S]*?-->)|(?<php><\?(?:php|=)?[\s\S]*?(?:\?>|$))|(?<script>(?<=<script\b[^>]*>)[\s\S]+?(?=<\/script>))|(?<template>\{[{%#][\s\S]*?[}%#]\})|(?<tag><\/?[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>)/g;

const LANGUAGE = {
  py: hash,
  toml: hash,
  yaml: hash,
  js: slash,
  jsx: slash,
  rs: slash,
  ts: slash,
  java: slash,
  kt: slash,
  kts: slash,
  cs: slash,
  go: slash,
  dart: slash,
  php: markup,
  html: markup,
  twig: markup,
  vue: markup,
  svelte: markup,
  cshtml: markup,
  xml: markup,
  json,
};

const CLASS = { comment: "c", note: "c", string: "s", number: "n", variable: "v", call: "f", filter: "f", keyword: "k" };

/** The code as text and spans. Only the colours depend on this, never the text. */
function pieces(code, rule) {
  const out = [];
  let end = 0;

  for (const found of code.matchAll(rule)) {
    const [text] = found;
    let [kind] = Object.entries(found.groups).find(([, x]) => x !== undefined);
    if (found.index > end) out.push(code.slice(end, found.index));
    end = found.index + text.length;
    if ((kind === "word" || kind === "call") && rule !== tag && rule !== json && KEYWORDS.has(text.toLowerCase())) kind = "keyword";
    if (kind === "word" && rule === json) kind = "keyword";
    const inner = { php: both, script: slash, template, tag }[kind];
    if (inner) out.push(...pieces(text, inner));
    else if (CLASS[kind]) out.push(Object.assign(document.createElement("span"), { className: `np-${CLASS[kind]}`, textContent: text }));
    else out.push(text);
  }

  out.push(code.slice(end));
  return out;
}

/** A window for a file. Its name decides the colours; "Terminal" is a shell. */
export function codeWindow(file, text) {
  const rule = file === "Terminal" ? shell : LANGUAGE[file.split(".").pop()];
  const box = document.createElement("div");
  box.className = "np-window";
  box.innerHTML = `<div class="np-window-top"><span></span><button type="button" class="np-copy">Copy</button></div><pre tabindex="0"><code></code></pre>`;
  box.querySelector("span").textContent = file;
  box.querySelector("code").append(...(rule ? pieces(text, rule) : [text]));
  return box;
}

export async function copyText(text, button) {
  const words = (button.dataset.words ??= button.textContent);
  let done = true;

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // no permission, or a page that is not on localhost or https
    const area = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(area);
    area.select();
    done = document.execCommand("copy");
    area.remove();
    button.focus?.();
  }

  button.textContent = done ? "Copied" : "Press Ctrl+C";
  clearTimeout(button.timer);
  button.timer = setTimeout(() => (button.textContent = words), 1500);
}
