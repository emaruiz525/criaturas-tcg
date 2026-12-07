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
        # primer sobre con rara garantizada (antes del tutorial no aparece la racha)
        ok=0
        print('racha antes del tutorial visible:', await pg.evaluate('()=>!document.getElementById("racha").hidden'))
        await pg.evaluate('()=>{__game.S.money=500; __game.openPack("origen")}'); await pg.wait_for_timeout(300)
        print('primer sobre trae rara o mejor:', await pg.evaluate('()=>[...document.querySelectorAll("#openCards .c2")].some(e=>/q-(rara|despertar|arte|dia|mitica)/.test(e.className))'))
        await pg.click('#revealAll'); await pg.wait_for_timeout(900); await pg.click('#openDone')
        await pg.evaluate('()=>{__game.S.tutorial=5}'); await pg.wait_for_timeout(2500)
        print('racha visible tras tutorial:', await pg.evaluate('()=>!document.getElementById("racha").hidden'))
        await pg.screenshot(path='/tmp/shots/f4_racha1.png')
        m0 = await pg.evaluate('()=>__game.S.money'); await pg.click('#rachaOk'); print('racha día 1 dinero:', m0, '->', await pg.evaluate('()=>__game.S.money'))
        # misiones
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200)
        await pg.evaluate('()=>__game.openPhone("diario")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f4_diario.png')
        print('misiones:', await pg.evaluate('()=>JSON.stringify(__game.S.misiones.lista.map(m=>m.id+":"+m.meta))'))
        await pg.evaluate('()=>{document.getElementById("phone").hidden=true; const st=__game.day.stats; Object.assign(st,{packs:99,served:99,exact:99,income:999,abiertos:99,singles:99,gradeados:9,duelosGanados:9,partidas:9})}')
        await pg.wait_for_timeout(1500)
        print('cumplidas:', await pg.evaluate('()=>__game.S.misiones.lista.map(m=>m.hecha)'), 'punto rojo:', await pg.evaluate('()=>!document.getElementById("phoneDot").hidden'))
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{__game.cobrarMision(0);__game.cobrarMision(1);__game.cobrarMision(2)}')
        print('cobro misiones:', m0, '->', await pg.evaluate('()=>__game.S.money'), 'regalos:', await pg.evaluate('()=>JSON.stringify(__game.S.sobresRegalo)'))
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200); await pg.evaluate('()=>__game.openPhone("diario")'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f4_diario2.png')
        await pg.click('[data-regalo]'); await pg.wait_for_timeout(500)
        print('abrió regalo:', await pg.evaluate('()=>!document.getElementById("opening").hidden'), await pg.evaluate("()=>JSON.stringify(__game.S.sobresRegalo)"))
        await pg.click('#revealAll'); await pg.wait_for_timeout(900); await pg.click('#openDone')
        # retomar el día tras recargar
        await pg.evaluate('()=>{__game.day.t=120; __game.save()}')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        print('día retomado en t=', await pg.evaluate('()=>Math.round(__game.day.t)'), '| misiones mismas:', await pg.evaluate('()=>__game.S.misiones.lista.every(m=>m.cobrada)'))
        # racha: simular que entró ayer con 5 días
        await pg.evaluate('''()=>{const S=__game.S; const d=new Date(); d.setDate(d.getDate()-1); S.racha={ultimo:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`,dias:5,cobrado:true}; __game.save()}''')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(2500)
        print('racha día:', await pg.evaluate('()=>__game.S.racha.dias'), '| botón:', await pg.evaluate('()=>document.getElementById("rachaOk").textContent'))
        await pg.screenshot(path='/tmp/shots/f4_racha6.png'); await pg.click('#rachaOk')
        # racha rota
        await pg.evaluate('()=>{__game.S.racha={ultimo:"2026-11-01",dias:6,cobrado:true}; __game.save()}')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        print('racha tras faltar:', await pg.evaluate('()=>__game.S.racha.dias'))
        # respaldo: dañar la partida principal
        dinero = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('()=>{__game.save(); localStorage.setItem("criaturasTCG_tienda_save_respaldo", localStorage.getItem("criaturasTCG_tienda_save")); localStorage.setItem("criaturasTCG_tienda_save","{dañado")}')
        await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(3000)
        print('recuperada:', dinero, '->', await pg.evaluate('()=>__game.S.money'), '| aviso:', await pg.evaluate('()=>[...document.querySelectorAll(".toast")].map(t=>t.textContent).filter(t=>t.includes("respaldo"))'))
        # código de respaldo
        code = await pg.evaluate('()=>__game.exportarCodigo()')
        await pg.evaluate('()=>localStorage.clear()'); await pg.reload()
        print('nueva sin partida:', await pg.evaluate('()=>document.getElementById("startBtn").textContent'))
        ok = await pg.evaluate('(c)=>window.__game.importarCodigo(c)', code); await pg.reload()
        print('importar:', ok, await pg.evaluate('()=>document.getElementById("startBtn").textContent'))
        await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        print('dinero tras importar:', await pg.evaluate('()=>__game.S.money'))
        # caja grande
        await pg.evaluate('()=>{__game.S.level=7; __game.S.money=900; __game.orderBox("origen",true)}'); await pg.wait_for_timeout(7000)
        print('cajas:', await pg.evaluate('()=>JSON.stringify(__game.S.floorBoxes.map(b=>b.count))'))
        # pestaña mejoras abajo
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200); await pg.evaluate('()=>__game.openPhone("tienda")'); await pg.wait_for_timeout(300)
        await pg.evaluate('()=>document.getElementById("phoneBody").scrollTop=99999'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/shots/f4_respaldo.png')
        print('errores', errs); await b.close()
asyncio.run(main())
