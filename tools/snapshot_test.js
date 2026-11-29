const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const host=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2});
 const client=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2});
 const errors=[]; host.on('pageerror',e=>errors.push('host '+e.message)); client.on('pageerror',e=>errors.push('client '+e.message));
 await host.goto('http://127.0.0.1:8124/index.html?online=4&autostart=1',{waitUntil:'networkidle'});
 await client.goto('http://127.0.0.1:8124/index.html?online=4&autostart=1&net=client',{waitUntil:'networkidle'});
 await host.waitForTimeout(300); await client.waitForTimeout(300);
 const snap=await host.evaluate(()=>window.game.snapshotState());
 await client.evaluate(s=>window.game.applySnapshot(s),snap);
 await client.waitForTimeout(200);
 const info=await client.evaluate(()=>({remote:window.game.state.remote,table:window.game.state.tableBalls.length,owners:[0,1,2,3].map(o=>window.game.state.tableBalls.filter(b=>b.owner===o&&b.kind==='pearl').length),dragons:window.game.state.tableBalls.filter(b=>b.kind==='dragon').length,big:window.game.state.tableBalls.some(b=>b.kind==='bigDragon')}));
 await client.screenshot({path:'/root/workspace/donghai-longzhu/shots/snapshot-client.png'});
 console.log({hostTable:snap.tableBalls.length,info,errors});
 await browser.close();
})();
