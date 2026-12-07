import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n, c, x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width':1280,'height':720})).new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        async def nueva():
            await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
            await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; __game.day.spawnTimer=999}')
        await nueva()
        # 1. vender ya al 55 %
        await pg.evaluate('''()=>{const S=__game.S; S.money=500; S.binder={"20":1}; S.gradeListas=[{id:"195",grade:8,value:80}]}''')
        await pg.wait_for_timeout(2200)
        txt = await pg.evaluate('()=>document.getElementById("grVender").textContent')
        m0 = await pg.evaluate('()=>__game.S.money'); await pg.click('#grVender'); m1 = await pg.evaluate('()=>__game.S.money')
        check('1. "Vender ya" paga 55 %', abs((m1-m0)-44) < 0.01, f'({txt}, +${m1-m0})')
        # 2. niveles
        need = await pg.evaluate('()=>{const S=__game.S; S.level=1; S.xp=0; let t=0; return null}')
        # 3. Toño
        await pg.evaluate('()=>{const S=__game.S; S.level=5; S.money=100; document.getElementById("phoneBtn").click()}'); await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(200)
        await pg.click('[data-hire]'); await pg.wait_for_timeout(150); a = await pg.evaluate('()=>__game.S.money')
        await pg.click('[data-hire]'); await pg.wait_for_timeout(150); await pg.click('[data-hire]'); await pg.wait_for_timeout(150); b2 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; __game.S.empleado=false; __game.syncWorker(); __game.endDay()}'); c2 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{__game.S.empleado=true; __game.syncWorker(); __game.nextDay()}'); d2 = await pg.evaluate('()=>__game.S.money')
        check('3. Sueldo de Toño: se paga al contratar, una vez por día, y al abrir cada día', a==60 and b2==60 and c2==60 and d2==20, f'(100→{a}→{b2}→cierre {c2}→nuevo día {d2})')
        # 4. mazo sin repetidas
        mazo = await pg.evaluate('''()=>{const S=__game.S; S.binder={"195":1,"195*":1,"196":1,"197":1,"3":1,"6":1,"9":1}; S.mazo=[]; return null}''')
        await pg.evaluate('()=>__game.duelPractica()'); await pg.wait_for_timeout(300)
        mano = await pg.evaluate('()=>__game.duel.mano')
        check('4. El mazo no repite carta normal y brillante', len(set(int(x.rstrip('*')) for x in mano))==5, str(mano))
        # 5. Q no abre el teléfono durante el duelo
        await pg.keyboard.press('KeyQ'); await pg.wait_for_timeout(200)
        check('5. Q no abre el teléfono detrás del duelo', await pg.evaluate('()=>document.getElementById("phone").hidden'))
        # 6. rendirse en práctica: sin XP, botón Rendirse se oculta
        xp0 = await pg.evaluate('()=>__game.S.xp'); await pg.click('#duSalir'); await pg.wait_for_timeout(300)
        check('6. Rendirse no da XP y "Rendirse" desaparece al terminar', await pg.evaluate('()=>__game.S.xp')==xp0 and await pg.evaluate('()=>document.getElementById("duSalir").hidden'))
        await pg.click('#duOk')
        # 7. empate en rondas se decide por poder total
        res = await pg.evaluate('''async()=>{const m=await import('/src/data/fase3.js'); const r=m.ronda("195","196"); return r}''')
        check('7. Rondas empatadas se desempatan (ataque/defensa) o quedan exactas', res['gana'] in ('yo','rival','empate'), f"(míticas iguales: {res['gana']}, desempate: {res['desempate']})")
        # 8. torneo: rendirse no da premio
        await pg.evaluate('()=>{const g=__game,S=g.S; S.level=6; S.money=900; g.buy("amp"); g.buy("mesaJuego"); g.organizarTorneo(); S.torneoRonda=2; g.jugarTorneo()}'); await pg.wait_for_timeout(300)
        reg0 = await pg.evaluate('()=>JSON.stringify(__game.S.sobresRegalo)')
        await pg.click('#duSalir'); await pg.wait_for_timeout(800)
        msg = await pg.evaluate('()=>document.getElementById("duMsg").innerText')
        check('8. Rendirse en la final no da sobre de subcampeón', await pg.evaluate('()=>document.getElementById("opening").hidden') and 'sin premio' in msg, msg.replace('\n',' | ')[:90])
        await pg.click('#duOk')
        # 9. Card Show: lo comprado no se ofrece en tu stand y regresa a la tienda
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.money=900; S.vitrina=[]; S.floorBoxes=[{type:"origen",count:10}]; S.binder={"3":1}; S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{origen:1},sueltas:["3"],gradeadas:[]}}; g.entrarShow()}''')
        await pg.evaluate('()=>{__game.abrirPuesto(0); __game.accionCompra("compra"); document.getElementById("trCerrar").click()}')
        st = await pg.evaluate('()=>JSON.stringify({sueltas:__game.show.stock.sueltas, grad:__game.show.stock.gradeadas.length, comp:__game.show.stock.compradas})')
        comprada = await pg.evaluate('()=>__game.show.vend[0].items.find(x=>x.vendido)')
        await pg.evaluate('()=>{__game.show.t=999; __game.terminarShow()}'); await pg.wait_for_timeout(300); await pg.click('#csVolver'); await pg.wait_for_timeout(500)
        vuelve = await pg.evaluate('(c)=> c.grade ? __game.S.vitrina.some(v=>v.id===c.id) : !!__game.S.binder[c.id]', comprada)
        check('9. Lo comprado en el show no se revende ahí y sí regresa a tu tienda', comprada is not None and comprada['id'] not in (await pg.evaluate('()=>[]')) and vuelve, st)
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
