"""Run after node build.mjs with CHROME pointing to Chromium."""
import datetime, os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
 p=b.new_page(viewport={'width':1400,'height':900})
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.clock.install(time=datetime.datetime(2026,12,5,9,59,43))
 p.clock.pause_at(datetime.datetime(2026,12,5,9,59,45))
 p.add_init_script("""window.tones=[];const start=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){tones.push(this.frequency.value);return start.apply(this,args)}""")
 p.goto(Path('TNet-Cube-Tasks.html').resolve().as_uri())
 assert p.locator('footer a').last.get_attribute('href')=='https://www.transformaiton.net/tools/tnet-cubetasks'
 p.locator('#plan').evaluate('e=>e.click()')
 assert p.locator('.block .sound').count()==4
 for i in range(10,0,-1):
  p.clock.run_for(5000 if i==10 else 1000)
  assert p.locator('#taskAlarm b').inner_text().startswith(str(i)+' ')
 p.clock.run_for(1000)
 assert p.locator('#taskAlarm').get_attribute('data-type')=='end'
 assert p.evaluate('tones')==[660]*10+[988,784,523,392]
 p.locator('.block:has-text("Team check-in") .sound').evaluate('e=>e.click()')
 assert p.locator('.block:has-text("Team check-in") .sound').get_attribute('aria-pressed')=='false'
 p.reload()
 p.locator('#plan').evaluate('e=>e.click()')
 assert p.locator('.block:has-text("Team check-in") .sound').get_attribute('aria-pressed')=='false'
 p.clock.fast_forward(1799000)
 p.clock.run_for(1000)
 assert p.evaluate('tones')==[523,784,1047],p.evaluate('tones')
 assert p.locator('#taskAlarm').get_attribute('data-type')=='start'
 assert not errors,errors
 print('Speaker persistence, countdown, end-only handoff, start melody and Help URL passed')
