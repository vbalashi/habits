"""Optional regression check. Run with Playwright, Chromium and pypdf against a local demo server."""
import io
import sys
from playwright.sync_api import sync_playwright
from pypdf import PdfReader

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(color_scheme="dark")
    page.goto(sys.argv[1], wait_until="networkidle")
    # Preferences are local and must not modify the family's shared record.
    writes=[]
    page.on('request',lambda r: writes.append(r.url) if r.method=='PUT' else None)
    toggle=page.locator('[data-action=theme]')
    language=page.locator('.language select')
    for mode,symbol,appearance in [('light','sun','light'),('dark','moon','dark'),('system','monitor','dark')]:
        toggle.click()
        assert page.evaluate("localStorage.theme")==mode
        assert toggle.locator('use').get_attribute('href').endswith('#'+symbol)
        assert page.locator('html').get_attribute('data-theme')==appearance
    page.emulate_media(color_scheme='light')
    page.wait_for_selector('html[data-theme=light]')
    page.emulate_media(color_scheme='dark')
    for lang in ['nl','en','ru']:
        language.select_option(lang)
        assert page.locator('html').get_attribute('lang')==lang
        for width in [320,360,390,481,680,768,901,1024]:
            page.set_viewport_size({'width':width,'height':768})
            assert page.evaluate("""() => [...document.querySelectorAll('header button,header select')].every(e=>{
                const r=e.getBoundingClientRect()
                return r.left>=0 && r.right<=innerWidth && r.width>=32
            })"""), (lang,width)
        page.reload(wait_until='networkidle')
        assert language.input_value()==lang
        assert toggle.locator('use').get_attribute('href').endswith('#monitor')
    assert not writes
    page.evaluate("""() => {
        if (!demo) throw Error('Use an empty demo database')
        family = [0,7,14,30,9].map((days,i)=>({
            ...active(), id:String(i), name:'Sheet'+i, days, start:'2026-12-29', art:20,
            shape:2, rows:Array.from({length:12},(_,j)=>'Row'+j)
        }))
        current=family[0].id
        render()
    }""")
    # Both parts of a week badge follow the profile, including in dark mode.
    for mode in ('light','dark'):
        page.emulate_media(color_scheme=mode)
        page.wait_for_selector('html[data-theme='+mode+']')
        badges=[]
        for color in range(6):
            page.click(f'[data-action="color:{color}"]')
            badges.append(page.locator('.paper .week').first.evaluate(
                'e=>[getComputedStyle(e).backgroundColor,getComputedStyle(e).color]'))
        assert all(len(set(channel))==6 for channel in zip(*badges)), badges
    page.click('[data-action="color:0"]')
    # Five profiles must stay on the same row even as a switch expands.
    page.evaluate("()=>{active().days=14;active().shape=0;document.querySelector('aside').scrollTop=0;render()}")
    for width in [320,768,1024]:
        page.set_viewport_size({'width':width,'height':768})
        assert page.evaluate("new Set([...document.querySelectorAll('.people button')].map(b=>b.offsetTop)).size===1")
    page.wait_for_selector('.sidebar.below')
    assert not page.locator('.sidebar').evaluate("e=>e.classList.contains('above')")
    assert page.locator('.previewFrame .edge:visible').count()==0
    page.click('.sidebar .down button')
    page.wait_for_selector('.sidebar.above:not(.below)')
    page.click('.sidebar .up button')
    page.wait_for_selector('.sidebar.below:not(.above)')
    page.evaluate("window.originalSidebar=document.querySelector('aside')")
    page.click('[data-action="shape:1"]')
    page.wait_for_selector('.noteReveal:not([inert])')
    page.evaluate("()=>Promise.all(document.querySelector('.noteReveal').getAnimations().map(a=>a.finished))")
    assert page.locator('.noteReveal').bounding_box()['height']>=44
    assert page.evaluate("window.originalSidebar===document.querySelector('aside')")
    for mode in ['dark','light']:
        page.emulate_media(color_scheme=mode)
        page.wait_for_selector('html[data-theme='+mode+']')
        white='rgb(255, 255, 255)'
        assert (page.locator('.paper article').evaluate('e=>getComputedStyle(e).backgroundColor')==white)==(mode=='light')
        appearance="""e=>[e,e.querySelector('span'),e.querySelector('em')].map(node=>{
            const style=getComputedStyle(node)
            return [style.backgroundColor,style.borderColor,style.color]
        })"""
        page.mouse.move(0,0)
        for profile in page.locator('.people button').all():
            before=profile.evaluate(appearance)
            profile.locator('span').hover()
            assert profile.evaluate(appearance)==before
            profile.locator('em').hover()
            assert profile.evaluate(appearance)==before
        assert page.locator('.people .selected').count()==1
        for action in ['showWeeks','notes','range','fromNow']:
            control=page.locator('[data-action='+action+']')
            control.hover()
            assert control.evaluate('e=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
    page.emulate_media(color_scheme='dark')
    page.click('[data-action="shape:0"]')
    page.evaluate("()=>Promise.all(document.querySelector('.noteReveal').getAnimations().map(a=>a.finished))")
    assert page.locator('.noteReveal').bounding_box()['height']==0
    page.emulate_media(media='print')
    page.evaluate("window.dispatchEvent(new Event('beforeprint'))")
    assert page.locator('#print article').evaluate('e=>getComputedStyle(e).backgroundColor')==white
    page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    page.emulate_media(media='null')
    page.evaluate("()=>{active().days=0;active().shape=2;render()}")
    # Printing a profile must never include the other four people.
    page.evaluate("()=>{window.printCalls=0;window.print=()=>{window.printCalls++;document.body.dataset.printed='yes'}}")
    page.click('[data-action="person:3"]')
    page.click('[data-action=one]')
    page.wait_for_selector('body[data-printed=yes]')
    assert page.locator('#print h1').all_text_contents()==['Sheet3']
    page.evaluate("window.dispatchEvent(new Event('afterprint'))")
    page.click('[data-action="person:0"]')
    if browser.browser_type.name=='chromium':
        for margin in (0, 8, 15):
            page.add_style_tag(content=f'@page {{size:A4 landscape;margin:{margin}mm}}')
            pdf = page.pdf(prefer_css_page_size=True, display_header_footer=True,
                           footer_template='<span style="font-size:10px">footer</span>')
            pages = PdfReader(io.BytesIO(pdf)).pages
            assert len(pages)==1, (margin, len(pages))
            text = pages[0].extract_text()
            assert 'Sheet0' in text and 'Row11' in text
            assert abs(float(pages[0].mediabox.width)-842)<2
    # The download must bypass the print dialog and honor the batch selection.
    page.evaluate("()=>{family[0].shape=1;family[0].notes=false;render()}")
    mark = page.locator('.paper td svg').first
    centered = mark.bounding_box()['y']
    notes=page.locator('[role=switch][data-action=notes]')
    weeks_toggle=page.locator('[role=switch][data-action=showWeeks]')
    assert notes.get_attribute('aria-checked')=='false'
    notes.click()
    assert notes.get_attribute('aria-checked')=='true'
    assert mark.bounding_box()['y'] < centered
    assert weeks_toggle.get_attribute('aria-checked')=='true'
    def header_geometry():
        return page.evaluate("""()=>[...document.querySelectorAll('.paper thead tr,.paper thead small')].map(e=>{
            const r=e.getBoundingClientRect()
            return [r.y,r.height]
        })""")
    before=header_geometry()
    assert page.evaluate("""()=>[...document.querySelectorAll('.paper .week')].every(e=>
        e.nextElementSibling.textContent==='пн' &&
        e.getBoundingClientRect().bottom<=e.nextElementSibling.getBoundingClientRect().top+1)""")
    weeks_toggle.click()
    assert before==header_geometry()
    assert weeks_toggle.get_attribute('aria-checked')=='false'
    assert page.locator('.paper .week').count()==0
    assert page.locator('.paper .months span').count()==1
    assert page.evaluate('()=>layout(paginate(family[1])[0]).weeks.length>0')
    for action, expected in [('pdf',1),('all',5),('subset',4)]:
        if action!='pdf':
            page.click('[data-action=all]')
            assert page.locator('dialog footer button').all_text_contents()==['Отмена','Скачать PDF']
            if action=='subset':
                page.uncheck('[name=person][value="0"]')
                page.check('[name=sync]')
        with page.expect_download(timeout=30000) as event:
            page.click('[data-action=pdf]' if action=='pdf' else 'dialog footer .primary')
        download = event.value
        assert download.suggested_filename.endswith('.pdf')
        pages = PdfReader(download.path(), strict=True).pages
        assert len(pages)==expected
        for sheet in pages:
            assert abs(float(sheet.mediabox.width)-841.89)<.01
            assert abs(float(sheet.mediabox.height)-595.276)<.01
            image=sheet['/Resources']['/XObject']['/Sheet']
            assert (image['/Width'],image['/Height'])==(3508,2480)
    assert page.evaluate('window.printCalls')==1
    weeks_toggle.press('Space')
    assert page.locator('.paper .week').count()>0
    assert notes.get_attribute('aria-checked')=='true'
    # Long rows and mixed fonts must use the same page breaks in every output.
    page.evaluate("""() => {
        Object.assign(active(), {rows:Array.from({length:13},(_,i)=>'Habit '+i)})
        render()
    }""")
    assert page.locator('.paper article').count()==2
    page.click('[data-action=rows]')
    assert page.locator('#rows [data-break]').count()==1
    page.locator('#rows textarea').first.fill('Read\nfor 20 minutes')
    assert page.evaluate("()=>wrapLabel('Read\\nfor 20 minutes','Lora',12,230).length")==2
    page.click('dialog footer [data-action=close]')
    page.evaluate("""() => {
        active().rows=Array.from({length:13},(_,i)=>i+' '+('Прочитать вместе главу из книги и обсудить её за завтраком с семьёй перед школой'))
        render()
    }""")
    page.set_viewport_size({'width':1024,'height':768})
    page.evaluate("document.querySelector('aside').scrollTop=9999")
    assert page.locator('h2 [data-action=new]').count()==1
    page.evaluate("document.querySelector('.previewScroll').scrollTop=260")
    for font in page.evaluate('fonts'):
        page.click('[data-action=fonts]')
        page.click(f'[data-action="font:{font}"]')
        assert page.evaluate('''() => window.scrollY===0 &&
            document.querySelector('aside').scrollTop>0 &&
            document.querySelector('.previewScroll').scrollTop>0''')
        expected=page.locator('.paper article').count()
        assert expected>=2
        assert page.evaluate("""()=>paginate(active()).every(p=>
            p.printedRows.every(r=>r.size>=12&&r.lines.length*r.size*1.2<r.height))""")
        assert page.evaluate("""()=>[...document.querySelectorAll('.paper tbody th')].every(e=>
            e.scrollWidth<=e.clientWidth+1)""")
    # A manual body face survives name changes until Auto is explicitly chosen.
    page.click('[data-action=habitFonts]')
    page.click('[data-action="habitFont:Neucha"]')
    page.click('[data-action=fonts]')
    page.click('[data-action="font:Great Vibes"]')
    assert page.evaluate("()=>habitFont(active())==='Neucha' && fontOf(active())==='Lora'")
    assert 'Neucha' in page.locator('.paper tbody').first.evaluate('e=>getComputedStyle(e).fontFamily')
    assert 'Great Vibes' in page.locator('.paper h1').first.evaluate('e=>getComputedStyle(e).fontFamily')
    page.click('[data-action=habitFonts]')
    page.click('[data-action="habitFont:auto"]')
    assert page.evaluate("()=>!('habitFont' in active()) && habitFont(active())==='Lora'")
    page.evaluate("()=>{active().days=30;active().start='2026-12-29';render()}")
    assert page.locator('.paper .months').first.locator('span').count()==2
    weeks=page.locator('.paper thead').first.locator('th:not(:first-child) .week').all_text_contents()
    assert weeks==['1','2','3','4']
    assert page.evaluate("weekNumber(new Date(2026,11,28))")==53
    page.click('[data-action=habitFonts]')
    page.click('[data-action="habitFont:Unbounded"]')
    expected=page.locator('.paper article').count()
    with page.expect_download() as event:
        page.click('[data-action=pdf]')
    assert len(PdfReader(event.value.path(),strict=True).pages)==expected
    if browser.browser_type.name=='chromium':
        printed=PdfReader(io.BytesIO(page.pdf(prefer_css_page_size=True))).pages
        assert len(printed)==expected
    browser.close()
