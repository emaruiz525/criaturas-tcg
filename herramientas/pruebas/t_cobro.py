import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        pg = await (await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=2, is_mobile=True, has_touch=True)).new_page()
        await pg.goto('http://127.0.0.1:4191/'); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{const g=__game,S=g.S; S.tutorial=5; S.racha.cobrado=true; S.shelves[0]={type:"origen",count:16}; g.day.spawnTimer=999; for(let i=0;i<6;i++) g.spawn(); g.tp(6.2,1); g.setLook(Math.PI/2,-0.2)}')
        for i in range(60):
            await pg.wait_for_timeout(500)
            if await pg.evaluate('()=>!!__game.cobro'): break
            if await pg.evaluate('()=>__game.queue[0]&&__game.queue[0].state==="queue"'): await pg.evaluate('()=>__game.act()')
        await pg.evaluate('()=>__game.giveDenom(20)'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='/tmp/shots/cobro_nuevo.png'); await b.close()
asyncio.run(main())
