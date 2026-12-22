// Genera curso-plc-siemens-tia-v21.pdf a partir de los fragmentos web/p/*.html.
// Uso (primero corre build_fragments.py):  node web/build_pdf.mjs
// Requiere Node, Playwright con Chromium y conexion a internet (mermaid se carga de cdnjs).
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");

const web = dirname(fileURLToPath(import.meta.url)), root = dirname(web);
const lessons = readdirSync(join(root, "modulos")).filter(f => f.endsWith(".md")).sort()
  .map(f => [f.match(/-(L\d+A?)-/)[1].toLowerCase(), join("modulos", f)]);
const refs = [["proyecto-final", "proyecto-final.md"], ["capitulo-extra", "capitulo-extra-oportunidades.md"],
  ["convenciones", "convenciones.md"], ["fuentes", "fuentes.md"]];
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const parts = [["syllabus", "syllabus.md"], ...lessons, ...refs].map(([id, md]) => ({
  id,
  title: readFileSync(join(root, md), "utf8").match(/^# (.+)$/m)[1].replace(/`/g, "").trim(),
  // Los id de encabezado se repiten entre lecciones: se quitan para que el indice apunte bien.
  html: readFileSync(join(web, "p", id + ".html"), "utf8").replace(/(<h[2-6][^>]*?) id="[^"]*"/g, "$1")
    .replace(/<details>/g, "<details open>"),
}));
const date = new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeZone: "America/Mexico_City" }).format(new Date());
const css = `
@page{size:letter}*{box-sizing:border-box}
body{font:9pt/1.45 "Segoe UI",Inter,"DejaVu Sans",sans-serif;color:#1a1a1a;margin:0}
section{break-before:page}h1{font-size:19pt;line-height:1.2;border-bottom:2.5pt solid #ff5000;padding-bottom:6pt}
h2{font-size:13pt;margin:16pt 0 6pt}h3{font-size:11pt;margin:12pt 0 4pt}h1,h2,h3,h4{break-after:avoid}
a{color:#b83a00;overflow-wrap:anywhere}code,pre{font-family:Consolas,"DejaVu Sans Mono",monospace;font-size:8pt}
pre{background:#f1f2f4;border:.5pt solid #d5d7db;padding:8pt;white-space:pre-wrap;overflow-wrap:anywhere}
pre.mermaid{text-align:center;break-inside:avoid;background:#fff}pre.mermaid svg{max-width:100%!important;max-height:8.4in;height:auto}
table{border-collapse:collapse;width:100%;margin:8pt 0;font-size:8pt;line-height:1.35}
th,td{border:.5pt solid #c4c7cc;padding:3pt 5pt;text-align:left;vertical-align:top;overflow-wrap:break-word}
td code,th code{font-size:7.3pt;overflow-wrap:anywhere}h1 code,h2 code,h3 code{font-size:.9em}th{background:#eceef0}tr{break-inside:avoid}
blockquote{margin:8pt 0;padding:4pt 10pt;border-left:3pt solid #ff5000;background:#fff3ec}
summary{display:none}.toc{padding-top:.8in}.toc h1{font-size:26pt;border:0}.toc a{display:block;margin:3.5pt 0}`;
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Curso PLC Siemens con TIA Portal V21</title><style>${css}</style>
<div class="toc"><h1>Curso PLC Siemens con TIA Portal V21</h1><p>De Ladder básico a integrador · S7-1500 + S7-PLCSIM V21 · versión del ${date}</p>
${parts.map(p => `<a href="#${p.id}">${esc(p.title)}</a>`).join("")}</div>
${parts.map(p => `<section id="${p.id}"><h1>${esc(p.title)}</h1>${p.html}</section>`).join("")}</html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
await page.addScriptTag({ url: "https://cdnjs.cloudflare.com/ajax/libs/mermaid/10.9.1/mermaid.min.js" });
const n = await page.evaluate(async () => {
  const els = [...document.querySelectorAll("pre.mermaid")];
  els.forEach(p => { p.textContent = p.textContent; });
  mermaid.initialize({ startOnLoad: false, theme: "neutral" });
  await mermaid.run({ nodes: els });
  return els.filter(p => p.querySelector("svg")).length + "/" + els.length;
});
await page.pdf({ path: join(root, "curso-plc-siemens-tia-v21.pdf"), format: "Letter", printBackground: true, displayHeaderFooter: true,
  headerTemplate: "<span></span>", margin: { top: "0.65in", bottom: "0.7in", left: "0.65in", right: "0.65in" },
  footerTemplate: `<div style="width:100%;text-align:center;font:7px sans-serif;color:#555">Curso PLC Siemens TIA Portal V21 · <span class="pageNumber"></span> / <span class="totalPages"></span></div>` });
await browser.close();
console.log(`PDF listo: ${parts.length} secciones, diagramas ${n}`);
