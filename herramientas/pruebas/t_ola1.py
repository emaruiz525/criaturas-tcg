import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(nombre, cond, extra=''):
    OK.append(cond); print(('✅' if cond else '❌'), nombre, extra)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
        async def nueva():
            await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
            await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; __game.day.spawnTimer=999}')
        # 1. importar código
        await nueva(); await pg.evaluate('()=>{__game.S.money=1935; __game.S.day=5; __game.save()}')
        code = await pg.evaluate('()=>__game.exportarCodigo()')
        await nueva(); await pg.evaluate('()=>{__game.S.money=120; __game.save()}')
        await pg.evaluate('(c)=>__game.importarCodigo(c)', code); await pg.evaluate('()=>__game.save()')  # el guardado automático no debe pisarla
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        check('1. Importar código carga la partida', await pg.evaluate('()=>__game.S.money')==1935 and await pg.evaluate('()=>__game.S.day')==5, f"(dinero {await pg.evaluate('()=>__game.S.money')})")
        # 2. doble entrada al show
        await nueva()
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.level=3; S.money=900; S.floorBoxes=[{type:"origen",count:10},{type:"origen",count:10},{type:"origen",count:10}];
          S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{origen:1},sueltas:[],gradeadas:[]}}; g.entrarShow()}''')
        antes = await pg.evaluate('()=>__game.S.floorBoxes.length')
        await pg.evaluate('()=>{__game.mostrarHoyShow(); __game.entrarShow()}'); await pg.wait_for_timeout(200)
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200); await pg.evaluate('()=>__game.openPhone("show")'); await pg.wait_for_timeout(200)
        txt = await pg.evaluate('()=>document.getElementById("phoneBody").innerText')
        check('2. No se puede entrar dos veces al Card Show', antes==2 and await pg.evaluate('()=>__game.S.floorBoxes.length')==2 and await pg.evaluate('()=>__game.show.stock.sobres.origen')==10 and 'Estás en' in txt and 'Ir al Card Show' not in txt and await pg.evaluate('()=>document.getElementById("csHoy").hidden'))
        await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        # 3. venta a un cliente que ya se fue
        for i in range(80):
            await pg.wait_for_timeout(400)
            if await pg.evaluate('()=>__game.show.gente.some(v=>v.state==="espera")'): break
        await pg.evaluate('()=>__game.atenderStand()'); await pg.wait_for_timeout(200)
        dinero = await pg.evaluate('()=>__game.S.money')
        for k in range(6):
            await pg.evaluate('()=>{for(let j=0;j<30;j++)__game.accionVenta("mas"); __game.accionVenta("pide")}'); await pg.wait_for_timeout(150)
        await pg.evaluate('()=>{__game.accionVenta("acepta"); __game.accionVenta("pide")}'); await pg.wait_for_timeout(1600)
        check('3. No se puede vender a quien ya se fue', await pg.evaluate('()=>__game.S.money')==dinero and not [e for e in errs if 'PAGEERR' in e], f"(dinero {dinero} → {await pg.evaluate('()=>__game.S.money')})")
        # 8. compra accidental en puestos
        await pg.evaluate('()=>__game.abrirPuesto(0)'); await pg.wait_for_timeout(200)
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{__game.accionCompra("compra"); __game.accionCompra("compra"); __game.accionCompra("compra")}'); await pg.wait_for_timeout(200)
        vend = await pg.evaluate('()=>__game.show.vend[0].items.filter(x=>x.vendido).length')
        await pg.evaluate('()=>{for(let j=0;j<40;j++) __game.accionCompra("mas")}')
        await pg.screenshot(path='/tmp/shots/ola1_puesto.png')
        check('8. Tres toques en Comprar = una sola compra', vend==1, f"(compradas {vend}, dinero {m0} → {await pg.evaluate('()=>__game.S.money')})")
        await pg.evaluate('()=>document.getElementById("trCerrar").click()')
        # 4. avisos encima del teléfono
        await nueva()
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200); await pg.evaluate('()=>__game.openPhone("juego")'); await pg.wait_for_timeout(200)
        await pg.click('[data-practica]'); await pg.wait_for_timeout(400)
        z = await pg.evaluate('''()=>{const t=document.querySelector('#toasts .toast'); if(!t) return null; const r=t.getBoundingClientRect(); const ph=document.querySelector('#phone .phoneCase'); return {z:getComputedStyle(document.getElementById('toasts')).zIndex, txt:t.textContent, padre:document.getElementById('toasts').parentElement.tagName}}''')
        await pg.screenshot(path='/tmp/shots/ola1_aviso.png')
        check('4. El aviso se ve encima del teléfono', bool(z) and z['z']=='60' and z['padre']=='BODY', f"({z and z['txt'][:60]})")
        await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        # 5. misiones se cobran solas al cerrar el día
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>Object.assign(__game.day.stats,{packs:99,served:99,exact:99,income:9999,abiertos:99,singles:99,gradeados:9,duelosGanados:9,partidas:9})'); await pg.wait_for_timeout(1500)
        await pg.evaluate('()=>__game.endDay()'); await pg.wait_for_timeout(300)
        res = await pg.evaluate('()=>document.getElementById("sumBody").innerText')
        check('5. Misiones cumplidas se cobran al cerrar', await pg.evaluate('()=>__game.S.misiones.lista.every(m=>m.cobrada)') and await pg.evaluate('()=>__game.S.money') > m0 and 'sola' in res, f"(dinero {m0} → {await pg.evaluate('()=>__game.S.money')})")
        await pg.screenshot(path='/tmp/shots/ola1_resumen.png')
        await pg.evaluate('()=>__game.nextDay()')
        # 6. invitación inscrita vencida
        await pg.evaluate('()=>{const S=__game.S; S.level=3; S.cs={id:"local",dia:S.day-1,inscrito:true,maleta:{cajas:{},sueltas:[],gradeadas:[]}}; __game.revisarInvitacion(false)}'); await pg.wait_for_timeout(300)
        check('6. Invitación vencida se limpia aunque estuvieras inscrito', await pg.evaluate('()=>__game.S.cs===null || __game.S.cs.dia>__game.S.day-1'))
        # 7. el día del show la tienda espera
        await pg.evaluate('()=>{const S=__game.S; S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{},sueltas:[],gradeadas:[]}}; __game.day.spawnTimer=0.1; __game.mostrarHoyShow()}')
        t0 = await pg.evaluate('()=>__game.day.t'); await pg.wait_for_timeout(3000)
        t1 = await pg.evaluate('()=>__game.day.t'); cl = await pg.evaluate('()=>__game.customers.length')
        check('7. Con «¡Hoy es el Card Show!» abierto, la tienda no avanza', abs(t1-t0) < 0.01 and cl == 0, f"(reloj {t0:.1f}→{t1:.1f}, clientes {cl})")
        print('errores', [e for e in errs]); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
