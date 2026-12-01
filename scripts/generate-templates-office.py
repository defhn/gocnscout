#!/usr/bin/env python3
"""
Generates all production Excel (.xlsx) and editable bilingual Word (.docx) files
for GoCNScout's 3 DIY Sourcing & Vetting Kits.
Zero macros (.xlsx), 100% compatible with Microsoft Excel and Google Sheets.
"""

import os
from pathlib import Path
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.formatting.rule import CellIsRule
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

BASE_OUT = Path("private/templates/staging")
KIT1_DIR = BASE_OUT / "kit1-landed-cost-rfq"
KIT2_DIR = BASE_OUT / "kit2-self-vetting"
KIT3_DIR = BASE_OUT / "kit3-pre-deposit-pack"
for d in (KIT1_DIR, KIT2_DIR, KIT3_DIR):
    d.mkdir(parents=True, exist_ok=True)

# ---------- SHARED EXCEL STYLING ----------
NAVY = "0B1F3A"
SLATE_HDR = "F1F5F9"
INPUT_BG = "EFF6FF"
WARN_BG = "FEF2F2"
WARN_TXT = "B91C1C"
OK_BG = "ECFDF5"
OK_TXT = "047857"
MID_BG = "FFFBEB"
MID_TXT = "B45309"
TEAL_BG = "F0FDFA"
BORDER_CLR = "CBD5E1"

thin_side = Side(border_style="thin", color=BORDER_CLR)
cell_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

font_title = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
font_sub = Font(name="Calibri", size=10, italic=True, color="E2E8F0")
font_sec = Font(name="Calibri", size=11, bold=True, color=NAVY)
font_hdr = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
font_subhdr = Font(name="Calibri", size=10, bold=True, color=NAVY)
font_body = Font(name="Calibri", size=10, color="0F172A")
font_bold = Font(name="Calibri", size=10, bold=True, color="0F172A")
font_input = Font(name="Calibri", size=10, bold=True, color="1D4ED8")
font_note = Font(name="Calibri", size=9, italic=True, color="475569")

fill_navy = PatternFill("solid", fgColor=NAVY)
fill_hdr = PatternFill("solid", fgColor="1E3A5F")
fill_subhdr = PatternFill("solid", fgColor=SLATE_HDR)
fill_input = PatternFill("solid", fgColor=INPUT_BG)
fill_teal = PatternFill("solid", fgColor=TEAL_BG)
fill_warn = PatternFill("solid", fgColor=WARN_BG)
fill_ok = PatternFill("solid", fgColor=OK_BG)
fill_mid = PatternFill("solid", fgColor=MID_BG)


def style_banner(ws, max_col, title, subtitle):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max_col)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=max_col)
    c1 = ws.cell(1, 1, title)
    c1.font = font_title
    c1.fill = fill_navy
    c1.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 28

    c2 = ws.cell(2, 1, subtitle)
    c2.font = font_sub
    c2.fill = fill_navy
    c2.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[2].height = 20


def set_col_widths(ws, widths):
    for idx, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = w


def configure_sheet_view(ws, freeze_cell=None):
    ws.views.sheetView[0].showGridLines = True
    if freeze_cell:
        ws.freeze_panes = freeze_cell
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.paperSize = ws.PAPERSIZE_LETTER
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0


