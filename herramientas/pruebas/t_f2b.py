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
        # partida vieja (3 estantes) para probar la migración
        await pg.goto(URL)
        await pg.evaluate('''()=>localStorage.setItem('criaturasTCG_tienda_save', JSON.stringify({shopName:'Tienda de JL',money:2000,xp:0,level:5,day:3,prices:{origen:5,premium:14},shelves:[{type:'origen',count:16},{type:'origen',count:16},{type:null,count:0}],floorBoxes:[{type:'origen',count:10},{type:'origen',count:10},{type:'origen',count:10}],binder:{},grading:[],vitrina:[],tutorial:5,setVer:1,market:{origen:5,premium:14},prevMarket:{origen:5,premium:14},cardMk:1,mesa:[],empleado:false}))''')
        await pg.goto(URL); await pg.click('#startBtn'); await pg.wait_for_timeout(1000); await pg.evaluate('()=>{if(__game.S&&__game.S.racha)__game.S.racha.cobrado=true}')
        print('estantes tras migrar:', await pg.evaluate('()=>__game.S.shelves.length'))
        # ver la obra
        await pg.evaluate('()=>{__game.tp(5.9,-3.2); __game.setLook(0,0.05)}'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/shots/f2b_obra.png')
        print('etiqueta obra:', await pg.evaluate('()=>__game.target && __game.target.kind'))
        print('comprar sin nivel:', await pg.evaluate('()=>__game.buy("amp")'))
        print('decor nivel 5:', [await pg.evaluate(f'()=>__game.buy("decor:{d}")') for d in ['tapete','plantas','bocina','banca','neon','figura','sillones']])
        await pg.evaluate('()=>{__game.S.level=6}')
        print('amp:', await pg.evaluate('()=>__game.buy("amp")'), 'shelf3:', await pg.evaluate('()=>__game.buy("shelf:3")'), 'shelf4:', await pg.evaluate('()=>__game.buy("shelf:4")'))
        print('sala decor:', await pg.evaluate('()=>__game.buy("decor:sillones")'), await pg.evaluate('()=>__game.buy("decor:arcade")'))
        print('ambiente:', await pg.evaluate('()=>__game.ambiente()'), 'dinero:', await pg.evaluate('()=>__game.S.money'))
        # caminar hacia la sala por el pasillo
        await pg.evaluate('()=>{__game.tp(5.9,-3.0); __game.setLook(0,0)}')
        await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(2200); await pg.keyboard.up('KeyW')
        print('jugador tras caminar:', await pg.evaluate('()=>[__game.player.pos.x.toFixed(2),__game.player.pos.z.toFixed(2)]'))
        await pg.evaluate('()=>{__game.tp(5.6,-6.2); __game.setLook(Math.PI*0.35,0.02)}'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='/tmp/shots/f2b_sala2.png')
        await pg.evaluate('()=>{__game.tp(-2.5,-6.0); __game.setLook(-Math.PI*0.62,0.0)}'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/shots/f2b_sillones.png')
        await pg.evaluate('()=>{__game.tp(0,-1.0); __game.setLook(Math.PI,0.12)}'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='/tmp/shots/f2b_entrada.png')
        await pg.evaluate('()=>{__game.tp(1.5,1.5); __game.setLook(-0.9,0.05)}'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/shots/f2b_paso.png')
        # surtir sala 2 y vaciar la sala principal para mandar clientes allá
        await pg.evaluate('()=>{const S=__game.S; S.shelves[0].count=0; S.shelves[1].count=0; S.shelves[3]={type:"origen",count:16}; S.shelves[4]={type:"origen",count:3}; S.empleado=true; __game.syncWorker()}')
        for i in range(5): await pg.evaluate('()=>__game.spawn()')
        await pg.evaluate('()=>{__game.tp(6.2,1); __game.setLook(Math.PI/2,-0.2)}')
        vendidos=0; maxz=0; antes=await pg.evaluate('()=>__game.S.money')
        for it in range(70):
            await pg.wait_for_timeout(600)
            st = await pg.evaluate('()=>({q:__game.queue.map(c=>c.state), cobro:!!__game.cobro, minz:Math.min(...__game.customers.map(c=>c.p.group.position.z),0)})')
            maxz=min(maxz, st['minz'])
            if st['cobro']:
                ch = await pg.evaluate('()=>__game.cobro.change')
                await pg.evaluate('''(ch)=>{let r=Math.round(ch*100)/100; for(const d of [200,100,50,20,10,5,2,1,0.5]){while(r>=d-1e-9){__game.giveDenom(d); r=Math.round((r-d)*100)/100;}}}''', ch)
                await pg.evaluate('()=>__game.confirmCobro()'); vendidos+=1
            elif st['q'] and st['q'][0]=='queue':
                await pg.evaluate('()=>{__game.setLook(Math.PI/2,-0.2); __game.act()}'); vendidos+=1
            if it==12: 
                await pg.evaluate('()=>{__game.tp(4.2,-8.0); __game.setLook(Math.PI*0.5,0.0)}'); await pg.wait_for_timeout(300)
                await pg.screenshot(path='/tmp/shots/f2b_clientes_sala2.png')
                await pg.evaluate('()=>{__game.tp(6.2,1); __game.setLook(Math.PI/2,-0.2)}')
        print('clientes más al fondo z=', round(maxz,2), '| ventas:', vendidos, '| estantes sala2:', await pg.evaluate('()=>[__game.S.shelves[3].count,__game.S.shelves[4].count]'), '| dinero', antes, '->', await pg.evaluate('()=>__game.S.money'))
        print('Toño:', await pg.evaluate('()=>__game.worker && __game.worker.state'))
        # teléfono pestaña progreso
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(300)
        await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f2b_tel.png')
        await pg.evaluate('()=>document.getElementById("phoneBody").scrollTop=600'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/shots/f2b_tel2.png')
        # recargar: lo comprado debe seguir
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(800); await pg.evaluate('()=>{if(__game.S&&__game.S.racha)__game.S.racha.cobrado=true}')
        print('tras recargar:', await pg.evaluate('()=>JSON.stringify({amp:__game.S.ampliado, est:__game.S.extraShelves, dec:__game.S.decor.length, sh:__game.shelves.filter(Boolean).length})'))
        print('errores', errs)
        await b.close()
asyncio.run(main())
