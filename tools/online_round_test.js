const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8124/index.html?online=4&autostart=1',{waitUntil:'networkidle'});
 await page.waitForTimeout(300);
 const a=await page.evaluate(()=>{window.game.shoot();window.game.shoot();return {players:window.game.state.players.map(p=>({c:p.color,left:p.coinsLeft})),pegs:window.game.state.pegBalls.map(b=>({owner:b.owner,color:window.game.state.players[b.owner].color})),round:window.game.state.roundEnd>0,table:window.game.state.tableBalls.length};});
 await page.evaluate(()=>window.game.debug.hitColumn(2,1));
 await page.waitForTimeout(100);
 const b=await page.evaluate(()=>({tickets:window.game.state.players.map(p=>p.tickets),pearlsByOwner:[0,1,2,3].map(o=>window.game.state.tableBalls.filter(x=>x.kind==='pearl'&&x.owner===o).length)}));
 await page.evaluate(()=>{window.game.state.players.forEach(p=>p.coinsLeft=0);window.game.debug.refreshRound();});
 await page.waitForTimeout(150);
 const c=await page.evaluate(()=>({left:window.game.state.players.map(p=>p.coinsLeft),tickets:window.game.state.players.map(p=>p.tickets),table:window.game.state.tableBalls.length,big:window.game.state.tableBalls.some(x=>x.kind==='bigDragon'),roundNo:window.game.state.roundNo,roundEnd:window.game.state.roundEnd-performance.now()}));
 await page.screenshot({path:'/root/workspace/donghai-longzhu/shots/online-round.png'});
 console.log({a,b,c,errors});
 await browser.close();
})();
