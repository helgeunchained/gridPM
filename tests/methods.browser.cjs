const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch();
  try{
    const origin=process.env.GRIDPM_ORIGIN||'http://127.0.0.1:3280';
    for(const alias of ['portal-agile','portal-scrum']){
      const page=await browser.newPage();
      page.setDefaultTimeout(5000);
      await page.goto(origin+'/demo/spielen?project='+alias+'&view=Backlog');
      await page.waitForSelector('[data-view=Backlog][aria-pressed=true]');
      await page.click('.project-switcher summary');
      assert.deepEqual(await page.locator('.project-method-tag').allTextContents(),['Classic','Agile']);
      await page.click('.project-switcher summary');
      await page.click('[data-action=panel][data-id=settings]');
      assert.match(await page.innerText('body'),/Agile-Projekt/);
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
