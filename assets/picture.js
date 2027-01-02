/**
 * A part of the page as a PNG picture. The browser draws it itself: a copy of the part, the styles, the fonts and the
 * images go into an SVG, which is drawn on a canvas. Everything in it has to be a data address, or it is left out.
 */
const kept = new Map();

/** The answer of an address, asked once. */
function load(address, read) {
  const key = read + address;

  if (!kept.has(key)) {
    const answer = fetch(address).then((x) => (x.ok ? x[read]() : Promise.reject(new Error(`${address} answered ${x.status}`))));
    kept.set(key, answer);
    answer.catch(() => kept.delete(key));
  }

  return kept.get(key);
}

async function asData(address) {
  const reader = new FileReader();
  reader.readAsDataURL(await load(address, "blob"));
  await new Promise((done, failed) => Object.assign(reader, { onload: done, onerror: failed }));
  return reader.result;
}

/** Put data addresses for what `pattern` finds; its first group is the address. */
async function embed(css, base, pattern) {
  const found = [...new Set([...css.matchAll(pattern)].map((x) => x[1]))];
  const data = new Map(await Promise.all(found.map(async (x) => [x, await asData(new URL(x, base)).catch(() => "")])));
  return css.replace(pattern, (_, x) => `url("${data.get(x)}")`);
}

/** Whether "U+0900-097F, U+25CC" has one of the characters. */
function covers(range, characters) {
  const parts = range.split(",").map((x) => x.trim().slice(2).split("-"));
  return parts.some(([from, to = from]) => {
    const [a, b] = [parseInt(from.replace(/\?/g, "0"), 16), parseInt(to.replace(/\?/g, "F"), 16)];
    return characters.some((c) => c >= a && c <= b);
  });
}

/** The web fonts that `text` needs in one of the `families`. */
async function fonts(text, families) {
  const characters = [...new Set(text)].map((x) => x.codePointAt(0));
  const sheets = [...document.querySelectorAll('link[rel=stylesheet][href*="fonts.googleapis.com"]')].map((x) => load(x.href, "text").catch(() => ""));
  const faces = (await Promise.all(sheets)).join("").match(/@font-face\s*{[^}]*}/g) || [];

  const used = faces.filter(
    (face) =>
      families.includes(/font-family:\s*['"]?([^'";]+)/.exec(face)?.[1]) && covers(/unicode-range:\s*([^;}]+)/.exec(face)?.[1] ?? "U+0-10FFFF", characters),
  );

  return embed([...new Set(used)].join(""), location.href, /url\(["']?(https:[^)"']+)["']?\)/g);
}

/** The styles of this site with their images. */
async function styles() {
  const links = [...document.querySelectorAll("link[rel=stylesheet]")].filter((x) => new URL(x.href).origin === location.origin);
  const sheets = await Promise.all(links.map(async (x) => embed(await load(x.href, "text"), x.href, /url\(["']?([^)"':]+\.(?:webp|svg))["']?\)/g)));
  return sheets.join("\n");
}

/**
 * `part` is copied as it is now and drawn on a page of `width` CSS pixels, with `css` added. Without `height` the picture is
 * as high as its content. It has `scale` pixels for each CSS pixel.
 */
export async function picture(part, { width, height, scale = 2, css = "" }) {
  const copy = part.cloneNode(true);
  const drawn = part.querySelectorAll("canvas"); // the copy of a canvas is empty

  copy.querySelectorAll("canvas").forEach((x, i) => {
    const image = Object.assign(document.createElement("img"), { className: x.className, src: drawn[i].toDataURL(), alt: "" });
    image.style.cssText = x.style.cssText;
    x.replaceWith(image);
  });

  copy.querySelectorAll(".np-moving, .np-tools, script").forEach((x) => x.remove());
  const families = [part, ...part.querySelectorAll("*")].map((x) => getComputedStyle(x).fontFamily).join();
  const [usual, letters] = await Promise.all([styles(), fonts(part.textContent, families)]);

  // A page of its own, so that the size of the window does not matter.
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:${height || 900}px;border:0;visibility:hidden`;
  document.body.append(frame);

  try {
    const page = frame.contentDocument;

    for (const [from, to] of [
      [document.documentElement, page.documentElement],
      [document.body, page.body],
    ]) {
      for (const { name, value } of from.attributes) if (name !== "style") to.setAttribute(name, value);
    }

    const style = page.createElement("style");

    style.textContent = `${letters}\n${usual}
      *, ::before, ::after { animation: none !important; transition: none !important; }
      html, body { margin: 0; width: ${width}px; height: auto !important; min-height: 0 !important; overflow: hidden; } body { display: block !important; }
      .np-turn, .np-curl { visibility: hidden; } .np-paper { clip-path: none !important; } .np-page.np-patro { max-width: none; box-sizing: border-box; margin: 0; }
      ${css}`;

    page.head.append(style);
    const holder = page.createElement("div");
    holder.className = part.closest(".np-page").className;
    holder.append(copy);
    page.body.replaceChildren(holder);
    await page.fonts.ready;
    const high = Math.ceil(height || holder.getBoundingClientRect().height);
    holder.style.height = `${high}px`;
    const root = frame.contentWindow.getComputedStyle(page.documentElement).fontSize;
    const markup = new XMLSerializer().serializeToString(page.documentElement);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${high}" style="font-size:${root}"><foreignObject width="100%" height="100%">${markup}</foreignObject></svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(high * scale);
    const draw = () => canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    draw();
    // Safari has the fonts and images only the second time.
    await new Promise((done) => setTimeout(done, 60));
    draw();
    return await new Promise((done, failed) => canvas.toBlob((x) => (x ? done(x) : failed(new Error("The picture is empty"))), "image/png"));
  } finally {
    frame.remove();
  }
}

/** Save a file with the browser. */
export function save(blob, name) {
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

/** Copy the picture that `make()` promises. Resolves to "copied", or "saved" where pictures cannot be copied. */
export async function copy(make, name) {
  const blob = make();

  if (navigator.clipboard?.write && window.ClipboardItem) {
    try {
      // The promise itself: a browser allows copying only right after the click.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    } catch (error) {
      console.warn("The picture could not be copied.", error);
    }
  }

  save(await blob, name);
  return "saved";
}
