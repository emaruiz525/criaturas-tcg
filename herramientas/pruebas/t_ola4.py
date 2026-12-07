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
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.level=5; S.money=900}')
        # --- sobre Premium que se rompe
        await pg.evaluate('()=>__game.openPack("premium")'); await pg.wait_for_timeout(400)
        sob = await pg.evaluate('()=>{const s=document.getElementById("openPack"); return !s.hidden && s.classList.contains("premium") && document.querySelectorAll("#openCards .mazo-carta").length===0}')
        await pg.screenshot(path='/tmp/shots/O4_sobre.png')
        await pg.click('#openPack', force=True); await pg.wait_for_timeout(250); await pg.screenshot(path='/tmp/shots/O4_rompe.png'); await pg.wait_for_timeout(700)
        n = await pg.evaluate('()=>document.querySelectorAll("#openCards .mazo-carta.premium").length')
        check('Sobre Premium cerrado que se rompe al tocarlo, con dorso dorado', sob and n==5, f'({n} cartas con dorso Premium)')
        await pg.click('#revealAll'); await pg.wait_for_timeout(2600)
        await pg.screenshot(path='/tmp/shots/O4_cartas.png')
        orden = await pg.evaluate('()=>__game.apertura.orden.map(o=>o.e)')
        check('Saltar lleva al resumen y la mejor va al final (emoción en orden)', all(x>=0 for x in orden) and orden==sorted(orden), str(orden))
        tags = await pg.evaluate('()=>[...document.querySelectorAll("#openCards .ab-carta .tagNueva")].length')
        dentro = await pg.evaluate('()=>[...document.querySelectorAll("#openCards .c2 .nueva")].filter(e=>getComputedStyle(e).display!=="none").length')
        check('«¡NUEVA!» va arriba de la carta y no tapa el nombre', tags>=1 and dentro==0, f'({tags} etiquetas)')
        await pg.click('#openDone'); await pg.wait_for_timeout(300)
        # --- sobre Origen y miniaturas con arte
        await pg.evaluate('()=>__game.openPhone("sobres")'); await pg.wait_for_timeout(300)
        arte = await pg.evaluate('()=>[...document.querySelectorAll("#phoneBody .sb-tipo img")].map(i=>i.getAttribute("src"))')
        check('Los sobres en el teléfono ya muestran su arte', len(arte)>=2 and all('portada' in a or 'sobre_' in a for a in arte), str(arte))
        # --- álbum de coleccionista
        await pg.evaluate('()=>{__game.S.binder={"1":2,"2":1,"75*":1}; (__game.albumF.vista="lista", __game.openPhone("album"))}'); await pg.wait_for_timeout(400)
        hue = await pg.evaluate('()=>document.querySelectorAll("#phoneBody .alb-grid")[0].querySelectorAll(".hueco").length')
        txt = await pg.evaluate('()=>document.getElementById("phoneBody").innerText')
        await pg.screenshot(path='/tmp/shots/O4_album.png')
        await pg.select_option('[data-af="ver"]','faltan'); await pg.wait_for_timeout(300)
        await pg.select_option('[data-af="rar"]','mitica'); await pg.wait_for_timeout(300)
        nm = await pg.evaluate('()=>document.querySelectorAll("#phoneBody .hueco").length')
        await pg.select_option('[data-af="ver"]','rep'); await pg.select_option('[data-af="rar"]',''); await pg.wait_for_timeout(300)
        rep = await pg.evaluate('()=>document.querySelectorAll("#phoneBody .cardwrap").length')
        await pg.screenshot(path='/tmp/shots/O4_filtro.png')
        check('Álbum 001–206 con huecos, «Me faltan», y filtros que funcionan', hue==203 and 'Me faltan: 203' in txt and 0<nm<15 and rep==1, f'(huecos {hue}, míticas que faltan {nm}, repetidas {rep})')
        await pg.select_option('[data-af="ver"]','todas'); await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        # --- Card Show: LA TIENES / TE FALTA
        await pg.evaluate('''()=>{const g=__game,S=g.S; S.floorBoxes=[{type:"origen",count:10}]; S.cs={id:"local",dia:S.day,inscrito:true,maleta:{cajas:{origen:1},sobres:{},sueltas:[],gradeadas:[]}}; g.entrarShow()}'''); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{const it=__game.show.vend[0].items[0]; __game.S.binder[String(parseInt(it.id,10))]=1; __game.abrirPuesto(0)}'); await pg.wait_for_timeout(300)
        li = await pg.evaluate('()=>[...document.querySelectorAll(".tr-lista .tienes")].map(x=>x.textContent)')
        inf = await pg.evaluate('()=>document.getElementById("trInfo").innerText')
        await pg.screenshot(path='/tmp/shots/O4_show.png')
        check('Puestos del show marcan LA TIENES / TE FALTA', li and li[0]=='LA TIENES' and 'Ya la tienes' in inf, f'{li} · {inf[:40]!r}')
        await pg.evaluate('()=>document.getElementById("trCerrar").click()')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
