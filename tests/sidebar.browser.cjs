const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch()
try{
  const p=await browser.newPage({viewport:{width:1366,height:870}})
  p.setDefaultTimeout(4400)
  let errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  const url=(process.env.GRIDPM_ORIGIN||'http://127.0.0.1:3280')+'/demo/spielen'
  const click=sel=>p.locator(sel).first().click({timeout:2700})
  const nav=id=>click('.sidebar [data-id="'+id+'"]')
  const check=async()=>{
   await p.waitForTimeout(100)
   const nested=await p.locator('button .entity-link, a .entity-link').count()
   assert.equal(nested,0)
   assert.deepEqual(errors,[])
  }
  await p.route('**/api/demo/action',async route=>{
   const res=await route.fetch()
   const obj=await res.json()
   if(obj.data){
   const m=obj.data.messages[0]
   for(let i=0;i<4;i++)obj.data.messages.push({...m,id:'side-'+i,authorId:'jana',body:'Neu '+i,createdAt:'2027-03-19T13:0'+i+':00Z'})
   }
   await route.fulfill({response:res,json:obj})
  })
  // Simulate an incoming private message without sending one to a real user.
  let dm=0
  await p.route('**/api/demo/direct',async route=>{
   const res=await route.fetch()
   const obj=await res.json()
   if(dm)obj.counts={jana:dm}
   await route.fulfill({response:res,json:obj})
  })
  await p.goto(url)
  await p.waitForSelector('#bot-form')
  for(const id of ['projects','organizations','resources','files','chat','overview','settings','projects','resources'])await nav(id)
  await click('[data-action=notifications]')
  await click('[data-action=account]')
  await nav('resources')
  await nav('projects')
  await nav('resources')
  await check()
  assert.equal(await p.locator('.sidebar .selected').evaluate(el=>getComputedStyle(el).fontWeight),'700')
  assert.equal(await p.locator('.sidebar .nav-link:not(.selected)').first().evaluate(el=>getComputedStyle(el).fontWeight),'400')
  assert.equal(await p.locator('.capacity summary').first().evaluate(el=>getComputedStyle(el,'::before').width),'12px')
  assert.equal(await p.locator('.recent-link').count(),8)
  await click('.recent-link')
  await p.waitForSelector('[data-action=new-project]')
  await p.reload()
  await p.waitForSelector('[data-action=new-project]')
  await nav('chat')
  await p.fill('#chat-message','Test')
  await p.click('#chat-form button.primary')
  await p.waitForSelector('.side-card:nth-child(3)')
  assert.equal(await p.locator('.side-card').count(),3)
  await click('.side-card-close')
  assert.equal(await p.locator('.side-card').count(),2)
  await click('.side-card-body')
  await p.waitForSelector('.message-highlight')
  await p.reload()
  await p.waitForSelector('.sidebar')
  assert.equal(await p.locator('.side-card').count(),0)
  await nav('chat')
  await p.waitForTimeout(1200)
  if(await p.locator(".project-rail.compact").count())await click("[data-action=sidebar]")
  dm=1
  await p.waitForSelector('.side-card')
  await click('.side-card-body')
  await p.waitForSelector('.chat-history[data-peer=jana]')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
})()
