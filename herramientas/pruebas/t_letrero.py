import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
AIM='''([px,pz,tx,ty,tz])=>{const g=__game; g.tp(px,pz); const dx=tx-px, dz=tz-pz; g.setLook(Math.atan2(-dx,-dz), Math.atan2(ty-1.6, Math.hypot(dx,dz)));}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>{localStorage.clear(); localStorage.setItem("criaturasTCG_temporada","ninguna")}'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true}')
        await pg.evaluate(AIM, [0.3, 3.2, 0, 2.62, 4.93]); await pg.wait_for_timeout(500)
        l1 = await pg.inner_text('#actLabel')
        check('De día el letrero dice ABIERTO y cuántos clientes caben', 'ABIERTO' in l1 and '/' in l1, l1)
        await pg.screenshot(path='/tmp/shots/L1_abierto.png')
        await pg.evaluate('()=>{__game.endDay()}'); await pg.wait_for_timeout(1200)
        await pg.evaluate('()=>document.getElementById("prepNoche").click()'); await pg.wait_for_timeout(600)
        await pg.evaluate(AIM, [0.3, 3.2, 0, 2.62, 4.93]); await pg.wait_for_timeout(600)
        l2 = await pg.inner_text('#actLabel'); d0 = await pg.evaluate('()=>__game.S.day')
        await pg.screenshot(path='/tmp/shots/L2_cerrado.png')
        await pg.evaluate('()=>__game.act()'); await pg.wait_for_timeout(800)
        st = await pg.evaluate('()=>({noche:__game.S.noche, d:__game.S.day, open:__game.day.open})')
        check('De noche dice CERRADO y al tocarlo abres el siguiente día', 'ABRIR' in l2 and not st['noche'] and st['open'], f'{l2} · {d0} → {st}')
        check('Sin errores de JavaScript', not errs, str(errs[:3]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
