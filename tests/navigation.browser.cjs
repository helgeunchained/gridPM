// Run with Playwright available on NODE_PATH against the isolated /demo/spielen workspace.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function testNavigation(){
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext({viewport:{width:1150,height:480}});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(5000);
    const demo=(process.env.GRIDPM_ORIGIN||'http://127.0.0.1:3280')+'/demo/spielen';
    const click=selector=>page.locator(selector).first().click();
    const back=async selector=>{await page.goBack();await page.waitForSelector(selector);};
    await page.goto(demo+'?project=launch');
    await click('[data-view=Canvas]');
    await click('[data-action=zoom-in]');
    await page.locator('#canvas').hover();
    const zoomed=await page.locator('.canvas-grid').evaluate(el=>el.style.transform);
    await page.mouse.wheel(40,70);
    await page.waitForFunction(before=>document.querySelector('.canvas-grid').style.transform!==before,zoomed);
    const grid=page.locator('.canvas-grid');
    const transform=await grid.evaluate(el=>el.style.transform);
    await page.reload();
    assert.equal(await grid.evaluate(el=>el.style.transform),transform);
    await click('[data-view=Dashboard]');
    await click('[data-view=Liste]');
    const sort='[data-item-list-setting=sort]';
    await page.selectOption(sort,'title');
    const peer=page.locator('main a[data-action=entity-peer]').last();
    await peer.scrollIntoViewIfNeeded();
    const rect=await peer.boundingBox();
    await page.reload();
    await page.waitForSelector(sort);
    assert.equal(await page.inputValue(sort),'title');
    assert.deepEqual(await peer.boundingBox(),rect);
    await peer.click();
    await page.waitForSelector('#direct-form');
    await back(sort);
    assert.equal(await page.inputValue(sort),'title');
    assert.deepEqual(await peer.boundingBox(),rect);
    await click('main [data-action=item][data-id=mailing]');
    await click('dialog a[data-action=entity-peer]:visible');
    await page.waitForSelector('#direct-form');
    await page.reload();
    await page.waitForSelector('#direct-form');
    await back('#item-form');
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog[open]',{state:'hidden'});
    await back('.dashboard-project');
    await page.goForward();
    await page.waitForSelector(sort);
    await page.goForward();
    await page.waitForSelector('#item-form');

    // Changing direction after Back must drop the old forward branch.
    await back(sort);
    await click('[data-action=notifications]');
    await page.fill('.inbox-search input','a');
    await click('.inbox-subject [data-action=project]');
    await page.reload();
    await page.waitForSelector('.dashboard-project');
    await back('.inbox-page');
    assert.equal(await page.inputValue('.inbox-search input'),'a');
    await back(sort);
    assert.equal(await page.inputValue(sort),'title');
    await click('[data-item-list-summary=types]');
    const taskFilter='[data-item-list-multi=types][value=task]';
    await page.check(taskFilter);
    await click('[data-item-list-summary=types]');
    const results=page.locator('[data-item-list-results] [data-action=item]');
    const filtered=await results.allTextContents();
    assert(filtered.length>0);
    await page.reload();
    await page.waitForSelector(sort);
    assert(await page.isChecked(taskFilter));
    assert.deepEqual(await results.allTextContents(),filtered);

    const other=await page.context().newPage();
    await other.goto(demo+'?project=launch&item=mailing');
    await other.waitForSelector('#item-form',{timeout:5000});
    await other.close();
    assert(await page.isChecked(taskFilter));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
testNavigation().catch(error=>{console.error(error);process.exitCode=1;});
