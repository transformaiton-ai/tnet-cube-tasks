"""Run after node build.mjs. Set CHROME to a Chromium executable."""
import os, datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1400,'height':900})
 p.set_default_timeout(2200)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.clock.install(time=datetime.datetime(2026,12,5,9,41,22))
 p.goto(Path('TNet-Cube-Tasks.html').resolve().as_uri())
 p.wait_for_timeout(300)
 loc=p.locator
 def click(q):
  p.wait_for_timeout(200);loc(q).first.click()
 def pos(q):
  r=loc(q).first.bounding_box(); return r['x']+r['width']/2,r['y']+r['height']/2
 def drag(q,dx,dy,cancel=False):
  x,y=pos(q);p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+dx,y+dy,steps=8)
  assert loc('#ghost').is_visible()
  if cancel:p.keyboard.press('Escape')
  p.mouse.up();p.wait_for_timeout(320)
 def state():return p.evaluate("JSON.parse(localStorage.getItem('tnet-cube-tasks.1'))")
 assert loc('.todayBox .cube').count()==4
 def drop(cancel=False):
  x,y=pos('.bucket .cube:has-text("Record a demo")');u,v=pos('.target');drag('.bucket .cube:has-text("Record a demo")',u-x,v-y,cancel)
 drop(True);assert loc('.todayBox .cube').count()==4
 drop();assert loc('.todayBox .cube').count()==5
 click('#plan');assert loc('.library .cube').count()==5
 assert loc('#lane').evaluate('e=>e.scrollTop')>170
 drag('.locked',0,30);assert loc('.locked').get_attribute('data-start')=='675'
 assert loc('.block').first.locator('[data-act=done]').count()==1
 drag('.block .resize',0,30)
 assert loc('.block').nth(1).get_attribute('data-start')=='615'
 assert loc('.locked').get_attribute('data-start')=='675'
 assert loc('.block').first.locator('[data-act=done]').count()==1
 click('.focus [data-act=more]');click('.focus [data-act=done]')
 assert loc('.party').count()==1
 assert loc('.block').first.get_attribute('data-start')=='581'
 click('#tasks');click('[data-act=empty]');assert loc('.todayBox .cube').count()==0
 drop();click('#plan');assert loc('.block').first.get_attribute('data-start')=='581'
 click('[data-act=auto]');assert loc('.block').count()==1
 click('#tasks');click('.bigplus');loc('[name=title]').fill('Review brand')
 loc('#file').set_input_files('app/brand.png');loc('#preview').wait_for(state='visible')
 loc('[name^=size]').select_option('1.2');click('form .primary')
 click('[data-act=zoomin]');assert '110%' in loc('.zoom').inner_text()
 loc('.bucket .cube').first.dblclick();assert loc('dialog').is_visible()
 click('[data-act=close]');p.reload();assert 'Review brand' in loc('.bucket').first.inner_text()
 assert not errors,errors
 print('Browser checks passed')
