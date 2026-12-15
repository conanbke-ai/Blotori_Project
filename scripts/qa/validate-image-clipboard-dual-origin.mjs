import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origins = [['localhost', process.env.BLOTORI_LOCAL_URL], ['network', process.env.BLOTORI_NETWORK_URL]];
if (origins.some(([, url]) => !url)) throw new Error('Both QA origins are required');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/2ZkAAAAASUVORK5CYII=', 'base64');
const freshIntro = '최신 원고의 합성 본문';
const draft = {
  title: '이미지 포함 복사 검증', titleCandidates: ['이미지 포함 복사 검증'],
  summary: 'QA', intro: ['도입부 문장'], sections: [
    { id: 'sec-1', heading: '본문 제목', paragraphs: ['본문 첫 번째 문장'], presentation: { visualStyle: 'callout' } },
  ], closing: ['끝맺음 문장'], tags: ['QA'],
  images: [{id:'img-1', role:'CONTEXT', label:'검증용 이미지', placement:'본문 제목 뒤', afterSectionId:'sec-1',
    ratio:'1:1', size:'1x1', prompt:'QA only', display:{widthPercent:50,align:'right'}},
    {id:'orphan-present', role:'CONTEXT', label:'삭제된 섹션의 사진', placement:'이전 위치', afterSectionId:'deleted',
      ratio:'1:1', size:'1x1', prompt:'QA only'},
    {id:'orphan-missing', role:'CONTEXT', label:'원본 없는 사진', placement:'이전 위치', afterSectionId:'deleted',
      ratio:'1:1', size:'1x1', prompt:'QA only'}],
  warnings: []
};
const browser = await chromium.launch({headless:true});
const results=[];
try {
  for (const [name,url] of origins) {
    const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}});
    try {
      await ctx.addInitScript(() => {
        window.__clipboardQA = [];
        class QAClipboardItem {
          constructor(data) { this.data=data; this.types=Object.keys(data); }
          async getType(type) { return await this.data[type]; }
        }
        Object.defineProperty(window, 'ClipboardItem', { configurable:true, value:QAClipboardItem });
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
          write:async(items)=>{
            if (window.__clipboardQAFail || window.__clipboardQARichFail) throw new Error('synthetic rich failure');
            const hold = window.__clipboardQAHold;
            window.__clipboardQAHold = false;
            const item=items[0];
            const html=await (await item.getType('text/html')).text();
            const plain=await (await item.getType('text/plain')).text();
            if (hold) {
              await new Promise((_, reject) => {
                window.__clipboardQARelease = () => reject(new Error('synthetic late rich failure'));
              });
            }
            window.__clipboardQA.push({html,plain,types:item.types});
          },
          writeText:async(plain)=>{
            if (window.__clipboardQAFail) throw new Error('synthetic plain failure');
            window.__clipboardQA.push({plain,types:['text/plain']});
          }
        }});
      });
      let apiCalls=0;
      await ctx.route('**/api/generate', route=>{
        apiCalls++;
        const nextDraft = apiCalls === 1 ? draft : {
          ...draft, title: apiCalls === 2 ? '새 합성 원고' : '세 번째 합성 원고', intro: [freshIntro], images: [],
        };
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({draft:nextDraft,mode:'mock',requestId:'clipboard-qa'})});
      });
      await ctx.route('**/api/health**',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({ok:true,keyDetected:true,verified:false,message:'QA'})}));
      const page=await ctx.newPage();
      assert.equal((await page.goto(url,{waitUntil:'domcontentloaded'}))?.status(),200);
      await page.locator('.draftStorageStatus[data-state="ready"]').waitFor({ state: 'attached', timeout: 15000 });
      await page.locator('.settingsRail select').filter({has:page.locator('option[value="naver"]')}).first().selectOption('naver');
      await page.locator('.settingsRail textarea[placeholder*="주제"]').first().fill('이미지 복사 테스트');
      await page.locator('.settingsRail .generatePrimary').click();
      const fileInput=page.locator('.draftImageInput').first();
      await fileInput.waitFor({timeout:15000});
      await fileInput.setInputFiles({name:'qa-pixel.png',mimeType:'image/png',buffer:png});
      await page.locator('img[data-draft-image="img-1"]').waitFor({timeout:10000});
      // A restored draft can contain an original for a slot whose section no longer exists.
      await page.locator('.draftStorageStatus[data-state="saved"]').waitFor();
      await page.evaluate(async (bytes) => {
        const db = await new Promise((resolve, reject) => {
          const open = indexedDB.open('blotori-draft-workspace', 1);
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        try {
          await new Promise((resolve, reject) => {
            const tx = db.transaction(['meta', 'images'], 'readwrite');
            const pointer = tx.objectStore('meta').get('activeWorkspace');
            pointer.onsuccess = () => tx.objectStore('images').put({
              draftId: pointer.result.draftId, imageId: 'orphan-present', name: 'orphan.png',
              updatedAt: new Date().toISOString(), blob: new Blob([Uint8Array.from(bytes)], { type: 'image/png' }),
            });
            tx.oncomplete = resolve;
            tx.onabort = () => reject(tx.error);
          });
        } finally { db.close(); }
      }, [...png]);
      await page.locator('[data-copy-platform]').click();
      await page.waitForFunction(()=>window.__clipboardQA?.length>0,null,{timeout:15000});
      const item=await page.evaluate(()=>window.__clipboardQA[0]);
      assert.ok(item.types.includes('text/html'));
      const encoded = item.html.match(/src="data:image\/png;base64,([^"]+)"/)?.[1];
      assert.ok(encoded, 'Missing embedded original PNG');
      assert.deepEqual(Buffer.from(encoded, 'base64'), png, 'Clipboard PNG bytes must match uploaded source');
      assert.ok(item.html.includes('img'),'Missing IMG element');
      assert.ok(item.html.includes('본문 첫 번째 문장'),'Missing document text');
      const sectionAt = item.html.indexOf('본문 첫 번째 문장');
      const imageAt = item.html.indexOf('data:image/png;base64,');
      assert.ok(imageAt > sectionAt, 'Image should remain after selected section');
      assert.match(item.html, /width\s*:\s*50%/, 'Copied HTML should retain 50% width');
      assert.match(item.html, /text-align\s*:\s*right/, 'Copied HTML should retain right alignment');
      assert.ok(item.plain.includes('본문 첫 번째 문장'),'Missing plain fallback text');
      assert.match(item.html, /alt="삭제된 섹션의 사진"[^>]*><\/p>\s*$/);
      assert.doesNotMatch(item.html, /원본 없는 사진/);
      await page.locator('.imageGuideDetails summary').click();
      const guide = page.locator('[data-image-guide-preview]');
      await guide.getByText(/최근 서식 포함 복사 결과/).waitFor();
      const guideText = await guide.textContent();
      assert.match(guideText, /내부 슬롯: orphan-present[\s\S]*?복사 HTML: 본문 끝에 포함/);
      assert.match(guideText, /내부 슬롯: orphan-missing[\s\S]*?복사 HTML: 원본 없음 · HTML 미포함/);

      const feedback = page.locator('[data-copy-result]');
      const richButton = page.locator('[data-copy-platform]');
      const tags = page.locator('[data-copy-tags]');
      const more = page.locator('.previewCopyMoreToggle');
      const platform = page.locator('.settingsRail select').filter({has:page.locator('option[value="naver"]')}).first();
      await tags.click();
      await feedback.getByText(/텍스트만 복사했어요/).waitFor();
      await platform.selectOption('wordpress');
      assert.equal(await feedback.textContent(), '', 'Platform change must clear old feedback');
      assert.doesNotMatch(await tags.textContent(), /복사됨/);
      assert.doesNotMatch(await guide.textContent(), /최근 서식 포함 복사 결과/);

      await tags.click();
      await feedback.getByText(/텍스트만 복사했어요/).waitFor();
      await page.evaluate(() => { window.__clipboardQAHold = true; });
      await richButton.click();
      await page.waitForFunction(() => typeof window.__clipboardQARelease === 'function');
      await page.locator('.settingsRail .generatePrimary').click();
      await page.locator('.blogPaper .previewTitle').getByText('새 합성 원고', { exact: true }).waitFor();
      assert.equal(await feedback.textContent(), '', 'Draft change must clear old feedback');
      assert.doesNotMatch(await tags.textContent(), /복사됨/);
      assert.doesNotMatch(await guide.textContent(), /최근 서식 포함 복사 결과/);

      const desktopViewport = page.viewportSize();
      await page.setViewportSize({ width: 720, height: 900 });
      const clipboardCount = await page.evaluate(() => window.__clipboardQA.length);
      assert.ok(await richButton.isDisabled(), 'A pending rich copy must disable a fresh draft copy');
      await more.click();
      await tags.scrollIntoViewIfNeeded();
      assert.equal(await tags.getAttribute('aria-disabled'), 'true');
      const tagBounds = await tags.boundingBox();
      assert.ok(tagBounds, 'The open More menu must show the unavailable tags button');
      await page.mouse.click(tagBounds.x + tagBounds.width / 2, tagBounds.y + tagBounds.height / 2);
      assert.equal(await more.getAttribute('aria-expanded'), 'true');
      assert.ok(await tags.evaluate((button) => document.activeElement === button));
      assert.equal(await page.evaluate(() => window.__clipboardQA.length), clipboardCount);

      await page.evaluate(() => window.__clipboardQARelease());
      await page.waitForFunction(() => document.querySelector('[data-copy-platform]:enabled') !== null);
      assert.equal(await page.evaluate(() => window.__clipboardQA.length), clipboardCount,
        'A stale failure must neither start its text fallback nor replay the blocked request');
      assert.equal(await feedback.textContent(), '');
      await page.setViewportSize(desktopViewport);

      await richButton.click();
      await richButton.getByText('서식·이미지 복사됨 ✓', { exact: true }).waitFor();
      const freshPayload = await page.evaluate(() => window.__clipboardQA.at(-1));
      assert.deepEqual(freshPayload.types, ['text/html', 'text/plain']);
      assert.ok(freshPayload.plain.includes(freshIntro));
      assert.ok(freshPayload.html.includes(freshIntro));
      assert.match(await feedback.textContent(), /서식을 포함해 복사했어요/);
      assert.match(await guide.textContent(), /최근 서식 포함 복사 결과/);

      await page.evaluate(() => { window.__clipboardQARichFail = true; });
      await richButton.click();
      await feedback.getByText(/텍스트만 복사됐어요/).waitFor();
      const latestFallback = await page.evaluate(() => window.__clipboardQA.at(-1));
      assert.deepEqual(latestFallback, { plain: freshPayload.plain, types: ['text/plain'] });
      await page.evaluate(() => {
        window.__clipboardQARichFail = false;
        window.__clipboardQAFail = true;
      });
      await richButton.click();
      await feedback.getByText(/복사하지 못했어요/).waitFor();
      assert.doesNotMatch(await guide.textContent(), /최근 서식 포함 복사 결과/);
      assert.doesNotMatch(await richButton.textContent(), /복사됨/);
      await page.evaluate(() => { window.__clipboardQAFail = false; });
      await richButton.click();
      await richButton.getByText('서식·이미지 복사됨 ✓', { exact: true }).waitFor();
      await page.locator('.settingsRail .generatePrimary').click();
      await page.locator('.blogPaper .previewTitle').getByText('세 번째 합성 원고', { exact: true }).waitFor();
      assert.equal(await feedback.textContent(), '', 'A fresh draft must clear the last successful copy');
      assert.doesNotMatch(await guide.textContent(), /최근 서식 포함 복사 결과/);
      assert.doesNotMatch(await richButton.textContent(), /복사됨/);
      assert.equal(apiCalls,3);
      results.push({origin:name,status:'PASS',images:2,orphanGuide:true,copyScope:true,singleFlight:true,latestFallback:true,latestFailure:true,paidApiCalls:0});
    } catch(e) {results.push({origin:name,status:'FAIL',reason:String(e).slice(0,600)});}
    finally {await ctx.close();}
  }
} finally {await browser.close();}
for(const item of results)console.log('IMAGE_CLIPBOARD_QA',JSON.stringify(item));
if(results.some(x=>x.status!=='PASS'))process.exitCode=1;
