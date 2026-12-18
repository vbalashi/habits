"""Optional regression check. Run with Playwright, Chromium and pypdf against a local demo server."""
import io
import sys
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(color_scheme="dark")
    page.goto(sys.argv[1], wait_until="networkidle")
    page.evaluate("""() => {
        if (!demo) throw Error('Use an empty demo database')
        family = [0,7,14,30,9].map((days,i)=>({
            ...active(), name:'Sheet'+i, days, start:'2026-12-29', art:20,
            shape:2, rows:Array.from({length:12},(_,j)=>'Row'+j)
        }))
        current=family[0].id
        render()
    }""")
    for count in (1, 5):
        for margin in (0, 8, 15):
            page.add_style_tag(content=f'@page {{size:A4 landscape;margin:{margin}mm}}')
            page.evaluate("n=>printPages(family.slice(0,n))", count)
            pdf = page.pdf(prefer_css_page_size=True, display_header_footer=True,
                           footer_template='<span style="font-size:10px">footer</span>')
            pages = PdfReader(io.BytesIO(pdf)).pages
            assert len(pages)==count, (margin, count, len(pages))
            for i, sheet in enumerate(pages):
                text = sheet.extract_text()
                assert f'Sheet{i}' in text and 'Row11' in text
                assert abs(float(sheet.mediabox.width)-842)<2
    browser.close()
