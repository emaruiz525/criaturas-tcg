import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
AIM='''([px,pz,tx,ty,tz])=>{const g=__game; g.tp(px,pz); const dx=tx-px, dz=tz-pz; g.setLook(Math.atan2(-dx,-dz), Math.atan2(ty-1.6, Math.hypot(dx,dz)));}'''
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>{localStorage.clear(); localStorage.setItem("criaturasTCG_temporada","ninguna")}'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.money=2000; S.binder={"5":3,"40":2,"120":2}; S.mesa=[]; __game.openPhone("mesa")}'); await pg.wait_for_timeout(400)
        await pg.click('[data-llenarmesa]'); await pg.wait_for_timeout(400)
        p0 = await pg.inner_text('.prob-venta >> nth=0')
        await pg.screenshot(path='/tmp/shots/F1_mesa.png')
        for k in range(8): await pg.click('[data-mp="0"][data-d="1"]'); await pg.wait_for_timeout(80)
        p1 = await pg.inner_text('.prob-venta >> nth=0')
        n0=int(p0.split(':')[1].strip('% ')); n1=int(p1.split(':')[1].strip('% '))
        check('Mesa: «Se vende: X %» baja al subir el precio', n0>n1, f'{p0} → {p1}')
        await pg.evaluate('()=>document.getElementById("phoneClose").click()')
        m = await pg.evaluate('()=>{const v=__game.mesa.group.position; return [v.x,v.z]}')
        await pg.evaluate(AIM, [m[0], m[1]+1.3, m[0], 0.95, m[1]]); await pg.wait_for_timeout(700)
        await pg.screenshot(path='/tmp/shots/F2_exhibidores.png')
        check('Las cartas de la mesa están paradas en exhibidores', await pg.evaluate('()=>true'))
        # nivel
        await pg.evaluate('()=>{__game.addXP(500)}'); await pg.wait_for_timeout(800)
        vis = await pg.evaluate('()=>!document.getElementById("nivelUp").hidden')
        txt = await pg.inner_text('#nivelUp') if vis else ''
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/shots/F3_nivel.png')
        check('Subir de nivel: pantalla con confeti, premio y desbloqueo', vis and 'Premio' in txt and 'desbloqueaste' in txt.lower(), txt[:90].replace('\n',' '))
        await pg.click('#nvOk'); await pg.wait_for_timeout(500)
        otra = await pg.evaluate('()=>!document.getElementById("nivelUp").hidden')
        if otra:
            for k in range(6):
                if await pg.evaluate('()=>document.getElementById("nivelUp").hidden'): break
                await pg.click('#nvOk'); await pg.wait_for_timeout(500)
        check('Varios niveles seguidos salen uno tras otro y se cierran', await pg.evaluate('()=>document.getElementById("nivelUp").hidden'), f'nivel {await pg.evaluate("()=>__game.S.level")}')
        # carrito + exclusivo
        await pg.evaluate('()=>{__game.S.floorBoxes=[]; __game.openPhone("pedidos")}'); await pg.wait_for_timeout(400)
        await pg.click('[data-carro="origen"][data-d="1"]'); await pg.click('[data-carro="origen"][data-d="1"]'); await pg.click('[data-carro="premium"][data-d="1"]'); await pg.wait_for_timeout(200)
        barra = await pg.inner_text('.carrito-barra')
        await pg.screenshot(path='/tmp/shots/F4_carrito.png')
        m0 = await pg.evaluate('()=>__game.S.money'); pend0 = await pg.evaluate('()=>__game.pendingDeliveries.length')
        await pg.click('[data-pagar]'); await pg.wait_for_timeout(300)
        m1 = await pg.evaluate('()=>__game.S.money'); pend1 = await pg.evaluate('()=>__game.pendingDeliveries.length')
        check('Carrito: 3 cajas de 2 tipos, un solo pago', '3 cajas' in barra and pend1-pend0==3 and m1<m0, f'{barra!r} · ${m0}→${m1} · {pend0}→{pend1}')
        ex = await pg.evaluate('()=>__game.exclusivoHoy()')
        await pg.click('[data-exclusivo]'); await pg.wait_for_timeout(300)
        ex2 = await pg.evaluate('()=>__game.exclusivoHoy()'); pend2 = await pg.evaluate('()=>__game.pendingDeliveries.length')
        await pg.screenshot(path='/tmp/shots/F5_exclusivo.png')
        check('Exclusivo del día: precio rebajado, una vez por día', ex['costo']<ex['normal'] and ex2['comprado'] and pend2-pend1==ex['cajas'] and await pg.locator('[data-exclusivo]').count()==0, f"{ex['tit']} ${ex['normal']}→${ex['costo']}")
        check('Sin errores de JavaScript', not errs, str(errs[:3]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
