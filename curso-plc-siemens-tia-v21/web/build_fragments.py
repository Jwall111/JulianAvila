"""Convierte lecciones y páginas de referencia (.md) en los fragmentos HTML que carga la web.

Uso: python web/build_fragments.py [id ...]   (sin ids: todos). Requiere pandoc (pip install pypandoc_binary).
ids: l01 ... l25, l19a, syllabus, convenciones, fuentes, progreso, proyecto-final, capitulo-extra
"""
import glob, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "web", "p")
REFS = {"syllabus": "syllabus.md", "convenciones": "convenciones.md", "fuentes": "fuentes.md",
        "progreso": "progreso.md", "proyecto-final": "proyecto-final.md",
        "capitulo-extra": "capitulo-extra-oportunidades.md"}


def pandoc():
    try:
        import pypandoc
        return pypandoc.get_pandoc_path()
    except Exception:
        return "pandoc"


def sources():
    src = {}
    for f in glob.glob(os.path.join(ROOT, "modulos", "*.md")):
        m = re.search(r"-(L\d+A?)-", os.path.basename(f))
        src[m.group(1).lower()] = f
    for k, v in REFS.items():
        src[k] = os.path.join(ROOT, v)
    return src


def conv(src, dst, exe):
    html = subprocess.run([exe, "-f", "gfm", "-t", "html5", src],
                          capture_output=True, text=True, encoding="utf-8", check=True).stdout
    html = re.sub(r"<h1[^>]*>.*?</h1>\n?", "", html, count=1, flags=re.S)
    html = html.replace("<table>", '<div class="scroll"><table>').replace("</table>", "</table></div>")
    html = re.sub(r'<a href="(https?://[^"]+)"', r'<a target="_blank" rel="noopener" href="\1"', html)
    with open(dst, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(html)


if __name__ == "__main__":
    exe, src = pandoc(), sources()
    ids = sys.argv[1:] or sorted(src)
    for i in ids:
        conv(src[i], os.path.join(OUT, i + ".html"), exe)
        print("ok", i)
