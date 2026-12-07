import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2)).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>{localStorage.clear(); localStorage.setItem("criaturasTCG_temporada","navidad")}'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(700)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; for(let n=1001;n<=1045;n++) S.binder[String(n)]=1; (__game.albumF.vista="lista", __game.openPhone("album"))}'); await pg.wait_for_timeout(800)
        info = await pg.evaluate('''async()=>{const h=[...document.querySelectorAll("#phoneBody h4")].find(x=>x.textContent.includes("Temporada")); h.scrollIntoView();
          const g=h.nextElementSibling.nextElementSibling; const imgs=[...g.querySelectorAll("img")]; imgs.forEach(i=>i.loading="eager");
          await Promise.all(imgs.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));
          return {titulo:h.textContent, n:g.querySelectorAll(".c2").length, rotas:imgs.filter(i=>!i.naturalWidth).map(i=>i.src)}}''')
        check('Álbum de temporada con las 45 cartas y todo el arte cargando', '45/45' in info['titulo'] and info['n']==45 and not info['rotas'], f"{info['titulo']} · {info['n']} · rotas {info['rotas'][:3]}")
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/shots/N45_album.png')
        await pg.evaluate('()=>{const h=[...document.querySelectorAll("#phoneBody .c2")].find(c=>c.dataset.n==="1013"); h.scrollIntoView()}'); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/shots/N45_nuevas.png')
        await pg.evaluate('()=>{const h=[...document.querySelectorAll("#phoneBody .c2")].find(c=>c.dataset.n==="1040"); h.scrollIntoView()}'); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/shots/N45_ilus.png')
        # abrir muchos sobres navideños: salen todas las rarezas
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; const S=__game.S; S.binder={}; S.money=99999; S.misSobres.navidad=0; __game.comprarSobres("navidad",40)}')
        cnt = await pg.evaluate('()=>__game.S.misSobres.navidad')
        for i in range(40):
            await pg.evaluate('()=>__game.abrirMiSobre("navidad")'); await pg.wait_for_timeout(150)
            await pg.evaluate('()=>{const r=document.getElementById("revealAll"); r&&r.click(); r&&r.click(); const d=document.getElementById("openDone"); d&&d.click()}'); await pg.wait_for_timeout(150)
        rz = await pg.evaluate('()=>{const o={}; for(const k of Object.keys(__game.S.binder)){const n=parseInt(k); if(n>1000){const c=window.__cartaN?null:null}} return Object.keys(__game.S.binder).filter(k=>parseInt(k)>1000).map(k=>parseInt(k))}')
        check('Al abrir 40 sobres navideños salen cartas de temporada nuevas (criaturas de fase 1, 2 o 3)', len(rz)>=15 and any(1013<=n<=1039 for n in rz), f'compraste {cnt}, distintas {len(rz)}')
        check('Sin errores de JavaScript', not errs, str(errs[:2]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
