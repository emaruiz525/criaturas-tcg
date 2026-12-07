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
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.binder={"5":3,"40":2,"120":2,"7":1,"9":1}; S.mesa=[]; __game.openPhone("mesa")}'); await pg.wait_for_timeout(500)
        n_rep = await pg.evaluate('()=>document.querySelectorAll("#phoneBody [data-mesa]").length')
        check('Mesa vacía: muestra tus cartas para ponerlas ahí mismo', n_rep>=3 and await pg.locator('[data-llenarmesa]').count()==1, f'botones {n_rep}')
        await pg.screenshot(path='/tmp/shots/mesa_vacia.png')
        await pg.tap('#phoneBody [data-mesa]'); await pg.wait_for_timeout(300)
        m1 = await pg.evaluate('()=>__game.S.mesa.length')
        await pg.tap('[data-llenarmesa]'); await pg.wait_for_timeout(300)
        st = await pg.evaluate('()=>({mesa:__game.S.mesa.map(x=>x.id), b:__game.S.binder})')
        check('«A la mesa» y «Llenar» ponen cartas y te dejan 1 de cada repetida', m1==1 and len(st['mesa'])>=3 and all(v>=1 for v in st['b'].values()), str(st))
        await pg.screenshot(path='/tmp/shots/mesa_llena.png')
        # código
        await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(300)
        await pg.evaluate('()=>document.querySelector("[data-exportar]").scrollIntoView()')
        t0 = await pg.inner_text('[data-exportar]')
        await pg.tap('[data-exportar]'); await pg.wait_for_timeout(1500)
        v = await pg.evaluate('()=>document.getElementById("codigoPartida").value')
        t1 = await pg.inner_text('[data-exportar]')
        await pg.evaluate('()=>document.querySelector("[data-exportar]").scrollIntoView()')
        await pg.screenshot(path='/tmp/shots/codigo.png')
        ok = await pg.evaluate('(c)=>{try{const o=JSON.parse(decodeURIComponent(escape(atob(c)))); return o.mesa.length>0}catch(e){return false}}', v)
        check('«Generar mi código» muestra el código y es válido', len(v)>500 and ok and 'Generar' in t0 and 'Copiar' in t1, f'{len(v)} · {t0} → {t1}')
        # circular: aunque se cuele algo raro, el código sale
        v2 = await pg.evaluate('()=>{const S=__game.S; const a={}; a.yo=a; S.raro=a; const c=__game.exportarCodigo(); delete S.raro; return c.length}')
        check('Aunque la partida traiga una referencia rara, el código se genera', v2>500, str(v2))
        check('Sin errores de JavaScript', not errs, str(errs[:2]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
