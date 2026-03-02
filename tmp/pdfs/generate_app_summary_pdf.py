from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem, HRFlowable

out_path = "output/pdf/photorama-app-summary.pdf"

doc = SimpleDocTemplate(
    out_path,
    pagesize=letter,
    leftMargin=0.6 * inch,
    rightMargin=0.6 * inch,
    topMargin=0.55 * inch,
    bottomMargin=0.55 * inch,
)

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name="TitleCustom", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=18, leading=21, textColor=colors.HexColor("#163d88"), spaceAfter=6))
styles.add(ParagraphStyle(name="Section", parent=styles["Heading3"], fontName="Helvetica-Bold", fontSize=11.2, leading=13, textColor=colors.HexColor("#1d2d4f"), spaceBefore=4, spaceAfter=3))
styles.add(ParagraphStyle(name="Body", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.3, leading=11.6, textColor=colors.HexColor("#1d2d4f"), spaceAfter=2))
styles.add(ParagraphStyle(name="BulletBody", parent=styles["BodyText"], fontName="Helvetica", fontSize=9.1, leading=11.0, textColor=colors.HexColor("#1d2d4f")))
styles.add(ParagraphStyle(name="MonoBody", parent=styles["BodyText"], fontName="Courier", fontSize=8.4, leading=10.0, textColor=colors.HexColor("#25385d")))

story = []
story.append(Paragraph("Photorama App Summary", styles["TitleCustom"]))
story.append(Paragraph("Evidence source: README.md, index.html, src/webapp.js, src/config.example.js, src/config.js", styles["Body"]))
story.append(HRFlowable(width="100%", thickness=0.7, color=colors.HexColor("#d9e1ef"), spaceBefore=3, spaceAfter=5))

story.append(Paragraph("What it is", styles["Section"]))
story.append(Paragraph("Photorama is a standalone browser web app that scans selected Google Drive folders (including subfolders) to detect duplicate photos. It combines exact-hash matching and visual similarity matching, then lets users review, move selected duplicates, generate a CSV report, and undo the last run.", styles["Body"]))

story.append(Paragraph("Who it's for", styles["Section"]))
story.append(Paragraph("People who manage large Google Drive photo collections and need a safer, review-first workflow for duplicate cleanup.", styles["Body"]))

story.append(Paragraph("What it does", styles["Section"]))
feature_items = [
    "Authenticates with Google OAuth in-browser and requests Drive scope (<font name='Courier'>https://www.googleapis.com/auth/drive</font>).",
    "Lets users browse My Drive folders, select one or more roots, and recursively include subfolders.",
    "Builds exact duplicate groups using <font name='Courier'>md5Checksum</font> and keeps the oldest file by <font name='Courier'>createdTime</font>.",
    "Builds visual duplicate groups by computing dHash (9x8 canvas) and applying mode thresholds: strict, balanced, aggressive.",
    "Provides review UI with search, group expand/collapse, select/clear visible, and confidence labels before move.",
    "Moves selected duplicates to <font name='Courier'>Photorama Duplicates/&lt;timestamp-run-folder&gt;</font> and uploads <font name='Courier'>dedupe-report.csv</font>.",
    "Stores last run metadata in <font name='Courier'>localStorage</font> and supports undo by moving files back to previous parents.",
]
story.append(
    ListFlowable(
        [ListItem(Paragraph(item, styles["BulletBody"])) for item in feature_items],
        bulletType="bullet",
        leftIndent=12,
        bulletFontName="Helvetica",
        bulletFontSize=8,
        bulletOffsetY=2,
        spaceBefore=1,
        spaceAfter=2,
    )
)

story.append(Paragraph("How it works (repo-evidenced architecture)", styles["Section"]))
arch_items = [
    "UI layer: <font name='Courier'>index.html</font> defines setup, dashboard, folder picker, scan controls, review table, and status log.",
    "Client app logic: <font name='Courier'>src/webapp.js</font> handles state, events, duplicate detection, review state, move, and undo.",
    "Config layer: <font name='Courier'>src/config.js</font> re-exports <font name='Courier'>src/config.example.js</font> containing OAuth clientId template.",
    "External services: Google Identity Services token client + Google Drive REST API (<font name='Courier'>/drive/v3/files</font> and upload endpoint).",
    "Data flow: OAuth token -> list folders/files -> compute exact/visual groups -> user selection -> move + CSV upload -> persist run history.",
    "Dedicated backend service/database: Not found in repo.",
]
story.append(
    ListFlowable(
        [ListItem(Paragraph(item, styles["BulletBody"])) for item in arch_items],
        bulletType="bullet",
        leftIndent=12,
        bulletFontSize=8,
        bulletOffsetY=2,
        spaceBefore=1,
        spaceAfter=2,
    )
)

story.append(Paragraph("How to run (minimal)", styles["Section"]))
run_items = [
    "Enable Google Drive API in Google Cloud Console.",
    "Create OAuth credentials for a Web application; add local origin (example: <font name='Courier'>http://localhost:8080</font>).",
    "Set clientId in <font name='Courier'>src/config.example.js</font> (used by <font name='Courier'>src/config.js</font>).",
    "From repo root run: <font name='Courier'>python3 -m http.server 8080</font>.",
    "Open <font name='Courier'>http://localhost:8080</font>, click Initialize Google Auth, then Sign In.",
]
story.append(
    ListFlowable(
        [ListItem(Paragraph(item, styles["BulletBody"])) for item in run_items],
        bulletType="1",
        leftIndent=14,
        bulletFontSize=8,
        bulletOffsetY=2,
        spaceBefore=1,
        spaceAfter=0,
    )
)

doc.build(story)
print(out_path)
