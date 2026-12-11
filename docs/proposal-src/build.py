"""Build Group06_ImpactID_Proposal.pdf from proposal.html via headless Edge, then render PNG previews."""
import pathlib, subprocess, sys
import pymupdf

SRC = pathlib.Path(__file__).resolve().parent
DOCS = SRC.parent
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
OUT_PDF = DOCS / "Group06_ImpactID_Proposal.pdf"
BUILT = SRC / "_built.html"
PREV = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else SRC / "_preview"

html = (SRC / "proposal.html").read_text(encoding="utf-8")
svg = (SRC / "architecture.svg").read_text(encoding="utf-8")
html = html.replace("<!--ARCH_SVG-->", svg)
BUILT.write_text(html, encoding="utf-8")

if OUT_PDF.exists():
    OUT_PDF.unlink()
subprocess.run([
    EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
    "--run-all-compositor-stages-before-draw", "--virtual-time-budget=8000",
    "--allow-file-access-from-files",
    f"--print-to-pdf={OUT_PDF}", BUILT.as_uri(),
], check=True, timeout=120)

doc = pymupdf.open(OUT_PDF)
print("pages:", doc.page_count)
PREV.mkdir(parents=True, exist_ok=True)
for old in PREV.glob("page-*.png"):
    old.unlink()
for i, page in enumerate(doc):
    page.get_pixmap(dpi=110).save(PREV / f"page-{i+1}.png")
    # report how far down the page content reaches (to judge fill)
    blocks = page.get_text("blocks")
    body = [b for b in blocks if b[3] < page.rect.height - 40]
    bottom = max((b[3] for b in body), default=0)
    print(f"page {i+1}: content bottom {bottom:.0f}/{page.rect.height:.0f} pt, images={len(page.get_images())}")
