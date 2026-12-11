"""Build Group06_ImpactID_Proposal_Final.docx:
- Preserves 100% of Claude Opus 5.5's exact proposal content, architecture SVG, and 3-column folder tree.
- Uses comfortable, A4-print-readable Calibri & Consolas typography with restrained Deep Navy academic styling.
- Targets exactly 7 pages for Sections 3.1-3.12, followed by full-width print-readable Figma Appendix with EVERY screen.
"""
import pathlib
import subprocess
import pymupdf
from PIL import Image, ImageOps
import docx
from docx import Document
from docx.shared import Mm, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import qn, nsdecls

HERE = pathlib.Path(__file__).resolve().parent
DOCS = HERE.parent
SRC_CLAUDE = DOCS / "proposal-src"
SHOTS = DOCS / "figma-screenshots"
OUT_DOCX = DOCS / "Group06_ImpactID_Proposal_Final.docx"
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

NAVY = RGBColor(0x1B, 0x36, 0x5D)
INK = RGBColor(0x11, 0x18, 0x27)
MUTED = RGBColor(0x4B, 0x55, 0x63)
CODE_INK = RGBColor(0x1E, 0x29, 0x3B)
NAVY_HEX = "1B365D"
HDR_BG = "EEF2F6"
SUB_BG = "F8FAFC"
BORDER_HEX = "CBD5E1"
BORDER_DARK = "1E293B"


