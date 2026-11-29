const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8124/index.html',{waitUntil:'networkidle'});
 await page.click('#startBtn'); await page.waitForTimeout(400);
 const info=await page.evaluate(()=>({online:window.game.state.online,big:window.game.state.tableBalls.some(b=>b.kind==='bigDragon'),table:window.game.state.tableBalls.length,players:window.game.state.players.length}));
 console.log(info,'errors',errors);
 await browser.close();
})();
