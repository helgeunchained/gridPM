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
  await click('[data-action=panel][data-id=finances]');
  await tab('rates');
  await page.fill('input[form=rate-lea][name=internal]','40');
  await page.fill('input[form=rate-lea][name=external]','110');
  await submit('#rate-lea button');
  await tab('types');
  await page.fill('#cost-type input','Beratung');
  await submit('#cost-type button');
  await tab('bookings');
  await page.selectOption('#booking-time [name=costTypeId]',{label:'Beratung'});
  await page.selectOption('#booking-time [name=itemId]','copy');
  await page.fill('#booking-time [name=hours]','1');
  await page.fill('#booking-time [name=part]','30');
  await page.check('#booking-time [name=billable]');
  const data=await submit('#booking-time button');
  assert.equal(data.bookings[0].cost,6000);
  assert.equal(data.bookings[0].revenue,16500);
  await page.fill('#booking-expense [name=amount]','123.45');
  await page.fill('#booking-expense [name=note]','Bahnfahrt');
  const updated=await submit('#booking-expense button');
  assert.equal(updated.projects[0].bookedCents,18345);
  await tab('actual');
  assert.match(await page.innerText('.ledger'),/165,00/);
  await tab('bookings');
  await click('.ledger [data-action=project-item]');
  await click('dialog details:has(#booking-item) > summary');
  assert.equal(await page.inputValue('dialog #booking-item [name=itemId]'),'copy');
  await page.fill('dialog #booking-item [name=part]','15');
  const more=await submit('dialog #booking-item button');
  assert.equal(more.projects[0].bookedCents,19345);
  assert.equal(more.bookings.at(-1).itemId,'copy');
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