def render_claude_arch_png() -> pathlib.Path:
    """Render Claude's exact architecture.svg at crisp 300 DPI PNG with auto-crop."""
    svg_text = (SRC_CLAUDE / "architecture.svg").read_text(encoding="utf-8")
    # Ensure explicit pixel dimensions matching viewBox="0 0 920 566" so Edge renders cleanly on page 1
    svg_sized = svg_text.replace(
        'viewBox="0 0 920 566"',
        'viewBox="0 0 920 566" width="920" height="566"'
    )
    html = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @page {{ size: 250mm 160mm; margin: 0; }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{ width: 250mm; height: 160mm; background: #ffffff; overflow: hidden; display: flex; align-items: center; justify-content: center; }}
    svg {{ display: block; width: 242mm; height: 148.9mm; }}
    </style></head><body>{svg_sized}</body></html>"""
    tmp_html = HERE / "_claude_arch.html"
    tmp_pdf = HERE / "_claude_arch.pdf"
    out_png = HERE / "claude_architecture.png"
    tmp_html.write_text(html, encoding="utf-8")
    subprocess.run([
        EDGE, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
        f"--print-to-pdf={tmp_pdf}", tmp_html.as_uri()
    ], check=True, timeout=60)
    pdf = pymupdf.open(tmp_pdf)
    # Pick the non-blank page (guaranteed page 0 now, defensive fallback just in case)
    pg_idx = 0
    for idx, pg in enumerate(pdf):
        if len(pg.get_text().strip()) > 20:
            pg_idx = idx
            break
    pix = pdf[pg_idx].get_pixmap(dpi=280, alpha=False)
    img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
    # Tightly crop white margins with a tiny 10px clean pad
    gray = img.convert("L")
    bbox = ImageOps.invert(gray).getbbox()
    if bbox:
        pad = 12
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(img.width, bbox[2] + pad)
        y1 = min(img.height, bbox[3] + pad)
        img = img.crop((x0, y0, x1, y1))
    img.save(out_png, optimize=True)
    pdf.close()
    print(f"Rendered architecture PNG: {out_png} ({img.width}x{img.height})")
    return out_png


def bordered_img(src: pathlib.Path, out_name: str, border_px: int = 2) -> pathlib.Path:
    dst = HERE / out_name
    img = Image.open(src).convert("RGB")
    ImageOps.expand(img, border=border_px, fill=(203, 213, 225)).save(dst, optimize=True)
    return dst


def set_cell_shading(cell, fill_hex: str):
    cell._tc.get_or_add_tcPr().append(parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>'))


def set_cell_margins(cell, top=32, bottom=32, left=65, right=65):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in [("top", top), ("bottom", bottom), ("left", left), ("right", right)]:
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def set_table_borders(table, border_hex=BORDER_HEX, top_bottom_hex=BORDER_DARK, inner_v="E2E8F0"):
    table._tbl.tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="single" w:sz="8" w:space="0" w:color="{top_bottom_hex}"/>'
        f'  <w:bottom w:val="single" w:sz="8" w:space="0" w:color="{top_bottom_hex}"/>'
        f'  <w:insideH w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:insideV w:val="single" w:sz="4" w:space="0" w:color="{inner_v}"/>'
        f'  <w:left w:val="none"/>'
        f'  <w:right w:val="none"/>'
        f'</w:tblBorders>'
    ))


def set_box_table_borders(table, border_hex=BORDER_HEX, left_hex=NAVY_HEX):
    table._tbl.tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:bottom w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:left w:val="single" w:sz="14" w:space="0" w:color="{left_hex}"/>'
        f'  <w:right w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:insideH w:val="none"/>'
        f'  <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
        f'</w:tblBorders>'
    ))


def set_borderless_table(table):
    table._tbl.tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="none"/><w:bottom w:val="none"/><w:left w:val="none"/>'
        f'  <w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    ))


def set_cell_left_accent(cell, accent_hex: str, border_hex="E2E8F0"):
    cell._tc.get_or_add_tcPr().append(parse_xml(
        f'<w:tcBorders {nsdecls("w")}>'
        f'  <w:top w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:bottom w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'  <w:left w:val="single" w:sz="16" w:space="0" w:color="{accent_hex}"/>'
        f'  <w:right w:val="single" w:sz="4" w:space="0" w:color="{border_hex}"/>'
        f'</w:tcBorders>'
    ))


def set_para_bottom_border(p, color_hex=BORDER_HEX, sz="6"):
    p._p.get_or_add_pPr().append(parse_xml(
        f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="{sz}" w:space="2" w:color="{color_hex}"/></w:pBdr>'
    ))


def add_field(run, field_str: str):
    run._r.append(parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="begin"/>'))
    run._r.append(parse_xml(f'<w:instrText {nsdecls("w")} xml:space="preserve"> {field_str} </w:instrText>'))
    run._r.append(parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="separate"/>'))
    run._r.append(parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="end"/>'))


def add_hyperlink(paragraph, text, url, font_size=9.2, bold=False):
    part = paragraph.part
    r_id = part.relate_to(url, docx.opc.constants.RELATIONSHIP_TYPE.HYPERLINK, is_external=True)
    hl = OxmlElement("w:hyperlink")
    hl.set(qn("r:id"), r_id)
    new_run = OxmlElement("w:r")
    rPr = OxmlElement("w:rPr")
    rf = OxmlElement("w:rFonts"); rf.set(qn("w:ascii"), "Calibri"); rf.set(qn("w:hAnsi"), "Calibri")
    rPr.append(rf)
    c = OxmlElement("w:color"); c.set(qn("w:val"), NAVY_HEX); rPr.append(c)
    u = OxmlElement("w:u"); u.set(qn("w:val"), "single"); rPr.append(u)
    sz = OxmlElement("w:sz"); sz.set(qn("w:val"), str(int(font_size * 2))); rPr.append(sz)
    if bold:
        rPr.append(OxmlElement("w:b"))
    new_run.append(rPr)
    t = OxmlElement("w:t"); t.text = text; new_run.append(t)
    hl.append(new_run)
    paragraph._p.append(hl)


def add_rich(p, parts, size=9.2, color=INK):
    """parts: list of str or tuple(kind, text) where kind in ('b','nb','i','c','new')."""
    for item in parts:
        if isinstance(item, str):
            r = p.add_run(item)
            r.font.name = "Calibri"; r.font.size = Pt(size); r.font.color.rgb = color
        else:
            kind, txt = item
            r = p.add_run(txt)
            r.font.size = Pt(size)
            if kind == "b":
                r.font.name = "Calibri"; r.bold = True; r.font.color.rgb = color
            elif kind == "nb":
                r.font.name = "Calibri"; r.bold = True; r.font.color.rgb = NAVY
            elif kind == "i":
                r.font.name = "Calibri"; r.italic = True; r.font.color.rgb = MUTED
            elif kind == "c":
                r.font.name = "Consolas"; r.font.size = Pt(max(size - 0.6, 6.6)); r.font.color.rgb = CODE_INK
            elif kind == "new":
                r.font.name = "Calibri"; r.bold = True; r.font.size = Pt(max(size - 0.6, 7.2)); r.font.color.rgb = NAVY


def set_col_widths(tbl, widths_mm):
    tbl.autofit = False
    total_twips = sum(int(Mm(w).twips) for w in widths_mm)
    tblPr = tbl._tbl.tblPr
    tblW = tblPr.find(qn("w:tblW"))
    if tblW is not None:
        tblPr.remove(tblW)
    tblPr.append(parse_xml(f'<w:tblW {nsdecls("w")} w:w="{total_twips}" w:type="dxa"/>'))
    tblLayout = tblPr.find(qn("w:tblLayout"))
    if tblLayout is not None:
        tblPr.remove(tblLayout)
    tblPr.append(parse_xml(f'<w:tblLayout {nsdecls("w")} w:type="fixed"/>'))
    for i, w in enumerate(widths_mm):
        tbl._tbl.tblGrid[i].set(qn("w:w"), str(int(Mm(w).twips)))
    for row in tbl.rows:
        for i, w in enumerate(widths_mm):
            if i < len(row.cells):
                tw = int(Mm(w).twips)
                row.cells[i].width = Mm(w)
                tcPr = row.cells[i]._tc.get_or_add_tcPr()
                tcW = tcPr.find(qn("w:tcW"))
                if tcW is not None:
                    tcPr.remove(tcW)
                tcPr.append(parse_xml(f'<w:tcW {nsdecls("w")} w:w="{tw}" w:type="dxa"/>'))


def add_section_heading(doc, num, title, space_before=5):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    r1 = p.add_run(f"{num}  ")
    r1.font.name = "Calibri"; r1.font.size = Pt(10.8); r1.bold = True; r1.font.color.rgb = NAVY
    r2 = p.add_run(title)
    r2.font.name = "Calibri"; r2.font.size = Pt(10.8); r2.bold = True; r2.font.color.rgb = INK
    set_para_bottom_border(p, BORDER_HEX, sz="6")
    return p


def add_sub_heading(doc, parts, space_before=3.5):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(space_before)
    p.paragraph_format.space_after = Pt(1.5)
    p.paragraph_format.keep_with_next = True
    add_rich(p, parts if isinstance(parts, list) else [("nb", parts)], size=8.9)
    return p


def add_para(doc, parts, size=8.9, space_after=2.0, left_indent=0, align=WD_ALIGN_PARAGRAPH.LEFT):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.07
    if left_indent:
        p.paragraph_format.left_indent = Mm(left_indent)
    add_rich(p, parts if isinstance(parts, list) else [parts], size=size)
    return p


def add_table(doc, headers, rows, widths_mm, font_size=7.9, pad=(18, 18, 46, 46), zebra=True, keep_together=False):
    tbl = doc.add_table(rows=1 + len(rows), cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(tbl)
    set_col_widths(tbl, widths_mm)

    hdr_row = tbl.rows[0]
    trPr = hdr_row._tr.get_or_add_trPr()
    trPr.append(OxmlElement("w:tblHeader"))
    trPr.append(OxmlElement("w:cantSplit"))
    for i, h_txt in enumerate(headers):
        c = hdr_row.cells[i]
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(c, HDR_BG)
        set_cell_margins(c, top=26, bottom=26, left=pad[2], right=pad[3])
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.04
        if keep_together:
            p.paragraph_format.keep_with_next = True
        r = p.add_run(h_txt)
        r.font.name = "Calibri"; r.font.size = Pt(font_size); r.bold = True; r.font.color.rgb = NAVY

    for r_idx, row_data in enumerate(rows):
        row = tbl.rows[r_idx + 1]
        row._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
        bg = "FAFAFA" if (zebra and r_idx % 2 == 1) else None
        for c_idx, val in enumerate(row_data):
            c = row.cells[c_idx]
            c.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            if bg:
                set_cell_shading(c, bg)
            set_cell_margins(c, *pad)
            p = c.paragraphs[0]
            p.paragraph_format.space_before = Pt(0); p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.04
            if keep_together and r_idx < len(rows) - 1:
                p.paragraph_format.keep_with_next = True
            add_rich(p, val if isinstance(val, list) else [val], size=font_size)
    return tbl


def build():
    arch_png = render_claude_arch_png()

    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Mm(210)
    sec.page_height = Mm(297)
    sec.top_margin = Mm(10.5)
    sec.bottom_margin = Mm(10.5)
    sec.left_margin = Mm(12)
    sec.right_margin = Mm(12)
    sec.header_distance = Mm(5.5)
    sec.footer_distance = Mm(5.5)
    sec.different_first_page_header_footer = True

    doc.styles["Normal"].font.name = "Calibri"
    doc.styles["Normal"].font.size = Pt(8.9)
    doc.styles["Normal"].font.color.rgb = INK

    # Running Header (pages 2+)
    hp = sec.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hp.paragraph_format.space_after = Pt(1.5)
    hr = hp.add_run("CSC4161 · Group 06 · ImpactID — Final Project Proposal")
    hr.font.name = "Calibri"; hr.font.size = Pt(7.8); hr.font.color.rgb = MUTED
    set_para_bottom_border(hp, "E2E8F0", sz="4")

    # Running Footer (all pages) — 2-column borderless table guarantees pixel-perfect left/right alignment!
    for ftr in [sec.first_page_footer, sec.footer]:
        # Remove extra spacing on default empty paragraph, or use a compact 2-col table cleanly
        p0 = ftr.paragraphs[0]
        p0.paragraph_format.space_before = Pt(0); p0.paragraph_format.space_after = Pt(0); p0.paragraph_format.line_spacing = 0.2
        r0 = p0.add_run(""); r0.font.size = Pt(1)
        ftbl = ftr.add_table(rows=1, cols=2, width=Mm(186))
        ftbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        set_col_widths(ftbl, [142, 44])
        ftbl._tbl.tblPr.append(parse_xml(
            f'<w:tblBorders {nsdecls("w")}>'
            f'  <w:top w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>'
            f'  <w:bottom w:val="none"/><w:left w:val="none"/><w:right w:val="none"/>'
            f'  <w:insideH w:val="none"/><w:insideV w:val="none"/>'
            f'</w:tblBorders>'
        ))
        fcL, fcR = ftbl.rows[0].cells
        set_cell_margins(fcL, top=24, bottom=0, left=0, right=0)
        set_cell_margins(fcR, top=24, bottom=0, left=0, right=0)
        fpL = fcL.paragraphs[0]
        fpL.alignment = WD_ALIGN_PARAGRAPH.LEFT
        fpL.paragraph_format.space_before = Pt(0); fpL.paragraph_format.space_after = Pt(0)
        r1 = fpL.add_run("American International University-Bangladesh · Dept. of Computer Science")
        r1.font.name = "Calibri"; r1.font.size = Pt(7.8); r1.font.color.rgb = MUTED

        fpR = fcR.paragraphs[0]
        fpR.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        fpR.paragraph_format.space_before = Pt(0); fpR.paragraph_format.space_after = Pt(0)
        r_lbl = fpR.add_run("Page "); r_lbl.font.name = "Calibri"; r_lbl.font.size = Pt(7.8); r_lbl.font.color.rgb = MUTED
        r_pg = fpR.add_run(); r_pg.font.name = "Calibri"; r_pg.font.size = Pt(7.8); r_pg.font.color.rgb = MUTED
        add_field(r_pg, "PAGE")
        r2 = fpR.add_run(" of "); r2.font.name = "Calibri"; r2.font.size = Pt(7.8); r2.font.color.rgb = MUTED
        r_tot = fpR.add_run(); r_tot.font.name = "Calibri"; r_tot.font.size = Pt(7.8); r_tot.font.color.rgb = MUTED
        add_field(r_tot, "NUMPAGES")

    # ================================================================
    # COVER BANNER (Clean Academic Word — Zero AI-template clutter)
    # ================================================================
    b_tbl = doc.add_table(rows=1, cols=2)
    b_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_col_widths(b_tbl, [126, 60])
    b_tbl._tbl.tblPr.append(parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'  <w:top w:val="single" w:sz="18" w:space="0" w:color="{NAVY_HEX}"/>'
        f'  <w:bottom w:val="single" w:sz="6" w:space="0" w:color="{BORDER_HEX}"/>'
        f'  <w:left w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/>'
        f'</w:tblBorders>'
    ))
    cL, cR = b_tbl.rows[0].cells
    set_cell_margins(cL, top=55, bottom=55, left=0, right=40)
    set_cell_margins(cR, top=55, bottom=55, left=40, right=0)
    cR.vertical_alignment = WD_ALIGN_VERTICAL.BOTTOM

    pL = cL.paragraphs[0]
    pL.paragraph_format.space_after = Pt(1.5)
    r = pL.add_run("AMERICAN INTERNATIONAL UNIVERSITY-BANGLADESH · DEPARTMENT OF COMPUTER SCIENCE\n")
    r.font.name = "Calibri"; r.font.size = Pt(8); r.bold = True; r.font.color.rgb = MUTED
    r = pL.add_run("ImpactID — Final Project Proposal\n")
    r.font.name = "Calibri"; r.font.size = Pt(18); r.bold = True; r.font.color.rgb = NAVY
    r = pL.add_run("A Verification-Based Volunteer Contribution Tracking and Impact Passport Platform")
    r.font.name = "Calibri"; r.font.size = Pt(10); r.italic = True; r.font.color.rgb = MUTED

    pR = cR.paragraphs[0]
    pR.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    pR.paragraph_format.space_after = Pt(1.5)
    pR.paragraph_format.line_spacing = 1.15
    r = pR.add_run("CSC4161\n"); r.font.name = "Calibri"; r.font.size = Pt(10.5); r.bold = True; r.font.color.rgb = INK
    r = pR.add_run("Advanced Programming in Web Technology\nGroup 06 · Section E · Fall 2026–2027")
    r.font.name = "Calibri"; r.font.size = Pt(8.2); r.bold = True; r.font.color.rgb = NAVY

    # ================================================================
    # 3.1 COVER DETAILS (Exact Claude content)
    # ================================================================
    add_section_heading(doc, "3.1", "Cover Details", space_before=5)
    p_meta = doc.add_paragraph()
    p_meta.paragraph_format.space_before = Pt(0); p_meta.paragraph_format.space_after = Pt(3); p_meta.paragraph_format.line_spacing = 1.14
    add_rich(p_meta, [
        ("nb", "Project title: "), ("b", "ImpactID"), " — A Verification-Based Volunteer Contribution Tracking and Impact Passport Platform\n",
        ("nb", "Group number: "), "06 (Section E)     |     ",
        ("nb", "Semester: "), "Fall 2026–2027     |     ",
        ("nb", "Submitted to: "), "Sultanul Arifeen Hamim, Lecturer, Department of Computer Science\n",
        ("nb", "Mid-term repository: "),
    ], size=9.0)
    add_hyperlink(p_meta, "github.com/Noobie33/impactid-volunteer-platform",
                  "https://github.com/Noobie33/impactid-volunteer-platform", font_size=9.0)

    add_table(
        doc,
        ["Class SL", "Student ID", "Name", "Section", "Main responsibility (frontend / backend / both)"],
        [
            ["11", "23-52918-2", [("b", "Umme Fahmida Sultana")], "E",
             [("b", "Both"), " — Backend: Auth, Users, Organizations · Frontend: Landing, Login, Register, Profile & Privacy, Organizations"]],
            ["5", "23-52359-2", [("b", "Intisar Jaman Chowdhoury")], "E",
             [("b", "Both"), " — Backend: Opportunities, Community Requests, Applications, Participations · Frontend: Opportunities, Opportunity Detail, Community Requests, My Activities"]],
            ["9", "23-52849-2", [("b", "Shazzad Hossain Setu")], "E",
             [("b", "Both"), " — Backend: DB Schema & Migrations, Verification, Fraud Flags, Audit Logs, Admin · Frontend: Role-Aware Dashboard, Verification Queue, Admin Moderation (Orgs, Users, Fraud Flags, Audit Logs, Revocations)"]],
            ["10", "23-52867-2", [("b", "Emran Ahmed Tanzim")], "E",
             [("b", "Both"), " — Backend: Impact Passport, Public Sharing, Causes, Skills · Frontend: Personal Impact Passport, Public Verification Passport, Admin Causes & Skills Catalogs"]],
        ],
        [14, 21, 36, 13, 102],
        font_size=8.0,
        pad=(16, 16, 44, 44),
    )

    # Continuation Callout (Clean Academic Box — 100% of Claude's content, 2 columns for New Backend vs Frontend)
    sp0 = doc.add_paragraph(); sp0.paragraph_format.space_after = Pt(1.5)
    cont_tbl = doc.add_table(rows=2, cols=2)
    cont_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_box_table_borders(cont_tbl)
    set_col_widths(cont_tbl, [93, 93])

    top_cell = cont_tbl.cell(0, 0).merge(cont_tbl.cell(0, 1))
    set_cell_shading(top_cell, SUB_BG)
    set_cell_margins(top_cell, top=32, bottom=24, left=72, right=72)
    cont_tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    pt0 = top_cell.paragraphs[0]
    pt0.paragraph_format.space_after = Pt(1.5); pt0.paragraph_format.line_spacing = 1.06
    add_rich(pt0, [
        ("nb", "Continuation of the mid-term project — what already exists, what is new in the backend, and what the frontend adds\n"),
        ("b", "Carried over (implemented & tested): "),
        "NestJS 11 + TypeScript + TypeORM + PostgreSQL API with 15 modules and 14 normalized tables (migration ",
        ("c", "1794182400000-CreateImpactIdCoreSchema"), ", ", ("c", "synchronize: false"),
        "); bcrypt + Passport JWT, ", ("c", "@Roles()"), " + ", ("c", "RolesGuard"), ", ", ("c", "SUSPENDED"),
        " blocking and service-level ownership checks; global ", ("c", "ValidationPipe"),
        " (whitelist, forbidNonWhitelisted, transform) with separate Create/Update DTOs; global ", ("c", "HttpExceptionFilter"),
        " returning ", ("c", "{ success: false, statusCode, message, path, timestamp }"), "; ", ("c", "pessimistic_write"),
        " transactions for acceptance, approval and revocation; Swagger at ", ("c", "/api/docs"), ", Helmet and a ", ("c", "CORS_ORIGINS"), " allow-list."
    ], size=8.0)

    c_nb, c_fe = cont_tbl.rows[1].cells
    cont_tbl.rows[1]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    for cell in (c_nb, c_fe):
        set_cell_shading(cell, SUB_BG)
        set_cell_margins(cell, top=18, bottom=30, left=72, right=66)

    p_nb = c_nb.paragraphs[0]; p_nb.paragraph_format.space_after = Pt(1.5); p_nb.paragraph_format.line_spacing = 1.05
    add_rich(p_nb, [("nb", "NEW IN THE BACKEND (FINAL TERM)")], size=8.0)
    nb_items = [
        [("b", "1. Session lifecycle: "), ("c", "POST /auth/refresh"), ", ", ("c", "POST /auth/logout"), ", and the safe ", ("c", "user"), " + ", ("c", "profile"), " object returned by ", ("c", "POST /auth/login"), " (as ", ("c", "/auth/register"), " already does) for httpOnly cookie sessions."],
        [("b", "2. "), ("c", "GET /verifications"), (": "), "paginated, role-scoped decision history (owners/requesters; admins search ", ("c", "APPROVED"), " items to revoke)."],
        [("b", "3. Scoped filters: "), ("c", "ownerUserId=me"), " on ", ("c", "GET /organizations"), ", ", ("c", "requesterId=me"), " on ", ("c", "GET /community-requests"), "."],
        [("b", "4. Global response transform interceptor: "), "one ", ("c", "{ success: true, data, meta? }"), " envelope for all 15 modules."],
        [("b", "5. "), ("c", "GET /dashboard/summary"), ": role-aware KPI counts and monthly / cause-grouped hour series."],
        [("b", "6. Deployment & demo seeder: "), "complete ", ("c", "src/seeder.ts"), "; extend ", ("c", "CORS_ORIGINS"), " to the Vercel origin."],
    ]
    for it in nb_items:
        pi = c_nb.add_paragraph(); pi.paragraph_format.space_after = Pt(1.0); pi.paragraph_format.line_spacing = 1.05
        add_rich(pi, it, size=7.9)

    p_fe = c_fe.paragraphs[0]; p_fe.paragraph_format.space_after = Pt(1.5); p_fe.paragraph_format.line_spacing = 1.05
    add_rich(p_fe, [("nb", "WHAT THE NEXT.JS FRONTEND ADDS (ENTIRELY NEW)")], size=8.0)
    fe_items = [
        [("b", "1. 14-page responsive Next.js 16 App Router + TypeScript app"), " on the course ", ("i", "Next Theme"), " boilerplate (React 19, Tailwind CSS v4, shadcn/ui v4, Zod v4, Lucide)."],
        [("b", "2. Zero mock data: "), "every page reads and writes live data through the NestJS REST API."],
        [("b", "3. BFF httpOnly-cookie auth & role routing: "), ("c", "/api/auth/login|register|refresh|logout|me"), " keep JWTs out of ", ("c", "localStorage"), "; ", ("c", "proxy.ts"), " + server layouts isolate Volunteer, Organization and Administrator workspaces."],
        [("b", "4. Full UX states & forms: "), "Zod validation, inline ", ("c", "400/401/403/409"), " API errors, skeleton loading, retry error banners and empty states on every data route."],
        [("b", "5. Bonus: "), "URL-synced search/filter/pagination, Recharts dashboards, dark mode, Sonner toasts, ISR catalogs, live Vercel + managed PostgreSQL deployment."],
    ]
    for it in fe_items:
        pi = c_fe.add_paragraph(); pi.paragraph_format.space_after = Pt(1.0); pi.paragraph_format.line_spacing = 1.05
        add_rich(pi, it, size=7.9)

    # ================================================================
    # 3.2 PROBLEM STATEMENT, 3.3 OBJECTIVES, 3.4 SCOPE
    # ================================================================
    add_section_heading(doc, "3.2", "Problem Statement", space_before=5)
    add_para(doc, [
        "Volunteers, non-profit organizations, and reviewers such as scholarship committees, universities, and employers lack a reliable way to verify community service history. Today, volunteering claims are fragmented across printed NGO certificates, campus attendance spreadsheets, informal chat messages, and self-written CVs or LinkedIn entries—none of which prove who confirmed the work, how many hours were actually approved, or whether a confirmation was later withdrawn. ImpactID solves this gap with a full-stack verification platform where volunteers discover opportunities or community help requests, record completions, receive tamper-evident approvals from authorized organizers or requesters, and share a privacy-controlled public Impact Passport that reviewers can trust without contacting multiple sources."
    ], size=8.8, space_after=2, align=WD_ALIGN_PARAGRAPH.JUSTIFY)

    add_section_heading(doc, "3.3", "Objectives", space_before=4)
    objs = [
        [("b", "1. End-to-end activity lifecycle: "), "approved organizations publish opportunities and volunteers discover, apply, complete and submit hours via Next.js pages backed by PostgreSQL, with zero duplicate applications or over-capacity acceptances."],
        [("b", "2. Atomic, source-separated verification: "), "only the authorized activity owner or community requester can approve/reject a completed participation, inside a single ACID transaction, keeping ", ("c", "ORGANIZATION_VERIFIED"), ", ", ("c", "COMMUNITY_VERIFIED"), " and unverified ", ("c", "SELF_REPORTED"), " credits strictly separated."],
        [("b", "3. Privacy-first public Impact Passport: "), "every volunteer has a private-by-default passport where record-level visibility (", ("c", "PUBLIC"), "/", ("c", "PRIVATE"), "), a sharing toggle and token rotation control a no-login public page whose totals are recalculated only from active, public, verified records."],
        [("b", "4. Accountable administration & revocation: "), "administrators approve/reject organizations, suspend/reactivate users, triage fraud flags, manage skills/causes, and atomically revoke fraudulent verifications with mandatory reasons recorded in an append-only audit log."],
        [("b", "5. Production-ready secure full stack: "), "a responsive, accessible 14-page Next.js App Router frontend with httpOnly-cookie authentication, Zod validation, correct SSR/ISR/client boundaries, and live cloud deployment (Vercel + hosted NestJS/PostgreSQL)."],
    ]
    for o in objs:
        add_para(doc, o, size=8.7, space_after=1.3, left_indent=3)

    add_section_heading(doc, "3.4", "Scope", space_before=4)
    add_para(doc, [
        ("nb", "In scope: "),
        "public landing and opportunity browsing; Volunteer/Organization registration and login (httpOnly JWT cookies); organization onboarding with admin approval; Opportunity and Community Request CRUD with cause/skill tagging; application accept/reject/withdraw and participation completion; organization and community verification approvals/rejections; personal Impact Passport with self-reported entries, visibility controls and token rotation; public read-only passport verification page; admin console (organization approval, user status, fraud-flag review, verification revocation, audit-log viewer, causes & skills CRUD); URL-synced filters, dashboard charts, dark mode, toasts and live Vercel deployment."
    ], size=8.7, space_after=1.6, align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    add_para(doc, [
        ("nb", "Out of scope: "),
        "native mobile apps (iOS/Android); monetary donations or payment gateways; real-time chat or social follower graphs; physical QR/GPS attendance hardware; automated medical eligibility checks for blood donation; localization beyond English."
    ], size=8.7, space_after=2)

    # ================================================================
    # 3.5 USERS AND ROLES
    # ================================================================
    add_section_heading(doc, "3.5", "Users and Roles", space_before=4)
    add_para(doc, [
        "Three authenticated roles (", ("c", "VOLUNTEER"), ", ", ("c", "ORGANIZATION"), ", ", ("c", "ADMINISTRATOR"),
        ") plus unauthenticated public viewers. A volunteer who posts a community request acts as a ", ("i", "Community Requester"),
        " through ownership of that request (not a fourth role). Public registration permits only ", ("c", "VOLUNTEER"), " or ", ("c", "ORGANIZATION"), "; administrators are seeded."
    ], size=8.6, space_after=2)
    add_table(
        doc,
        ["Role", "What they can do in the API", "Pages they can see"],
        [
            [[("b", "Public Viewer"), "\n(unauthenticated)"],
             ["Register (", ("c", "POST /auth/register"), "), login (", ("c", "POST /auth/login"), "), browse open opportunities (", ("c", "GET /opportunities"), ", ", ("c", "/opportunities/:id"), ") and community requests (", ("c", "GET /community-requests"), "), view causes/skills (", ("c", "GET /causes"), ", ", ("c", "/skills"), "), inspect shared passports (", ("c", "GET /public-sharing/passport/:shareToken"), ")."],
             [("c", "/"), ", ", ("c", "/login"), ", ", ("c", "/register"), ", ", ("c", "/opportunities"), ", ", ("c", "/opportunities/[id]"), ", ", ("c", "/community-requests"), ", ", ("c", "/public/passport/[shareToken]")]],
            [[("b", "Volunteer"), "\n(incl. Community Requester by ownership)"],
             ["All public endpoints + profile & privacy (", ("c", "GET /users/me"), ", ", ("c", "PATCH /users/me/profile"), "); post/edit/delete own community requests; apply/withdraw (", ("c", "POST /applications"), ", ", ("c", "PATCH /applications/:id/withdraw"), "); decide offers on own requests (", ("c", "PATCH /applications/:id/decision"), "); submit completion (", ("c", "PATCH /participations/:id/complete"), "); approve/reject completions on own requests (", ("c", "POST /verifications/:participationId/approve|reject"), "); manage Impact Passport & self-reported records, toggle visibility, rotate share token."],
             ["All public pages + ", ("c", "/dashboard"), ", ", ("c", "/profile"), ", ", ("c", "/organizations"), " (browse), ", ("c", "/my-activities"), ", ", ("c", "/verifications"), " (own community requests), ", ("c", "/impact-passport")]],
            [[("b", "Organization"), "\n(owner)"],
             ["All public endpoints + own profile; create/edit/archive own organizations (", ("c", "POST/PATCH/DELETE /organizations"), "); create/edit/close opportunities once ", ("c", "APPROVED"), " (", ("c", "POST/PATCH/DELETE /opportunities"), "); review applications (", ("c", "PATCH /applications/:id/decision"), "); view participations; approve/reject completions (", ("c", "POST /verifications/:participationId/approve|reject"), ") and view verification details."],
             ["All public pages + ", ("c", "/dashboard"), ", ", ("c", "/profile"), ", ", ("c", "/organizations"), ", ", ("c", "/my-activities"), " (incoming applications & participations), ", ("c", "/verifications")]],
            [[("b", "Administrator"), "\n(seeded)"],
             ["Approve/reject pending organizations (", ("c", "PATCH /admin/organizations/:id/approve|reject"), "); list users and suspend/reactivate (", ("c", "GET /users"), ", ", ("c", "PATCH /admin/users/:id/status"), "); list & review fraud flags (", ("c", "GET/PATCH /admin/fraud-flags"), "); atomically revoke approved verifications (", ("c", "POST /admin/verifications/:id/revoke"), "); read append-only audit logs (", ("c", "GET /admin/audit-logs"), "); full CRUD on causes & skills."],
             ["All public pages + ", ("c", "/dashboard"), ", ", ("c", "/profile"), ", ", ("c", "/organizations"), ", ", ("c", "/admin"), " (", ("c", "/organizations"), ", ", ("c", "/users"), ", ", ("c", "/fraud-flags"), ", ", ("c", "/audit-logs"), ", ", ("c", "/catalogs"), ")"]],
        ],
        [27, 105, 54],
        font_size=7.9,
        pad=(14, 14, 42, 42),
    )

    # ================================================================
    # 3.6 SYSTEM ARCHITECTURE (Claude's exact SVG diagram + 3 JWT cards)
    # ================================================================
    add_section_heading(doc, "3.6", "System Architecture", space_before=5)
    p_fig = doc.add_paragraph()
    p_fig.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_fig.paragraph_format.space_before = Pt(1.5); p_fig.paragraph_format.space_after = Pt(1.5); p_fig.paragraph_format.keep_with_next = True
    p_fig.add_run().add_picture(str(arch_png), width=Mm(154))

    p_cap = doc.add_paragraph()
    p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_cap.paragraph_format.space_after = Pt(3); p_cap.paragraph_format.keep_with_next = True
    add_rich(p_cap, [
        ("b", "Figure 1. "),
        "ImpactID system architecture — Browser → Next.js App Router (httpOnly-cookie BFF) → NestJS 11 REST API (JWT strategy + Roles guard) → PostgreSQL (14 tables). Badges mark where the JWT is ① created, ② stored and ③ checked."
    ], size=8.0, color=MUTED)

    jwt_tbl = doc.add_table(rows=1, cols=3)
    jwt_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_borderless_table(jwt_tbl)
    set_col_widths(jwt_tbl, [61, 62, 63])
    jwt_tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    jwt_defs = [
        ("059669", "F8FAFC", [
            ("b", "① Where the JWT is created\n"),
            "NestJS ", ("c", "AuthService.signTokens()"), " on ", ("c", "POST /auth/register"), " and ", ("c", "POST /auth/login"),
            ", after ", ("c", "bcrypt.compare"), "; signed with ", ("c", "JWT_BEARER_SECRET"), " / ", ("c", "JWT_REFRESH_SECRET"), "."
        ]),
        ("D97706", "F8FAFC", [
            ("b", "② Where it is stored on the frontend\n"),
            "Only in ", ("c", "httpOnly"), ", ", ("c", "SameSite=Lax"), ", ", ("c", "Secure"), " (prod) cookies ",
            ("c", "impactid_access_token"), " / ", ("c", "impactid_refresh_token"), ", set by Next.js Route Handlers (",
            ("c", "/api/auth/*"), ", ", ("c", "src/lib/auth-server.ts"), " pattern). Never in ", ("c", "localStorage"), "; unreadable by client JS."
        ]),
        ("BE123C", "F8FAFC", [
            ("b", "③ Where it is checked\n"),
            "(a) Next.js ", ("c", "proxy.ts"), " + protected server layouts check cookie presence and fetch ", ("c", "/users/me"),
            " for role gating/redirects. (b) NestJS ", ("c", "JwtStrategy"), " validates the Bearer signature/expiry and that the user is ",
            ("c", "ACTIVE"), " (", ("c", "401"), "); ", ("c", "RolesGuard"), " enforces ", ("c", "@Roles(...)"), " (", ("c", "403"), "); services verify ownership (", ("c", "403"), ")."
        ]),
    ]
    for idx, (acc, bg, parts) in enumerate(jwt_defs):
        cell = jwt_tbl.rows[0].cells[idx]
        set_cell_shading(cell, bg)
        set_cell_left_accent(cell, acc)
        set_cell_margins(cell, top=28, bottom=28, left=56, right=48)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.06
        add_rich(p, parts, size=7.8)

    # ================================================================
    # 3.7 BACKEND DESCRIPTION (Exact 14 entities + all 49 endpoints)
    # ================================================================
    add_section_heading(doc, "3.7", "Backend Description", space_before=5)
    add_sub_heading(doc, "(a) Entities and relationships — 14 tables (1:1, several 1:N, and M:N via a junction table)", space_before=2)
    add_table(
        doc,
        ["Entity (SQL table)", "Main fields", "Relationships"],
        [
            [[("b", "UserEntity"), " (", ("c", "users"), ")"], [("c", "id"), " (UUID PK), ", ("c", "email"), " (unique), ", ("c", "password_hash"), ", ", ("c", "role"), " (", ("c", "VOLUNTEER|ORGANIZATION|ADMINISTRATOR"), "), ", ("c", "status"), " (", ("c", "ACTIVE|SUSPENDED"), "), timestamps"], ["1:1 ", ("c", "profiles"), "; 1:N ", ("c", "organizations"), " (owner), ", ("c", "community_requests"), ", ", ("c", "applications"), ", ", ("c", "participations"), ", ", ("c", "verifications"), " (verifier), ", ("c", "impact_records"), ", ", ("c", "audit_logs")]],
            [[("b", "ProfileEntity"), " (", ("c", "profiles"), ")"], [("c", "user_id"), " (UUID PK/FK), ", ("c", "display_name"), ", ", ("c", "bio"), ", ", ("c", "sharing_enabled"), " (default ", ("c", "false"), "), ", ("c", "share_token"), " (UUID unique), ", ("c", "updated_at")], ["1:1 ", ("c", "users"), " (ON DELETE CASCADE)"]],
            [[("b", "OrganizationEntity"), " (", ("c", "organizations"), ")"], [("c", "id"), ", ", ("c", "owner_user_id"), " (FK), ", ("c", "name"), ", ", ("c", "description"), ", ", ("c", "approval_status"), " (", ("c", "PENDING|APPROVED|REJECTED"), "), ", ("c", "approved_by"), " (FK), ", ("c", "approved_at"), ", ", ("c", "deleted_at"), " (soft delete)"], ["N:1 ", ("c", "users"), " (owner & approver); 1:N ", ("c", "opportunities")]],
            [[("b", "CauseEntity"), " (", ("c", "causes"), ")"], [("c", "id"), ", ", ("c", "name"), " (unique), ", ("c", "is_active"), ", ", ("c", "created_at")], ["1:N ", ("c", "opportunities"), ", ", ("c", "community_requests"), ", ", ("c", "impact_records")]],
            [[("b", "SkillEntity"), " (", ("c", "skills"), ")"], [("c", "id"), ", ", ("c", "name"), " (unique), ", ("c", "is_active"), ", ", ("c", "created_at")], ["M:N ", ("c", "opportunities"), " via ", ("c", "opportunity_skills")]],
            [[("b", "OpportunityEntity"), " (", ("c", "opportunities"), ")"], [("c", "id"), ", ", ("c", "organization_id"), " (FK), ", ("c", "cause_id"), " (FK), ", ("c", "title"), ", ", ("c", "description"), ", ", ("c", "location"), ", ", ("c", "starts_at"), ", ", ("c", "ends_at"), ", ", ("c", "capacity"), " (>0), ", ("c", "is_time_based"), ", ", ("c", "status"), " (", ("c", "OPEN|CLOSED|CANCELLED"), "), ", ("c", "deleted_at")], ["N:1 ", ("c", "organizations"), ", N:1 ", ("c", "causes"), ", M:N ", ("c", "skills"), ", 1:N ", ("c", "applications")]],
            [[("c", "opportunity_skills"), " (junction)"], [("c", "opportunity_id"), " (PK/FK), ", ("c", "skill_id"), " (PK/FK)"], ["Composite PK joining ", ("c", "opportunities"), " ↔ ", ("c", "skills"), " (M:N)"]],
            [[("b", "CommunityRequestEntity"), " (", ("c", "community_requests"), ")"], [("c", "id"), ", ", ("c", "requester_id"), " (FK), ", ("c", "cause_id"), " (FK), ", ("c", "title"), ", ", ("c", "description"), ", ", ("c", "approximate_area"), ", ", ("c", "starts_at"), ", ", ("c", "ends_at"), ", ", ("c", "is_time_based"), ", ", ("c", "status"), ", ", ("c", "deleted_at")], ["N:1 ", ("c", "users"), " (requester), N:1 ", ("c", "causes"), ", 1:N ", ("c", "applications")]],
            [[("b", "ApplicationEntity"), " (", ("c", "applications"), ")"], [("c", "id"), ", ", ("c", "volunteer_id"), " (FK), ", ("c", "opportunity_id"), " (nullable FK), ", ("c", "request_id"), " (nullable FK), ", ("c", "status"), " (", ("c", "PENDING|ACCEPTED|REJECTED|WITHDRAWN"), "), ", ("c", "applied_at")], ["N:1 ", ("c", "users"), "; XOR CHECK — exactly one of opportunity / request; UNIQUE ", ("c", "(volunteer_id, opportunity_id)"), " & ", ("c", "(volunteer_id, request_id)"), "; 1:0..1 ", ("c", "participations")]],
            [[("b", "ParticipationEntity"), " (", ("c", "participations"), ")"], [("c", "id"), ", ", ("c", "application_id"), " (unique FK), ", ("c", "volunteer_id"), " (FK), ", ("c", "status"), " (", ("c", "ACCEPTED|PENDING_VERIFICATION|VERIFIED|REJECTED|REVOKED"), "), ", ("c", "accepted_at"), ", ", ("c", "completion_note"), ", ", ("c", "proposed_hours"), ", ", ("c", "completed_at")], ["1:1 ", ("c", "applications"), ", N:1 ", ("c", "users"), ", 1:0..1 ", ("c", "verifications"), ", 1:N ", ("c", "fraud_flags")]],
            [[("b", "VerificationEntity"), " (", ("c", "verifications"), ")"], [("c", "id"), ", ", ("c", "participation_id"), " (unique FK), ", ("c", "verifier_id"), " (FK), ", ("c", "type"), " (", ("c", "ORGANIZATION|COMMUNITY"), "), ", ("c", "status"), " (", ("c", "APPROVED|REJECTED|REVOKED"), "), ", ("c", "confirmed_hours"), ", ", ("c", "reason"), ", ", ("c", "decided_at")], ["1:1 ", ("c", "participations"), ", N:1 ", ("c", "users"), " (verifier), 1:0..1 ", ("c", "impact_records")]],
            [[("b", "ImpactRecordEntity"), " (", ("c", "impact_records"), ")"], [("c", "id"), ", ", ("c", "volunteer_id"), " (FK), ", ("c", "verification_id"), " (nullable unique FK), ", ("c", "cause_id"), " (FK), ", ("c", "source_type"), " (", ("c", "ORGANIZATION_VERIFIED|COMMUNITY_VERIFIED|SELF_REPORTED"), "), ", ("c", "title"), ", ", ("c", "activity_date"), ", ", ("c", "status"), " (", ("c", "ACTIVE|REVOKED"), "), ", ("c", "visibility"), " (", ("c", "PUBLIC|PRIVATE"), ", default ", ("c", "PRIVATE"), "), ", ("c", "self_reported_hours"), ", ", ("c", "created_at")], ["N:1 ", ("c", "users"), ", 0..1:1 ", ("c", "verifications"), " (CHECK enforces verified vs self-reported integrity), N:1 ", ("c", "causes")]],
            [[("b", "FraudFlagEntity"), " (", ("c", "fraud_flags"), ")"], [("c", "id"), ", ", ("c", "participation_id"), " (FK), ", ("c", "rule_code"), ", ", ("c", "details"), " (jsonb), ", ("c", "status"), " (", ("c", "OPEN|DISMISSED|CONFIRMED"), "), ", ("c", "reviewed_by"), " (FK), ", ("c", "created_at"), ", ", ("c", "reviewed_at")], ["N:1 ", ("c", "participations"), ", N:1 ", ("c", "users"), " (admin reviewer)"]],
            [[("b", "AuditLogEntity"), " (", ("c", "audit_logs"), ")"], [("c", "id"), ", ", ("c", "actor_id"), " (FK), ", ("c", "action"), ", ", ("c", "target_type"), ", ", ("c", "target_id"), ", ", ("c", "reason"), ", ", ("c", "details"), " (jsonb), ", ("c", "created_at")], ["N:1 ", ("c", "users"), " (append-only; logical target reference)"]],
        ],
        [36, 85, 65],
        font_size=7.6,
        pad=(12, 12, 42, 42),
    )

    add_sub_heading(doc, [
        ("nb", "(b) Planned endpoints, grouped by module "),
        ("i", "— verified against src/modules/**/*.controller.ts; [NEW] = final-term addition. All lists are paginated and documented in Swagger.")
    ], space_before=4)

    # All 49 individual endpoints from Claude's HTML verbatim, cleanly grouped
    ep_rows = [
        ("Auth", "POST", [("/auth/register", "c")], ["Register Volunteer or Organization (bcrypt + profile transaction)"], ["Public"]),
        ("Auth", "POST", [("/auth/login", "c")], ["Authenticate email/password and issue JWT tokens (+ user payload ", ("new", "[NEW]"), ")"], ["Public"]),
        ("Auth", "GET", [("/auth/me", "c")], ["Return authenticated JWT payload"], ["Authenticated"]),
        ("Auth", "POST", [("/auth/refresh ", "c"), ("new", "[NEW]")], ["Rotate / issue a fresh access token using the refresh token"], ["Public (refresh token)"]),
        ("Auth", "POST", [("/auth/logout ", "c"), ("new", "[NEW]")], ["End session / invalidate refresh flow"], ["Authenticated"]),
        ("Users", "GET", [("/users/me", "c")], ["Fetch logged-in user + profile"], ["Authenticated"]),
        ("Users", "PATCH", [("/users/me/profile", "c")], ["Update ", ("c", "displayName"), ", ", ("c", "bio"), ", ", ("c", "sharingEnabled")], ["Authenticated"]),
        ("Users", "POST", [("/users/me/profile/rotate-token", "c")], ["Rotate profile ", ("c", "shareToken")], ["Authenticated"]),
        ("Users", "GET", [("/users, /users/:id", "c")], ["List users (paginated) / get user by ID"], [("c", "ADMINISTRATOR")]),
        ("Organizations", "GET", [("/organizations, /organizations/:id", "c")], ["Paginated list (filter ", ("c", "status"), ", ", ("c", "ownerUserId=me "), ("new", "[NEW]"), ") / detail"], ["Public"]),
        ("Organizations", "POST", [("/organizations", "c")], ["Create organization (", ("c", "PENDING"), " status)"], [("c", "ORGANIZATION"), ", ", ("c", "ADMINISTRATOR")]),
        ("Organizations", "PATCH", [("/organizations/:id", "c")], ["Update organization details"], ["Owner / ", ("c", "ADMINISTRATOR")]),
        ("Organizations", "DELETE", [("/organizations/:id", "c")], ["Soft-delete organization"], ["Owner / ", ("c", "ADMINISTRATOR")]),
        ("Opportunities", "GET", [("/opportunities, /opportunities/:id", "c")], ["Paginated browse/search (", ("c", "search"), ", ", ("c", "causeId"), ", ", ("c", "skillId"), ", ", ("c", "organizationId"), ", ", ("c", "date"), ", ", ("c", "status"), ") / detail"], ["Public"]),
        ("Opportunities", "POST", [("/opportunities", "c")], ["Create opportunity (approved organization only, tags skills)"], [("c", "ORGANIZATION"), ", ", ("c", "ADMINISTRATOR")]),
        ("Opportunities", "PATCH", [("/opportunities/:id", "c")], ["Update or close/cancel opportunity (pessimistic lock)"], ["Owner / ", ("c", "ADMINISTRATOR")]),
        ("Opportunities", "DELETE", [("/opportunities/:id", "c")], ["Soft-delete opportunity"], ["Owner / ", ("c", "ADMINISTRATOR")]),
        ("Community Requests", "GET", [("/community-requests, /community-requests/:id", "c")], ["Paginated search (", ("c", "search"), ", ", ("c", "causeId"), ", ", ("c", "date"), ", ", ("c", "status"), ", ", ("c", "requesterId=me "), ("new", "[NEW]"), ") / detail"], ["Public"]),
        ("Community Requests", "POST", [("/community-requests", "c")], ["Post community help request"], [("c", "VOLUNTEER"), ", ", ("c", "ADMINISTRATOR")]),
        ("Community Requests", "PATCH", [("/community-requests/:id", "c")], ["Update / close own request"], ["Requester / ", ("c", "ADMINISTRATOR")]),
        ("Community Requests", "DELETE", [("/community-requests/:id", "c")], ["Soft-delete own request"], ["Requester / ", ("c", "ADMINISTRATOR")]),
        ("Applications", "POST", [("/applications", "c")], ["Apply to an opportunity or offer help on a community request"], [("c", "VOLUNTEER"), ", ", ("c", "ADMINISTRATOR")]),
        ("Applications", "GET", [("/applications/my, /applications, /applications/:id", "c")], ["Own applications / filter by ", ("c", "opportunityId"), ", ", ("c", "requestId"), ", ", ("c", "status")], ["Authenticated"]),
        ("Applications", "PATCH", [("/applications/:id/withdraw", "c")], ["Withdraw a ", ("c", "PENDING"), " application"], ["Applicant (", ("c", "VOLUNTEER"), ")"]),
        ("Applications", "PATCH", [("/applications/:id/decision", "c")], ["Accept/reject + create Participation (transaction)"], ["Owner / Requester / ", ("c", "ADMINISTRATOR")]),
        ("Participations", "GET", [("/participations/my, /participations, /participations/:id", "c")], ["List own or filtered participations"], ["Authenticated"]),
        ("Participations", "PATCH", [("/participations/:id/complete", "c")], ["Submit ", ("c", "completionNote"), " + ", ("c", "proposedHours"), " (", ("c", "ACCEPTED"), " → ", ("c", "PENDING_VERIFICATION"), ")"], ["Assigned ", ("c", "VOLUNTEER")]),
        ("Verifications", "GET", [("/verifications ", "c"), ("new", "[NEW]")], ["Paginated list of verifications scoped to the actor's role"], ["Authenticated"]),
        ("Verifications", "POST", [("/verifications/:participationId/approve", "c")], ["Approve completion + create private ImpactRecord + AuditLog (transaction)"], ["Owner (", ("c", "ORGANIZATION"), ") / Requester (", ("c", "VOLUNTEER"), ")"]),
        ("Verifications", "POST", [("/verifications/:participationId/reject", "c")], ["Reject completion with mandatory ", ("c", "reason"), " + AuditLog"], ["Owner / Requester"]),
        ("Verifications", "GET", [("/verifications/:id", "c")], ["Read verification details"], ["Participant / Owner / ", ("c", "ADMINISTRATOR")]),
        ("Impact Passport", "GET", [("/impact-passport/me", "c")], ["Passport summary: hours by source, causes, orgs, skills, timeline"], ["Authenticated"]),
        ("Impact Passport", "GET", [("/impact-passport/records, /records/:id", "c")], ["Paginated records (", ("c", "sourceType"), ", ", ("c", "status"), ", ", ("c", "visibility"), ", ", ("c", "causeId"), ")"], ["Authenticated owner"]),
        ("Impact Passport", "POST", [("/impact-passport/self-reported", "c")], ["Add unverified ", ("c", "SELF_REPORTED"), " record"], [("c", "VOLUNTEER"), ", ", ("c", "ADMINISTRATOR")]),
        ("Impact Passport", "PATCH", [("/impact-passport/records/:id", "c")], ["Update visibility (all) or edit content (", ("c", "SELF_REPORTED"), " only)"], ["Record owner"]),
        ("Impact Passport", "DELETE", [("/impact-passport/records/:id", "c")], ["Delete ", ("c", "SELF_REPORTED"), " record"], ["Record owner"]),
        ("Public Sharing", "GET", [("/public-sharing/passport/:shareToken", "c")], ["Privacy-filtered public passport (server recalculates public active totals)"], ["Public (no auth)"]),
        ("Public Sharing", "GET / PATCH", [("/public-sharing/settings", "c")], ["Read / toggle ", ("c", "sharingEnabled")], ["Authenticated"]),
        ("Public Sharing", "POST", [("/public-sharing/rotate-token", "c")], ["Rotate ", ("c", "shareToken"), " in a transaction (invalidates old URL)"], ["Authenticated"]),
        ("Public Sharing", "PATCH", [("/public-sharing/records/:id/visibility", "c")], ["Toggle individual record ", ("c", "PUBLIC"), " / ", ("c", "PRIVATE")], ["Record owner"]),
        ("Causes & Skills", "GET", [("/causes, /causes/:id, /skills, /skills/:id", "c")], ["Paginated catalog search / detail"], ["Public"]),
        ("Causes & Skills", "POST / PATCH / DELETE", [("/causes, /causes/:id, /skills, /skills/:id", "c")], ["Create, update, delete unused catalog labels"], [("c", "ADMINISTRATOR")]),
        ("Admin, Fraud & Audit", "PATCH", [("/admin/organizations/:id/approve|reject", "c")], ["Approve or reject a pending organization with audit entry (transaction)"], [("c", "ADMINISTRATOR")]),
        ("Admin, Fraud & Audit", "PATCH", [("/admin/users/:id/status", "c")], ["Set user ", ("c", "ACTIVE"), " or ", ("c", "SUSPENDED"), " with audit entry"], [("c", "ADMINISTRATOR")]),
        ("Admin, Fraud & Audit", "POST", [("/admin/verifications/:id/revoke", "c")], ["Atomically revoke approved verification + participation + impact record"], [("c", "ADMINISTRATOR")]),
        ("Admin, Fraud & Audit", "GET / PATCH", [("/admin/fraud-flags, /admin/fraud-flags/:id", "c")], ["Paginated list, detail, review ", ("c", "OPEN"), " → ", ("c", "DISMISSED|CONFIRMED")], [("c", "ADMINISTRATOR")]),
        ("Admin, Fraud & Audit", "GET", [("/admin/audit-logs", "c")], ["Paginated, read-only, append-only audit trail"], [("c", "ADMINISTRATOR")]),
        ("Dashboard", "GET", [("/dashboard/summary ", "c"), ("new", "[NEW]")], ["Role-scoped KPI metrics and chart series"], ["Authenticated"]),
    ]

    # Build endpoint table with clean module grouping (show module label on first row of each group)
    ep_formatted = []
    prev_mod = None
    for mod, meth, path_parts, purp, role in ep_rows:
        mod_cell = [("nb", mod)] if mod != prev_mod else [""]
        prev_mod = mod
        p_norm = [x if x[0] == "new" else ("c", x[0]) for x in path_parts]
        ep_formatted.append([mod_cell, [("b", meth)], p_norm, purp, role])

    add_table(
        doc,
        ["Module", "Method", "Path", "Purpose", "Role required"],
        ep_formatted,
        [20, 15, 60, 63, 28],
        font_size=7.4,
        pad=(11, 11, 38, 38),
        zebra=False,
    )

    add_sub_heading(doc, "(c) Transaction scenarios (multi-table, rollback on failure)", space_before=3.5)
    txs = [
        [("b", "1. Primary — Verification approval ("), ("c", "POST /verifications/:participationId/approve"), ("): "),
         "one TypeORM transaction (", ("c", "db.transaction"), ") with a ", ("c", "pessimistic_write"), " lock on ", ("c", "participations"),
         ". It (1) validates ownership, no self-verification, timeline overlap and maximum allowable hours; (2) inserts a ", ("c", "verifications"),
         " row (", ("c", "APPROVED"), "); (3) sets ", ("c", "participations.status"), " → ", ("c", "VERIFIED"), "; (4) inserts one private ", ("c", "impact_records"),
         " row (", ("c", "visibility: PRIVATE"), ", ", ("c", "status: ACTIVE"), "); (5) appends an ", ("c", "audit_logs"), " entry (", ("c", "VERIFICATION_APPROVED"),
         "). If any write fails (e.g. audit insert failure or a concurrent approval conflict), PostgreSQL rolls back all four changes, so no orphan verification or partial credit can exist."],
        [("b", "2. Secondary — Admin credit revocation ("), ("c", "POST /admin/verifications/:id/revoke"), ("): "),
         "locks ", ("c", "verifications"), " (", ("c", "pessimistic_write"), "), sets ", ("c", "verifications"), ", ", ("c", "participations"), " and ", ("c", "impact_records"),
         " status to ", ("c", "REVOKED"), " (checking ", ("c", "affected === 1"), " on each) and appends ", ("c", "VERIFICATION_REVOKED"),
         " with the mandatory reason to ", ("c", "audit_logs"), "; any mismatch triggers a full rollback."],
        [("b", "3. Tertiary — Application acceptance ("), ("c", "PATCH /applications/:id/decision"), ("): "),
         "locks ", ("c", "applications"), " and ", ("c", "opportunities"), ", enforces capacity (", ("c", "acceptedCount < opp.capacity"),
         "), sets ", ("c", "applications.status = ACCEPTED"), " and creates the linked ", ("c", "participations"), " row atomically."],
    ]
    for tx in txs:
        add_para(doc, tx, size=8.4, space_after=1.4, left_indent=3, align=WD_ALIGN_PARAGRAPH.LEFT)

    add_para(doc, [
        ("nb", "(d) Backend bonus features: "),
        "executable TypeORM migrations (", ("c", "CreateImpactIdCoreSchema1794182400000"), " with rollback) — schema management; append-only ", ("c", "audit_logs"),
        " — every verification and admin action; custom decorators ", ("c", "@Roles"), ", ", ("c", "@CurrentUser"), ", ", ("c", "@ActorId"),
        " — controllers; advanced pessimistic-lock ", ("c", "QueryRunner"), " / ", ("c", "DataSource.transaction"),
        " concurrency control, verified with PostgreSQL race-condition Jest tests — acceptance, approval, revocation; global ",
        ("c", "ResponseTransformInterceptor "), ("new", "[NEW]"), " + existing ", ("c", "HttpExceptionFilter"), " + Swagger OpenAPI (", ("c", "/api/docs"), ") — all modules."
    ], size=8.4, space_after=2)

    # ================================================================
    # 3.8 FRONTEND DESCRIPTION (All 14 pages + Claude's exact 2-col tree + 10 forms)
    # ================================================================
    add_section_heading(doc, "3.8", "Frontend Description", space_before=4)
    add_sub_heading(doc, "(a) Page list — 14 distinct pages (requirement: at least 10, including login, register, dashboard and each role's main pages)", space_before=1.5)
    add_table(
        doc,
        ["#", "Page", "Route", "Role", "Server or client", "Main components", "API endpoints called"],
        [
            ["1", [("b", "Landing")], [("c", "/")], "Public", "Server (ISR)", "HeroBanner, TrustPillars, FeaturedOpportunities, PublicPassportLookup", [("c", "GET /opportunities?status=OPEN&limit=6"), ", ", ("c", "GET /causes")]],
            ["2", [("b", "Login")], [("c", "/login")], "Public", "Client", "AuthSplitLayout, LoginForm, InlineApiAlert", [("c", "POST /api/auth/login"), " → ", ("c", "POST /auth/login")]],
            ["3", [("b", "Register")], [("c", "/register")], "Public", "Client", "AuthSplitLayout, RegisterForm, RoleToggleCards", [("c", "POST /api/auth/register"), " → ", ("c", "POST /auth/register")]],
            ["4", [("b", "Dashboard")], [("c", "/dashboard")], "All authenticated (role-aware)", "Server shell + client charts", "AppShell, KpiStatGrid, ImpactHoursChart, CauseBreakdownChart, RecentActivityFeed", [("c", "GET /users/me"), ", ", ("c", "GET /dashboard/summary"), ", ", ("c", "GET /impact-passport/me"), ", ", ("c", "GET /participations/my")]],
            ["5", [("b", "Profile & Privacy")], [("c", "/profile")], "Authenticated", "Server shell + client forms", "ProfileEditForm, PublicSharingCard, ShareTokenRotator, CopyShareLink", [("c", "GET /users/me"), ", ", ("c", "PATCH /users/me/profile"), ", ", ("c", "GET/PATCH /public-sharing/settings"), ", ", ("c", "POST /public-sharing/rotate-token")]],
            ["6", [("b", "Organizations")], [("c", "/organizations")], "Authenticated / Org / Admin", "Server + client modals", "OrganizationCardGrid, ApprovalStatusBadge, CreateEditOrgDialog, PaginationBar", [("c", "GET /organizations"), ", ", ("c", "POST /organizations"), ", ", ("c", "PATCH/DELETE /organizations/:id")]],
            ["7", [("b", "Opportunities")], [("c", "/opportunities")], "Public / all", "Server (SSR URL params) + client filter bar", "OpportunityFilterBar, CauseSkillSelect, OpportunityCardGrid, CreateOpportunityDialog, EmptyState, PaginationBar", [("c", "GET /opportunities"), ", ", ("c", "GET /causes"), ", ", ("c", "GET /skills"), ", ", ("c", "POST /opportunities")]],
            ["8", [("b", "Opportunity Detail")], [("c", "/opportunities/[id]")], "Public / all", "Server (SSR) + client action panels", "OpportunityHero, ScheduleCapacityCard, SkillTagList, ApplyButton, OwnerEditModal, ApplicantListDrawer", [("c", "GET /opportunities/:id"), ", ", ("c", "PATCH/DELETE /opportunities/:id"), ", ", ("c", "POST /applications"), ", ", ("c", "GET /applications?opportunityId=:id")]],
            ["9", [("b", "Community Requests")], [("c", "/community-requests")], "Public / Volunteer", "Server (SSR URL params) + client modals", "RequestFilterBar, RequestCardList, CreateRequestDialog, OfferHelpButton, EmptyState", [("c", "GET /community-requests"), ", ", ("c", "POST /community-requests"), ", ", ("c", "PATCH/DELETE /community-requests/:id"), ", ", ("c", "POST /applications")]],
            ["10", [("b", "My Activities")], [("c", "/my-activities")], "Volunteer / Org / Requester", "Server + client tabs & modals", "ActivityTabs (Applications / Participations / Incoming Reviews), DecisionButtons, WithdrawButton, SubmitCompletionModal", [("c", "GET /applications/my"), ", ", ("c", "GET /applications"), ", ", ("c", "PATCH /applications/:id/withdraw"), ", ", ("c", "PATCH /applications/:id/decision"), ", ", ("c", "GET /participations/my"), ", ", ("c", "GET /participations"), ", ", ("c", "PATCH /participations/:id/complete")]],
            ["11", [("b", "Verification Queue")], [("c", "/verifications")], "Org owner / Community requester", "Server + client review drawer", "PendingVerificationTable, CompletionDetailDrawer, ApproveHoursDialog, RejectReasonDialog, VerificationHistoryTab", [("c", "GET /participations?status=PENDING_VERIFICATION"), ", ", ("c", "GET /verifications"), ", ", ("c", "POST /verifications/:participationId/approve"), ", ", ("c", "…/reject")]],
            ["12", [("b", "Impact Passport")], [("c", "/impact-passport")], "Volunteer", "Server + client controls", "PassportSummaryHeader, HoursBySourceCards, RecordFilterTabs, RecordVisibilitySwitch, SelfReportedModal, TimelineList", [("c", "GET /impact-passport/me"), ", ", ("c", "GET /impact-passport/records"), ", ", ("c", "POST /impact-passport/self-reported"), ", ", ("c", "PATCH/DELETE /impact-passport/records/:id"), ", ", ("c", "PATCH /public-sharing/records/:id/visibility")]],
            ["13", [("b", "Public Passport")], [("c", "/public/passport/[shareToken]")], "Public (no auth)", "Server (dynamic SSR)", "VerifiedHeaderBadge, PublicSummaryMetrics, VerifiedTimelineCard, RevokedNoticeBanner, DisabledShareState", [("c", "GET /public-sharing/passport/:shareToken")]],
            ["14", [("b", "Admin Console")], [("c", "/admin/*"), " (overview, organizations, users, fraud-flags, audit-logs, catalogs)"], "Administrator", "Server + client moderation tables", "AdminSidebar, OrgApprovalTable, UserStatusTable, FraudFlagReviewDrawer, RevokeCreditDialog, AuditLogTable, CatalogCrudTable", [("c", "GET /organizations?status=PENDING"), ", ", ("c", "PATCH /admin/organizations/:id/approve|reject"), ", ", ("c", "GET /users"), ", ", ("c", "PATCH /admin/users/:id/status"), ", ", ("c", "GET/PATCH /admin/fraud-flags"), ", ", ("c", "GET /verifications"), ", ", ("c", "POST /admin/verifications/:id/revoke"), ", ", ("c", "GET /admin/audit-logs"), ", CRUD ", ("c", "/causes"), " & ", ("c", "/skills")]],
        ],
        [5.5, 17.5, 39, 18.5, 15.5, 34, 56],
        font_size=7.3,
        pad=(12, 12, 26, 26),
    )

    # (b) Claude's EXACT verbatim Folder Structure in a crisp 2-column 7.4pt Consolas box (zero truncation!)
    add_sub_heading(doc, "(b) Folder structure — src/app/ on the course Next Theme boilerplate (Next.js 16.4.6, Tailwind v4, shadcn/ui v4; practice pages removed)", space_before=4)
    tree_tbl = doc.add_table(rows=1, cols=2)
    tree_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_box_table_borders(tree_tbl, border_hex=BORDER_HEX, left_hex=NAVY_HEX)
    set_col_widths(tree_tbl, [93, 93])
    tree_tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))

    t_cols = [
        "src/\n"
        "├── app/\n"
        "│   ├── layout.tsx      # Geist, Theme, Toaster\n"
        "│   ├── globals.css     # Tailwind v4 + OKLCH tokens\n"
        "│   ├── not-found.tsx   # global 404\n"
        "│   ├── error.tsx       # error boundary + retry\n"
        "│   ├── api/\n"
        "│   │   ├── auth/\n"
        "│   │   │   ├── login/route.ts    # set cookies\n"
        "│   │   │   ├── register/route.ts # set cookies\n"
        "│   │   │   ├── logout/route.ts   # clear cookies\n"
        "│   │   │   ├── refresh/route.ts  # rotate access\n"
        "│   │   │   └── me/route.ts       # session user\n"
        "│   │   └── proxy/[...path]/route.ts  # + Bearer\n"
        "│   ├── (public)/\n"
        "│   │   ├── layout.tsx        # navbar + footer\n"
        "│   │   ├── page.tsx          # Landing — /\n"
        "│   │   ├── opportunities/\n"
        "│   │   │   ├── page.tsx      # URL-synced SSR\n"
        "│   │   │   ├── loading.tsx   # skeleton\n"
        "│   │   │   └── [id]/page.tsx # detail\n"
        "│   │   ├── community-requests/page.tsx\n"
        "│   │   └── public/passport/[shareToken]/page.tsx\n"
        "│   ├── (auth)/\n"
        "│   │   ├── login/page.tsx    # /login\n"
        "│   │   └── register/page.tsx # /register",

        "│   ├── (app)/\n"
        "│   │   ├── layout.tsx  # AppShell: cookie check,\n"
        "│   │   │               #   role sidebar → /login\n"
        "│   │   ├── dashboard/page.tsx\n"
        "│   │   ├── profile/page.tsx\n"
        "│   │   ├── organizations/page.tsx\n"
        "│   │   ├── my-activities/page.tsx\n"
        "│   │   ├── verifications/page.tsx\n"
        "│   │   └── impact-passport/page.tsx\n"
        "│   └── (admin)/admin/\n"
        "│       ├── layout.tsx  # ADMIN only, else → /dashboard\n"
        "│       ├── page.tsx               # overview\n"
        "│       ├── organizations/page.tsx # approvals\n"
        "│       ├── users/page.tsx         # user status\n"
        "│       ├── fraud-flags/page.tsx   # fraud + revoke\n"
        "│       ├── audit-logs/page.tsx    # audit trail\n"
        "│       └── catalogs/page.tsx      # causes/skills\n"
        "├── components/\n"
        "│   ├── ui/       # shadcn/ui v4 primitives\n"
        "│   ├── layout/   # Navbar, Sidebar, EmptyState\n"
        "│   └── features/ # auth, passport, admin …\n"
        "├── lib/\n"
        "│   ├── auth-server.ts # httpOnly cookie helpers\n"
        "│   ├── api-server.ts  # server fetch + Bearer\n"
        "│   ├── api-client.ts  # maps 400/401/403/409\n"
        "│   └── schemas/       # Zod v4 ↔ NestJS DTOs\n"
        "└── proxy.ts           # route protection",
    ]
    for idx, txt in enumerate(t_cols):
        cell = tree_tbl.rows[0].cells[idx]
        set_cell_shading(cell, SUB_BG)
        set_cell_margins(cell, top=28, bottom=28, left=55, right=40)
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(0); p.paragraph_format.line_spacing = 1.04
        r = p.add_run(txt)
        r.font.name = "Consolas"; r.font.size = Pt(7.4); r.font.color.rgb = CODE_INK

    # (c) All 10 Claude Forms in a clean 2-column borderless Word grid (readable 8.0pt!)
    add_sub_heading(doc, "(c) Forms — Zod v4 rules mirror the NestJS class-validator DTOs; API errors (400, 401, 403, 409) are shown as field/form alerts", space_before=4)
    f_tbl = doc.add_table(rows=1, cols=2)
    f_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_borderless_table(f_tbl)
    set_col_widths(f_tbl, [93, 93])
    f_tbl.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:cantSplit"))
    forms_left = [
        [("b", "1. Login "), "(", ("c", "/login"), "): ", ("c", "email"), " required, valid email; ", ("c", "password"), " required, non-empty. Handles ", ("c", "401"), "/", ("c", "404"), " invalid credentials and ", ("c", "403"), " suspended account."],
        [("b", "2. Register "), "(", ("c", "/register"), "): ", ("c", "displayName"), " min 3; ", ("c", "email"), " valid; ", ("c", "password"), " min 8; ", ("c", "role"), " ", ("c", "VOLUNTEER"), " | ", ("c", "ORGANIZATION"), " (radio cards). Handles ", ("c", "409"), " duplicate email."],
        [("b", "3. Profile & Privacy "), "(", ("c", "/profile"), "): ", ("c", "displayName"), " 3–150; ", ("c", "bio"), " optional, max 500; ", ("c", "sharingEnabled"), " boolean."],
        [("b", "4. Create/Edit Organization "), "(", ("c", "/organizations"), "): ", ("c", "name"), " 3–200; ", ("c", "description"), " min 10."],
        [("b", "5. Create/Edit Opportunity "), "(", ("c", "/opportunities"), "): ", ("c", "organizationId"), " UUID (must be ", ("c", "APPROVED"), "); ", ("c", "causeId"), " UUID; ", ("c", "title"), " 3–200; ", ("c", "description"), " min 10; ", ("c", "location"), " optional, max 200; ", ("c", "startsAt"), " ISO datetime, not back-dated; ", ("c", "endsAt"), " strictly after ", ("c", "startsAt"), "; ", ("c", "capacity"), " integer ≥ 1; ", ("c", "isTimeBased"), " boolean; ", ("c", "skillIds"), " optional UUID array."],
    ]
    forms_right = [
        [("b", "6. Create/Edit Community Request "), "(", ("c", "/community-requests"), "): ", ("c", "causeId"), " UUID; ", ("c", "title"), " 3–200; ", ("c", "description"), " min 10; ", ("c", "approximateArea"), " required, max 200 (privacy-safe area only); ", ("c", "startsAt"), ", ", ("c", "endsAt"), " (", ("c", "endsAt > startsAt"), "); ", ("c", "isTimeBased"), " boolean."],
        [("b", "7. Submit Completion "), "(", ("c", "/my-activities"), "): ", ("c", "completionNote"), " 5–1000; ", ("c", "proposedHours"), " required ≥ 0.25 and ≤ activity duration for time-based activities, omitted otherwise."],
        [("b", "8. Approve / Reject Verification "), "(", ("c", "/verifications"), "): approve — ", ("c", "confirmedHours"), " optional ≥ 0, max 2 decimals, capped at eligible overlap; reject — ", ("c", "reason"), " required non-blank (", ("c", "/\\S/"), "), max 2000."],
        [("b", "9. Add/Edit Self-Reported Record "), "(", ("c", "/impact-passport"), "): ", ("c", "title"), " 3–200; ", ("c", "activityDate"), " YYYY-MM-DD; ", ("c", "causeId"), " optional UUID; ", ("c", "selfReportedHours"), " optional ≥ 0.25; ", ("c", "visibility"), " ", ("c", "PRIVATE"), " (default) | ", ("c", "PUBLIC"), "."],
        [("b", "10. Admin forms "), "(", ("c", "/admin/*"), "): revoke — ", ("c", "reason"), " required non-blank, max 2000; org approve/reject — ", ("c", "reason"), " optional non-blank; user status ", ("c", "ACTIVE"), "/", ("c", "SUSPENDED"), "; fraud review ", ("c", "DISMISSED"), "/", ("c", "CONFIRMED"), "; cause/skill ", ("c", "name"), " 2–100."],
    ]
    for col_i, items in enumerate([forms_left, forms_right]):
        cell = f_tbl.rows[0].cells[col_i]
        set_cell_margins(cell, top=8, bottom=8, left=0 if col_i == 0 else 52, right=52 if col_i == 0 else 0)
        for j, it in enumerate(items):
            p = cell.paragraphs[0] if j == 0 else cell.add_paragraph()
            p.paragraph_format.space_after = Pt(2.0); p.paragraph_format.line_spacing = 1.07
            add_rich(p, it, size=8.4)

    add_para(doc, [
        ("nb", "(d) Authentication on the frontend. "),
        ("b", "Login/Register: "), "the client form posts to the BFF Route Handler (", ("c", "/api/auth/login"), " or ", ("c", "/api/auth/register"), "), which calls NestJS, receives ",
        ("c", "{ access_token, refresh_token, expires_in, user }"), ", sets ", ("c", "impactid_access_token"), " and ", ("c", "impactid_refresh_token"), " as ",
        ("c", "httpOnly"), ", ", ("c", "SameSite=Lax"), ", ", ("c", "Secure"), " (prod) cookies, and redirects to ", ("c", "/dashboard"), " (or ", ("c", "/admin"), " for administrators). ",
        ("b", "Protected pages: "), ("c", "proxy.ts"), " inspects the access cookie on every ", ("c", "(app)"), "/", ("c", "(admin)"), " request and redirects to ",
        ("c", "/login?next=<path>"), " when missing; ", ("c", "(app)/layout.tsx"), " and ", ("c", "(admin)/layout.tsx"), " validate the live session with ", ("c", "GET /users/me"),
        ", so suspended or wrong-role users are blocked server-side (403 fallback or redirect to ", ("c", "/dashboard"), "). ",
        ("b", "Logout: "), "Sign Out calls ", ("c", "POST /api/auth/logout"), ", which clears both cookies (", ("c", "maxAge: 0"), "), then ",
        ("c", "router.replace('/login')"), " and ", ("c", "router.refresh()"), "."
    ], size=8.8, space_after=2.5)

    add_para(doc, [
        ("nb", "(e) Rendering choices. "),
        ("b", "ISR ("), ("c", "revalidate"), ("): "), "Landing (", ("c", "/"), ") and public causes/skills catalog data — fast, SEO-friendly first paint with low database load. ",
        ("b", "Dynamic SSR "), "(", ("c", "force-dynamic"), " / ", ("c", "<Suspense>"), "): ", ("c", "/opportunities"), ", ", ("c", "/opportunities/[id]"), ", ",
        ("c", "/community-requests"), ", ", ("c", "/public/passport/[shareToken]"), " and authenticated shells (", ("c", "/dashboard"), ", ", ("c", "/impact-passport"),
        ", ", ("c", "/verifications"), ", ", ("c", "/admin/*"), ") — real-time verification states, URL search params, private cookie auth and no stale public totals. ",
        ("b", "Client Components ("), ("c", "\"use client\""), (") "), "only for interactive leaves: auth forms, filter toolbars, modal dialogs (create opportunity, submit completion, approve/reject, revoke), Recharts charts, visibility switches, share-token copy/rotate, dark-mode toggle and toasts. Every data route ships ",
        ("c", "loading.tsx"), " skeletons, error boundaries with retry, and empty states."
    ], size=8.8, space_after=2.5)

    add_para(doc, [
        ("nb", "(f) Frontend bonus features. "),
        "(1) ", ("b", "URL-synced search, filter & pagination"), " — ", ("c", "/opportunities?search=river&causeId=…&skillId=…&page=2"), ", ", ("c", "/community-requests?search=…&page=1"), "; "
        "(2) ", ("b", "Dashboard charts"), " — Recharts (shadcn/ui charts) for verified hours by source and contributions by cause on ", ("c", "/dashboard"), "; "
        "(3) ", ("b", "Dark mode"), " — ", ("i", "Next Theme"), " OKLCH light/dark variables with a user toggle; "
        "(4) ", ("b", "Toast notifications"), " — Sonner feedback on apply, accept, verify, revoke, visibility toggle and token rotation; "
        "(5) ", ("b", "ISR + live cloud deployment"), " — revalidated public catalog pages and a production demo on Vercel connected to the hosted NestJS API + Neon PostgreSQL."
    ], size=8.8, space_after=3.5)

    # ================================================================
    # 3.9 FIGMA DESIGN
    # ================================================================
    add_section_heading(doc, "3.9", "Figma Design", space_before=5)
    p_fg = doc.add_paragraph()
    p_fg.paragraph_format.space_after = Pt(3); p_fg.paragraph_format.line_spacing = 1.14
    add_rich(p_fg, [("nb", "Figma file SS: "), "Appendix A, Figure A1 (full-width overview of all 14 desktop screens) · ", ("nb", "File URL: ")], size=8.8)
    add_hyperlink(p_fg, "https://www.figma.com/design/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design",
                  "https://www.figma.com/design/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design", font_size=8.5)
    add_rich(p_fg, ["\n", ("nb", "Prototype link "), "(main flow, 114 wired interactions): "], size=8.8)
    add_hyperlink(p_fg, "https://www.figma.com/proto/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design?node-id=5-144&starting-point-node-id=5%3A144",
                  "https://www.figma.com/proto/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design?node-id=5-144&starting-point-node-id=5%3A144", font_size=8.5)
    add_rich(p_fg, ["\n", ("nb", "Sharing: "), "“Anyone with the link can view”."], size=8.8)

    add_table(
        doc,
        ["Screen", "Route", "Desktop frame (1440px)", "Mobile frame (390px)", "Error / empty state"],
        [
            ["Landing", [("c", "/")], "Yes", "No", "No"],
            ["Login", [("c", "/login")], "Yes", [("b", "Yes")], [("b", "Yes"), " (form error: Zod + 401/403)"]],
            ["Register", [("c", "/register")], "Yes", "No", "No"],
            ["Dashboard", [("c", "/dashboard")], "Yes", [("b", "Yes")], "No"],
            ["Profile & Privacy", [("c", "/profile")], "Yes", "No", "No"],
            ["Organizations", [("c", "/organizations")], "Yes", "No", "No"],
            ["Opportunities", [("c", "/opportunities")], "Yes", [("b", "Yes")], [("b", "Yes"), " (empty list w/ active filters)"]],
            ["Opportunity Detail", [("c", "/opportunities/[id]")], "Yes", "No", "No"],
            ["Community Requests", [("c", "/community-requests")], "Yes", "No", "No"],
            ["My Activities", [("c", "/my-activities")], "Yes", "No", "No"],
            ["Verification Queue", [("c", "/verifications")], "Yes", "No", "No"],
            ["Impact Passport", [("c", "/impact-passport")], "Yes", "No", "No"],
            ["Public Passport", [("c", "/public/passport/[shareToken]")], "Yes", [("b", "Yes")], "No"],
            ["Admin Console", [("c", "/admin")], "Yes", "No", "No"],
            ["Style Guide", [("i", "(design system page)")], "Yes", "N/A", [("b", "Yes"), " (input error specimen)"]],
        ],
        [34, 54, 24, 22, 52],
        font_size=8.2,
        pad=(16, 16, 46, 46),
    )

    add_para(doc, [
        ("nb", "Design system & frame rules. "),
        "Geist (UI) + Geist Mono (hours, share tokens, UUIDs, audit timestamps); palette: Trust Teal ", ("c", "#0F766E"),
        ", Org-verified Emerald ", ("c", "#059669"), ", Community Indigo ", ("c", "#4F46E5"), ", Pending/Self-reported Amber ", ("c", "#D97706"),
        ", Revoked/Error Rose ", ("c", "#E11D48"), ", Ink ", ("c", "#09090B"), " on Canvas ", ("c", "#FAFAFA"), "; dark mode canvas ", ("c", "#09090B"), " / surface ", ("c", "#18181B"),
        ". Every page has a 1440px desktop frame; four key pages also have 390px mobile frames (exceeds the minimum of three); a Style Guide page holds colours, typography, buttons, inputs, badges and cards; the Login form-error and Opportunities empty states are designed; the prototype links Login → Dashboard → Opportunities → Opportunity Detail → My Activities → Verification Queue → Impact Passport → Public Passport. Full-width print-resolution screenshots of every screen appear in Appendix A (Figures A1–A19)."
    ], size=8.8, space_after=3)

    # ================================================================
    # 3.10 USER FLOWS, 3.11 TOOLS AND LIBRARIES, 3.12 WORK PLAN (Cleanly fill Page 7!)
    # ================================================================
    p_310 = add_section_heading(doc, "3.10", "User Flows", space_before=0)
    p_310.paragraph_format.page_break_before = True
    add_para(doc, [
        ("nb", "Flow 1 — Organization opportunity to verified public Impact Passport. "),
        ("b", "Login"), " (", ("c", "POST /api/auth/login"), " → ", ("c", "POST /auth/login"), ") → ",
        ("b", "Dashboard"), " (", ("c", "GET /dashboard/summary"), ") → ",
        ("b", "Opportunities"), " (", ("c", "GET /opportunities?status=OPEN&page=1"), ") → ",
        ("b", "Opportunity Detail"), " (", ("c", "GET /opportunities/:id"), ") → ",
        ("b", "Apply"), " (", ("c", "POST /applications"), ") → ",
        ("b", "[Org owner] My Activities"), " (", ("c", "PATCH /applications/:id/decision { status: \"ACCEPTED\" }"), ") → ",
        ("b", "[Volunteer] Submit Completion"), " (", ("c", "PATCH /participations/:id/complete"), ") → ",
        ("b", "[Org owner] Verification Queue"), " (", ("c", "POST /verifications/:participationId/approve"), ", atomic 4-table transaction) → ",
        ("b", "[Volunteer] Impact Passport"), " (", ("c", "GET /impact-passport/me"), " → ", ("c", "PATCH /public-sharing/records/:id/visibility { visibility: \"PUBLIC\" }"), " → ", ("c", "PATCH /public-sharing/settings { sharingEnabled: true }"), ") → ",
        ("b", "[Public reviewer] Public Passport"), " (", ("c", "GET /public-sharing/passport/:shareToken"), ") → verified hours and organization source displayed."
    ], size=9.0, space_after=3.5)

    add_para(doc, [
        ("nb", "Flow 2 — Peer community request verification. "),
        ("b", "[Volunteer A] Community Requests"), " (", ("c", "POST /community-requests"), ") → ",
        ("b", "[Volunteer B] Browse Requests"), " (", ("c", "GET /community-requests?causeId=…"), ") → ",
        ("b", "Offer Help"), " (", ("c", "POST /applications { requestId }"), ") → ",
        ("b", "[Volunteer A] Accept Offer"), " (", ("c", "PATCH /applications/:id/decision"), ") → ",
        ("b", "[Volunteer B] Submit Completion"), " (", ("c", "PATCH /participations/:id/complete"), ") → ",
        ("b", "[Volunteer A] Verification Queue"), " (", ("c", "POST /verifications/:participationId/approve"), ") → ",
        ("b", "[Volunteer B] Impact Passport"), " shows a ", ("c", "COMMUNITY_VERIFIED"), " credit, kept distinct from organization-verified hours."
    ], size=9.0, space_after=3.5)

    add_para(doc, [
        ("nb", "Flow 3 — Administrator governance, fraud review & credit revocation. "),
        ("b", "[Admin] Login"), " (", ("c", "POST /api/auth/login"), ") → ",
        ("b", "Admin Console"), " (", ("c", "/admin/organizations"), ") → ",
        ("b", "Approve Pending Org"), " (", ("c", "PATCH /admin/organizations/:id/approve"), ") → ",
        ("b", "Fraud Flags"), " (", ("c", "GET /admin/fraud-flags"), " → ", ("c", "PATCH /admin/fraud-flags/:id { status: \"CONFIRMED\" }"), ") → ",
        ("b", "Revoke Approved Verification"), " (", ("c", "POST /admin/verifications/:id/revoke { reason }"), ", rollback-safe status flip across ",
        ("c", "verifications"), ", ", ("c", "participations"), " & ", ("c", "impact_records"), ") → ",
        ("b", "Audit Logs"), " (", ("c", "GET /admin/audit-logs?page=1&limit=10"), ") shows the immutable audit trail."
    ], size=9.0, space_after=4)

    add_section_heading(doc, "3.11", "Tools and Libraries", space_before=6)
    add_table(
        doc,
        ["Concern", "Tool / library"],
        [
            [[("b", "Backend")], ["NestJS 11 (TypeScript 5.9), Helmet, CORS, class-validator, class-transformer, ", ("c", "@nestjs/swagger")]],
            [[("b", "Database and ORM")], ["PostgreSQL 16 (local & Neon cloud) with TypeORM 0.3 (explicit migrations, pessimistic locking)"]],
            [[("b", "Authentication")], [("c", "@nestjs/jwt"), ", ", ("c", "passport-jwt"), ", ", ("c", "bcrypt"), ", Next.js BFF httpOnly cookies"]],
            [[("b", "Frontend")], ["Next.js 16 (App Router, Turbopack), React 19, TypeScript 5"]],
            [[("b", "Styling"), " & UI"], ["Tailwind CSS v4, shadcn/ui v4 (", ("c", "@base-ui/react"), "), Lucide React, Recharts, Sonner, ", ("c", "next-themes")]],
            [[("b", "Forms & validation"), " / ", ("b", "Data fetching")], ["React Hook Form + Zod v4 (", ("c", "zod"), " 4.6) / native ", ("c", "fetch"), " in Server Components + typed BFF client helpers"]],
            [[("b", "Design"), " & diagrams"], ["Figma (1440px desktop, 390px mobile, Style Guide, clickable prototype), Mermaid / draw.io"]],
            [[("b", "Testing"), " & API docs"], ["Jest + Supertest, Swagger UI (", ("c", "/api/docs"), "), Postman"]],
            [[("b", "Version control"), " & hosting"], ["Git & GitHub (branch/PR workflow), Vercel (Next.js), Render/Azure (NestJS), Neon (PostgreSQL)"]],
        ],
        [44, 142],
        font_size=8.6,
        pad=(24, 24, 52, 52),
        keep_together=True,
    )

    add_section_heading(doc, "3.12", "Work Plan", space_before=6)
    add_table(
        doc,
        ["Member", "Backend modules (existing + final enhancements)", "Frontend pages & components", "Due week"],
        [
            [[("b", "Umme Fahmida Sultana"), "\n", ("c", "23-52918-2")],
             [("c", "auth"), ", ", ("c", "user"), ", ", ("c", "organization"), " + ", ("new", "[NEW] "), ("c", "/auth/refresh"), ", ", ("c", "/auth/logout"), ", login user payload, ", ("c", "ownerUserId=me"), " filter"],
             ["Next.js BFF ", ("c", "/api/auth/*"), ", ", ("c", "proxy.ts"), ", Landing (", ("c", "/"), "), Login (", ("c", "/login"), "), Register (", ("c", "/register"), "), Profile & Privacy (", ("c", "/profile"), "), Organizations (", ("c", "/organizations"), ")"],
             "Week 1–3"],
            [[("b", "Intisar Jaman Chowdhoury"), "\n", ("c", "23-52359-2")],
             [("c", "opportunity"), ", ", ("c", "community-request"), ", ", ("c", "application"), ", ", ("c", "participation"), " + ", ("new", "[NEW] "), ("c", "requesterId=me"), " filter"],
             ["Opportunities (", ("c", "/opportunities"), ", URL filters), Opportunity Detail (", ("c", "/opportunities/[id]"), "), Community Requests (", ("c", "/community-requests"), "), My Activities (", ("c", "/my-activities"), ", completion modal)"],
             "Week 2–4"],
            [[("b", "Shazzad Hossain Setu"), "\n", ("c", "23-52849-2")],
             ["DB/migrations, ", ("c", "verification"), ", ", ("c", "fraud-flag"), ", ", ("c", "audit-log"), ", ", ("c", "admin"), " + ", ("new", "[NEW] "), ("c", "GET /verifications"), ", ", ("c", "GET /dashboard/summary"), ", global transform interceptor, seeder"],
             ["AppShell layout, role-aware Dashboard (", ("c", "/dashboard"), ", Recharts), Verification Queue (", ("c", "/verifications"), "), Admin Console (", ("c", "/admin/organizations"), ", ", ("c", "/users"), ", ", ("c", "/fraud-flags"), ", ", ("c", "/audit-logs"), "), dark mode & Vercel deployment"],
             "Week 1–5"],
            [[("b", "Emran Ahmed Tanzim"), "\n", ("c", "23-52867-2")],
             [("c", "impact-passport"), ", ", ("c", "public-sharing"), ", ", ("c", "cause"), ", ", ("c", "skill")],
             ["Impact Passport (", ("c", "/impact-passport"), ", self-report & visibility toggles), Public Passport (", ("c", "/public/passport/[shareToken]"), "), Admin Catalogs (", ("c", "/admin/catalogs"), "), loading/error/empty QA & E2E verification"],
             "Week 3–5"],
            [[("b", "All members")],
             ["End-to-end integration tests, CORS hardening, fresh migration & rollback check"],
             ["UI polish matching Figma, mobile responsiveness QA, live Vercel demo & final report"],
             "Week 6"],
        ],
        [34, 59, 75, 18],
        font_size=8.4,
        pad=(24, 24, 46, 46),
        keep_together=True,
    )

    # ================================================================
    # APPENDIX A — EVERY SINGLE FIGMA SCREEN AT FULL PRINT WIDTH!
    # ================================================================
    def add_fig(src_file: str, fig_id: str, caption: str, width_mm: float = 176, max_h_mm: float = None):
        src = SHOTS / src_file
        framed = bordered_img(src, f"_b_{src_file}", border_px=2)
        im = Image.open(framed)
        w_px, h_px = im.size
        final_w = width_mm
        if max_h_mm:
            calc_h = width_mm * (h_px / w_px)
            if calc_h > max_h_mm:
                final_w = max_h_mm * (w_px / h_px)
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(3)
        p_img.paragraph_format.space_after = Pt(2)
        p_img.paragraph_format.keep_with_next = True
        p_img.add_run().add_picture(str(framed), width=Mm(final_w))

        p_cap = doc.add_paragraph()
        p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_cap.paragraph_format.space_before = Pt(0)
        p_cap.paragraph_format.space_after = Pt(7)
        add_rich(p_cap, [("b", f"Figure {fig_id}. "), caption], size=8.7, color=MUTED)

    # Pairs of Desktop Screens (2 HUGE full-width crisp figures per page -> 100% print readable!)
    pairs = [
        (True,
         ("01-figma-desktop-overview.png", "A1", "Figma File Overview SS — All 14 desktop (1440px) frames organized across four workflow rows with exact Page — /route naming.", 168, 114),
         ("09-landing.png", "A2", "Landing — / (1440px): Public entry point with trust pillars, featured open opportunities (ISR), and public passport lookup.", 152, 114)),
        (False,
         ("10-login.png", "A3", "Login — /login (1440px): Split authentication layout backed by Next.js BFF httpOnly cookie handlers (POST /api/auth/login).", 174, 114),
         ("11-register.png", "A4", "Register — /register (1440px): Public Volunteer or Organization registration cards with Zod validation (POST /api/auth/register).", 174, 114)),
        (False,
         ("03-dashboard.png", "A5", "Dashboard — /dashboard (1440px): Role-aware KPIs, Recharts monthly verified hours (Org vs. Community), cause breakdown, and activity feed.", 176, 115),
         ("12-profile-privacy.png", "A6", "Profile & Privacy — /profile (1440px): Profile settings (PATCH /users/me/profile), public sharing toggle, and transactional share-token rotation.", 176, 115)),
        (False,
         ("13-organizations.png", "A7", "Organizations — /organizations (1440px): Paginated directory with approval status badges (APPROVED / PENDING / REJECTED) and owner controls.", 176, 115),
         ("04-opportunities.png", "A8", "Opportunities — /opportunities (1440px): URL-synced search, cause/skill/status filters, skill tags, capacity counters, and pagination.", 176, 115)),
        (False,
         ("14-opportunity-detail.png", "A9", "Opportunity Detail — /opportunities/[id] (1440px): SSR detail page with schedule, capacity bar, verification rules, and one-click Apply.", 176, 115),
         ("15-community-requests.png", "A10", "Community Requests — /community-requests (1440px): Peer neighborhood help requests with approximate-area privacy banner and Offer Help flow.", 176, 115)),
        (False,
         ("16-my-activities.png", "A11", "My Activities — /my-activities (1440px): Applications, participations, incoming applicant reviews, and inline Submit Completion form.", 176, 115),
         ("07-verification-queue.png", "A12", "Verification Queue — /verifications (1440px): Owner/requester completion review panel backed by the 4-table ACID approval/rejection transaction.", 176, 115)),
        (False,
         ("05-impact-passport.png", "A13", "Impact Passport — /impact-passport (1440px): Source-separated verified vs. self-reported totals, per-record PUBLIC/PRIVATE toggles, and revoked badge.", 174, 112),
         ("06-public-passport.png", "A14", "Public Passport — /public/passport/[shareToken] (1440px): No-login public verification view recalculated live from active public records.", 152, 116)),
        (False,
         ("17-admin-console.png", "A15", "Admin Console — /admin (1440px): Pending organization approvals, open fraud flags, atomic credit revocation, user status, and append-only audit logs.", 174, 114),
         ("18-login-error-state.png", "A16", "Login (Form Error State) — /login (1440px): Zod inline validation errors paired with structured NestJS 401/403 API error alert banner.", 174, 114)),
    ]

    for is_first, fig_top, fig_bot in pairs:
        if is_first:
            p_app = add_section_heading(doc, "Appendix A", "Complete Figma Design Screens (Full-Width Print Resolution)", space_before=0)
            p_app.paragraph_format.page_break_before = True
        else:
            doc.add_page_break()
        add_fig(*fig_top)
        add_fig(*fig_bot)

    # Page after pairs: Empty List State (Full Width) + Clickable Prototype Main Flow Box
    doc.add_page_break()
    add_fig("19-opportunities-empty-state.png", "A17",
            "Opportunities (Empty List State) — /opportunities (1440px): Zero-match filter chips with empty-state guidance and Reset Filters CTA.", 174, 118)

    # Clean Clickable Prototype Flow Summary Box right below Figure A17
    proto_tbl = doc.add_table(rows=1, cols=1)
    proto_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_box_table_borders(proto_tbl)
    set_col_widths(proto_tbl, [176])
    pc = proto_tbl.rows[0].cells[0]
    set_cell_shading(pc, SUB_BG)
    set_cell_margins(pc, top=70, bottom=70, left=100, right=100)
    pp = pc.paragraphs[0]
    pp.paragraph_format.space_after = Pt(4); pp.paragraph_format.line_spacing = 1.25
    add_rich(pp, [
        ("nb", "Clickable Figma Prototype — Main User Flow (114 Wired Interactive Transitions)\n"),
        ("b", "Primary Flow Starting Point: "), "Login — /login (Node 5:144)   |   ",
        ("b", "Secondary Flow: "), "Landing — / (Node 5:30)\n",
        "1. ", ("b", "Login — /login"), "   →   2. ", ("b", "Dashboard — /dashboard"), "   →   3. ", ("b", "Opportunities — /opportunities"), "   →   4. ", ("b", "Opportunity Detail — /opportunities/[id]"), "\n",
        "5. ", ("b", "My Activities — /my-activities"), "   →   6. ", ("b", "Verification Queue — /verifications"), "   →   7. ", ("b", "Impact Passport — /impact-passport"), "   →   8. ", ("b", "Public Passport — /public/passport/[shareToken]"), "\n",
        ("b", "Interactive Prototype Link (Anyone with the link can view): "),
    ], size=9.2)
    add_hyperlink(pp, "https://www.figma.com/proto/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design?node-id=5-144&starting-point-node-id=5%3A144",
                  "https://www.figma.com/proto/YSnhBACboeo0z3jzmkmlSs/ImpactID-%E2%80%94-Final-Project-UI-Design?node-id=5-144&starting-point-node-id=5%3A144", font_size=8.8)

    # Next Page: All 4 Mobile (390px) Screens in a BIG, Life-Size 2x2 Grid!
    doc.add_page_break()
    add_sub_heading(doc, "Mobile Responsive Screens (390px Wide — Four Main Pages)", space_before=0)
    mob_tbl = doc.add_table(rows=2, cols=2)
    mob_tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_borderless_table(mob_tbl)
    set_col_widths(mob_tbl, [93, 93])
    mob_items = [
        (0, 0, "20-mobile-login.png", "A18a", "Login (Mobile 390px) — /login"),
        (0, 1, "21-mobile-dashboard.png", "A18b", "Dashboard (Mobile 390px) — /dashboard"),
        (1, 0, "22-mobile-opportunities.png", "A18c", "Opportunities (Mobile 390px) — /opportunities"),
        (1, 1, "23-mobile-public-passport.png", "A18d", "Public Passport (Mobile 390px) — /public/passport/[shareToken]"),
    ]
    for r_i, c_i, fname, fid, cap in mob_items:
        cell = mob_tbl.rows[r_i].cells[c_i]
        set_cell_margins(cell, top=20, bottom=30, left=30, right=30)
        framed = bordered_img(SHOTS / fname, f"_b_{fname}", border_px=2)
        im = Image.open(framed)
        w_px, h_px = im.size
        # Cap height at 108mm so 2 rows fit comfortably on 1 A4 page with large legible width (~52-60mm)
        w_mm = min(64.0, 106.0 * (w_px / h_px))
        pi = cell.paragraphs[0]
        pi.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pi.paragraph_format.space_after = Pt(2)
        pi.add_run().add_picture(str(framed), width=Mm(w_mm))
        pc = cell.add_paragraph()
        pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pc.paragraph_format.space_after = Pt(4)
        add_rich(pc, [("b", f"Figure {fid}. "), cap], size=8.4, color=MUTED)

    # Final Page: Full-Page Style Guide (HUGE, crystal clear!)
    doc.add_page_break()
    add_sub_heading(doc, "Design System Style Guide (Color Palette, Typography, Buttons, Badges, Inputs & Cards)", space_before=0)
    add_fig("02-style-guide.png", "A19",
            "ImpactID Style Guide & UI Foundations — Light/Dark variables, Geist & Geist Mono scale, button variants, verification badges, input validation states, and reusable cards.", 174, 238)

    doc.save(OUT_DOCX)
    print(f"Saved FINAL DOCX: {OUT_DOCX} ({OUT_DOCX.stat().st_size} bytes)")


if __name__ == "__main__":
    build()