# ==============================================================================
# KIT 1 EXCEL: Landed Cost, Multi-SKU Cost Driver & 5-Supplier Quote Matrix
# ==============================================================================
def build_kit1_excel():
    wb = openpyxl.Workbook()

    # --- TAB 1: Supplier Quote Matrix (Demo) ---
    ws = wb.active
    ws.title = "Supplier_Quote_Matrix"
    ws.views.sheetView[0].showGridLines = True
    style_banner(
        ws,
        7,
        "GoCNScout | 5-Supplier Landed Cost & Quote Comparison Matrix (Demo + Formulas)",
        "Blue cells = editable inputs. Compares EXW/FOB/DDP quotes apples-to-apples + flags >20% abnormal low-price traps. 100% credit toward $149/$249/$499 review at gocnscout.com",
    )

    # Global assumptions row
    ws.cell(4, 1, "Target Retail Price (USD)").font = font_bold
    ws.cell(4, 2, 29.99).font = font_input
    ws.cell(4, 2).fill = fill_input
    ws.cell(4, 2).number_format = "$#,##0.00"
    ws.cell(4, 3, "Platform / FBA Fee %").font = font_bold
    ws.cell(4, 4, 0.32).font = font_input
    ws.cell(4, 4).fill = fill_input
    ws.cell(4, 4).number_format = "0.0%"
    ws.cell(4, 5, "Target Min Margin").font = font_bold
    ws.cell(4, 6, 0.25).font = font_input
    ws.cell(4, 6).fill = fill_input
    ws.cell(4, 6).number_format = "0.0%"
    for col in range(1, 7):
        ws.cell(4, col).border = cell_border
    ws.row_dimensions[4].height = 22

    headers = [
        "Evaluation Metric",
        "Notes / Guidance",
        "Supplier A (Demo)",
        "Supplier B (Demo)",
        "Supplier C (Demo)",
        "Supplier D (Blank)",
        "Supplier E (Blank)",
    ]
    for c_idx, h in enumerate(headers, start=1):
        cell = ws.cell(6, c_idx, h)
        cell.font = font_hdr
        cell.fill = fill_hdr
        cell.alignment = Alignment(horizontal="center" if c_idx > 2 else "left", vertical="center", wrap_text=True)
        cell.border = cell_border
    ws.row_dimensions[6].height = 24

    rows_spec = [
        # (row_idx, label, note, values_list, fmt, is_input)
        (7, "Incoterm Quoted", "EXW / FOB / CIF / DDP", ["FOB Ningbo", "EXW Yiwu", "DDP US", "", ""], "@", True),
        (8, "Quoted Order Qty (MOQ)", "Units in trial order", [1000, 1000, 1000, None, None], "#,##0", True),
        (9, "Quoted Unit Price (USD)", "Factory quote per unit", [5.20, 4.10, 7.60, None, None], "$#,##0.00", True),
        (10, "Local China Trucking / Export (USD)", "Needed for EXW quotes ($0 if FOB/DDP)", [0, 420, 0, None, None], "$#,##0.00", True),
        (11, "International Freight (USD)", "Sea/Air freight ($0 if DDP)", [1150, 1150, 0, None, None], "$#,##0.00", True),
        (12, "Import Duty & Tariff Rate (%)", "US/EU HS duty + Sec.301/2026 tariffs ($0 if DDP)", [0.25, 0.25, 0.0, None, None], "0.0%", True),
        (13, "Customs Brokerage, MPF & Port Fees (USD)", "Fixed per-shipment fees ($0 if DDP)", [380, 380, 0, None, None], "$#,##0.00", True),
        (14, "Packaging, FBA Labels & QC Inspection (USD)", "Carton labels + $290 pre-shipment QC", [350, 350, 290, None, None], "$#,##0.00", True),
        (15, "Tooling / Sample Fee (USD)", "Amortized over first order", [250, 0, 200, None, None], "$#,##0.00", True),
        (16, "Lead Time (Production + Transit Days)", "Days to warehouse", [48, 52, 42, None, None], "0\" days\"", True),
        (17, "Payment Terms (Deposit %)", "Standard is 30% deposit / 70% balance", [0.30, 0.50, 0.30, None, None], "0%", True),
    ]

    for r_idx, label, note, vals, fmt, is_inp in rows_spec:
        ws.cell(r_idx, 1, label).font = font_bold
        ws.cell(r_idx, 2, note).font = font_note
        ws.cell(r_idx, 1).border = cell_border
        ws.cell(r_idx, 2).border = cell_border
        for i, val in enumerate(vals):
            col = 3 + i
            cell = ws.cell(r_idx, col, val)
            cell.font = font_input if is_inp else font_body
            if is_inp:
                cell.fill = fill_input
            cell.number_format = fmt
            cell.alignment = Alignment(horizontal="right" if fmt != "@" else "center", vertical="center")
            cell.border = cell_border
        ws.row_dimensions[r_idx].height = 20

    # Calculated output rows
    calc_rows = [
        (19, "Total Goods Value (USD)", "Qty x Unit Price", lambda col: f"=IF({col}8>0,{col}8*{col}9,0)", "$#,##0.00"),
        (20, "Estimated Import Duty (USD)", "Goods Value x Tariff Rate", lambda col: f"=IF({col}8>0,{col}19*{col}12,0)", "$#,##0.00"),
        (21, "Total Landed Cost (USD)", "All-in cost to destination warehouse", lambda col: f"=IF({col}8>0,{col}19+{col}10+{col}11+{col}20+{col}13+{col}14+{col}15,0)", "$#,##0.00"),
        (22, "TRUE LANDED COST / UNIT (USD)", "True apples-to-apples unit cost", lambda col: f"=IF({col}8>0,{col}21/{col}8,0)", "$#,##0.00"),
        (23, "Gross Profit / Unit (USD)", "Retail - Platform Fees - True Landed Cost", lambda col: f"=IF({col}8>0,$B$4*(1-$D$4)-{col}22,0)", "$#,##0.00"),
        (24, "Net Profit Margin (%)", "Profit / Retail Price", lambda col: f"=IF(AND({col}8>0,$B$4>0),{col}23/$B$4,0)", "0.0%"),
        (25, "Upfront Deposit Cash Needed (USD)", "Goods Value x Deposit % + Tooling", lambda col: f"=IF({col}8>0,{col}19*{col}17+{col}15,0)", "$#,##0.00"),
        (26, "Low-Price Anomaly Red Flag", "Alerts if unit price is >20% below group avg", lambda col: f'=IF({col}9="","",IF({col}9<IFERROR(AVERAGE($C$9:$G$9),0)*0.8,"RED FLAG: >20% BELOW AVG","Normal Range"))', "@"),
        (27, "Decision Signal", "GO / WATCH / SKIP vs Target Margin", lambda col: f'=IF({col}8="","",IF({col}24>=$F$4,"GO - VET ENTITY",IF({col}24>=0.15,"WATCH - NEGOTIATE","SKIP - LOW MARGIN")))', "@"),
    ]

    ws.cell(18, 1, "AUTO-CALCULATED DECISION METRICS").font = font_sec
    ws.row_dimensions[18].height = 22

    for r_idx, label, note, formula_fn, fmt in calc_rows:
        ws.cell(r_idx, 1, label).font = font_bold
        ws.cell(r_idx, 2, note).font = font_note
        ws.cell(r_idx, 1).fill = fill_subhdr if r_idx not in (22, 27) else fill_teal
        ws.cell(r_idx, 2).fill = fill_subhdr if r_idx not in (22, 27) else fill_teal
        ws.cell(r_idx, 1).border = cell_border
        ws.cell(r_idx, 2).border = cell_border
        for i in range(5):
            col_idx = 3 + i
            col_let = get_column_letter(col_idx)
            cell = ws.cell(r_idx, col_idx, formula_fn(col_let))
            cell.font = font_bold if r_idx in (22, 24, 26, 27) else font_body
            cell.fill = fill_teal if r_idx in (22, 27) else fill_subhdr
            cell.number_format = fmt
            cell.alignment = Alignment(horizontal="right" if fmt != "@" else "center", vertical="center")
            cell.border = cell_border
        ws.row_dimensions[r_idx].height = 22

    # Conditional formatting for Red Flag & Decision Signal
    ws.conditional_formatting.add(
        "C26:G26",
        CellIsRule(operator="equal", formula=['"RED FLAG: >20% BELOW AVG"'], fill=fill_warn, font=Font(bold=True, color=WARN_TXT)),
    )
    ws.conditional_formatting.add(
        "C27:G27",
        CellIsRule(operator="equal", formula=['"GO - VET ENTITY"'], fill=fill_ok, font=Font(bold=True, color=OK_TXT)),
    )
    ws.conditional_formatting.add(
        "C27:G27",
        CellIsRule(operator="equal", formula=['"SKIP - LOW MARGIN"'], fill=fill_warn, font=Font(bold=True, color=WARN_TXT)),
    )

    # Upgrade callout footer
    ws.merge_cells("A29:G30")
    cta = ws.cell(
        29,
        1,
        "NEXT STEP BEFORE WIRING DEPOSIT: Spreadsheets compare price, not legal distress. A supplier quoting 20% below average may be a distressed factory facing court enforcement or deregistration. Credit 100% of your $19 kit toward a GoCNScout $149 Identity Check, $249 Decision Review, or $499 3-Supplier Bundle within 14 days at https://gocnscout.com/pricing",
    )
    cta.font = Font(name="Calibri", size=9.5, bold=True, color=NAVY)
    cta.fill = fill_teal
    cta.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True, indent=1)
    cta.border = cell_border
    ws.row_dimensions[29].height = 22
    ws.row_dimensions[30].height = 22

    set_col_widths(ws, [34, 34, 19, 19, 19, 19, 19])
    configure_sheet_view(ws, "C7")

    # --- TAB 2: Multi-SKU Cost-Driver Allocator + Tariff Shock ---
    ws2 = wb.create_sheet("Multi_SKU_Cost_Driver")
    style_banner(
        ws2,
        11,
        "Audit-Grade Multi-SKU LCL/FCL Landed Cost Allocator & Tariff Stress Test",
        "Allocates ocean/air freight strictly by CBM volume share, duties by each SKU's declared value & HS tariff rate, and fixed port fees by value share.",
    )

    ws2.cell(4, 1, "Total Shipment Freight (USD)").font = font_bold
    ws2.cell(4, 2, 2400).font = font_input
    ws2.cell(4, 2).fill = fill_input
    ws2.cell(4, 2).number_format = "$#,##0.00"
    ws2.cell(4, 4, "Fixed Customs/Port/QC Fees (USD)").font = font_bold
    ws2.cell(4, 5, 680).font = font_input
    ws2.cell(4, 5).fill = fill_input
    ws2.cell(4, 5).number_format = "$#,##0.00"
    ws2.cell(4, 7, "Extra Tariff Shock Scenario (%)").font = font_bold
    ws2.cell(4, 8, 0.25).font = font_input
    ws2.cell(4, 8).fill = fill_input
    ws2.cell(4, 8).number_format = "+0.0%"
    ws2.row_dimensions[4].height = 22

    hdr2 = [
        "SKU Code",
        "Product Description",
        "Qty",
        "FOB Unit ($)",
        "Total CBM",
        "Base HS Duty %",
        "Total FOB ($)",
        "Allocated Freight ($)",
        "Allocated Fees ($)",
        "Base Landed / Unit ($)",
        "Shock Landed / Unit ($)",
    ]
    for idx, h in enumerate(hdr2, start=1):
        c = ws2.cell(6, idx, h)
        c.font = font_hdr
        c.fill = fill_hdr
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = cell_border
    ws2.row_dimensions[6].height = 26

    demo_skus = [
        ("SKU-001", "Seamless Knit Top (Light/Compact)", 800, 4.80, 1.6, 0.165),
        ("SKU-002", "Heavy Fleece Hoodie (Bulky)", 500, 9.50, 4.2, 0.28),
        ("SKU-003", "Packaged Gift Box Set", 600, 3.20, 2.4, 0.075),
        ("SKU-004", "(Enter your SKU)", None, None, None, None),
        ("SKU-005", "(Enter your SKU)", None, None, None, None),
    ]
    for i, (code, desc, qty, fob, cbm, duty) in enumerate(demo_skus):
        r = 7 + i
        vals = [code, desc, qty, fob, cbm, duty]
        fmts = ["@", "@", "#,##0", "$#,##0.00", "0.00", "0.0%"]
        for c_i, (v, f) in enumerate(zip(vals, fmts), start=1):
            cell = ws2.cell(r, c_i, v)
            cell.font = font_input if c_i >= 3 else font_bold
            if c_i >= 3:
                cell.fill = fill_input
            cell.number_format = f
            cell.border = cell_border
        # Formulas (zero-division safe)
        ws2.cell(r, 7, f"=IF(C{r}>0,C{r}*D{r},0)").number_format = "$#,##0.00"
        ws2.cell(r, 8, f"=IF(E{r}>0,IFERROR((E{r}/SUM($E$7:$E$11))*$B$4,0),0)").number_format = "$#,##0.00"
        ws2.cell(r, 9, f"=IF(G{r}>0,IFERROR((G{r}/SUM($G$7:$G$11))*$E$4,0),0)").number_format = "$#,##0.00"
        ws2.cell(r, 10, f"=IF(C{r}>0,IFERROR((G{r}*(1+F{r})+H{r}+I{r})/C{r},0),0)").number_format = "$#,##0.00"
        ws2.cell(r, 11, f"=IF(C{r}>0,IFERROR((G{r}*(1+F{r}+$H$4)+H{r}+I{r})/C{r},0),0)").number_format = "$#,##0.00"
        for c_i in range(7, 12):
            ws2.cell(r, c_i).font = font_bold if c_i >= 10 else font_body
            ws2.cell(r, c_i).fill = fill_teal if c_i == 10 else (fill_warn if c_i == 11 else fill_subhdr)
            ws2.cell(r, c_i).border = cell_border
        ws2.row_dimensions[r].height = 21

    # Totals row
    ws2.cell(12, 1, "TOTAL").font = font_bold
    ws2.cell(12, 3, "=SUM(C7:C11)").number_format = "#,##0"
    ws2.cell(12, 5, "=SUM(E7:E11)").number_format = "0.00"
    ws2.cell(12, 7, "=SUM(G7:G11)").number_format = "$#,##0.00"
    ws2.cell(12, 8, "=SUM(H7:H11)").number_format = "$#,##0.00"
    ws2.cell(12, 9, "=SUM(I7:I11)").number_format = "$#,##0.00"
    for c_i in range(1, 12):
        ws2.cell(12, c_i).font = font_bold
        ws2.cell(12, c_i).fill = fill_subhdr
        ws2.cell(12, c_i).border = cell_border
    ws2.row_dimensions[12].height = 22

    set_col_widths(ws2, [12, 30, 10, 13, 12, 14, 15, 18, 17, 20, 21])
    configure_sheet_view(ws2, "C7")

    wb.save(KIT1_DIR / "01-China-Landed-Cost-and-Quote-Matrix.xlsx")


