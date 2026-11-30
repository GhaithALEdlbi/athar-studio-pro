import asyncio,json
from pathlib import Path
from playwright.async_api import async_playwright
root=Path('/mnt/data/athar-studio')
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
  ctx=await browser.new_context(accept_downloads=True)
  pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.set_content((root/'dist/athar-studio.html').read_text(encoding='utf-8'));await pg.wait_for_timeout(200)
  await pg.locator('[data-action="open-project"]').first.click()
  await pg.locator('[data-action="open-layout-picker"]').first.click()
  await pg.locator('[data-action="add-slide"][data-type="image"]').click()
  await pg.locator('#imageUpload').set_input_files(str(root/'tests/test-image.png'))
  await pg.wait_for_timeout(250)
  assert await pg.locator('#stageSlide img').count()==1
  html=await pg.evaluate('AtharStudio.exportHTML()')
  assert 'data:image/png;base64,' in html
  src=(await pg.evaluate('AtharStudio.getProject()'))
  await pg.locator('[data-action="dashboard"]').first.click()
  await pg.locator('[data-action="import"]').first.click()
  await pg.locator('#fileImport').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(src,ensure_ascii=False).encode('utf-8')})
  await pg.wait_for_timeout(250)
  projects=await pg.evaluate('AtharStudio.getProjects().length')
  print('projects after import',projects,'image embedded',True,'errors',errs)
  assert projects==2 and not errs
  await browser.close()
asyncio.run(main())
