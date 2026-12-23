// Run with Playwright available on NODE_PATH against /demo/spielen only.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function testDrafts(){
  const browser=await chromium.launch();
  try{
    const context=await browser.newContext();
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(4000);
    const demo=(process.env.GRIDPM_ORIGIN||'http://127.0.0.1:3280')+'/demo/spielen';
    const draft='Noch nicht gespeichert <Test> & „Entwurf“';
    async function check(selector){
      await page.fill(selector,draft);
      await page.reload();
      assert.equal(await page.inputValue(selector),draft);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('gridpm:reload-draft:v1')),null);
    }
    await page.goto(demo);
    await check('#bot-form textarea');
    await page.goto(demo+'?peer=jana');
    await check('#direct-form textarea');
    await page.goto(demo+'?project=launch&item=mailing');
    await page.fill('.item-title-input','Neuer Titel');
    await page.click("details:has(#checklist-items) > summary");
    await page.click('[data-action=check-add]');
    await page.locator('#checklist-items .checklist-title').last().fill('Prüfen');
    await check('#item-form [name=description]');
    assert.equal(await page.inputValue('.item-title-input'),'Neuer Titel');
    assert.equal(await page.locator('#checklist-items .checklist-title').last().inputValue(),'Prüfen');
    await page.reload();
    assert.equal(await page.inputValue('.item-title-input'),'Neuer Titel');
    page.once('dialog',d=>d.accept());
    await page.click('dialog [data-action=close]');
    await page.reload();
    await page.waitForSelector('.dashboard-project');
    assert.equal(await page.locator('dialog[open]').count(),0);
    await page.click('[data-action=panel][data-id=artifacts]');
    await page.click('[data-action=new-item]');
    await check('#new-item-form [name=title]');
    await page.goto(demo);
    await page.click('[data-action=page][data-id=projects]');
    await page.click('[data-action=new-project]');
    await page.selectOption('#new-project-form [name=method]','agile');
    await check('#new-project-form [name=title]');
    assert.equal(await page.inputValue('#new-project-form [name=method]'),'agile');
    await page.fill('#new-project-form [name=startsOn]','2027-01-01');
    await page.fill('#new-project-form [name=deadline]','2027-12-01');
    await page.click('#setup-next');
    await page.click('[data-action=setup-add-person][data-role=member]');
    await check('[name=setupPersonName]');
    assert.equal(await page.inputValue('#new-project-form [name=title]'),draft);
    await page.click("dialog [data-action=close]");
    await page.goto(demo);
    await page.click('[data-action=page][data-id=workflows]');
    await page.click('[data-action=workflow-new]');
    await page.click('[data-builder=add]');
    await page.click('[data-builder=add-type][data-type=task]');
    await check('[name=workflow-title]');
    assert.equal(await page.locator('[data-workflow-card]').count(),1);
    await page.goto(demo+'?project=launch');
    await page.click('[data-action=panel][data-id=chat]');
    await check('#chat-message');
    await page.fill('#chat-message','');
    await page.reload();
    assert.equal(await page.inputValue('#chat-message'),'');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
testDrafts().catch(error=>{console.error(error);process.exitCode=1;});
