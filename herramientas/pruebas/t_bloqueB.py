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
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.level=5; S.money=500; S.binder={"75":3,"120":2,"3":2,"150":1}}')
        # --- paredes vacías y pósters
        dec = await pg.evaluate('()=>__game.S.decor.length')
        await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(300)
        t = await pg.evaluate('()=>document.getElementById("phoneBody").innerText')
        await pg.evaluate('()=>document.querySelector(\'[data-buy="decor:poster_set"]\').click()'); await pg.wait_for_timeout(300)
        check('Partida nueva sin pósters; se compran en Mejoras', dec==0 and 'Pósters' in t and 'poster_set' in await pg.evaluate('()=>JSON.stringify(__game.S.decor)'), f'(ambiente {await pg.evaluate("()=>__game.ambiente()")})')
        await pg.screenshot(path='/tmp/shots/B_posters.png')
        # --- gradeo en días
        await pg.evaluate('()=>{__game.gradeCard("75")}'); await pg.wait_for_timeout(300)
        txt = await pg.evaluate('()=>document.getElementById("grTiers").innerText')
        await pg.screenshot(path='/tmp/shots/B_gradeo.png')
        d0 = await pg.evaluate('()=>__game.S.day')
        await pg.evaluate('()=>__game.sendGrade("std")'); await pg.wait_for_timeout(300)
        g = await pg.evaluate('()=>__game.S.grading[0]')
        await pg.wait_for_timeout(1500)
        mismo = await pg.evaluate('()=>__game.S.gradeListas.length===0 && document.getElementById("gradeRes").hidden')
        await pg.evaluate('()=>{__game.endDay(); __game.nextDay()}'); await pg.wait_for_timeout(1200)
        dia1 = await pg.evaluate('()=>__game.S.grading.length===1 && __game.S.gradeListas.length===0')
        await pg.evaluate('()=>{__game.endDay(); __game.nextDay()}'); await pg.wait_for_timeout(1500)
        llego = await pg.evaluate('()=>__game.S.grading.length===0 && (__game.S.gradeListas.length===1)')
        check('Gradeo tarda días: estándar llega 2 días después', '2 días' in txt and '1 día' in txt and '3 días' in txt and g['listoDia']==d0+2 and mismo and dia1 and llego, f'(listoDia {g.get("listoDia")}, menú: {txt[:60]!r})')
        await pg.evaluate('()=>{if(!document.getElementById("gradeRes").hidden) document.getElementById("grVitrina").click()}'); await pg.wait_for_timeout(2500)
        await pg.evaluate('()=>{const r=document.getElementById("gradeRes"); if(!r.hidden){document.getElementById("grVitrina").click()}}'); await pg.wait_for_timeout(300)
        # --- tendencia
        await pg.evaluate('()=>(__game.albumF.vista="lista", __game.openPhone("album"))'); await pg.wait_for_timeout(300)
        n = await pg.evaluate('()=>document.querySelectorAll("#phoneBody .tend svg.spark").length')
        await pg.screenshot(path='/tmp/shots/B_album.png')
        vals=[]
        for i in range(6):
            await pg.evaluate('()=>{__game.endDay(); __game.nextDay()}'); await pg.wait_for_timeout(150)
            vals.append(await pg.evaluate('()=>__game.singleValue("75")'))
        hist = await pg.evaluate('()=>Object.keys(__game.S.mkHist).length')
        check('Tendencia: flecha y gráfica en el álbum, el precio se mueve por días', n>=3 and len(set(vals))>=3 and hist>=6, f'({n} gráficas, valores {vals}, días guardados {hist})')
        await pg.evaluate('()=>{const S=__game.S; S.mesa=[{id:"120",price:3}]; __game.openPhone("mesa")}'); await pg.wait_for_timeout(300)
        check('Tendencia también en la mesa de sueltas', await pg.evaluate('()=>document.querySelectorAll("#phoneBody .tend").length')>=1)
        await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        # --- Card Show: puesto con reventa, % y monto escrito
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.level=5; S.money=900; S.floorBoxes=[{type:"origen",count:10},{type:"origen",count:10}];
          S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{origen:1},sobres:{},sueltas:["3"],gradeadas:[]}}; g.entrarShow()}'''); await pg.wait_for_timeout(400)
        await pg.evaluate('()=>__game.abrirPuesto(0)'); await pg.wait_for_timeout(300)
        info = await pg.evaluate('()=>document.getElementById("trInfo").innerText')
        pide = await pg.evaluate('()=>{const t=__game.show.vend[0].items.find(x=>!x.vendido); return t.pide}')
        await pg.screenshot(path='/tmp/shots/B_puesto.png')
        await pg.click('[data-pc="pct"][data-p="-10"]'); await pg.wait_for_timeout(200)
        lbl = await pg.evaluate('()=>document.querySelector(\'[data-pc="ofrece"]\').textContent')
        esp = max(0.5, round(pide*0.9*2)/2)
        await pg.fill('[data-reg-in]', '3'); await pg.wait_for_timeout(150)
        lbl2 = await pg.evaluate('()=>document.querySelector(\'[data-pc="ofrece"]\').textContent')
        check('Puesto: muestra reventa (tienda y show), botones de % y monto escrito', 'tu tienda' in info and 'aquí' in info and lbl==f'Ofrecer ${esp:g}' and (lbl2=='Ofrecer $3' or pide<3), f'({lbl} esperado ${esp:g} · {lbl2} · "{info[-70:]}")')
        await pg.evaluate('()=>document.getElementById("trCerrar").click()')
        # venta
        for i in range(80):
            await pg.wait_for_timeout(400)
            if await pg.evaluate('()=>__game.show.gente.some(v=>v.state==="espera")'): break
        await pg.evaluate('()=>__game.atenderStand()'); await pg.wait_for_timeout(300)
        info = await pg.evaluate('()=>document.getElementById("trInfo").innerText')
        of = await pg.evaluate('()=>{const v=__game.show.gente.find(v=>v.state==="espera"); return v&&v.trato.oferta}')
        await pg.screenshot(path='/tmp/shots/B_venta.png')
        await pg.click('[data-tr="pct"][data-p="20"]'); await pg.wait_for_timeout(200)
        lbl = await pg.evaluate('()=>document.querySelector(\'[data-tr="pide"]\').textContent')
        esp = max(0.5, round(of*1.2*2)/2) if of else None
        check('Venta: muestra en cuánto revender y % sobre su oferta', 'En tu tienda' in info and 'suelen pagar' in info and lbl==f'Pedir ${esp:g}', f'({lbl} esperado ${esp} · "{info[:90]}")')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
