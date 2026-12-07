import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>{localStorage.clear(); localStorage.setItem("criaturasTCG_temporada","navidad")}'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.binder={}; for(let n=1;n<=40;n+=3) S.binder[String(n)]=1; S.binder["4"]=3; S.binder["7*"]=1; S.binder["1001"]=1; __game.openPhone("inicio")}'); await pg.wait_for_timeout(400)
        await pg.click('[data-app="album"]'); await pg.wait_for_timeout(700)
        n = await pg.evaluate('()=>({full:!document.getElementById("carpetaFull").hidden, tel:!document.getElementById("phone").hidden, t:document.querySelectorAll("#carpetaFull .funda.tiene").length, f:document.querySelectorAll("#carpetaFull .funda.falta").length, h:document.querySelectorAll("#carpetaFull .hoja").length})')
        check('El álbum abre a pantalla completa (fuera del teléfono), 2 hojas de 9', n['full'] and not n['tel'] and n['h']==2 and n['t']+n['f']==18, str(n))
        await pg.screenshot(path='/tmp/shots/G1_carpeta.png')
        box = await pg.locator('[data-libro]').bounding_box()
        y = box['y']+box['height']/2
        await pg.mouse.move(box['x']+box['width']*0.8, y); await pg.mouse.down()
        for k in range(1,8): await pg.mouse.move(box['x']+box['width']*(0.8-k*0.08), y); await pg.wait_for_timeout(15)
        await pg.mouse.up(); await pg.wait_for_timeout(600)
        pag = await pg.evaluate('()=>__game.albumF.pag')
        check('Deslizar pasa la página', pag==1, f'pag {pag}')
        await pg.click('[data-cfpag="-1"]'); await pg.wait_for_timeout(600)
        abiertos = 0
        for k in range(5):
            f = pg.locator('#carpetaFull .funda.tiene').nth(k)
            bb = await f.bounding_box()
            await pg.touchscreen.tap(bb['x']+bb['width']/2, bb['y']+bb['height']/2); await pg.wait_for_timeout(350)
            if await pg.locator('#carpetaFull .alb-zoom').count(): abiertos += 1
            if k == 0: await pg.screenshot(path='/tmp/shots/G2_zoom.png')
            if await pg.locator('[data-zoomcerrar]').count(): await pg.click('[data-zoomcerrar]'); await pg.wait_for_timeout(250)
        check('Tocar una carta SIEMPRE la abre (5 de 5 toques)', abiertos==5, f'{abiertos}/5')
        await pg.click('[data-cf="cver"][data-v="faltan"]'); await pg.wait_for_timeout(300)
        ft = await pg.evaluate('()=>document.querySelectorAll("#carpetaFull .funda.tiene").length')
        await pg.click('[data-cf="col"][data-v="navidad"]'); await pg.wait_for_timeout(300)
        check('Filtros fuera del libro: «Me faltan» y pestaña Navidad', ft==0 and await pg.evaluate('()=>__game.albumF.col')=='navidad')
        await pg.click('[data-cf="cver"][data-v="todas"]'); await pg.click('[data-cflista]'); await pg.wait_for_timeout(400)
        check('«Lista y filtros» abre la lista en el teléfono', await pg.locator('.alb-fil').count()==1 and await pg.evaluate('()=>document.getElementById("carpetaFull").hidden'))
        await pg.evaluate('()=>document.getElementById("phoneClose").click()')
        # sobres: abrir sin tener = comprar y abrir
        await pg.evaluate('()=>{const S=__game.S; S.money=100; S.misSobres={origen:0}; S.sobresRegalo={origen:0,premium:0}; S.sobreSel="origen"; __game.openPhone("sobres")}'); await pg.wait_for_timeout(400)
        btn = await pg.inner_text('.sb-abrir'); m0 = await pg.evaluate('()=>__game.S.money')
        await pg.click('.sb-abrir'); await pg.wait_for_timeout(500)
        ab = await pg.evaluate('()=>!document.getElementById("opening").hidden'); m1 = await pg.evaluate('()=>__game.S.money')
        check('Sobres: sin sobres, «Comprar y abrir» lo compra y lo abre', 'Comprar y abrir' in btn and ab and m1<m0, f'{btn!r} ${m0}→{m1}')
        await pg.click('#revealAll'); await pg.wait_for_timeout(500); await pg.click('#openDone'); await pg.wait_for_timeout(900)
        # logros
        await pg.evaluate('()=>{const S=__game.S; S.packsAbiertos=12; S.cajasTiradas=6; __game.revisarLogros(); __game.openPhone("logros")}'); await pg.wait_for_timeout(500)
        nc = await pg.evaluate('()=>__game.logrosPorCobrar()')
        badge = await pg.evaluate('()=>{__game.openPhone("inicio"); return [...document.querySelectorAll("#phoneBody .app")].find(a=>a.textContent.includes("Logros"))?.textContent}')
        await pg.evaluate('()=>__game.openPhone("logros")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/G3_logros.png')
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.click('[data-logro="sobres"]'); await pg.wait_for_timeout(300)
        m1 = await pg.evaluate('()=>__game.S.money'); nc2 = await pg.evaluate('()=>__game.logrosPorCobrar()')
        check('Logros: se cumplen, se ven en la app y se cobran con premio', nc>=2 and m1-m0==30 and nc2==nc-1, f'por cobrar {nc}→{nc2} · ${m0}→{m1} · app «{(badge or "").strip()}»')
        await pg.evaluate('()=>{__game.save()}'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        check('Lo cobrado se guarda', await pg.evaluate('()=>__game.S.logros.sobres')==1)
        check('Sin errores de JavaScript', not errs, str(errs[:3]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