# ==============================================================================
# KIT 2 EXCEL: 5-Supplier 6-Dimension Vetting Scorecard (Section A DIY + Section B Registry)
# ==============================================================================
def build_kit2_excel():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "6_Dim_Vetting_Scorecard"
    style_banner(
        ws,
        8,
        "GoCNScout | 5-Supplier Self-Vetting & 'Fake Factory' Red-Flag Scorecard",
        "Score 0-5 per criterion. Section A (40%) = DIY self-checks. Section B (60%) = Official Chinese Registry checks (unlock via $149/$249 review with 100% $29 credit).",
    )

    hdrs = [
        "Section & Vetting Criterion",
        "Weight",
        "How to Score (0 = Critical Red Flag, 5 = Verified Clean)",
        "Supplier 1 (Demo: Distressed)",
        "Supplier 2 (Your Target)",
        "Supplier 3 (Your Target)",
        "Supplier 4 (Your Target)",
        "Supplier 5 (Your Target)",
    ]
    for i, h in enumerate(hdrs, start=1):
        c = ws.cell(4, i, h)
        c.font = font_hdr
        c.fill = fill_hdr
        c.alignment = Alignment(horizontal="center" if i > 3 else "left", vertical="center", wrap_text=True)
        c.border = cell_border
    ws.row_dimensions[4].height = 28

    # Metadata rows (USCC validation!)
    meta_rows = [
        (5, "Chinese Legal Entity Name", "-", "Exact name from Business License", "Zhejiang [REDACTED] Knitting Co., Ltd.", "", "", "", ""),
        (6, "18-Digit USCC (Unified Social Credit Code)", "-", "Must be exactly 18 alphanumeric chars", "91330782730312345X", "", "", "", ""),
    ]
    for r, lbl, w, guide, *vals in meta_rows:
        ws.cell(r, 1, lbl).font = font_bold
        ws.cell(r, 2, w).alignment = Alignment(horizontal="center")
        ws.cell(r, 3, guide).font = font_note
        for ci in range(1, 4):
            ws.cell(r, ci).border = cell_border
        for idx, v in enumerate(vals):
            c = ws.cell(r, 4 + idx, v)
            c.font = font_input
            c.fill = fill_input
            c.border = cell_border
        ws.row_dimensions[r].height = 20

    # USCC Length check formula row
    ws.cell(7, 1, "Auto USCC Format Check").font = font_bold
    ws.cell(7, 2, "-").alignment = Alignment(horizontal="center")
    ws.cell(7, 3, "Flags invalid or truncated license codes").font = font_note
    for ci in range(1, 4):
        ws.cell(7, ci).fill = fill_subhdr
        ws.cell(7, ci).border = cell_border
    for idx in range(5):
        col = get_column_letter(4 + idx)
        c = ws.cell(7, 4 + idx, f'=IF({col}6="","",IF(LEN(TRIM({col}6))=18,"VALID 18-CHAR","CHECK CODE LENGTH"))')
        c.font = font_bold
        c.fill = fill_subhdr
        c.alignment = Alignment(horizontal="center")
        c.border = cell_border
    ws.row_dimensions[7].height = 20

    # Section A Header
    ws.merge_cells("A9:H9")
    sA = ws.cell(9, 1, "SECTION A (40% WEIGHT) — BUYER DIY SELF-CHECKS (Complete Yourself Using This Kit)")
    sA.font = font_sec
    sA.fill = fill_teal
    sA.border = cell_border
    ws.row_dimensions[9].height = 22

    sec_a = [
        (10, "A1. Business License Scope (Manufacturing Verbs)", 0.10, "5 = Explicit 生产/制造/加工 + Export scope; 1 = Trading/Wholesale only", 4),
        (11, "A2. Three-Way Entity Match (Quote = License = Bank)", 0.10, "5 = Exact match or stamped HK Auth Letter; 0 = Personal/unexplained account", 1),
        (12, "A3. 20-Min Unannounced Live Video Factory Audit", 0.10, "5 = Walked signage -> raw stock -> live line; 0 = Refused or pre-recorded", 0),
        (13, "A4. Website & B2B Storefront Consistency", 0.10, "5 = Active Alibaba/1688 + matching domain; 1 = Closed stores / dead site", 1),
    ]
    for r, lbl, w, guide, demo_v in sec_a:
        ws.cell(r, 1, lbl).font = font_bold
        ws.cell(r, 2, w).number_format = "0%"
        ws.cell(r, 2).alignment = Alignment(horizontal="center")
        ws.cell(r, 3, guide).font = font_note
        for ci in range(1, 4):
            ws.cell(r, ci).border = cell_border
        for idx in range(5):
            c = ws.cell(r, 4 + idx, demo_v if idx == 0 else None)
            c.font = font_input
            c.fill = fill_input
            c.alignment = Alignment(horizontal="center")
            c.border = cell_border
        ws.row_dimensions[r].height = 22

    # Section B Header
    ws.merge_cells("A15:H15")
    sB = ws.cell(15, 1, "SECTION B (60% WEIGHT) — OFFICIAL CHINESE REGISTRY CHECKS (Mainland Portals: GSXT / QCC / Courts — Unlock via GoCNScout $149/$249 with $29 Credit)")
    sB.font = Font(name="Calibri", size=10.5, bold=True, color=WARN_TXT)
    sB.fill = fill_warn
    sB.border = cell_border
    ws.row_dimensions[15].height = 24

    sec_b = [
        (16, "B1. Legal Status & Deregistration Notices (GSXT)", 0.15, "0 = Simplified deregistration / revoked / abnormal; 5 = Clean active", 0),
        (17, "B2. Annual-Report Insured Staff & Branches", 0.10, "0 = 0 insured staff / cancelled branches; 5 = Consistent workforce", 0),
        (18, "B3. Court Enforcement, Dishonest Debtor & Mortgages", 0.15, "0 = Active enforcement / heavy chattel mortgages; 5 = Clean record", 0),
        (19, "B4. Ownership & Related Shell-Company Trace", 0.10, "1 = Newly formed 1M RMB shells sharing phone/email; 5 = Clean group", 1),
        (20, "B5. Domestic ISO Certificates, Patents & Social Pulse", 0.10, "0 = Revoked ISO / terminated patents / 0 hiring; 5 = Active valid", 0),
    ]
    for r, lbl, w, guide, demo_v in sec_b:
        ws.cell(r, 1, lbl).font = font_bold
        ws.cell(r, 2, w).number_format = "0%"
        ws.cell(r, 2).alignment = Alignment(horizontal="center")
        ws.cell(r, 3, guide).font = font_note
        for ci in range(1, 4):
            ws.cell(r, ci).border = cell_border
        for idx in range(5):
            c = ws.cell(r, 4 + idx, demo_v if idx == 0 else None)
            c.font = font_input
            c.fill = fill_input
            c.alignment = Alignment(horizontal="center")
            c.border = cell_border
        ws.row_dimensions[r].height = 22

    # Score summary rows
    ws.cell(22, 1, "Weighted Score (Out of 100)").font = font_bold
    ws.cell(22, 2, "=SUM(B10:B13)+SUM(B16:B20)").number_format = "0%"
    ws.cell(22, 3, "Automatic weighted score across Section A + B").font = font_note
    ws.cell(23, 1, "Mandatory Critical Override Check").font = font_bold
    ws.cell(23, 2, "RULE").alignment = Alignment(horizontal="center")
    ws.cell(23, 3, "Triggers PAUSE if B1 (Status) = 0 OR B3 (Enforcement) = 0").font = font_note
    ws.cell(24, 1, "FINAL BUYER DECISION").font = font_bold
    ws.cell(24, 2, "-").alignment = Alignment(horizontal="center")
    ws.cell(24, 3, "PROCEED (>=75) / CAUTION (50-74) / PAUSE (<50 or Override)").font = font_note

    for r in (22, 23, 24):
        for ci in range(1, 4):
            ws.cell(r, ci).fill = fill_teal if r == 24 else fill_subhdr
            ws.cell(r, ci).border = cell_border
        ws.row_dimensions[r].height = 23

    for idx in range(5):
        col = get_column_letter(4 + idx)
        c22 = ws.cell(22, 4 + idx, f"=IF(COUNT({col}10:{col}13,{col}16:{col}20)=0,\"\",ROUND((SUMPRODUCT($B$10:$B$13,{col}10:{col}13)+SUMPRODUCT($B$16:$B$20,{col}16:{col}20))*20,1))")
        c22.number_format = "0.0"
        c22.font = font_bold
        c22.fill = fill_subhdr
        c22.alignment = Alignment(horizontal="center")
        c22.border = cell_border

        c23 = ws.cell(23, 4 + idx, f'=IF(COUNT({col}16,{col}18)=0,"PENDING REGISTRY",IF(OR({col}16=0,{col}18=0),"CRITICAL OVERRIDE","CLEAR"))')
        c23.font = font_bold
        c23.fill = fill_subhdr
        c23.alignment = Alignment(horizontal="center")
        c23.border = cell_border

        c24 = ws.cell(24, 4 + idx, f'=IF({col}22="","",IF({col}23="CRITICAL OVERRIDE","PAUSE - DO NOT PAY",IF({col}23="PENDING REGISTRY","VERIFY SECTION B FIRST",IF({col}22>=75,"PROCEED","HOLD & CLARIFY"))))')
        c24.font = font_bold
        c24.fill = fill_teal
        c24.alignment = Alignment(horizontal="center")
        c24.border = cell_border

    ws.conditional_formatting.add(
        "D24:H24",
        CellIsRule(operator="equal", formula=['"PAUSE - DO NOT PAY"'], fill=fill_warn, font=Font(bold=True, color=WARN_TXT)),
    )
    ws.conditional_formatting.add(
        "D24:H24",
        CellIsRule(operator="equal", formula=['"PROCEED"'], fill=fill_ok, font=Font(bold=True, color=OK_TXT)),
    )
    ws.conditional_formatting.add(
        "D24:H24",
        CellIsRule(operator="equal", formula=['"VERIFY SECTION B FIRST"'], fill=fill_mid, font=Font(bold=True, color=MID_TXT)),
    )

    ws.merge_cells("A26:H27")
    cta = ws.cell(
        26,
        1,
        "STUCK ON SECTION B? Chinese government portals (GSXT, QCC, China Judgments Online) block most overseas IPs or require mainland phone/ID verification. Credit 100% of this $29 kit toward a GoCNScout $149 Identity Check (pay $120) or $249 Decision Review (pay $220) within 14 days at https://gocnscout.com/pricing",
    )
    cta.font = Font(name="Calibri", size=9.5, bold=True, color=NAVY)
    cta.fill = fill_teal
    cta.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True, indent=1)
    cta.border = cell_border
    ws.row_dimensions[26].height = 22
    ws.row_dimensions[27].height = 22

    set_col_widths(ws, [38, 10, 44, 22, 18, 18, 18, 18])
    configure_sheet_view(ws, "D5")
    wb.save(KIT2_DIR / "01-5-Supplier-Vetting-Scorecard.xlsx")


