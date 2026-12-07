import asyncio, hashlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(); await pg.goto('https://criaturas-tcg.vercel.app/'); await pg.wait_for_timeout(1500)
        for f,l in [('index.html','/juego/index.html'),('styles.css','/juego/styles.css'),('src/game/Game.js','/juego/src/game/Game.js'),('src/world/shop.js','/juego/src/world/shop.js'),('src/data/mejoras.js','/juego/src/data/mejoras.js')]:
            t=await pg.evaluate('(u)=>fetch(u,{cache:"no-store"}).then(r=>r.text())','/'+f if f!='index.html' else '/')
            loc=open('/home/claude/criaturas'+l,encoding='utf-8').read()
            print(f, 'igual' if hashlib.sha1(t.encode()).hexdigest()==hashlib.sha1(loc.encode()).hexdigest() else 'DISTINTO')
        await b.close()
asyncio.run(main())
