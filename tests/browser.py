import tempfile, pathlib
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch()
 page=b.new_page()
 page.set_default_timeout(2500)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 url='http://localhost:8022/'
 for w in (320,390,820,1366):
  page.set_viewport_size({'width':w,'height':890})
  page.goto(url)
  page.wait_for_selector('#bars button')
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  page.screenshot(path=pathlib.Path(tempfile.gettempdir())/('site%d.png'%w))
  page.locator('#bars button').nth(3).click()
  page.locator('#net').click()
  assert '−₹22.6 L' in page.inner_text('#detail')
  page.locator('#detail a').click()
  page.wait_for_selector('#r9[open]')
  page.locator('#story summary').nth(4).click()
  assert 'Farah Khan' in page.inner_text('#story details[open]')
  print(w,'passed')
 for obj in [{},{'filings':[None]},dict(json.load(open('data/filings.json')),company='X'*4000)]:
  page.route('**/filings.json',lambda route:route.fulfill(json=obj))
  page.goto(url)
  page.wait_for_selector('h1' if 'company' in obj else 'text=Unable to display')
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  page.unroute('**/filings.json')
 assert not errors,errors