# ==============================================================================
# KIT 3 EXCEL: Product Spec Lock & ANSI/ISO AQL 2.5/4.0 Inspection Sheet
# ==============================================================================
def build_kit3_excel():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Spec_and_Tolerance_Lock"
    style_banner(
        ws,
        6,
        "GoCNScout | Quantifiable Product Spec & Tolerance Sheet (Attach to PO / Trade Assurance)",
        "Export this tab to PDF and attach directly to your PO or Alibaba Trade Assurance order so disputes are decided on measurable facts, not chat messages.",
    )

    hdrs = ["Spec Category", "Exact Parameter", "Approved Golden Sample Spec", "Allowed Tolerance", "Defect Classification if Failed", "Verification Method"]
    for i, h in enumerate(hdrs, start=1):
        c = ws.cell(4, i, h)
        c.font = font_hdr
        c.fill = fill_hdr
        c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        c.border = cell_border
    ws.row_dimensions[4].height = 24

    spec_rows = [
        ("Material / Fabric", "Main material grade & composition", "e.g. 92% Combed Cotton / 8% Spandex, 220 GSM", "+/- 5% GSM", "Critical / Major", "Lab swatch + GSM scale"),
        ("Dimensions", "Key L x W x H measurements", "e.g. 240mm x 120mm x 85mm", "+/- 2.0mm", "Major", "Calibrated caliper / tape"),
        ("Weight", "Net unit weight", "e.g. 310g per unit", "+/- 10g", "Major", "Digital scale (5-pc avg)"),
        ("Color & Finish", "Pantone / RAL code & surface finish", "e.g. Pantone 19-4052 TCX Classic Blue, Matte", "Delta-E <= 1.5", "Major", "D65 lightbox vs Golden Sample"),
        ("Logo / Branding", "Placement, print method & durability", "e.g. Woven label centered, 3M rub test pass", "+/- 1.5mm shift", "Major", "Visual + tape adhesion test"),
        ("Function / Safety", "Core performance & drop test", "e.g. Zipper 500 cycles; 1m carton drop test", "0 failures", "Critical", "On-site functional test"),
        ("Packaging & FBA", "Inner polybag, suffocation warning, FNSKU", "e.g. 0.05mm PE bag + FNSKU scannable barcode", "100% scannable", "Major", "Barcode scanner + 5-ply box"),
        ("Master Carton", "Max weight & dimensions (Amazon FBA)", "e.g. <= 22.5 kg (50 lb), <= 63.5 cm any side", "Strict max", "Major", "Carton scale + tape"),
    ]
    for idx, row in enumerate(spec_rows, start=5):
        for ci, val in enumerate(row, start=1):
            c = ws.cell(idx, ci, val)
            c.font = font_input if ci in (3, 4) else (font_bold if ci == 1 else font_body)
            if ci in (3, 4):
                c.fill = fill_input
            c.alignment = Alignment(vertical="center", wrap_text=True)
            c.border = cell_border
        ws.row_dimensions[idx].height = 26

    set_col_widths(ws, [20, 26, 36, 16, 22, 24])
    configure_sheet_view(ws, "A5")

    # TAB 2: AQL 2.5 / 4.0 Lookup & Dual-Track QC
    ws2 = wb.create_sheet("AQL_25_40_QC_Checklist")
    style_banner(
        ws2,
        6,
        "ANSI/ASQ Z1.4 (ISO 2859-1) AQL 2.5 / 4.0 Inspection Calculator & Dual-Track QC",
        "Enter your Order Lot Size in blue cell B4 to auto-calculate General Inspection Level II sample size & pass/fail limits. Critical Defects = 0 allowed.",
    )

    # Interactive AQL Calculator Block (Rows 4-5)
    ws2.cell(4, 1, "Enter Your Order Lot Size (Units)").font = font_bold
    ws2.cell(4, 1).fill = fill_teal
    ws2.cell(4, 1).border = cell_border
    c_lot = ws2.cell(4, 2, 1000)
    c_lot.font = font_input
    c_lot.fill = fill_input
    c_lot.number_format = "#,##0"
    c_lot.alignment = Alignment(horizontal="center", vertical="center")
    c_lot.border = cell_border

    calc_hdrs = ["Required Sample Size", "Critical Max (AQL 0)", "Major Accept / Reject (2.5)", "Minor Accept / Reject (4.0)"]
    for i, h in enumerate(calc_hdrs, start=3):
        c = ws2.cell(4, i, h)
        c.font = font_subhdr
        c.fill = fill_subhdr
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = cell_border
    ws2.row_dimensions[4].height = 24

    ws2.cell(5, 1, "Auto-Calculated Inspection Thresholds").font = font_note
    ws2.cell(5, 1).fill = fill_teal
    ws2.cell(5, 1).border = cell_border
    ws2.cell(5, 2, "Level II").alignment = Alignment(horizontal="center", vertical="center")
    ws2.cell(5, 2).font = font_bold
    ws2.cell(5, 2).fill = fill_subhdr
    ws2.cell(5, 2).border = cell_border

    c_samp = ws2.cell(5, 3, '=IF(B4<=0,"",IF(B4<=150,20,IF(B4<=280,32,IF(B4<=500,50,IF(B4<=1200,80,IF(B4<=3200,125,IF(B4<=10000,200,315)))))))')
    c_crit = ws2.cell(5, 4, '=IF(B4<=0,"",0)')
    c_maj = ws2.cell(5, 5, '=IF(B4<=0,"",IF(B4<=150,"1 / 2",IF(B4<=280,"2 / 3",IF(B4<=500,"3 / 4",IF(B4<=1200,"5 / 6",IF(B4<=3200,"7 / 8",IF(B4<=10000,"10 / 11","14 / 15")))))))')
    c_min = ws2.cell(5, 6, '=IF(B4<=0,"",IF(B4<=150,"2 / 3",IF(B4<=280,"3 / 4",IF(B4<=500,"5 / 6",IF(B4<=1200,"7 / 8",IF(B4<=3200,"10 / 11",IF(B4<=10000,"14 / 15","21 / 22")))))))')
    for ci, cell in ((3, c_samp), (4, c_crit), (5, c_maj), (6, c_min)):
        cell.font = Font(name="Calibri", size=10.5, bold=True, color=WARN_TXT if ci == 4 else NAVY)
        cell.fill = fill_warn if ci == 4 else fill_teal
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = cell_border
    ws2.row_dimensions[5].height = 24

    aql_hdr = ["Order Lot Size (Units)", "Sample Size (Level II)", "Critical (AQL 0) Max", "Major (AQL 2.5) Accept", "Major (AQL 2.5) Reject", "Minor (AQL 4.0) Accept / Reject"]
    for i, h in enumerate(aql_hdr, start=1):
        c = ws2.cell(7, i, h)
        c.font = font_hdr
        c.fill = fill_hdr
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = cell_border
    ws2.row_dimensions[7].height = 26

    aql_data = [
        ("91 – 150", 20, 0, 1, 2, "2 / 3"),
        ("151 – 280", 32, 0, 2, 3, "3 / 4"),
        ("281 – 500", 50, 0, 3, 4, "5 / 6"),
        ("501 – 1,200", 80, 0, 5, 6, "7 / 8"),
        ("1,201 – 3,200", 125, 0, 7, 8, "10 / 11"),
        ("3,201 – 10,000", 200, 0, 10, 11, "14 / 15"),
        ("10,001 – 35,000", 315, 0, 14, 15, "21 / 22"),
    ]
    for idx, row in enumerate(aql_data, start=8):
        for ci, val in enumerate(row, start=1):
            c = ws2.cell(idx, ci, val)
            c.font = font_bold if ci in (1, 2) else font_body
            c.alignment = Alignment(horizontal="center", vertical="center")
            c.border = cell_border
            if ci == 3:
                c.fill = fill_warn
                c.font = Font(bold=True, color=WARN_TXT)
        ws2.row_dimensions[idx].height = 20

    ws2.merge_cells("A16:F17")
    t_note = ws2.cell(
        16,
        1,
        "DUAL-TRACK QC RULE: For small trial orders (50-300 units) where a $290 third-party inspector erodes margin, conduct a live video random carton pull (you pick carton #s live on camera). For bulk orders ($5,000+), book SGS / TUV / QIMA / V-Trust using Tab 1 + this AQL table BEFORE releasing the 70% balance.",
    )
    t_note.font = Font(name="Calibri", size=9.5, bold=True, color=NAVY)
    t_note.fill = fill_teal
    t_note.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True, indent=1)
    t_note.border = cell_border
    ws2.row_dimensions[16].height = 22
    ws2.row_dimensions[17].height = 22

    set_col_widths(ws2, [26, 20, 20, 22, 24, 26])
    configure_sheet_view(ws2, "A8")
    wb.save(KIT3_DIR / "02-Product-Spec-and-AQL-Inspection-Sheet.xlsx")


