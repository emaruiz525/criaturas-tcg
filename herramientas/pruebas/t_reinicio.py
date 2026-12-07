import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader']); pg = await (await b.new_context(viewport={'width':844,'height':390})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(300)
        # simula a un amigo con una partida vieja (sin la marca de reinicio)
        await pg.evaluate('''()=>{localStorage.clear(); const v={shopName:"Tienda Vieja",money:9999,xp:0,level:9,day:30,prices:{origen:5,premium:14},shelves:[],floorBoxes:[],binder:{"1":5},grading:[],vitrina:[],tutorial:5};
          localStorage.setItem("criaturasTCG_tienda_save",JSON.stringify(v)); localStorage.setItem("criaturasTCG_tienda_save_respaldo",JSON.stringify(v));}''')
        await pg.reload(); await pg.wait_for_timeout(500)
        nm = await pg.evaluate('()=>document.getElementById("shopName").value')
        await pg.fill('#shopName','Tienda Nueva'); await pg.click('#startBtn'); await pg.wait_for_timeout(2200)
        t = await pg.evaluate('()=>[...document.querySelectorAll(".toast")].map(x=>x.textContent).join("|")')
        check('Partida vieja: al abrir se reinicia y avisa', await pg.evaluate('()=>__game.S.day')==1 and await pg.evaluate('()=>__game.S.money')<1000 and 'Versión nueva' in t, f'(nombre precargado "{nm}", aviso: {t[:70]})')
        await pg.evaluate('()=>{__game.S.money=777; __game.save()}'); await pg.reload(); await pg.wait_for_timeout(400); await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        check('Solo una vez: la partida nueva se conserva al volver a abrir', await pg.evaluate('()=>__game.S.money')==777)
        await pg.evaluate('()=>{__game.S.money=555; __game.save(); localStorage.setItem("criaturasTCG_tienda_save_respaldo", localStorage.getItem("criaturasTCG_tienda_save"))}')
        await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(300)
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.evaluate('()=>{window.confirm=()=>true; const b=document.querySelector("[data-reset]"); b && b.click(); b && b.click(); b && b.click()}'); await pg.wait_for_timeout(1500)
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        check('El botón «Reiniciar partida» ya no revive la partida desde el respaldo', await pg.evaluate('()=>__game.S.money')!=555, str(await pg.evaluate('()=>__game.S.money')))
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
