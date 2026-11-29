const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const pages=[]; for(let i=0;i<4;i++) pages.push(await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2,isMobile:true,hasTouch:true}));
 const errors=[]; pages.forEach((p,i)=>p.on('pageerror',e=>errors.push(i+': '+e.message)));
 for(const p of pages) await p.goto('http://127.0.0.1:8790/',{waitUntil:'networkidle'});
 await pages[0].click('#createLan'); await pages[0].waitForTimeout(250);
 const code=(await pages[0].locator('#lanRoom').textContent()).replace(/[^\d]/g,'');
 for(let i=1;i<4;i++){ await pages[i].fill('#roomInput',code); await pages[i].click('#joinLan'); await pages[i].waitForTimeout(180); }
 await pages[0].waitForTimeout(200); await pages[0].click('#startLan'); await pages[0].waitForTimeout(1800);
 const states=[];
 for(let i=0;i<4;i++) states.push(await pages[i].evaluate(()=>({me:window.game.state.localPlayer,remote:window.game.state.remote,table:window.game.state.tableBalls.length,players:window.game.state.players.length,coins:window.game.state.players.map(p=>p.coinsLeft)})));
 // fire from players 1 and 3 (index 1 and 3)
 await pages[1].evaluate(()=>window.game.shoot());
 await pages[3].evaluate(()=>window.game.shoot());
 await pages[0].waitForTimeout(500);
 const h=await pages[0].evaluate(()=>({coins:window.game.state.players.map(p=>p.coinsLeft),pegs:window.game.state.pegBalls.map(b=>b.owner)}));
 const c=await pages[2].evaluate(()=>({coins:window.game.state.players.map(p=>p.coinsLeft),pegs:window.game.state.pegBalls.map(b=>b.owner)}));
 // force all coins used -> host refresh (60s round)
 await pages[0].evaluate(()=>{window.game.state.players.forEach(p=>p.coinsLeft=0);});
 await pages[0].waitForTimeout(400);
 const refreshH=await pages[0].evaluate(()=>({roundNo:window.game.state.roundNo,coins:window.game.state.players.map(p=>p.coinsLeft),table:window.game.state.tableBalls.length}));
 const refreshC=await pages[2].evaluate(()=>({roundNo:window.game.state.roundNo,coins:window.game.state.players.map(p=>p.coinsLeft),table:window.game.state.tableBalls.length}));
 await pages[0].screenshot({path:'/root/workspace/donghai-longzhu/shots/e2e-4p-host.png'});
 await pages[3].screenshot({path:'/root/workspace/donghai-longzhu/shots/e2e-4p-client.png'});
 console.log(JSON.stringify({states,h,c,refreshH,refreshC,errors},null,1));
 await browser.close();
})();
