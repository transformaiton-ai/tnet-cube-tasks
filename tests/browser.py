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
 assert loc('.cube').count()==6 and loc('.block').count()==4
 assert loc('footer a').last.get_attribute('href')=='https://www.transformaiton.net/tools'
 drag('.cube',500,100,True)
 assert loc('.cube').count()==6
 drag('.cube',500,100)
 assert loc('.cube').count()==5 and loc('.block').count()==5
 print('Drag and cancel passed')
 drag('.block.selected',-500,0)
 assert loc('.cube').count()==6
 click('[data-act=now]')
 p.wait_for_timeout(500)
 drag('.block .resize',0,30)
 assert loc('.block').first.get_attribute('data-start')=='540'
 assert loc('.block').nth(1).get_attribute('data-start')=='615'
 assert loc('.block').count()==5
 assert loc('.block').nth(3).get_attribute('data-start')=='675'
 print('Return, resize, protected split passed')
 click('.focus [data-act=more]');click('.focus [data-act=more]')
 assert loc('.block').nth(1).get_attribute('data-start')=='645'
 click('.focus [data-act=done]')
 assert loc('.block').first.get_attribute('data-start')=='581'
 print('Repeated extension and early completion passed')
 click('#undo');click('#tasks');click('[data-act=view]');assert loc('.list').count()>0
 click('#plan');click('#add');loc('[name=title]').fill('Publish demo');click('form .primary')
 assert loc('.cube').count()==7
 p.reload();p.wait_for_timeout(200)
 assert 'Publish demo' in loc('.library').inner_text()
 click('[data-act=clear]');assert loc('.cube').count()==1
 click('.cube [data-act=add]');assert loc('.block').count()==1
 click('[data-act=gap]');assert loc('.break').count()==1
 drag('.break .resize:not(.upper)',0,30);assert '30m' in loc('.break').inner_text()
 click('[data-act=remove]');click('.block');click('[data-act=tomorrow]');assert loc('.block').count()==0
 click('#tasks');assert 'Publish demo' in loc('.board').inner_text()
 assert not errors,errors
 print('Edit, persistence, board, break, tomorrow passed')