# ==============================================================================
# SHARED WORD HELPER
# ==============================================================================
def new_doc(title, subtitle):
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.85)
        section.right_margin = Inches(0.85)

    p = doc.add_paragraph()
    r = p.add_run("GOCNSCOUT INDEPENDENT BUYER INTELLIGENCE  |  gocnscout.com")
    r.bold = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = RGBColor(0x0D, 0x94, 0x88)

    h = doc.add_paragraph()
    hr = h.add_run(title)
    hr.bold = True
    hr.font.size = Pt(18)
    hr.font.color.rgb = RGBColor(0x0B, 0x1F, 0x3A)

    sub = doc.add_paragraph()
    sr = sub.add_run(subtitle)
    sr.font.size = Pt(10)
    sr.font.color.rgb = RGBColor(0x47, 0x55, 0x69)
    return doc


def add_h2(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14)
    p.paragraph_format.space_after = Pt(4)
    r = p.add_run(text)
    r.bold = True
    r.font.size = Pt(12.5)
    r.font.color.rgb = RGBColor(0x0B, 0x1F, 0x3A)
    return p


def set_table_borders_and_padding(table, color="CBD5E1"):
    tblPr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tblPr.append(borders)
    cell_mar = OxmlElement("w:tblCellMar")
    for side, val in (("top", "80"), ("bottom", "80"), ("left", "120"), ("right", "120")):
        m = OxmlElement(f"w:{side}")
        m.set(qn("w:w"), val)
        m.set(qn("w:type"), "dxa")
        cell_mar.append(m)
    tblPr.append(cell_mar)


