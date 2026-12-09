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
 click('#widthMode')
 assert loc('main').bounding_box()['width'] < 1400
 click('#widthMode')
 assert loc('main').bounding_box()['width']==1400
 click('[data-act=fontdown]')
 assert loc('.cube b').first.evaluate('e=>getComputedStyle(e).fontSize')=='14px'
 p.reload()
 assert loc('.cube b').first.evaluate('e=>getComputedStyle(e).fontSize')=='14px'
 click('[data-act=fontup]')
 click('#settings')
 assert loc('[name=cubeWidth]').count()==5
 loc('[name=cubeWidth]').nth(1).fill('166')
 click('form .primary')
 assert loc('.cube:has-text("Team check-in")').first.evaluate('e=>e.offsetWidth')==166
 click('.bigplus')
 assert loc('dialog').bounding_box()['width']>700
 title='Send the client a launch plan with timelines and budgets. '*6
 loc('[name=title]').fill(title)
 assert loc('[name=title]').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
 assert loc('[name=duration] option').all_text_contents()==['15 min','30 min','1 hr','2 hrs','4 hrs']
 loc('[name=duration]').select_option('60')
 click('#projects summary')
 assert not loc('[aria-label="Delete project Personal"]').count()
 loc('#newProject').fill('Studio')
 click('#createProject')
 loc('.step textarea').fill('Prepare draft\nReview it\nSend')
 assert loc('.step').count()==1
 for text in ['Proofread','Archive']:
  click('#addStep');loc('.step textarea').last.fill(text)
 assert loc('.step').count()==3
 click('.step input')
 click('form .primary')
 q='.bucket .cube:has-text("Send the client")'
 loc(q).dblclick()
 assert loc('.step input').first.is_checked()
 assert loc('.step textarea').first.input_value()=='Prepare draft\nReview it\nSend'
 click('#projects summary')
 click('[aria-label="Delete project Studio"]')
 click('#cancelProject')
 assert loc('#projects summary').inner_text()=='Studio'
 click('[aria-label="Delete project Studio"]')
 click('#keepTasks')
 assert loc('#projects summary').inner_text()=='Personal'
 assert next(t for t in state()['tasks'] if t['title'].startswith('Send the client'))['project']=='Personal'
 loc('.step input').nth(1).check()
 loc('.step input').nth(2).check()
 assert not loc('#modal').is_visible()
 assert loc('.completed .cube:has-text("Send the client")').count()==1
 p.wait_for_timeout(2400)
 click('.bigplus')
 click('#projects summary')
 click('[aria-label="Delete project Launch"]')
 click('#deleteTasks')
 assert len(state()['tasks'])==1
 click('[data-act=close]')
 click('#undo')
 assert len(state()['tasks'])==11
 p.reload()
 q='.bucket .cube:has-text("Record a demo")'
 x,y=pos(q);u,v=pos('.target')
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(u,v,steps=8)
 assert loc('.carried').is_visible() and 'Record a demo' in loc('.carried').inner_text()
 assert loc('.carried').evaluate('e=>getComputedStyle(e,"::after").backgroundColor')==loc(q).evaluate('e=>getComputedStyle(e,"::after").backgroundColor')
 p.mouse.up();p.wait_for_timeout(250)
 assert loc('.todayBox .cube:has-text("Record a demo")').count()==1
 assert not loc('.carried').count()
 click('#plan')
 click('#details [data-act=edit]')
 loc('.step textarea').fill('One\nTwo')
 click('#addStep');loc('.step textarea').last.fill('Last step')
 click('form .primary')
 click('#details [data-check]')
 assert loc('#details [data-check]').first.is_checked()
 loc('#details [data-check]').nth(1).click()
 assert not loc('.library .cube:has-text("Record a demo")').count()
 click('#tasks')
 assert loc('.completed .cube:has-text("Record a demo")').count()==1
 assert not errors,errors
 print('Editor, projects, drag preview, font, widths and automatic completion passed')
