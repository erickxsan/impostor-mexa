// Ejecutar con node --test tests/juego.test.cjs y playwright-core disponible.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");
const browsers = require("playwright-core");

const url = pathToFileURL(resolve(__dirname, "../index.html")).href;
for (const engine of ["chromium", "webkit"]) {
  test(engine, async t => {
    const browser = await browsers[engine].launch();
    t.after(() => browser.close());
    const errors = [];
    const page = await browser.newPage({
      viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true,
      reducedMotion: "reduce"
    });
    page.setDefaultTimeout(5000);
    page.on("pageerror", error => errors.push(error.message));
    // Funciona desde archivo y sin red. Con FUENTES=1 también comprueba las fuentes web.
    if (!process.env.FUENTES) await page.route("https://**", route => route.abort());
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    if (process.env.FUENTES) {
      t.diagnostic("Fuentes cargadas: " + await page.evaluate(() => [...document.fonts]
        .filter(font => font.status === "loaded").map(font => font.family).join(", ")));
    }
    const act = name => page.locator('[data-act="' + name + '"]');
    const tap = name => act(name).tap();
    const widthOK = async () => assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width
    );

    await t.test("catálogo equilibrado y dos vueltas completas sin repeticiones", async () => {
      const decks = await page.evaluate(() => categories.map(cat => ({
        pairs:CATS[cat],
        words:Array.from({length:CATS[cat].length*2}, () => draw(cat)[0])
      })));
      assert.equal(decks.length, 12);
      const unique = new Set();
      for (const {pairs, words} of decks) {
        assert.equal(pairs.length, 24);
        for (const [word, hint] of pairs) {
          assert.ok(word.trim() && hint.trim() && word.toLowerCase() !== hint.toLowerCase());
          unique.add(word.toLowerCase());
        }
        assert.equal(new Set(words.slice(0,24)).size, 24);
        assert.equal(new Set(words.slice(24)).size, 24);
        assert.notEqual(words[23], words[24]);
      }
      assert.equal(unique.size, 288);
    });

    await t.test("ajustes, nombres, partida de tres sin ayuda y victoria del pueblo", async () => {
      await widthOK();
      await tap("rules");
      await page.locator("#rules button").tap();
      await tap("i+");
      await tap("p-");
      await tap("p-");
      assert.ok(await act("p-").isDisabled());
      assert.ok(await act("i+").isDisabled());
      await tap("all");
      assert.ok(await act("start").isDisabled());
      await page.locator('[data-cat="En casa"]').tap();
      await page.locator("#hint").uncheck();
      await page.locator('[data-dur="120"]').tap();
      await page.locator("summary").tap();
      await page.locator('[data-n="0"]').fill("Lu");
      await page.locator('[data-n="1"]').fill("Lu");
      await page.locator('[data-n="2"]').fill("<b>Liz</b>");
      await page.reload();
      assert.deepEqual(await page.evaluate(()=>[S.players,S.impostors,S.dur,[...S.cats],S.hint]),[3,1,120,["En casa"],false]);
      await tap("start");
      const {word, imp} = await page.evaluate(()=>({word:S.round.word,imp:[...S.round.imps][0]}));
      for (let i=0;i<3;i++) {
        assert.equal(await page.locator(".name").textContent(),["Lu (1)","Lu (2)","<b>Liz</b>"][i]);
        assert.ok(await act("next").isDisabled());
        assert.equal(await page.locator(".front").textContent(),"");
        await tap("flip");
        const content = await page.locator(".front").textContent();
        assert.equal(content.includes(word),i!==imp);
        assert.equal(content.includes("En casa"),i!==imp);
        assert.equal(content.includes("Sin pista"),i===imp);
        assert.equal(content.includes("Eres inocente"),i!==imp);
        await page.evaluate(()=>window.dispatchEvent(new Event("blur")));
        assert.equal(await page.locator(".front").textContent(),"");
        assert.equal(await page.locator("#secret").textContent(),"");
        await tap("flip");
        await tap("flip");
        assert.equal(await page.locator(".front").textContent(),"");
        await tap("next");
      }
      assert.equal(await page.locator(".order li").count(),3);
      assert.ok(!(await page.locator("main").textContent()).includes("En casa"));
      // Simula saltos de reloj del dispositivo sin esperar dos minutos.
      const times=await page.evaluate(()=>{
        const now=Date.now;
        let ms=now();
        Date.now=()=>ms;
        const read=()=>document.querySelector("#tnum").textContent;
        toggleTimer(); ms+=65200; tick();
        const a=read();
        toggleTimer(); ms+=50000; tick();
        const b=read();
        toggleTimer(); ms+=54800; tick();
        Date.now=now;
        return [a,b,read(),S.timer];
      });
      assert.deepEqual(times,["0:55","0:55","0:00",null]);
      await tap("timer");
      await tap("t-reset");
      assert.equal(await page.locator("#tnum").textContent(),"2:00");
      await tap("vote");
      assert.ok(await act("reveal").isDisabled());
      await page.locator('[data-vote="'+((imp+1)%3)+'"]').tap();
      await page.locator('[data-vote="'+imp+'"]').tap();
      await tap("back");
      await tap("vote");
      await tap("reveal");
      assert.equal(await page.locator(".verdict h2").textContent(),"¡Ganó el pueblo!");
      assert.equal(await page.locator(".reveal-card strong").textContent(),word);
      await tap("again");
      assert.notEqual(await page.evaluate(()=>S.round.word),word);
      await tap("flip");
      await tap("menu");
      await page.locator("#exit .sun").tap();
      assert.equal(await page.locator(".front").textContent(),"");
      await tap("menu");
      await tap("quit");
      assert.equal(await page.evaluate(()=>S.round),null);
    });

    await t.test("ajustes antiguos o dañados, 16 jugadores y siete impostores", async () => {
      await page.evaluate(()=>localStorage.setItem("imx2",JSON.stringify({
        cats:["desconocida","constructor"],players:100,impostors:15,dur:-2,names:[42]
      })));
      await page.reload();
      assert.deepEqual(await page.evaluate(()=>[S.players,S.impostors,S.cats.size,S.dur,rawName(0)]),[16,7,12,180,"Jugador 1"]);
      await page.evaluate(()=>localStorage.setItem("imx2",JSON.stringify({
        cats:categories.slice(0,8),players:16,impostors:7,names:Array(16).fill("WWWWWWWWWWWWWW")
      })));
      await page.reload();
      assert.equal(await page.locator('.cat[aria-pressed="true"]').count(),12);
      for (const width of [320,360,375,390,428,768]) {
        await page.setViewportSize({width,height:640});
        await widthOK();
      }
      await page.setViewportSize({width:320,height:568});
      await tap("start");
      const imps=await page.evaluate(()=>[...S.round.imps]);
      assert.equal(imps.length,7);
      await widthOK();
      const shown=await page.evaluate(()=>{
        const roles=[];
        for(let i=0;i<16;i++){
          document.querySelector("#card").click();
          if(document.querySelector(".imp-hint b")?.textContent===S.round.hint)roles.push(i);
          document.querySelector("#next").click();
        }
        return roles;
      });
      assert.deepEqual(shown,imps.sort((a,b)=>a-b));
      await widthOK();
      await tap("timer");
      await tap("vote");
      await widthOK();
      assert.equal(await page.evaluate(()=>S.timer),null);
      await page.evaluate(()=>{
        const innocents=players().filter(i=>!S.round.imps.has(i));
        for(const i of innocents.slice(0,7))document.querySelector('[data-vote="'+i+'"]').click();
      });
      assert.equal(await page.locator("[data-vote]:disabled").count(),9);
      await page.emulateMedia({reducedMotion:"no-preference"});
      await tap("reveal");
      assert.equal(await page.locator(".suspense").count(),1);
      assert.equal(await page.locator(".res,.reveal-card").count(),0);
      assert.equal(await page.locator(".verdict h2").textContent(),"¡Ganaron los impostores!");
      assert.equal(await page.locator(".res li.imp").count(),7);
      await widthOK();
    });

    await t.test("las 288 palabras caben en el frente de la carta", async () => {
      await page.emulateMedia({reducedMotion:"reduce"});
      const clipped=await page.evaluate(async ()=>{
        S.players=16; S.impostors=1; S.names=[];
        newRound();
        S.idx=15; show("pass"); S.round.imps=new Set([2]);
        await document.fonts.ready;
        const clipped=[];
        for(const cat of categories)for(const [word] of CATS[cat]){
          Object.assign(S.round,{cat,word});
          flip();
          const box=document.querySelector(".word");
          const art=document.querySelector(".art");
          if(box.scrollWidth>box.clientWidth+1 || art.scrollHeight>art.clientHeight+1 ||
             box.scrollHeight>box.clientHeight+1)clipped.push(word);
          cover();
        }
        S.round.imps=new Set([15]);
        for(const cat of categories){
          const hint=CATS[cat].map(pair=>pair[1]).sort((a,b)=>b.length-a.length)[0];
          Object.assign(S.round,{cat,hint});
          flip();
          const art=document.querySelector(".art");
          if(art.scrollHeight>art.clientHeight+1)clipped.push(hint);
          cover();
        }
        return clipped;
      });
      assert.deepEqual(clipped,[]);
    });
    assert.deepEqual(errors,[]);
  });
}
