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
        await pg.click('#startBtn'); await pg.wait_for_timeout(800); await pg.evaluate('()=>{if(__game.S&&__game.S.racha)__game.S.racha.cobrado=true}')
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.tutorial=5; S.money=2000; S.level=6; g.day.spawnTimer=999;
          S.binder={"3":3,"6":2,"9":1,"12":1,"15":1,"18":1,"21":1,"24":1,"75":1,"1":2}; }''')
        # --- gradeo
        await pg.evaluate('()=>__game.gradeCard("3")'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/shots/f3_gradeo.png')
        await pg.evaluate('()=>__game.sendGrade("exp")')
        print('en gradeo:', await pg.evaluate('()=>JSON.stringify(__game.S.grading.map(g=>g.tier))'))
        await pg.evaluate('()=>{__game.S.grading.forEach(g=>g.listoDia=0)}'); await pg.wait_for_timeout(2200)
        await pg.screenshot(path='/tmp/shots/f3_gradeRes.png')
        print('resultado:', await pg.evaluate('()=>document.getElementById("grTexto").innerText'))
        await pg.click('#grVitrina'); await pg.wait_for_timeout(300)
        print('vitrina:', await pg.evaluate('()=>JSON.stringify(__game.S.vitrina)'))
        # distribución de notas
        dist = await pg.evaluate('''async()=>{const m=await import('/src/data/fase3.js'); const d={}; for(let i=0;i<5000;i++){const g=m.rollGrade10(Math.random); d[g]=(d[g]||0)+1} return d}''')
        print('notas en 5000:', dist)
        # --- duelo de práctica
        await pg.evaluate('()=>__game.duelPractica()'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/shots/f3_duelo0.png')
        for i in range(5):
            if await pg.evaluate('()=>!__game.duel || __game.duel.fin'): break
            await pg.evaluate('()=>{const d=__game.duel; const k=d.mano.find(x=>!(d.usadas||[]).includes(x)); __game.jugarCarta(k)}')
            await pg.wait_for_timeout(1300)
            if i==0: await pg.screenshot(path='/tmp/shots/f3_duelo1.png')
        await pg.screenshot(path='/tmp/shots/f3_duelo_fin.png')
        print('duelo:', await pg.evaluate('()=>document.getElementById("duMsg").innerText.replace(/\\n/g," | ")'))
        await pg.click('#duOk')
        # --- sala 2 + mesas
        print('compras:', await pg.evaluate('()=>[__game.buy("amp"),__game.buy("mesaJuego"),__game.buy("mesaJuego"),__game.buy("mesaJuego")]'))
        await pg.evaluate('()=>{const S=__game.S; S.shelves[0]={type:"origen",count:16}; S.shelves[1]={type:"origen",count:16}}')
        # forzar jugadores
        await pg.evaluate('''()=>{const g=__game; let n=0; while(g.customers.filter(c=>c.next==='atTable').length<4 && n<200){ g.spawn(); const c=g.customers[g.customers.length-1]; if(c.next!=='atTable'){ if(c.table){} c.p.group.visible=false; c.path=[]; c.state='leave'; } n++; } }''')
        print('a mesas:', await pg.evaluate('()=>__game.customers.filter(c=>c.next==="atTable").length'))
        await pg.evaluate('()=>{__game.tp(-0.6,-8.6); __game.setLook(-0.25,-0.25)}')
        for i in range(16):
            await pg.wait_for_timeout(1000)
        await pg.screenshot(path='/tmp/shots/f3_mesas.png')
        print('estados:', await pg.evaluate('()=>__game.customers.filter(c=>c.jugador).map(c=>c.state+":"+(c.p.lastText||""))'))
        # esperar que terminen y cobrar
        await pg.evaluate('()=>{__game.tp(6.2,1); __game.setLook(Math.PI/2,-0.2)}')
        for it in range(70):
            await pg.wait_for_timeout(600)
            st = await pg.evaluate('()=>({q:__game.queue.map(c=>c.state), cobro:!!__game.cobro})')
            if st['cobro']:
                ch = await pg.evaluate('()=>__game.cobro.change')
                await pg.evaluate('''(ch)=>{let r=Math.round(ch*100)/100; for(const d of [200,100,50,20,10,5,2,1,0.5]){while(r>=d-1e-9){__game.giveDenom(d); r=Math.round((r-d)*100)/100;}}}''', ch)
                await pg.evaluate('()=>__game.confirmCobro()')
            elif st['q'] and st['q'][0]=='queue':
                await pg.evaluate('()=>{__game.setLook(Math.PI/2,-0.2); __game.act()}')
            if not await pg.evaluate('()=>__game.customers.filter(c=>c.jugador).length'): break
        print('stats:', await pg.evaluate('()=>JSON.stringify(__game.day.stats)'))
        # --- retar a un jugador esperando
        await pg.evaluate('''()=>{const g=__game; let n=0; while(!g.customers.some(c=>c.next==='atTable'&&c.state!=='leave') && n<200){ g.spawn(); const c=g.customers[g.customers.length-1]; if(c.next!=='atTable'){ c.p.group.visible=false; c.path=[]; c.state='leave'; } n++; } }''')
        for i in range(60):
            await pg.wait_for_timeout(600)
            w = await pg.evaluate('()=>{const c=__game.customers.find(c=>c.state==="waitTable"); return c? c.table.ti : -1}')
            if i==3: print(await pg.evaluate('()=>JSON.stringify({c:__game.customers.map(c=>[c.state,c.next,c.p.group.position.z.toFixed(1)]), open:__game.day.open, t:__game.day.t|0, ui:[...document.querySelectorAll("#cobro,#duelo,#gradeRes,#summary,#opening,#phone")].filter(e=>!e.hidden).map(e=>e.id)})'))
            if w>=0: break
        print('esperando en mesa', w, await pg.evaluate('()=>JSON.stringify({c:__game.customers.map(c=>[c.state,c.next,c.table&&c.table.ti,c.p.group.position.z.toFixed(1)]), sit:__game.tables.map(t=>t.sit.map(x=>x&&x.state))})'))
        await pg.evaluate(f'()=>{{const t=__game.tables[{w}]; __game.tp(t.seats[0].x+(t.sit[0]?1.9:0.4), -7.6); __game.setLook(Math.PI*0.0,-0.3)}}')
        await pg.wait_for_timeout(500)
        print('etiqueta:', await pg.evaluate('()=>document.getElementById("actLabel").textContent'))
        await pg.evaluate(f'()=>__game.retarJugador({w})'); await pg.wait_for_timeout(400)
        for i in range(5):
            if await pg.evaluate('()=>!__game.duel || __game.duel.fin'): break
            await pg.evaluate('()=>{const d=__game.duel; const k=d.mano.find(x=>!(d.usadas||[]).includes(x)); __game.jugarCarta(k)}'); await pg.wait_for_timeout(1250)
        print('reto:', await pg.evaluate('()=>document.getElementById("duMsg").innerText.replace(/\\n/g," | ")'))
        await pg.click('#duOk')
        # --- torneo
        await pg.evaluate('()=>__game.organizarTorneo()')
        for r in range(3):
            if await pg.evaluate('()=>__game.S.torneoHecho'): break
            await pg.evaluate('()=>__game.jugarTorneo()'); await pg.wait_for_timeout(300)
            for i in range(5):
                if await pg.evaluate('()=>!__game.duel || __game.duel.fin'): break
                await pg.evaluate('()=>{const d=__game.duel; const k=[...d.mano].filter(x=>!(d.usadas||[]).includes(x)).sort((a,b)=>0)[0]; __game.jugarCarta(k)}'); await pg.wait_for_timeout(1250)
            print('torneo ronda', r, ':', await pg.evaluate('()=>document.getElementById("duMsg").innerText.replace(/\\n/g," | ")'))
            await pg.click('#duOk'); await pg.wait_for_timeout(1200)
            if await pg.evaluate('()=>!document.getElementById("opening").hidden'): await pg.click('#revealAll'); await pg.wait_for_timeout(400); await pg.click('#openDone')
        # pestaña juego
        await pg.evaluate('()=>{document.getElementById("phoneBtn").click()}'); await pg.wait_for_timeout(200)
        await pg.evaluate('()=>__game.openPhone("juego")'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/shots/f3_tab.png')
        await pg.evaluate('()=>document.getElementById("phoneBody").scrollTop=500'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='/tmp/shots/f3_tab2.png')
        await pg.evaluate('()=>document.querySelector("[data-pick]").click()'); 
        print('mazo manual:', await pg.evaluate('()=>JSON.stringify(__game.S.mazo)'))
        print('errores', errs); await b.close()
asyncio.run(main())
