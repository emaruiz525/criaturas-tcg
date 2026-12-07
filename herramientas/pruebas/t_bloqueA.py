import asyncio, sys, json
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
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(400)
        r = await pg.evaluate('()=>document.getElementById("startBtn").getBoundingClientRect().toJSON()')
        await pg.screenshot(path='/tmp/shots/A_inicio.png')
        check('Inicio en celular: "Abrir mi tienda" completo y visible', r['bottom'] <= 390 and r['height'] >= 36, f"(y {r['top']:.0f}-{r['bottom']:.0f})")
        await pg.click('#startBtn'); await pg.wait_for_timeout(700)
        check('Empieza mirando hacia la zona amarilla', abs(await pg.evaluate('()=>__game.player.yaw') - 1.68) < 0.01)
        await pg.screenshot(path='/tmp/shots/A_camara.png')
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true}')
        # ✋ fijo
        xs=[]
        for lbl in ['Caja', 'Atender cliente con un texto mucho más largo']:
            await pg.evaluate('(l)=>{document.getElementById("actLabel").textContent=l}', lbl); await pg.wait_for_timeout(50)
            xs.append(await pg.evaluate('()=>document.getElementById("actBtn").getBoundingClientRect().left'))
        check('El botón ✋ no se mueve con el texto', abs(xs[0]-xs[1]) < 1, str(xs))
        # teléfono con apps
        await pg.click('#phoneBtn'); await pg.wait_for_timeout(300)
        n = await pg.evaluate('()=>document.querySelectorAll("#phoneBody .app").length')
        await pg.screenshot(path='/tmp/shots/A_telefono.png')
        vis = await pg.evaluate('()=>[...document.querySelectorAll("#phoneBody .app")].every(a=>{const r=a.getBoundingClientRect(); return r.bottom<=390 && r.right<=844})')
        await pg.click('[data-app="mesa"]'); await pg.wait_for_timeout(200)
        t = await pg.evaluate('()=>document.getElementById("phoneTitle").textContent')
        await pg.click('#phoneBack'); await pg.wait_for_timeout(200)
        check('Teléfono: pantalla de inicio con 10 apps visibles, entrar y regresar', n==10 and vis and 'Mesa' in t and await pg.evaluate('()=>document.querySelectorAll("#phoneBody .app").length')==10, f'({n} apps, título "{t}")')
        # pausa con el teléfono abierto
        await pg.evaluate('()=>{const g=__game; g.S.shelves[0]={type:"origen",count:16}; g.day.spawnTimer=0.1}')
        t0 = await pg.evaluate('()=>__game.day.t'); await pg.wait_for_timeout(2500); t1 = await pg.evaluate('()=>__game.day.t')
        c1 = await pg.evaluate('()=>__game.customers.length')
        await pg.click('#phoneClose'); await pg.wait_for_timeout(2000); t2 = await pg.evaluate('()=>__game.day.t')
        check('Con el teléfono abierto el día se pausa', abs(t1-t0)<0.01 and c1==0 and t2>t1, f'(reloj {t0:.1f}→{t1:.1f}→{t2:.1f})')
        # aviso de estante vacío
        await pg.evaluate('()=>{const g=__game,S=g.S; S.shelves[0]={type:"origen",count:1}; S.shelves[1]={type:null,count:0}; g.day.spawnTimer=999; g.spawn(); g.spawn(); g.spawn()}')
        vio=False
        for i in range(60):
            await pg.wait_for_timeout(500)
            tt = await pg.evaluate('()=>[...document.querySelectorAll(".toast")].map(t=>t.textContent).join("|")')
            if 'Se vació' in tt or 'no había sobres' in tt: vio=True; break
        check('Aviso cuando se vacía un estante o se va un cliente sin producto', vio, tt[:120])
        # fin de día → preparar de noche
        await pg.evaluate('()=>{const g=__game; for(const c of [...g.customers]) {} g.endDay()}'); await pg.wait_for_timeout(300)
        r = await pg.evaluate('()=>document.getElementById("prepNoche").getBoundingClientRect().toJSON()')
        await pg.screenshot(path='/tmp/shots/A_resumen.png')
        check('Resumen: botón "Preparar la tienda" visible sin hacer scroll', r['bottom'] <= 390 and r['top'] > 0, f"(y {r['top']:.0f}-{r['bottom']:.0f})")
        await pg.click('#prepNoche'); await pg.wait_for_timeout(400)
        dia = await pg.evaluate('()=>__game.S.day')
        ok = await pg.evaluate('()=>document.getElementById("summary").hidden && __game.S.noche && !document.getElementById("abrirDia").hidden')
        await pg.evaluate('()=>{const g=__game; g.S.shelves[0]={type:"origen",count:0}; g.player.carrying={type:"origen",count:10}; g.day.spawnTimer=0}')
        lleva = True; surt = 0
        for yaw in [i*0.25 for i in range(26)]:
            await pg.evaluate('(y)=>{const g=__game,f=g.shelves[0].front; g.tp(f.x+Math.sin(y)*1.2, f.z+Math.cos(y)*1.2); g.setLook(y,-0.35)}', yaw); await pg.wait_for_timeout(120)
            if await pg.evaluate('()=>__game.target&&__game.target.kind==="shelf"'):
                await pg.evaluate('()=>__game.act()'); await pg.wait_for_timeout(200); surt = await pg.evaluate('()=>__game.S.shelves.reduce((a,x)=>a+x.count,0)'); break
        await pg.wait_for_timeout(2500); cl = await pg.evaluate('()=>__game.customers.filter(c=>c.state!=="leave").length')
        await pg.screenshot(path='/tmp/shots/A_noche.png')
        clock = await pg.evaluate('()=>document.getElementById("clock").textContent')
        check('De noche se puede resurtir sin clientes', ok and lleva and surt > 0 and cl == 0 and 'Cerrado' in clock, f'(cargó {lleva}, estante {surt}, clientes {cl}, "{clock}")')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        check('Recargar de noche sigue de noche', await pg.evaluate('()=>__game.S.noche && !document.getElementById("abrirDia").hidden'))
        print('   debug encima:', await pg.evaluate('()=>{const r=document.getElementById("abrirDia").getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return (e&&(e.id||e.className))+" dia "+__game.S.day}'))
        await pg.click('#abrirDia', force=True); await pg.wait_for_timeout(500)
        print('   debug luego:', await pg.evaluate('()=>__game.S.day+" noche "+__game.S.noche'), dia)
        check('"Abrir la tienda" empieza el día siguiente', await pg.evaluate('()=>__game.S.day')==dia+1 and await pg.evaluate('()=>!__game.S.noche && document.getElementById("abrirDia").hidden'))
        # Card Show: maleta con sobres de estantes y aviso de maleta vacía
        await pg.evaluate('()=>{const g=__game,S=g.S; S.racha.cobrado=true; S.level=3; S.money=900; S.shelves[0]={type:"origen",count:16}; S.floorBoxes=[]; S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{},sobres:{},sueltas:[],gradeadas:[]}}; g.mostrarHoyShow()}'); await pg.wait_for_timeout(300)
        txt = await pg.evaluate('()=>document.getElementById("csIr").textContent')
        await pg.screenshot(path='/tmp/shots/A_cshoy.png')
        await pg.click('#csMaleta'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/A_maleta.png')
        await pg.evaluate('()=>document.querySelector(\'[data-css5="origen"][data-d="5"]\').click()'); await pg.wait_for_timeout(150)
        await pg.evaluate('()=>document.querySelector(\'[data-css5="origen"][data-d="5"]\').click()'); await pg.wait_for_timeout(150)
        check('Aviso de maleta vacía y llevar sobres de los estantes', 'sin nada' in txt and await pg.evaluate('()=>__game.S.cs.maleta.sobres.origen')==10, txt)
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; __game.entrarShow()}'); await pg.wait_for_timeout(300)
        check('Al viajar, los sobres salen de tus estantes', await pg.evaluate('()=>__game.show.stock.sobres.origen')==10 and await pg.evaluate('()=>__game.S.shelves[0].count')==6)
        await pg.evaluate('()=>{__game.abrirPuesto(0); __game.accionCompra("compra"); document.getElementById("trCerrar").click()}')
        comp = await pg.evaluate('()=>__game.show.vend[0].items.find(x=>x.vendido)')
        en = await pg.evaluate('(c)=> c.grade ? __game.show.stock.gradeadas.some(g=>g.id===c.id) : __game.show.stock.sueltas.includes(c.id)', comp)
        check('Lo que compras en el show se puede revender ahí mismo', en)
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
