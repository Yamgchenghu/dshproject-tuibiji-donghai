const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const h=await browser.newPage({viewport:{width:393,height:873}}), c=await browser.newPage({viewport:{width:393,height:873}});
 const errors=[]; h.on('pageerror',e=>errors.push('h '+e.message)); c.on('pageerror',e=>errors.push('c '+e.message));
 await h.goto('http://127.0.0.1:8790/',{waitUntil:'networkidle'}); await c.goto('http://127.0.0.1:8790/',{waitUntil:'networkidle'});
 await h.click('#createLan'); await h.waitForTimeout(200); const code=(await h.locator('#lanRoom').textContent()).replace(/[^\d]/g,'');
 await c.fill('#roomInput',code); await c.click('#joinLan'); await c.waitForTimeout(300); await h.click('#startLan'); await h.waitForTimeout(1200);
 console.log('client',await c.evaluate(()=>({started:window.game.state.started,remote:window.game.state.remote,self:window.game.state.localPlayer,ds:!!window.DSH_NET,coins:window.game.state.players.map(p=>p.coinsLeft)})));
 console.log('host',await h.evaluate(()=>({started:window.game.state.started,online:window.game.state.online,coins:window.game.state.players.map(p=>p.coinsLeft),ds:!!window.DSH_NET})));
 await c.evaluate(()=>{window.DSH_NET.fire();});
 await c.waitForTimeout(600);
 console.log('after client',await c.evaluate(()=>({coins:window.game.state.players.map(p=>p.coinsLeft)})));
 console.log('after host',await h.evaluate(()=>({coins:window.game.state.players.map(p=>p.coinsLeft),pegs:window.game.state.pegBalls.map(b=>b.owner)})));
 console.log('errors',errors);
 await browser.close();
})();
