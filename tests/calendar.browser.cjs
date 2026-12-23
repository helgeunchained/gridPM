const assert=require('node:assert/strict');
const {chromium}=require('playwright');
async function run(){
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1380,height:910}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>console.error(err.message));
  await page.goto((process.env.GRIDPM_ORIGIN||'http://127.0.0.1:3280')+'/demo/spielen?project=launch');
  const click=sel=>page.locator(sel).first().click();
  const tab=id=>click('[data-view="'+id+'"]');
  const submit=async sel=>{
    const response=page.waitForResponse(r=>r.url().endsWith('/api/demo/action'));
    await click(sel);
    const res=await response;
    const data=await res.json();
    assert.equal(res.status(),200,data.error);
    return data.data;
  };
  await page.waitForSelector('.bell-button .bootstrap-icon');
  assert.match(await page.innerText('.dashboard-project'),/GP-1001/);
  await click('[data-action=panel][data-id=calendar]');
  await click('[data-action=calendar-new]');
  const field=name=>page.locator('#calendar-form [name='+name+']');
  await field('title').fill('Review');
  await field('start').fill('2025-02-04T10:00');
  await field('end').fill('2025-02-04T11:00');
  const saved=await submit('#calendar-form button.primary');
  assert.equal(saved.calendar.at(-1).title,'[GP-1001] Review');
  const booked=await submit('[data-action=book-calendar]');
  assert.equal(booked.bookings.at(-1).minutes,60);
  await page.waitForSelector('[data-action=book-calendar]',{state:'detached'});
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
