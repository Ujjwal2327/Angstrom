// Browser only: the preview's pages as one self-contained HTML document, with
// the styles and fonts inside it, for the server to print to PDF.
const FONT_URL = /url\((["']?)(?!data:)([^"')]+)\1\)/g;

const dataUrl = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Couldn't load the resume font.");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

async function inlineFont(rule) {
  let css = rule.cssText;
  const base = rule.parentStyleSheet?.href || location.href;
  for (const [match, , path] of [...css.matchAll(FONT_URL)]) {
    css = css.replace(match, `url("${await dataUrl(new URL(path, base).href)}")`);
  }
  return css;
}

export async function printHtml() {
  const sheet = document.querySelector(".resume-sheet");
  const family = getComputedStyle(sheet).fontFamily;
  const used = (rule) => family.includes(rule.style.getPropertyValue("font-family").replace(/["']/g, ""));

  const css = [];
  for (const styles of document.styleSheets) {
    let rules;
    try {
      rules = styles.cssRules;
    } catch {
      continue; // another site's stylesheet, e.g. from a browser extension
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) css.push(rule.cssText);
      else if (used(rule)) css.push(await inlineFont(rule));
    }
  }

  const pages = sheet.querySelector(".resume-pages").cloneNode(true);
  pages.removeAttribute("style"); // the on-screen zoom

  const wrapper = document.createElement("div");
  wrapper.className = sheet.className;
  wrapper.style.fontFamily = family;
  wrapper.append(pages);

  const reset = "html,body{margin:0!important;padding:0!important;background:#fff!important}body::before,body::after{display:none!important}";
  return `<!doctype html><html><head><meta charset="utf-8"><style>${css.join("\n")}\n${reset}</style></head><body>${wrapper.outerHTML}</body></html>`;
}
