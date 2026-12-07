# Genera las imágenes de trabajos.json con la API de imágenes de OpenAI.
# Uso: python3 generar.py <carpeta Criaturas TCG> [max_segundos] [paralelos] [solo_estos...]
# Salta las que ya existen y las que dependen de una imagen que aún no existe.
# La llave se lee de ~/.openai_key (nunca de la carpeta del proyecto).
import json, os, sys, time, base64, subprocess, concurrent.futures as cf

raiz = sys.argv[1]
limite = float(sys.argv[2]) if len(sys.argv) > 2 else 165
paralelos = int(sys.argv[3]) if len(sys.argv) > 3 else 8
solo = set(sys.argv[4:])
llave = open(os.path.expanduser('~/.openai_key')).read().strip()
trabajos = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trabajos.json'), encoding='utf-8'))
os.makedirs(os.path.join(raiz, 'Navidad/api'), exist_ok=True)
t0 = time.time()

def listo(t):
    out = os.path.join(raiz, t['out'])
    if solo and os.path.basename(t['out']) not in solo: return False
    if os.path.exists(out) and not solo: return False
    if t.get('dep') and not os.path.exists(os.path.join(raiz, t['dep'])): return False
    return True

def hacer(t):
    resto = limite - (time.time() - t0)
    if resto < 60: return t['out'], 'sin tiempo'
    cmd = ['curl', '-s', 'https://api.openai.com/v1/images/edits', '-H', 'Authorization: Bearer ' + llave,
           '-F', 'model=gpt-image-2', '-F', 'size=' + t['size'], '-F', 'quality=medium', '--form-string', 'prompt=' + t['prompt'],
           '--max-time', str(int(resto - 5))]
    for r in t['refs']:
        tipo = 'image/webp' if r.endswith('.webp') else 'image/png'
        cmd += ['-F', f'image[]=@{os.path.join(raiz, r)};type={tipo}']
    p = subprocess.run(cmd, capture_output=True, text=True)
    try:
        d = json.loads(p.stdout)
    except Exception:
        return t['out'], 'error de red ' + p.stderr[:80]
    if 'data' not in d: return t['out'], 'error: ' + str(d.get('error', {}).get('message'))[:200]
    open(os.path.join(raiz, t['out']), 'wb').write(base64.b64decode(d['data'][0]['b64_json']))
    return t['out'], 'ok'

pend = [t for t in trabajos if listo(t)]
with cf.ThreadPoolExecutor(paralelos) as ex:
    for out, r in ex.map(hacer, pend[:paralelos]):
        print(r, out)
faltan = [t['out'] for t in trabajos if not os.path.exists(os.path.join(raiz, t['out']))]
print('FALTAN', len(faltan))
