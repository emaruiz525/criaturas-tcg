import asyncio, json, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload()
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.tutorial=5; S.racha.cobrado=true; S.money=1500; S.level=3; g.day.spawnTimer=999;
          S.floorBoxes=[{type:"origen",count:10},{type:"origen",count:10},{type:"premium",count:10}];
          S.binder={"3":2,"6":1,"75":1,"9":1,"12":2,"30":1}; S.vitrina=[{id:"3",grade:9,value:15},{id:"75",grade:8,value:64}];
          g.endDay(); g.nextDay(); }''')
        await pg.wait_for_timeout(3200)
        print('invitación:', await pg.evaluate('()=>JSON.stringify(__game.S.cs)'))
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200); await pg.evaluate('()=>__game.openPhone("show")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f5_invitacion.png')
        await pg.click('[data-csins]'); await pg.wait_for_timeout(300)
        for sel in ['[data-csc="origen"][data-d="1"]','[data-csc="origen"][data-d="1"]','[data-csc="premium"][data-d="1"]','[data-csg="0"]','[data-csg="1"]','[data-css="3"]','[data-css="75"]']:
            await pg.evaluate(f'''()=>document.querySelector('{sel}').click()'''); await pg.wait_for_timeout(120)
        print('maleta:', await pg.evaluate('()=>JSON.stringify(__game.S.cs.maleta)'))
        await pg.screenshot(path='/tmp/shots/f5_maleta.png')
        # avanzar al día del show
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; const g=__game; g.endDay(); g.nextDay(); g.endDay(); g.nextDay();}'); await pg.wait_for_timeout(1200)
        print('modal hoy:', await pg.evaluate('()=>!document.getElementById("csHoy").hidden'), await pg.evaluate('()=>document.getElementById("csHoyTxt").innerText'))
        await pg.click('#csIr'); await pg.wait_for_timeout(1500)
        print('modo:', await pg.evaluate('()=>__game.modo'), '| stock:', await pg.evaluate('()=>JSON.stringify(__game.show.stock)'), '| bodega:', await pg.evaluate('()=>JSON.stringify(__game.S.floorBoxes)'))
        await pg.screenshot(path='/tmp/shots/f5_llegada.png')
        await pg.evaluate('()=>{__game.tp(0,7.5); __game.setLook(0,0.05)}'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/shots/f5_salon.png')
        await pg.evaluate('()=>{__game.tp(0,-6.6); __game.setLook(Math.PI,-0.12)}')
        ventas=0; tratos=0
        for i in range(120):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('()=>__game.show.fin'): break
            esp = await pg.evaluate('()=>__game.show.gente.filter(v=>v.state==="espera").length')
            if esp and await pg.evaluate('()=>document.getElementById("trato").hidden'):
                await pg.evaluate('()=>__game.atenderStand()'); await pg.wait_for_timeout(200); tratos+=1
                if tratos==1: await pg.screenshot(path='/tmp/shots/f5_regateo.png')
                # pedir más dos veces, luego aceptar
                for k in range(3):
                    if await pg.evaluate('()=>document.getElementById("trato").hidden'): break
                    await pg.evaluate('()=>{__game.accionVenta("mas");__game.accionVenta("mas");__game.accionVenta("pide")}'); await pg.wait_for_timeout(250)
                    if tratos==1 and k==0: await pg.screenshot(path='/tmp/shots/f5_regateo2.png')
                if not await pg.evaluate('()=>document.getElementById("trato").hidden') and await pg.evaluate('()=>!!document.querySelector("[data-tr=acepta]")'):
                    await pg.evaluate('()=>__game.accionVenta("acepta")')
                await pg.wait_for_timeout(1400)
            if i==20:
                # comprar en un puesto con regateo
                await pg.evaluate('()=>__game.abrirPuesto(0)'); await pg.wait_for_timeout(300)
                await pg.screenshot(path='/tmp/shots/f5_puesto.png')
                await pg.evaluate('()=>{for(let k=0;k<6;k++)__game.accionCompra("menos"); __game.accionCompra("ofrece")}'); await pg.wait_for_timeout(200)
                print('puesto:', await pg.evaluate('()=>document.getElementById("trMsg").innerText'))
                await pg.screenshot(path='/tmp/shots/f5_puesto2.png')
                await pg.evaluate('()=>__game.accionCompra("compra")'); await pg.wait_for_timeout(200)
                print('compra:', await pg.evaluate('()=>document.getElementById("trMsg").innerText'))
                await pg.evaluate('()=>document.getElementById("trCerrar").click()')
            if i==40:
                await pg.evaluate('()=>{__game.tp(-2,-1); __game.setLook(Math.PI*0.95,0.0)}'); await pg.wait_for_timeout(600)
                await pg.screenshot(path='/tmp/shots/f5_gente.png')
                await pg.evaluate('()=>{__game.tp(0,-6.6); __game.setLook(Math.PI,-0.12)}')
            if i==60: await pg.evaluate('()=>{__game.show.t=999}')
        print('tratos:', tratos, '| ventas:', await pg.evaluate('()=>JSON.stringify(__game.show.ventas)'))
        await pg.wait_for_timeout(800)
        print('resumen visible:', await pg.evaluate('()=>!document.getElementById("csRes").hidden'))
        print(await pg.evaluate('()=>document.getElementById("csResBody").innerText.replace(/\\n/g," | ")'))
        await pg.screenshot(path='/tmp/shots/f5_resumen.png')
        await pg.click('#csVolver'); await pg.wait_for_timeout(1000)
        print('de vuelta:', await pg.evaluate('()=>JSON.stringify({modo:__game.modo, dia:__game.S.day, cajas:__game.S.floorBoxes.map(b=>b.type+b.count), vit:__game.S.vitrina.length, rep:__game.S.rep, cs:__game.S.cs, prox:__game.S.csProxima})'))
        print('errores', errs); await b.close()
asyncio.run(main())
