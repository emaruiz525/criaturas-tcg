import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:4191/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
        await pg.goto(URL); await pg.fill('#shopName','Tienda de JL'); await pg.click('#startBtn'); await pg.wait_for_timeout(800); await pg.evaluate('()=>{if(__game.S&&__game.S.racha)__game.S.racha.cobrado=true}')
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.money=900; S.level=5; S.shelves[0]={type:"origen",count:16}; S.shelves[1]={type:"origen",count:4}; S.binder={"3":2,"75":1,"115":1,"10":3}}')
        # vista: letrero con logo, mural, pósters
        await pg.evaluate('()=>{__game.tp(1.5,2.6); __game.setLook(0.25,0.18)}'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/tmp/shots/f2_mural.png')
        await pg.evaluate('()=>{__game.tp(-4.2,1.5); __game.setLook(Math.PI*0.62,0.05)}'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/shots/f2_cajas_poster.png')
        # mesa: poner 3 cartas
        for k in ['3','75','10']: await pg.evaluate(f'()=>__game.addToMesa("{k}")')
        print('mesa:', await pg.evaluate('()=>JSON.stringify(__game.S.mesa)'))
        # empleado
        await pg.evaluate('()=>{__game.S.empleado=true; __game.syncWorker(); __game.S.floorBoxes.push({type:"origen",count:10})}')
        # clientes
        for i in range(6): await pg.evaluate('()=>__game.spawn()')
        await pg.evaluate('()=>{__game.tp(3.2,0.2); __game.setLook(0,-0.35)}'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='/tmp/shots/f2_mesa.png')
        # ir a la caja y cobrar varios
        await pg.evaluate('()=>{__game.tp(6.2,1); __game.setLook(Math.PI/2,-0.2)}')
        cobros=0; tarjetas=0; antes=await pg.evaluate('()=>__game.S.money')
        for it in range(40):
            await pg.wait_for_timeout(700)
            st = await pg.evaluate('()=>({q:__game.queue.map(c=>c.state), cobro:!!__game.cobro})')
            if st['cobro']:
                if cobros==0: await pg.screenshot(path='/tmp/shots/f2_cobro_vacio.png')
                ch = await pg.evaluate('()=>__game.cobro.change')
                # dar el cambio exacto con el menor número de billetes/monedas
                await pg.evaluate('''(ch)=>{let r=Math.round(ch*100)/100; for(const d of [200,100,50,20,10,5,2,1,0.5]){while(r>=d-1e-9){__game.giveDenom(d); r=Math.round((r-d)*100)/100;}}}''', ch)
                if cobros==0: await pg.screenshot(path='/tmp/shots/f2_cobro_listo.png')
                await pg.evaluate('()=>__game.confirmCobro()'); cobros+=1
            elif st['q'] and st['q'][0]=='queue':
                m0=await pg.evaluate('()=>__game.S.money'); await pg.evaluate('()=>__game.act()')
                if not await pg.evaluate('()=>!!__game.cobro'): tarjetas+=1
            if cobros>=3: break
        s = await pg.evaluate('()=>__game.day.stats')
        print('cobros en efectivo:',cobros,'tarjeta:',tarjetas,'| stats:',json.dumps(s))
        print('dinero:', antes, '->', await pg.evaluate('()=>__game.S.money'))
        print('mesa ahora:', await pg.evaluate('()=>__game.S.mesa.length'), '| estantes:', await pg.evaluate('()=>JSON.stringify(__game.S.shelves.map(x=>x.count))'), '| empleado:', await pg.evaluate('()=>__game.worker&&__game.worker.state'))
        await pg.evaluate('()=>{__game.tp(-1.5,1.8); __game.setLook(Math.PI*0.8,-0.15)}'); await pg.wait_for_timeout(600)
        await pg.screenshot(path='/tmp/shots/f2_empleado.png')
        # mercado: siguiente día
        m1 = await pg.evaluate('()=>JSON.stringify(__game.S.market)')
        await pg.evaluate('()=>__game.endDay()'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/shots/f2_resumen.png')
        await pg.evaluate('()=>__game.nextDay()'); await pg.wait_for_timeout(300)
        print('mercado:', m1, '->', await pg.evaluate('()=>JSON.stringify(__game.S.market)'), 'sueltas', await pg.evaluate('()=>__game.S.cardMk'))
        await pg.click('#phoneBtn', force=True); await pg.evaluate('()=>__game.openPhone("precios")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f2_precios.png')
        await pg.evaluate('()=>__game.openPhone("mesa")'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/shots/f2_tab_mesa.png')
        print('errores', errs); await b.close()
asyncio.run(main())
