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
 def fill(q):
  return loc(q).first.evaluate("e=>getComputedStyle(e,e.matches('.cube')?'::after':null).backgroundColor")
 def size(q):
  return loc(q).first.evaluate('e=>[e.offsetWidth,e.offsetHeight]')
 assert loc('.todayBox .repeatMark').count()==2
 assert fill('.cube.p0')=='rgb(255, 241, 210)'
 assert fill('.cube.p1.repeat')==fill('.cube.p1:not(.repeat)')=='rgb(37, 99, 201)'
 assert fill('.cube.p2.selected')==fill('.cube.p2.repeat')=='rgb(48, 51, 60)'
 small=size('.cube:has-text("Call Alex")')
 medium=size('.cube:has-text("Design homepage")')
 assert all(a<b for a,b in zip(small,medium))
 click('.cube.p1.repeat')
 assert fill('.cube.selected')=='rgb(37, 99, 201)'
 click('#settings')
 assert loc('.palette input').count()==3
 loc('.palette input').nth(1).fill('#225599')
 click('form .primary')
 # Simulate legacy per-task overrides in an existing installation.
 p.evaluate("""()=>{let k='tnet-cube-tasks.1',s=JSON.parse(localStorage[k])
 for(const t of s.tasks){t.color='#ff0000';t.size=1.2}
 localStorage[k]=JSON.stringify(s)}""")
 p.reload()
 assert fill('.cube.p1.repeat')==fill('.cube.p1:not(.repeat)')=='rgb(34, 85, 153)'
 assert size('.cube:has-text("Design homepage")')==medium
 click('#plan')
 assert loc('.library .cube').count()==0
 assert loc('.block.repeat .repeatMark').count()==2
 assert fill('.block.p1.repeat')=='rgb(34, 85, 153)'
 # Move a flexible repeat, preserving tomorrow's rule and the locked appointment.
 drag('.block.repeat:not(.locked)',0,60)
 assert loc('.block.repeat:not(.locked)').get_attribute('data-start')=='630'
 assert next(t for t in state()['tasks'] if t['title']=='Team check-in')['at']==600
 assert loc('.locked').get_attribute('data-start')=='675'
 click('#undo')
 # Grab the visible tail of a block that started 41 minutes ago.
 r=loc('.block').first.bounding_box()
 x,y=r['x']+90,r['y']+r['height']-16
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y+60,steps=8);p.mouse.up();p.wait_for_timeout(250)
 assert loc('.block').first.get_attribute('data-start')=='615'
 click('#undo')
 click('#tasks')
 def drop(cancel=False):
  x,y=pos('.bucket .cube:has-text("Record a demo")');u,v=pos('.target');drag('.bucket .cube:has-text("Record a demo")',u-x,v-y,cancel)
 drop(True);assert loc('.todayBox .cube').count()==4
 drop();assert loc('.todayBox .cube').count()==5
 click('#plan');assert loc('.library .cube').count()==1
 assert not loc('.block:has-text("Record a demo")').count()
 loc('#lane').evaluate('e=>e.scrollTop=0')
 q='.library .cube:has-text("Record a demo")'
 x,y=pos(q);g=loc('#track').bounding_box()
 drag(q,g['x']+130-x,g['y']+60-y)
 assert loc('.block:has-text("Record a demo")').get_attribute('data-start')=='510'
 assert not loc('.library .cube').count()
 x,y=pos('.block:has-text("Record a demo")');u,v=pos('.library')
 drag('.block:has-text("Record a demo")',u-x,v-y)
 assert loc(q).count()==1 and not loc('.block:has-text("Record a demo")').count()
 loc('#lane').evaluate('e=>e.scrollTop=202')
 assert loc('#lane').evaluate('e=>e.scrollTop')>170
 drag('.locked',0,30);assert loc('.locked').get_attribute('data-start')=='675'
 assert 'Locked' in loc('#toast').inner_text()
 assert loc('.block').first.locator('[data-act=done]').count()==1
 drag('.block .resize',0,30)
 assert loc('.block').nth(1).get_attribute('data-start')=='615'
 assert loc('.locked').get_attribute('data-start')=='675'
 assert loc('.block').first.locator('[data-act=done]').count()==1
 click('.focus [data-act=more]');click('.focus [data-act=done]')
 assert loc('.party').count()==1
 assert loc('.block').first.get_attribute('data-start')=='581'
 click('#tasks');click('[data-act=empty]');assert loc('.todayBox .cube').count()==0
 drop();click('#plan');assert loc('.block').count()==0
 click('[data-act=auto]');assert loc('.block').first.get_attribute('data-start')=='581'
 assert not loc('.library .cube').count()
 click('#tasks');click('.bigplus');loc('[name=title]').fill('Review brand')
 loc('#file').set_input_files('app/brand.png');loc('#preview').wait_for(state='visible')
 assert not loc('form input[type=color],form [name^=size]').count()
 click('form .primary')
 click('[data-act=zoomin]');assert '110%' in loc('.zoom').inner_text()
 loc('.bucket .cube').first.dblclick();assert loc('dialog').is_visible()
 click('[data-act=close]');p.reload();assert 'Review brand' in loc('.bucket').first.inner_text()
 assert not errors,errors
 print('Browser checks passed')
