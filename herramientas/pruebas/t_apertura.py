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
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(700)
        # cartas: 3 comunes + 1 rara + 1 mítica; ids reales del set
        ids = await pg.evaluate('''()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true;
          const set=window.SET.cartas; const by=(r)=>String(set.find(c=>c.rareza===r).n);
          return [by("comun"),by("comun"),by("comun"),by("rara"), String(set.filter(c=>c.tipo==="mitica")[0]?.n || by("rara"))]}''')
        await pg.evaluate('(ids)=>__game.showOpening(ids,[true,false,true,false,true],"origen")', ids); await pg.wait_for_timeout(500)
        check('Fase 1: el sobre grande para rasgar', await pg.evaluate('()=>document.getElementById("opening").className')=='f-sobre')
        await pg.screenshot(path='/tmp/shots/E1_sobre.png')
        box = await pg.locator('#openPack').bounding_box()
        y = box['y']+box['height']*0.12
        await pg.mouse.move(box['x']+5,y); await pg.mouse.down()
        for k in range(1,6): await pg.mouse.move(box['x']+5+k*box['width']*0.09,y); await pg.wait_for_timeout(30)
        await pg.screenshot(path='/tmp/shots/E2_rasgando.png')
        for k in range(6,12): await pg.mouse.move(box['x']+5+k*box['width']*0.09,y); await pg.wait_for_timeout(30)
        await pg.mouse.up(); await pg.wait_for_timeout(900)
        check('Al deslizar por la orilla se rasga y aparece el mazo', await pg.evaluate('()=>document.getElementById("opening").className')=='f-mazo')
        await pg.screenshot(path='/tmp/shots/E3_mazo.png')
        tot0 = await pg.inner_text('#openTotal')
        # deslizar 3 comunes
        for k in range(3):
            c = await pg.locator('.mazo-carta.actual').bounding_box()
            await pg.mouse.move(c['x']+c['width']/2, c['y']+c['height']/2); await pg.mouse.down()
            for d in range(1,8): await pg.mouse.move(c['x']+c['width']/2-d*25, c['y']+c['height']/2); await pg.wait_for_timeout(20)
            await pg.mouse.up()
            if k < 2: await pg.wait_for_timeout(450)
        sus = False
        for t in range(20):
            if await pg.evaluate('()=>!!document.querySelector(".mazo-carta.actual.suspenso")'): sus = True; break
            await pg.wait_for_timeout(40)
        await pg.screenshot(path='/tmp/shots/E4_suspenso.png')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/shots/E5_rara.png')
        fx = await pg.evaluate('()=>document.getElementById("openFx").className')
        check('La rara: primero suspenso (tiembla) y luego explosión de luz', sus and fx.startswith('fx-'), f'{sus} {fx}')
        tot1 = await pg.inner_text('#openTotal')
        check('El total del sobre va subiendo carta por carta', tot0!=tot1 and 'Total' in tot1, f'{tot0!r} → {tot1!r}')
        await pg.tap('.mazo-carta.actual', force=True); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1300); await pg.screenshot(path='/tmp/shots/E6_mitica.png')
        await pg.tap('.mazo-carta.actual', force=True); await pg.wait_for_timeout(700)
        cls = await pg.evaluate('()=>document.getElementById("opening").className')
        check('Al final: resumen en abanico con «Este sobre valió» y ganancia/pérdida', cls=='f-resumen' and 'valió' in await pg.inner_text('#openTotal') and await pg.locator('.ab-carta').count()==5, cls)
        await pg.screenshot(path='/tmp/shots/E7_resumen.png')
        await pg.click('#openDone'); await pg.wait_for_timeout(900)
        check('«Al álbum» cierra la apertura', await pg.evaluate('()=>document.getElementById("opening").hidden'))
        # Saltar desde el sobre cerrado va directo al resumen
        await pg.evaluate('(ids)=>__game.showOpening(ids,[false,false,false,false,false],"premium")', ids); await pg.wait_for_timeout(300)
        await pg.click('#revealAll'); await pg.wait_for_timeout(1200)
        st = await pg.evaluate('()=>({c:document.getElementById("opening").className, n:document.querySelectorAll(".ab-carta").length})')
        check('«Saltar» lleva directo al resumen sin trabarse', st['c']=='f-resumen' and st['n']==5, str(st))
        await pg.click('#openDone'); await pg.wait_for_timeout(300)
        # sobre real desde la app Sobres
        await pg.evaluate('()=>{__game.S.misSobres.origen=2; __game.abrirMiSobre("origen")}'); await pg.wait_for_timeout(400)
        await pg.tap('#openPack', force=True); await pg.wait_for_timeout(900)
        for k in range(14):
            if not await pg.locator('.mazo-carta.actual').count(): break
            await pg.tap('.mazo-carta.actual', force=True); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(600)
        check('Un sobre real se abre tocando el sobre y tocando cada carta', await pg.evaluate('()=>document.getElementById("opening").className')=='f-resumen')
        await pg.click('#openDone'); await pg.wait_for_timeout(800)
        check('Regresa a la app Sobres', not await pg.evaluate('()=>document.getElementById("phone").hidden'))
        # navideña
        nav = await pg.evaluate('()=>["1001","1002","1013","1040","1039"]')
        await pg.evaluate('(ids)=>__game.showOpening(ids,[true,true,true,true,true],"navidad")', nav); await pg.wait_for_timeout(300)
        await pg.click('#revealAll'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/E8_nav.png')
        check('Ilustración navideña: explosión arcoíris', (await pg.evaluate('()=>document.getElementById("openFx").className'))=='fx-arcoiris')
        check('Sin errores de JavaScript', not errs, str(errs[:3]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