def add_script_box(doc, title, en_text, zh_text):
    t = doc.add_table(rows=2, cols=1)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders_and_padding(t, "CBD5E1")
    c0 = t.cell(0, 0)
    c0.paragraphs[0].add_run(title).bold = True
    c0.paragraphs[0].runs[0].font.size = Pt(10)
    c0.paragraphs[0].runs[0].font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), "0B1F3A")
    c0._tc.get_or_add_tcPr().append(shd)

    c1 = t.cell(1, 0)
    p1 = c1.paragraphs[0]
    r_en = p1.add_run("EN: " + en_text)
    r_en.font.size = Pt(9.5)
    p2 = c1.add_paragraph()
    p2.paragraph_format.space_before = Pt(4)
    r_zh = p2.add_run("中文: " + zh_text)
    r_zh.font.size = Pt(9.5)
    r_zh.font.color.rgb = RGBColor(0x33, 0x41, 0x55)
    shd1 = OxmlElement("w:shd")
    shd1.set(qn("w:fill"), "F8FAFC")
    c1._tc.get_or_add_tcPr().append(shd1)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


# ==============================================================================
# KIT 1 WORD: Bilingual RFQ & Negotiation Scripts
# ==============================================================================
def build_kit1_docx():
    doc = new_doc(
        "Bilingual China RFQ Template & Negotiation Scripts",
        "Copy-paste English + idiomatic Chinese trade messages for Alibaba, WeChat, WhatsApp & Email. Eliminates 20-30% rookie markups.",
    )

    add_h2(doc, "1. Master Bilingual RFQ Email / Message (Copy & Fill Brackets)")
    add_script_box(
        doc,
        "First-Contact Professional RFQ (3 MOQ Tiers + Packaging + Legal Entity Check)",
        "Hello [Name], we are evaluating 3 manufacturers for [Product Name]. Please quote in USD (both EXW and FOB [Port]) for 3 quantities: [500 / 1,000 / 3,000 pcs]. Please include: (1) Unit price & lead time, (2) Master carton dimensions (cm), pcs/carton, and gross weight (kg), (3) Sample fee & whether credited to bulk order, (4) Your exact Chinese registered company name as shown on your Business License. Spec sheet attached.",
        "[姓名]您好，我们正在为[产品名称]评估3家合作工厂。请按美元分别报 EXW 出厂价和 FOB [港口] 价，梯度数量：[500 / 1,000 / 3,000 件]。报价请同时注明：（1）单价与大货交期；（2）外箱尺寸（cm）、装箱数及毛重（kg）；（3）打样费及大货是否可退；（4）贵司营业执照上的完整中文公司名称。产品规格表见附件。",
    )

    add_h2(doc, "2. High-Leverage Negotiation & Trap-Testing Scripts")
    scripts = [
        (
            "Script 1 — Clarify Direct Factory vs. Trading Company",
            "Can you confirm if your company manufactures this in-house, and share your exact Chinese company name and Unified Social Credit Code (USCC) for our onboarding records?",
            "请问这款产品是贵司自有车间生产吗？方便提供一下贵司营业执照上的完整中文公司全称及18位统一社会信用代码，用于我们内部的供应商准入登记吗？",
        ),
        (
            "Script 2 — Push Back on 'Switch Alibaba Order to EXW Shenzhen to Save Tax'",
            "We need the Alibaba Trade Assurance order terms and destination address to match our actual Proforma Invoice. We cannot list a domestic EXW address on a DDP shipment.",
            "我们需要阿里信保订单上的贸易条款和收货地址与正式形式发票（PI）完全一致，无法在 DDP 订单中填写国内 EXW 地址，请按实际条款起草订单。",
        ),
        (
            "Script 3 — Request Sample Fee Deduction & Tooling Ownership",
            "We are happy to pay the sample fee now, provided it is 100% credited against our first bulk order above [MOQ], and any custom mold we fund remains our exclusive property.",
            "我们可以先支付打样费，但请确认首批达到[MOQ]的大货下单时全额抵扣；如涉及我方出资开模，模具所有权归我方独家所有，请写入PI。",
        ),
        (
            "Script 4 — Verify Real Export License vs. Export Agent",
            "Does your mainland company hold its own China Customs import/export registration, or will you export via a third-party trading agent? If using an agent, please share their company name.",
            "请问贵司内地主体是否具备自营海关进出口权？如需通过第三方外贸代理出口，请提前告知代理公司的中文全称。",
        ),
    ]
    for title, en, zh in scripts:
        add_script_box(doc, title, en, zh)

    doc.save(KIT1_DIR / "02-Bilingual-RFQ-and-Negotiation-Scripts.docx")


