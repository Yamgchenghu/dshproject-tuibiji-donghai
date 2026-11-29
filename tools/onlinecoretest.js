const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8124/index.html?online=4&autostart=1',{waitUntil:'networkidle'});
 await page.waitForTimeout(500);
 const info=await page.evaluate(()=>{
   const s=window.game.state;
   const count=(kind,owner)=>s.tableBalls.filter(b=>b.kind===kind&&b.owner===owner).length;
   return {online:s.online,players:s.players.map(p=>p.color),big:s.tableBalls.some(b=>b.kind==='bigDragon'),pearls:[0,1,2,3].map(o=>count('pearl',o)),dragons:[0,1,2,3].map(o=>count('dragon',o)),table:s.tableBalls.length};
 });
 await page.screenshot({path:'/root/workspace/donghai-longzhu/shots/online-core.png'});
 console.log(info);
 console.log('errors',errors);
 await browser.close();
})();
