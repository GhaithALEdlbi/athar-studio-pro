import asyncio
from pathlib import Path
from playwright.async_api import async_playwright
ROOT=Path('/mnt/data/athar-studio')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  ctx=await browser.new_context(viewport={'width':390,'height':844},accept_downloads=True)
  page=await ctx.new_page()
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  await page.set_content((ROOT/'dist/athar-studio.html').read_text(encoding='utf-8'))
  await page.wait_for_timeout(200)
  await page.screenshot(path=str(ROOT/'preview-mobile-dashboard.png'),full_page=True)
  await page.locator('[data-action="new-project"]').first.click()
  await page.locator('#newName').fill('درس من الجوال')
  await page.locator('[data-action="choose-new-theme"][data-theme-id="emerald"]').click()
  name=await page.locator('#newName').input_value()
  assert name=='درس من الجوال',name
  await page.locator('[data-action="create-project"]').click()
  assert 'درس من الجوال' in await page.locator('.brand').inner_text() or await page.evaluate('AtharStudio.getProject().title')=='درس من الجوال'
  await page.locator('[data-action="toggle-rail"]').click()
  assert await page.locator('.slide-rail.mobile-show').is_visible()
  await page.locator('[data-action="open-layout-picker"]').first.click()
  await page.locator('[data-action="add-slide"][data-type="image"]').click()
  await page.locator('[data-action="toggle-inspector"]').first.click()
  assert await page.locator('.inspector.mobile-show').is_visible()
  await page.screenshot(path=str(ROOT/'preview-mobile-editor.png'),full_page=True)
  print('mobile projects',len(await page.evaluate('AtharStudio.getProjects()')))
  print('current slide type',(await page.evaluate('AtharStudio.getProject()')).get('slides')[-1]['type'])
  assert not errors,errors
  await browser.close()
asyncio.run(main())
