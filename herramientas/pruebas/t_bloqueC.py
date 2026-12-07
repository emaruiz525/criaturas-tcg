import asyncio, sys, json
from playwright.async_api import async_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4191/'
OK=[]
def check(n,c,x=''): OK.append(c); print(('✅' if c else '❌'), n, x)
SEDES=['local','puebla','qro','gdl','oaxaca','mty','merida','tijuana','nacional']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.evaluate('()=>localStorage.clear()'); await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click('#startBtn'); await pg.wait_for_timeout(500)
        await pg.evaluate('()=>{const S=__game.S; S.tutorial=5; S.racha.cobrado=true; S.level=8; S.money=900; S.rep=40; __game.save()}')
        # invitaciones variadas
        dist = await pg.evaluate('''async()=>{const m=await import('/src/data/cardshow.js'); const c={}; const S={rep:100,day:5}; for(let i=0;i<400;i++){const v=m.nuevaInvitacion(S); c[v.id]=(c[v.id]||0)+1} return c}''')
        dist40 = await pg.evaluate('''async()=>{const m=await import('/src/data/cardshow.js'); const c={}; for(let i=0;i<300;i++){const v=m.nuevaInvitacion({rep:40,day:5,csUltimo:'oaxaca'}); c[v.id]=(c[v.id]||0)+1} return c}''')
        check('Las invitaciones varían de ciudad (y no repiten la última)', len(dist)>=6 and 'oaxaca' not in dist40 and set(dist40)<= {'local','puebla','qro','gdl'}, f'{dist} · rep40: {dist40}')
        # teléfono: lista de sedes
        await pg.evaluate('''()=>{const S=__game.S; S.cs={id:"gdl",dia:S.day+1,inscrito:true,maleta:{cajas:{},sobres:{},sueltas:[],gradeadas:[]}}; S.binder={"1":2,"20":2,"50":1}; __game.openPhone("show")}'''); await pg.wait_for_timeout(300)
        t = await pg.evaluate('()=>document.getElementById("phoneBody").innerText')
        await pg.screenshot(path='/tmp/shots/C_tel.png')
        check('Teléfono: sedes con candado, lugar y elemento favorito', 'Tijuana' in t and '⭐75' in t and 'Agua' in t and '📍' in t, t[:160].replace('\n',' | '))
        await pg.evaluate('()=>document.getElementById("phone").hidden=true')
        res={}
        for sid in SEDES:
            await pg.evaluate('''(sid)=>{const g=__game,S=g.S; S.rep=100; S.floorBoxes=[{type:"origen",count:10}]; S.csStock=null;
              S.cs={id:sid,dia:S.day,inscrito:true,maleta:{cajas:{origen:1},sobres:{},sueltas:[],gradeadas:[]}}; g.entrarShow()}''', sid)
            await pg.wait_for_timeout(1200)
            r = await pg.evaluate('''(sid)=>{const g=__game, sh=g.show; return {cielo:'#'+sh.hall.scene.background.getHexString(), tema:sh.info.tema.cielo, locales:sh.vend.filter(v=>(sh.info.vendedores||[]).some(l=>l[0]===v.nombre)).length, dup: new Set(sh.vend.map(v=>v.nombre)).size!==sh.vend.length, musica:g.musicaShow, modo:g.modo}}''', sid)
            await pg.screenshot(path=f'/tmp/shots/C_{sid}.png')
            res[sid]=r
            await pg.evaluate('()=>{__game.terminarShow()}'); await pg.wait_for_timeout(300)
            await pg.evaluate('()=>{const b=document.querySelector("#csRes button:not([hidden])"); if(b) b.click()}'); await pg.wait_for_timeout(500)
        okc = all(r['cielo']==r['tema'] and r['locales']==4 and not r['dup'] and r['musica'] and r['modo']=='show' for r in res.values())
        check('Las 9 sedes: colores propios, 4 vendedores locales y música', okc, json.dumps({k:(v['cielo'],v['locales'],v['musica']) for k,v in res.items()}))
        check('Al salir del show se apaga su música', not await pg.evaluate('()=>__game.musicaShow') and await pg.evaluate('()=>__game.modo')=='tienda')
        dem = await pg.evaluate('''async()=>{const m=await import('/src/data/cardshow.js'); const i=m.SHOW_BY_ID.merida; return i.fav}''')
        check('Mérida paga más por cartas de agua', dem=='agua')
        print('errores', errs); print('RESULTADO', sum(OK), '/', len(OK)); await b.close()
asyncio.run(main())
