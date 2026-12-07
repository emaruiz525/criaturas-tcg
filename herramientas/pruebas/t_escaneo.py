import asyncio, sys
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
async def esperar_cobro(pg, pago):
    for i in range(80):
        await pg.wait_for_timeout(400)
        if await pg.evaluate('()=>!!__game.cobro'): break
        if await pg.evaluate('()=>__game.queue[0]&&__game.queue[0].state==="queue"'): await pg.evaluate('()=>__game.act()')
    await pg.evaluate(f'()=>{{const c=__game.cobro; if(!c) return; c.pago="{pago}"; if("{pago}"==="efectivo"){{c.bill=Math.ceil(c.c.total/20)*20+20; c.change=Math.round((c.bill-c.c.total)*100)/100}}}}')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(600)
        await pg.evaluate('()=>{const g=__game,S=g.S; S.tutorial=5; S.racha.cobrado=true; S.shelves[0]={type:"origen",count:16}; S.shelves[1]={type:"origen",count:16}; g.day.spawnTimer=999; for(let i=0;i<4;i++) g.spawn(); g.tp(6.2,1); g.setLook(Math.PI/2,-0.2)}')
        await esperar_cobro(pg, 'tarjeta')
        st = await pg.evaluate('()=>__game.cobro && {f:__game.cobro.fase, n:__game.cobro.prods.length, total:__game.cobro.c.total}')
        check('Al cobrar, primero pasas los productos por el lector', st and st['f']=='escanear' and st['n']>=1, str(st))
        await pg.screenshot(path='/tmp/shots/K1_escanear.png')
        prods = await pg.locator('[data-esc]').count()
        for k in range(prods):
            await pg.locator(f'[data-esc="{k}"]').dispatch_event('pointerdown'); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(500)
        f2 = await pg.evaluate('()=>__game.cobro && __game.cobro.fase')
        check('Con todo escaneado pasa a la terminal (tarjeta)', f2=='tarjeta', str(f2))
        # teclear mal y luego bien
        for t in ['9','9','9']: await pg.locator(f'.tecla[data-t="{t}"]').dispatch_event('pointerdown')
        m0 = await pg.evaluate('()=>__game.S.money')
        await pg.click('#cbCobrarT'); await pg.wait_for_timeout(200)
        mal = await pg.evaluate('()=>__game.cobro && __game.cobro.errores')
        await pg.screenshot(path='/tmp/shots/K2_terminal.png')
        total = st['total']; txt = ('%g' % total)
        for ch in txt: await pg.locator(f'.tecla[data-t="{ch}"]').dispatch_event('pointerdown')
        await pg.screenshot(path='/tmp/shots/K3_tecleado.png')
        await pg.click('#cbCobrarT'); await pg.wait_for_timeout(300)
        m1 = await pg.evaluate('()=>__game.S.money')
        check('Monto equivocado: el cliente se queja; el correcto cobra', mal==1 and abs(m1-m0-total)<0.01, f'err {mal} · {m0}→{m1} (total {total}, tecleado {txt})')
        # efectivo
        await esperar_cobro(pg, 'efectivo')
        await pg.evaluate('()=>__game.escanearTodo()'); await pg.wait_for_timeout(300)
        f3 = await pg.evaluate('()=>__game.cobro && __game.cobro.fase')
        await pg.screenshot(path='/tmp/shots/K4_efectivo.png')
        ch = await pg.evaluate('()=>__game.cobro.change'); m2 = await pg.evaluate('()=>__game.S.money')
        await pg.evaluate('(v)=>{__game.giveDenom(v)}', ch); await pg.evaluate('()=>__game.confirmCobro()'); await pg.wait_for_timeout(300)
        check('Efectivo después del escaneo: das cambio como antes', f3=='efectivo' and not await pg.evaluate('()=>!!__game.cobro'), f'{f3} {m2}→{await pg.evaluate("()=>__game.S.money")}')
        check('Sin errores de JavaScript', not errs, str(errs[:3]))
        print('RESULTADO', sum(OK), '/', len(OK))
        await b.close()
asyncio.run(main())
