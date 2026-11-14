import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin=process.env.DEMO_URL||'http://127.0.0.1:5174';
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin);await page.getByRole('heading',{name:'A love story, set in light.'}).waitFor();
 assert.equal(await page.locator('.category-card').count(),7);assert.ok(await page.locator('.product-card').count()>12);
 await page.getByRole('button',{name:'Show banner 2'}).click();assert.ok(await page.getByRole('heading',{name:'Made for now. Kept for always.'}).isVisible());
 await page.goto(origin+'/shop/');assert.equal(await page.locator('.product-card').count(),12);
 await page.getByLabel('Search',{exact:true}).fill('Celeste');await page.getByRole('button',{name:'Apply',exact:true}).click();assert.equal(await page.locator('.product-card').count(),1);assert.ok(page.url().includes('q=Celeste'));
 await page.locator('.product-info h3 a').click();await page.getByRole('button',{name:'Add to enquiry',exact:true}).click();await page.getByText(/Choose a variant first/).waitFor();await page.getByLabel('Choose a variant').selectOption('medium');await page.getByRole('button',{name:'View image 2',exact:true}).click();assert.equal(await page.getByRole('button',{name:'View image 2',exact:true}).getAttribute('aria-pressed'),'true');await page.getByRole('button',{name:'Add to enquiry',exact:true}).click();await page.getByRole('button',{name:'♡ Save piece',exact:true}).click();
 await page.goto(origin+'/enquiry/');await page.getByRole('link',{name:'Celeste Halo Diamond Ring',exact:true}).first().waitFor();await page.getByLabel('Variant for Celeste Halo Diamond Ring').selectOption('large');await page.reload();assert.equal(await page.getByLabel('Variant for Celeste Halo Diamond Ring').inputValue(),'large');await page.getByRole('button',{name:'Send combined WhatsApp enquiry'}).click();await page.getByText(/DEMO ENQUIRY PREVIEW/).waitFor();
 await page.goto(origin+'/wishlist/');assert.equal(await page.locator('.product-card').count(),1);
 await page.goto(origin+'/contact/');await page.getByLabel('How can we help?').fill('Looking for a gift');await page.getByRole('button',{name:'Continue on WhatsApp'}).click();await page.getByText(/DEMO MESSAGE PREVIEW/).waitFor();
 await fs.mkdir('docs/screenshots',{recursive:true});for(const width of [390,768,1440]){await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(origin);await page.locator('.hero h1').waitFor();await page.screenshot({path:`docs/screenshots/demo-home-${width}.png`,fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`horizontal overflow ${width}`);}
 await page.setViewportSize({width:390,height:900});await page.getByRole('button',{name:'Menu',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Menu',exact:true}).getAttribute('aria-expanded'),'true');await page.keyboard.press('Escape');assert.equal(await page.getByRole('button',{name:'Menu',exact:true}).getAttribute('aria-expanded'),'false');assert.deepEqual(errors,[]);console.log('DEMO browser checks passed: home/banner/categories, 12 products, search URL, gallery, required variants, wishlist, basket edit/reload, enquiry/contact previews, mobile Escape, no overflow at 390/768/1440, no page errors.');
}finally{await browser.close();}
