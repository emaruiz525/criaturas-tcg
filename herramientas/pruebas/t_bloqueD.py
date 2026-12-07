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
        await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.level=5; S.money=900; __game.save()}')
        # de día con clientes: no deja
        await pg.evaluate('()=>{const g=__game; g.S.shelves[0]={type:"origen",count:16}; g.spawn()}'); await pg.wait_for_timeout(300)
        await pg.evaluate('()=>__game.entrarAcomodo()'); await pg.wait_for_timeout(200)
        check('Con clientes en la tienda no deja acomodar', not await pg.evaluate('()=>__game.acomodo.activo'))
        # de noche
        await pg.evaluate('()=>__game.endDay()'); await pg.wait_for_timeout(300); await pg.click('#prepNoche'); await pg.wait_for_timeout(1500)
        vis = await pg.evaluate('()=>!document.getElementById("acoNoche").hidden')
        await pg.click('#acoNoche'); await pg.wait_for_timeout(300)
        check('De noche aparece «Acomodar muebles» y entra al modo', vis and await pg.evaluate('()=>__game.acomodo.activo') and await pg.evaluate('()=>!document.getElementById("acoBar").hidden'))
        await pg.evaluate('()=>{__game.tp(-3.2,-2.3); __game.setLook(0,-0.35)}'); await pg.wait_for_timeout(400)
        lbl = await pg.evaluate('()=>document.getElementById("actLabel").textContent')
        await pg.evaluate('()=>__game.act()'); await pg.wait_for_timeout(300)
        check('Mirando un estante: «Mover este estante» y lo levanta', 'Mover' in lbl and await pg.evaluate('()=>__game.acomodo.i')==0, lbl)
        await pg.screenshot(path='/tmp/shots/D_tomar.png')
        # lugar inválido: la fila de la caja
        await pg.evaluate('()=>{__game.tp(2,3.4); __game.setLook(0,-0.3)}'); await pg.wait_for_timeout(500)
        inval = await pg.evaluate('()=>__game.acomodo.valido')
        await pg.screenshot(path='/tmp/shots/D_rojo.png')
        dis = await pg.evaluate('()=>document.getElementById("acoColocar").disabled')
        check('En la fila de la caja sale en rojo y no deja colocar', not inval['ok'] and dis, inval.get('por'))
        # lugar válido girado: pared izquierda, mirando a la derecha (rot 1)
        await pg.evaluate('()=>__game.girarAcomodo()')
        await pg.evaluate('()=>{__game.tp(-3.8,-3.1); __game.setLook(Math.PI/2,-0.3)}'); await pg.wait_for_timeout(500)
        v = await pg.evaluate('()=>__game.acomodo.valido')
        await pg.screenshot(path='/tmp/shots/D_verde.png')
        await pg.evaluate('()=>__game.colocarAcomodo()'); await pg.wait_for_timeout(300)
        pos = await pg.evaluate('()=>__game.S.shelfPos && __game.S.shelfPos[0]')
        front = await pg.evaluate('()=>{const f=__game.shelves[0].front; return [f.x,f.z]}')
        check('Lo gira y lo coloca en un lugar libre (frente hacia el pasillo)', v['ok'] and pos and pos[2]==1 and front[0] > pos[0]+1, f'{pos} frente {front} {v}')
        # no se encima con otro estante
        await pg.evaluate('()=>{__game.tp(1.2,-2.3); __game.setLook(0,-0.35)}'); await pg.wait_for_timeout(400)
        print('   objetivo:', await pg.evaluate('()=>JSON.stringify(__game.target)'), await pg.evaluate('()=>document.getElementById("actLabel").textContent'))
        await pg.evaluate('()=>__game.act()'); await pg.wait_for_timeout(200)
        i2 = await pg.evaluate('()=>__game.acomodo.i')
        await pg.evaluate('()=>{__game.tp(pos=>0,0)}') if False else None
        enc = await pg.evaluate('(p)=>__game.validarLugar(p[0],p[1],p[2],1)', pos)
        await pg.evaluate('()=>{document.getElementById("acoCancelar").click(); document.getElementById("acoSalir").click()}'); await pg.wait_for_timeout(200)
        check('No deja encimar un estante sobre otro', i2==1 and not enc['ok'], f"{enc.get('por')} i2={i2}")
        # recargar conserva
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(700)
        x = await pg.evaluate('()=>{const g=__game.shelves[0].group; return [g.position.x,g.position.z,__game.shelves[0].rot]}')
        check('Al recargar, el estante sigue donde lo pusiste', abs(x[0]-pos[0])<0.01 and abs(x[1]-pos[1])<0.01 and x[2]==1, str(x))
        # comprar estante extra y que los clientes lo usen
        await pg.click('#abrirDia', force=True); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{__game.S.money=900; __game.openPhone("tienda")}'); await pg.wait_for_timeout(300)
        await pg.evaluate('()=>document.querySelector(\'[data-buy="estante:5"]\').click()'); await pg.wait_for_timeout(400)
        await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        ok5 = await pg.evaluate('()=>!!__game.shelves[5] && __game.validarLugar(__game.S.shelfPos[5][0],__game.S.shelfPos[5][1],__game.S.shelfPos[5][2],5).ok')
        await pg.evaluate('()=>{const g=__game,S=g.S; S.shelves.forEach((s,i)=>{s.count=0;s.type=null}); S.shelves[5]={type:"origen",count:16}; S.prices.origen=4; g.day.spawnTimer=999; g.spawn()}')
        sh = await pg.evaluate('()=>__game.customers[__game.customers.length-1].shelf')
        for i in range(40):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('()=>__game.S.shelves[5].count<16'): break
        await pg.screenshot(path='/tmp/shots/D_extra.png')
        check('Estante extra comprado: se pone en lugar libre y los clientes compran ahí', ok5 and sh==5 and await pg.evaluate('()=>__game.S.shelves[5].count<16'), f'(cliente fue al {sh}, quedan {await pg.evaluate("()=>__game.S.shelves[5].count")})')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
