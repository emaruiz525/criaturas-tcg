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
        await pg.fill('#shopName','Raulito TCG Shop'); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.level=5; S.cs={id:"merida",dia:S.day+1,inscrito:true,maleta:{cajas:{},sobres:{},sueltas:[],gradeadas:[]}}; __game.openPhone("show")}'); await pg.wait_for_timeout(800)
        await pg.fill('#csNombre','Raúl'); await pg.press('#csNombre','Enter'); await pg.evaluate('()=>document.getElementById("csNombre").dispatchEvent(new Event("change"))'); await pg.wait_for_timeout(800)
        src = await pg.evaluate('()=>document.querySelector("[data-gaf]").src.slice(0,20)')
        await pg.screenshot(path='/tmp/shots/G_tel.png')
        check('Teléfono: gafete con campo de nombre', src.startswith('data:image') and await pg.evaluate('()=>__game.S.expositor')=='Raúl', src)
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; __game.S.cs.dia=__game.S.day; __game.mostrarHoyShow()}'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/shots/G_hoy.png')
        await pg.click('#csGafete'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/shots/G_grande.png')
        big = await pg.evaluate('()=>document.getElementById("csGafete").getBoundingClientRect().height')
        check('«Hoy es el Card Show»: gafete personalizado, se agranda al tocarlo', await pg.evaluate('()=>document.getElementById("csGafete").src.startsWith("data:image")') and big>300, f'(alto {big:.0f})')
        await pg.click('#csGafete'); await pg.click('#csIr'); await pg.wait_for_timeout(1500)
        await pg.evaluate('()=>{const g=__game; g.tp(0,-1); g.setLook(0,0.25)}'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/shots/G_lona.png')
        await pg.evaluate('()=>{const g=__game; g.tp(0,7.5); g.setLook(0,0.12)}'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='/tmp/shots/G_lona2.png')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
