import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width':844,'height':390})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{__game.S.tutorial=5; __game.S.racha.cobrado=true; __game.S.money=4321; __game.save()}')
        code = await pg.evaluate('()=>__game.exportarCodigo()')
        await pg.evaluate('()=>{__game.S.money=120; document.getElementById("phoneBtn").click()}'); await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(200)
        await pg.click('[data-exportar]'); await pg.wait_for_timeout(500)
        print('aviso copiar:', await pg.evaluate('()=>[...document.querySelectorAll(".toast")].map(t=>t.textContent).pop()'))
        await pg.fill('#codigoPartida','basura'); await pg.click('[data-importar]'); await pg.click('[data-importar]'); await pg.wait_for_timeout(200)
        await pg.fill('#codigoPartida', code); await pg.click('[data-importar]'); await pg.wait_for_timeout(300)
        avisos = await pg.evaluate('()=>[...document.querySelectorAll(".toast")].map(t=>t.textContent)')
        print('tras 1 toque con código válido pide confirmar:', avisos[-1])
        await b.close(); print('errores', errs)
asyncio.run(main())
