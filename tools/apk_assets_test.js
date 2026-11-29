const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/root/.cache/ms-playwright/chromium-1254/chrome-linux-arm64/chrome'});
 const page=await browser.newPage({viewport:{width:393,height:873},deviceScaleFactor:2});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file:///root/workspace/donghai-longzhu/online/index.html',{waitUntil:'load'});
 await page.waitForTimeout(500);
 console.log({title:await page.title(),lan:await page.locator('#createLan').isDisabled(),peer:await page.locator('#createPeer').isVisible(),errors});
 await page.screenshot({path:'/root/workspace/donghai-longzhu/shots/online-apk-lobby.png'});
 await browser.close();
})();
