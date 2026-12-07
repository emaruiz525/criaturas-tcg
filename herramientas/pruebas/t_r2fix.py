import asyncio, sys, json
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}); pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        async def nueva():
            await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
            await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true}')
        # B6: recargar con clientes cargando sobres
        await nueva()
        await pg.evaluate('()=>{const g=__game,S=g.S; S.shelves[0]={type:"origen",count:16}; g.day.spawnTimer=999; for(let i=0;i<4;i++) g.spawn()}')
        for i in range(60):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('()=>__game.customers.some(c=>c.items.length)'): break
        total = await pg.evaluate('()=>__game.S.floorBoxes.reduce((a,b)=>a+b.count,0)+__game.S.shelves.reduce((a,s)=>a+s.count,0)+__game.customers.flatMap(c=>c.items).reduce((a,it)=>a+(it.n||0),0)')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        despues = await pg.evaluate('()=>__game.S.shelves.reduce((a,s)=>a+s.count,0)+__game.S.floorBoxes.reduce((a,b)=>a+b.count,0)')
        check('B6. Recargar no pierde los sobres que traían los clientes', despues == total, f'(antes {total}, después {despues})')
        # B7: código con valores absurdos
        code = await pg.evaluate('''()=>btoa(JSON.stringify(Object.assign({}, __game.S, {level:999, money:1e300, floorBoxes:[{type:"origen",count:1000000}]})))''')
        await pg.evaluate('(c)=>__game.importarCodigo(c)', code); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        v = await pg.evaluate('()=>({l:__game.S.level, m:__game.S.money, c:__game.S.floorBoxes.map(b=>b.count)})')
        check('B7. Un código absurdo se corrige al cargar', v['l']<=40 and v['m']<=1e6 and max(v['c'] or [0])<=20, json.dumps(v))
        # B8: recargar a media ronda del torneo cuenta como retiro
        await nueva()
        await pg.evaluate('()=>{const g=__game,S=g.S; S.level=6; S.money=900; S.binder={"3":1,"6":1,"9":1,"12":1,"15":1,"18":1}; g.buy("amp"); g.buy("mesaJuego"); g.organizarTorneo(); g.jugarTorneo()}'); await pg.wait_for_timeout(400)
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        st = await pg.evaluate('()=>({hecho:__game.S.torneoHecho, ronda:__game.S.torneoRonda})')
        await pg.evaluate('()=>__game.jugarTorneo()'); await pg.wait_for_timeout(300)
        check('B8. Recargar a media ronda del torneo = retiro (no se repite)', st['hecho'] is True and await pg.evaluate('()=>!__game.duel'), json.dumps(st))
        # N1: doble clic en Vender ya
        await pg.evaluate('()=>{const S=__game.S; S.gradeListas=[{id:"3",grade:8,value:10},{id:"6",grade:9,value:20}]}'); await pg.wait_for_timeout(2300)
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{document.getElementById("grVender").click(); document.getElementById("grVender").click()}'); await pg.wait_for_timeout(200)
        check('N1. Doble clic en "Vender ya" vende solo una', await pg.evaluate('()=>__game.S.gradeListas.length')==1 and abs(await pg.evaluate('()=>__game.S.money')-m0-5.5)<0.01, f"(+${await pg.evaluate('()=>__game.S.money')-m0})")
        # Cobrar con caja en las manos
        await nueva()
        await pg.evaluate('()=>{const g=__game,S=g.S; S.shelves[0]={type:"origen",count:16}; g.day.spawnTimer=999; g.spawn(); g.spawn()}')
        for i in range(80):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('()=>__game.queue[0]&&__game.queue[0].state==="queue"'): break
        await pg.evaluate('()=>{__game.player.carrying={type:"origen",count:5}}')
        lleva = await pg.evaluate('()=>!!__game.player.carrying')
        await pg.evaluate('()=>{const g=__game; g.tp(6.2,1); g.setLook(Math.PI/2,-0.2)}'); await pg.wait_for_timeout(500)
        lbl = await pg.evaluate('()=>document.getElementById("actLabel").textContent')
        m0 = await pg.evaluate('()=>__game.S.money'); await pg.evaluate('()=>__game.act()'); await pg.wait_for_timeout(300)
        cobro = await pg.evaluate('()=>!!__game.cobro') ; m1 = await pg.evaluate('()=>__game.S.money')
        print('   debug:', lleva, lbl, cobro, m0, m1, await pg.evaluate('()=>!!__game.player.carrying'))
        check('Cobrar con una caja en las manos', lleva and lbl.startswith('Cobrar') and (cobro or m1>m0) and await pg.evaluate('()=>!!__game.player.carrying'), f'(etiqueta "{lbl}")')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