# ==============================================================================
# KIT 2 WORD: 20-Min Live Video Audit SOP & Bilingual Document Requests
# ==============================================================================
def build_kit2_docx():
    doc = new_doc(
        "20-Minute Unannounced Live Video Factory Audit SOP & Document Scripts",
        "Expose trading companies posing as factories before paying a sample fee or deposit. Pair with our Excel Scorecard & License Anatomy PDF.",
    )

    add_h2(doc, "1. The 6 Mandatory Checkpoints (One Continuous Uncut Video Call)")
    checkpoints = [
        "1. Exterior Gate & Signage (2 min): Start outside the building showing the company signboard and street/industrial park entrance.",
        "2. Raw Material Warehouse (3 min): Walk continuously inside without cutting the call. Check whether raw stock matches your product category.",
        "3. Active Production Line for YOUR SKU (5 min): Confirm machines are actually running (not an empty showroom or someone else's unrelated product).",
        "4. Quality Control & Sample Room (4 min): Ask to see recent QC inspection sheets and calibration stickers on testing instruments.",
        "5. Cost-Breakdown Stress Test (3 min): Ask the manager (not just the salesperson) for rough % split of material vs. labor vs. packaging — real factories answer instantly; traders stall.",
        "6. Entity Proof On-Screen (3 min): Ask to see the framed Business License on the office wall and confirm the Chinese name matches your quote.",
    ]
    for cp in checkpoints:
        p = doc.add_paragraph(cp, style="List Bullet")
        p.runs[0].font.size = Pt(9.8)

    add_h2(doc, "2. Copy-Paste Bilingual Scripts (Realistic Requests Legitimate Factories Accept)")
    add_script_box(
        doc,
        "Request Watermarked Stamped Business License (Standard China Export Practice)",
        "For our standard supplier onboarding file, could you please send a copy of your stamped Chinese Business License watermarked 'For supplier onboarding verification only'?",
        "为完成我司常规供应商准入建档，烦请提供一份加盖贵司公章、并注明“仅供供应商准入核验使用”水印的中文营业执照扫描件，谢谢配合！",
    )
    add_script_box(
        doc,
        "Schedule a 5-to-20 Minute Live Video Factory Walkthrough",
        "Before we wire the sample/deposit payment, could we do a quick 10-minute live WhatsApp/WeChat video walk starting from your factory entrance through the production line and sample room?",
        "在支付打样费/定金前，我们希望能安排一次10分钟的微信/WhatsApp实时视频连线，从工厂门口招牌一路走到生产车间和样品间简单了解一下，请问今天下午方便吗？",
    )
    add_script_box(
        doc,
        "Upgrade Reminder — What Video Calls Cannot See",
        "A live workshop can still belong to a legally distressed entity facing simplified deregistration, 40M+ RMB court enforcement, or active chattel mortgages on those exact machines. Credit 100% of your $29 kit toward a silent GoCNScout $149 Identity Check or $249 Decision Review within 14 days at https://gocnscout.com/pricing",
        "温馨提示：实时视频能排除皮包贸易商，但无法看出工厂是否正处于简易注销公告期、背负千万法院执行或核心设备已被动产抵押。您可在14天内凭本工具包$29专属抵扣码全额抵扣升级 GoCNScout $149/$249 静默人工尽调。",
    )
    doc.save(KIT2_DIR / "03-Live-Video-Audit-and-Document-Request-Scripts.docx")


