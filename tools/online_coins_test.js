const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8124/index.html?online=4&autostart=1',{waitUntil:'networkidle'});
 await page.waitForTimeout(250);
 const before=await page.evaluate(()=>({left:window.game.state.players.map(p=>p.coinsLeft),tickets:window.game.state.players.map(p=>p.tickets),roundLeft:Math.round((window.game.state.roundEnd-performance.now())/1000)}));
 await page.evaluate(()=>{window.game.shoot();window.game.shoot();});
 await page.waitForTimeout(60);
 const after=await page.evaluate(()=>({left:window.game.state.players.map(p=>p.coinsLeft),pegs:window.game.state.pegBalls.map(b=>b.owner),roundLeft:Math.round((window.game.state.roundEnd-performance.now())/1000)}));
 await page.waitForTimeout(160);
 const third=await page.evaluate(()=>{window.game.shoot();return {left:window.game.state.players.map(p=>p.coinsLeft)};});
 console.log({before,after,third,errors});
 await browser.close();
})();