# ==============================================================================
# KIT 3 WORD: Bilingual Pre-Deposit Commercial Pack (4 Ready-to-Edit Docs)
# ==============================================================================
def build_kit3_docx():
    doc = new_doc(
        "Pre-Deposit Bilingual Commercial Execution Pack (4 Editable Templates)",
        "Practical English-Chinese templates for Purchase Orders, Golden Sample Sign-Off, Tooling/No-Subcontracting, and HK/Third-Party Payment Authorization. Commercial templates only — not legal advice.",
    )

    warn = doc.add_paragraph()
    wr = warn.add_run(
        "IMPORTANT NOTICE: These are commercial procurement execution templates designed to align expectations, support Alibaba Trade Assurance / QC inspections, and enforce basic trade hygiene. They do not constitute Chinese legal advice. Before asking a factory to stamp and sign, verify the contracting entity's legal status, court enforcement, and chattel mortgages (credit 100% of this $39 pack toward a GoCNScout $249 Decision Review at gocnscout.com/pricing)."
    )
    wr.italic = True
    wr.font.size = Pt(8.8)
    wr.font.color.rgb = RGBColor(0xB9, 0x1C, 0x1C)

    # DOC A: Master Bilingual PO
    add_h2(doc, "TEMPLATE A: Bilingual Master Purchase Order / 中英双语主采购订单")
    t = doc.add_table(rows=6, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders_and_padding(t, "CBD5E1")
    fields = [
        ("Buyer Legal Name / 买方名称:", "[Your Company Name & Address]"),
        ("Seller Chinese Legal Name / 卖方中文全称:", "[Exact Name on Chinese Business License]"),
        ("Seller 18-Digit USCC / 统一社会信用代码:", "[Verify 18-digit USCC before wiring deposit]"),
        ("Incoterm & Delivery Date / 贸易条款与交期:", "FOB [Port] | Ready Date: [YYYY-MM-DD]"),
        ("Payment Terms / 付款方式:", "30% Deposit upon stamped PO; 70% Balance ONLY after passing AQL 2.5/4.0 pre-shipment QC"),
        ("Attached Spec Sheet / 规格附件:", "Annex 1: Quantifiable Product Spec & Tolerance Sheet (attached & binding)"),
    ]
    for i, (k, v) in enumerate(fields):
        c0 = t.cell(i, 0)
        c1 = t.cell(i, 1)
        shd = OxmlElement("w:shd")
        shd.set(qn("w:fill"), "F1F5F9")
        c0._tc.get_or_add_tcPr().append(shd)
        c0.paragraphs[0].add_run(k).bold = True
        c0.paragraphs[0].runs[0].font.size = Pt(9.2)
        c0.paragraphs[0].runs[0].font.color.rgb = RGBColor(0x0B, 0x1F, 0x3A)
        c1.paragraphs[0].add_run(v).font.size = Pt(9.2)

    clauses = [
        "1. Quality & Inspection (品质与验货): Mass production shall strictly match the sealed Golden Sample and Annex 1 Spec Sheet. Buyer reserves the right to appoint a third-party inspector (SGS / TUV / QIMA) prior to 70% balance payment. Failed inspections (exceeding AQL 2.5 Major / 4.0 Minor or any Critical defect) shall be reworked and re-inspected at Seller's cost. / 大货必须严格符合封样标准及附件1规格表。买方有权在支付70%尾款前安排第三方验货，如未通过AQL 2.5/4.0标准，由卖方免费返工并承担复检费用。",
        "2. No Unauthorized Subcontracting (禁止擅自转包): Seller shall manufacture goods at its verified facility address and shall not subcontract production to any third-party workshop without Buyer's prior written consent. / 未经买方书面同意，卖方不得将本订单擅自转包给任何第三方工厂生产。",
        "3. Delivery Delay & Written Notice Period (逾期与异议期): If shipment is delayed beyond [7] days due to Seller's fault, Buyer may deduct [0.5%] per day (capped at [10%]) or cancel for full deposit refund. Buyer shall provide written notice of visible defects within [15] days of arrival. / 因卖方原因逾期超过7日，每日按0.5%扣减货款（上限10%）或买方有权取消并全额退还定金。",
        "4. Controlling Language & Chop (生效与盖章): This PO becomes binding upon signature by Seller's Legal Representative (or authorized officer) and affixation of Seller's official Red Company Chop (公章). / 本订单经卖方法定代表人或授权人签字并加盖卖方正式红色公章后生效。",
    ]
    for cl in clauses:
        p = doc.add_paragraph(cl)
        p.runs[0].font.size = Pt(9.2)

    # DOC B: Golden Sample Sign-Off
    add_h2(doc, "TEMPLATE B: Bilingual Golden Sample Sign-Off / 黄金样板签封确认单")
    p = doc.add_paragraph(
        "Sample Ref No. / 样板编号: [GS-2026-001]  |  Product / 产品: [Product Name]  |  Date / 日期: [YYYY-MM-DD]\n"
        "Both parties confirm that two identical sealed Golden Samples have been signed and dated: one retained by Buyer, one retained by Seller's QC Manager. Mass production must match this Golden Sample in material grade, weight, finish, color, and packaging. No silent material substitution is permitted.\n"
        "双方确认已封存两件完全一致的签封黄金样板（买方与卖方品控各留存一件）。大货在材质、克重、表面工艺、色差及包装上须与封样完全一致，严禁未经书面同意擅自更换材料或减配。\n"
        "Seller Official Chop & Signature / 卖方公章及签字: _____________________    Buyer Signature / 买方签字: _____________________"
    )
    p.runs[0].font.size = Pt(9.2)

    # DOC C: Tooling Ownership
    add_h2(doc, "TEMPLATE C: Tooling Ownership & Non-Subcontracting Letter / 模具归属与禁止转包确认函")
    p = doc.add_paragraph(
        "Seller acknowledges that all custom molds/tooling funded by Buyer under PO #[____] (Total Tooling Fee: USD $[____]) are the exclusive property of Buyer. Seller shall engrave Buyer's Asset ID #[____] on the mold, maintain it in good condition, never use it for any third party, and release it to Buyer upon request once paid in full.\n"
        "卖方确认，由买方在订单#[____]项下全额出资开发的专用模具（模具费：$[____]）归买方独家所有。卖方须在模具表面铭刻买方资产编号，妥善保管，严禁用于任何第三方订单生产，并须在买方书面要求时无条件交还。"
    )
    p.runs[0].font.size = Pt(9.2)

    # DOC D: 1-Page Bilingual Payment Authorization Letter (HIGHEST REAL-WORLD VALUE!)
    doc.add_page_break()
    add_h2(doc, "TEMPLATE D: 1-Page Bilingual Payment Authorization Letter / 付款委托授权书（大陆签约 · 香港/第三方收款专用）")
    p = doc.add_paragraph(
        "Date / 日期: [YYYY-MM-DD]    |    Reference PI / PO No. / 对应订单号: [PI-2026-XXXX]\n\n"
        "To / 致: [Buyer Legal Company Name] (\"Buyer\")\n\n"
        "We, [Mainland Seller Exact Chinese & English Legal Name] (Unified Social Credit Code / 统一社会信用代码: [18-Digit USCC]), as the contracting Seller under the above Proforma Invoice / Purchase Order, hereby irrevocably authorize and instruct Buyer to remit USD $[Amount] to our designated receiving beneficiary below:\n"
        "我司[内地签约卖方完整中文名称]（统一社会信用代码：[18位USCC]）作为上述形式发票/采购订单的签约卖方，现不可撤销地委托并指示买方将货款 USD $[金额] 汇入以下我司指定收款账户：\n\n"
        "• Designated Beneficiary Name / 指定收款人名称: [Hong Kong / Export Agent Company Name]\n"
        "• Bank Name & SWIFT Code / 开户行及 SWIFT: [Bank Name, Hong Kong | SWIFT: XXXXXXXX]\n"
        "• Account Number / 收款账号: [Account Number]\n\n"
        "Confirmation of Full Discharge / 效力确认:\n"
        "Upon Buyer's remittance to the designated account above, Buyer's corresponding payment obligation under the above PI/PO shall be deemed fully discharged as if paid directly to Seller. Seller assumes full contractual and manufacturing liability for the goods and any refund obligations.\n"
        "买方向上述指定账户完成汇款后，即视为已向我司完整履行相应付款义务。我司对本订单项下的货物生产、品质交付及可能的退款义务承担全部法律与履约责任。\n\n"
        "Contracting Mainland Seller Official Red Company Chop (公章): _________________________\n"
        "Legal Representative / Authorized Signatory (法定代表人/授权人签字): _________________________   Date: _____________"
    )
    p.runs[0].font.size = Pt(9.5)

    doc.save(KIT3_DIR / "01-Bilingual-Master-PO-and-Safeguard-Docs.docx")


if __name__ == "__main__":
    build_kit1_excel()
    build_kit1_docx()
    build_kit2_excel()
    build_kit2_docx()
    build_kit3_excel()
    build_kit3_docx()
    print("All 6 Office files (.xlsx & .docx) generated cleanly!")
