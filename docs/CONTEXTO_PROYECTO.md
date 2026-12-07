# Criaturas TCG · Contexto del proyecto

> **Para una sesión nueva de Claude:** lee este archivo completo antes de tocar nada. Aquí está qué es el juego, cómo está construido, cómo se publica, cómo se prueba, qué aprendimos y qué falta. Actualízalo al terminar cada bloque de trabajo (sección «Bitácora» al final).

- **Juego en vivo:** https://criaturas-tcg.vercel.app
- **Dueño:** JL (Orion Media). Proyecto de Vercel `criaturas-tcg` en el equipo `oriomedia-7413s-projects`.
- **Carpeta del proyecto:** `Criaturas TCG` (en el escritorio de JL). El juego que se publica es la subcarpeta `Juego3D`.
- **Última actualización:** 5 de diciembre de 2026.

---

## 1. Qué es

Un simulador de tienda de cartas en **3D, primera persona, para celular en horizontal**, al estilo de *TCG Card Shop Simulator*. La diferencia está en el arte: las cartas propias del **Set Origen** (criaturas inspiradas en fauna y cultura mexicana). Se planea agregar después las líneas Monstruos y Dioses en la misma tienda.

**Promesa:** «Abre tu propia tienda de cartas, atiende a tus clientes y caza las cartas más raras del Set Origen».

**Ciclo del juego:**
1. Pides cajas de sobres y surtes los estantes.
2. Los clientes compran y les cobras con billetes y monedas.
3. Abres sobres y llenas el álbum.
4. Vendes sueltas en la mesa, gradeas cartas y vendes en la vitrina.
5. Juegas duelos y torneos.
6. Vas a Card Shows en otras ciudades.
7. Subes de nivel y desbloqueas cosas.
8. Cierras el día.

**Destino final:** Play Store (Fase 6).

---

## 2. Cómo retomar en una sesión nueva (paso a paso)

1. **Conectar la carpeta** `Criaturas TCG` (en la app de escritorio: «Add folder»). En la terminal del equipo de JL queda en `$HOME/mnt/Criaturas TCG`.
2. **Leer este archivo** y, si hace falta, `Roadmap Tienda TCG.html` y `Reporte de pruebas Criaturas TCG.html`.
3. **Copiar el juego al espacio de trabajo** para editar y probar. Pásalo con `device_stage_files` o trabaja directo con la terminal del equipo. Sírvelo localmente:
   ```bash
   cd /home/claude/criaturas/juego && nohup python3 -m http.server 4191 >/tmp/srv.log 2>&1 &
   ```
   Las pruebas abren `http://127.0.0.1:4191/`.
4. **Editar** los archivos de `src/`, `index.html` o `styles.css`. Después: `node --check src/game/Game.js`.
5. **Probar.** Corre `_herramientas/pruebas/correr_pruebas.sh` (ver §8). Instala antes Playwright y Chromium.
6. **Regresar los archivos cambiados** a `Criaturas TCG\Juego3D\...` con `device_commit_files` (`force: true`).
7. **Publicar** desde la terminal del equipo (ver §7). La llave de Vercel no pasa de una sesión a otra: en una sesión nueva hay que pedirle a JL que apruebe un código.
8. **Verificar en vivo.** Compara los archivos publicados contra los locales y corre las pruebas con la URL real.
9. **Avisarle a JL en español** qué cambió, qué se probó y qué sigue.

---

## 3. Cómo trabajamos con JL (importante)

- **Siempre en español**, incluidos los mensajes de avance entre pasos.
- **Entregables como archivos HTML** en la carpeta (no artifacts publicados). Le gustan visuales, con gráficos, y con un Gantt cuando hay plan.
- **Sin versiones en los nombres ni en el contenido** de lo que comparte («v2», «FINAL», etc.).
- **Verificar todo contra el sistema real** antes de entregarlo: nada de «debería funcionar».
- **Trabajar por bloques.** Al terminar un bloque: probar, publicar, verificar en vivo y reportar. Después se corren los testers si hace falta.
- **Prompts de imágenes:** JL genera el arte en ChatGPT. Le preparamos un HTML con un prompt por imagen, botón de copiar, nombre exacto de archivo y carpeta destino. Él guarda los PNG y nosotros los convertimos y conectamos.
- **Nunca mostrar ni guardar credenciales** en la carpeta. La llave de Vercel vive solo en `$HOME/.vtok` de la terminal del equipo. `.env.local` nunca se publica (lo excluye `.vercelignore`).
- JL prueba el juego con amigos y trae feedback. Lo evaluamos, lo agrupamos en bloques y él aprueba antes de arrancar.

---

## 4. Estado actual

**Roadmap (fases 0 a 6):** las fases 0 a 5 están hechas y publicadas. Falta conectar PostHog y la Fase 6 (Play Store).

| Fase | Contenido | Estado |
|---|---|---|
| 0–1 | Tienda 3D, clientes, surtido, cobro, día y resumen | ✅ |
| 2 | Sala 2 (ampliación), decoración y ambiente, eventos del día, clientes jugadores | ✅ |
| 3 | Gradeo (niveles y calificación 1–10 con revelación), mesas de juego, duelos, torneos | ✅ |
| 4 | Racha diaria, misiones, balance, desbloqueos, sonidos, guardado seguro con respaldo y código de partida, ganchos de medición | ✅ |
| 5 | Card Shows: invitación, maleta, salón 3D, regateo, compras a vendedores, reputación | ✅ |
| 6 | Play Store | ⏳ |

**Rondas de corrección después de las fases:**

| Ronda | Qué fue | Estado |
|---|---|---|
| Ola 1 | Bugs que rompían el juego (importar código, doble entrada al show, venta a cliente ido, avisos tapados, misiones perdidas, etc.) | ✅ |
| Ola 2 | Economía y duelos (valor de sobres, «Vender ya», XP, sueldo de Toño, arbitraje, mazo trampa, empates) | ✅ |
| Ola 3 | Celular y primeros minutos | ✅ Absorbida en el Bloque A |
| Ola 4 | Coleccionista y emoción: álbum 001–206 con huecos y filtros, sobre que se rompe, dorso Premium, la mejor carta al final, brillo y sonido por rareza, «NUEVA» sin tapar el nombre, «LA TIENES / TE FALTA» en el show, sobres con arte en el teléfono, funda del gradeo y billetes | ✅ |
| Bloque A | Cerrar el día y preparar la tienda de noche, teléfono con pantalla de apps, pausa con ventanas abiertas, avisos de estante vacío, Card Show (revender lo comprado, maleta clara, aviso de maleta vacía), botones de celular, cámara inicial, poder en la mano del duelo | ✅ |
| Bloque B | Gradeo en días del juego, regateo con % y monto escrito, precio de reventa, tendencia de mercado por carta, pósters comprables, sin papel picado fuera de lo temático | ✅ |
| Bloque C | Card Shows por ciudad (9 sedes con colores, vendedores, frases, música, demanda y elemento favorito), arte por ciudad, gafete personalizado | ✅ |
| Bloque D | Comprar estantes extra y modo «Acomodar muebles» (mover y girar estantes) | ✅ |
| Pendientes + Navidad | Estadísticas variadas por familia (empates 7%), textos de carta = reglas del duelo, Card Show se retoma al recargar, mover mesa de sueltas y vitrina, temporada Navidad (Sobre Navideño, 12 cartas, decoración), app «Sobres» (comprar, guardar y abrir después) | ✅ (falta el arte navideño de JL) |
| Bloque E | Tienda que se toca (inspirado en My Card Shop Simulator, ver `Analisis_My_Card_Shop_Simulator.html`): abrir sobres carta por carta deslizando, con valor de cada carta, total del sobre contra su precio, suspenso y explosión por rareza, sello «¡NUEVA!» y resumen en abanico; la caja de verdad (repartidor, caja abierta con contador, sobre por sobre con hueco iluminado, mantener = rápido, contenedor de reciclaje); pasar productos por el lector y terminal de tarjeta; letrero ABIERTO/CERRADO que abre el día | ✅ |
| Bloque F | Vender y celebrar: % de venta en la mesa (misma regla que usan los clientes) y cartas en exhibidores de acrílico con etiqueta; globos que dicen qué producto faltó, «quedan pocos» y «fila larga» (y el resumen del día dice qué faltó); pantalla de subir de nivel con confeti, premio ($15 × nivel + 1 sobre Origen) y lo que se desbloquea; carrito en Pedidos y un exclusivo del día con descuento (1 por día) | ✅ |
| Bloque G | Coleccionar: el álbum abre como carpeta (2 hojas de 9 fundas, pasar página deslizando o con ◀ ▶, huecos con número y rareza, tocar una carta la muestra grande con Gradear / A la mesa, pestaña Navidad); la lista con filtros sigue en «📋 Lista y filtros». App 🏅 Logros: 10 logros con bronce/plata/oro y premio en dinero y XP (contadores de toda la partida en `S.acum`, lo cobrado en `S.logros`) | ✅ |

---

## 5. Arquitectura

### Carpetas en `Criaturas TCG`

| Ruta | Qué es |
|---|---|
| `Juego3D/` | **El juego que se publica** (sitio estático, sin compilación) |
| `Juego3D/index.html` · `styles.css` | Interfaz (HUD, teléfono, ventanas) y estilos |
| `Juego3D/src/main.js` | Arranque |
| `Juego3D/src/game/Game.js` | **Toda la lógica del juego** (~2,200 líneas) |
| `Juego3D/src/world/shop.js` | Construcción 3D de la tienda: paredes, estantes (`buildShelf`/`moveShelf`), mesa de sueltas, mesas de juego, decoración, pósters, Sala 2 |
| `Juego3D/src/world/cardshow.js` | Salón 3D del Card Show (`buildShowHall`): tema por ciudad, lona, pósters, puestos |
| `Juego3D/src/data/*.js` | Datos y reglas: ver tabla abajo |
| `Juego3D/datos.js` · `cartas2.js` · `cartas2.css` | Las 206 cartas del Set Origen (`window.SET`) y su dibujo en HTML (`window.carta2`, `window.statsCarta`) |
| `Juego3D/img/` | Arte: `criatura_*`, `familia_*`, `despertar_*`, `mitica_*`, `lugar_*`, `ir_*` (arte especial), `tienda/`, `tienda3d/`, `cardshow/`, `cardshow/ciudades/`, `zonas/` |
| `Juego3D/.vercel/project.json` | Enlace al proyecto de Vercel (no tocar) |
| `CardShow/`, `CardShow/Ciudades/`, `CardShow/Ciudades/referencias/` | PNG originales del arte del Card Show y cartas de referencia para editar arte |
| `Criaturas/`, `Familias/`, `Despertar/`, `Miticas/`, `Arte_Especial/`, `Lugares/`, `Santuarios/`, `Zonas/`, `Tienda/`, `Tienda3D/` | Arte original (PNG) por tipo |
| `Prompts_*.html` | Prompts de imágenes entregados a JL |
| `Roadmap Tienda TCG.html` | Roadmap con fases, Gantt y decisiones |
| `Reporte de pruebas Criaturas TCG.html` | Reporte de los testers simulados (rondas 1 y 2) |
| `Revision_Arte_CardShows.html` | Revisión criatura por criatura del arte de los Card Shows |
| `_herramientas/` | Pruebas automáticas, simulaciones de economía y contexto de testers (ver §8) |
| `_anteriores/`, `Juego/`, `Generador/` | Versiones anteriores (la tienda 2D isométrica quedó en desuso) |

### Archivos de `src/data`

| Archivo | Contiene |
|---|---|
| `cards.js` | Rarezas, valores, probabilidades de sobres, `rollOfRarity` |
| `fase3.js` | Gradeo (`GRADE_TIERS` con días), duelos, torneos, elementos (`EL_NOM`) |
| `retencion.js` | Racha diaria y misiones |
| `mejoras.js` | Mejoras, decoración, pósters, estantes extra (`ESTANTES_EXTRA`), zonas libres y cuartos para acomodar, ambiente |
| `cardshow.js` | Las 9 sedes (`SHOWS`), invitaciones, vendedores, `FAV_EXTRA` |
| `mercado.js` | Tendencia por carta (`tendCarta`), mercado general (`siguienteMk`), historial y mini gráfica |
| `eventos.js` · `dialogos.js` | Eventos del día y frases de los clientes |
| `temporada.js` | Temporadas (`TEMPORADAS`, `temporadaActiva`, `diasRestantes`), las 12 `CARTAS_NAVIDAD` (N01–N12, rarezas navidad / navidad_rara / navidad_epica), `ODDS_NAVIDAD`, `FRASES_NAVIDAD` y `ARTE_LISTO` (en `false` usa el arte normal de la criatura). Para probar fuera de fecha: `localStorage.criaturasTCG_temporada='navidad'` |
| `medicion.js` | Ganchos de medición: llaman a `window.posthog` si existe (PostHog aún no está conectado) |

### Técnica

- **Three.js 0.184** por importmap, sin empaquetador. JS en módulos ES.
- **Pruebas de compilación:** en sesiones pasadas había un espejo con Vite para revisar con `npx vite build`. No es necesario: el sitio se publica tal cual.
- **Guardado:** `localStorage` con la llave `criaturasTCG_tienda_save` y un respaldo en `criaturasTCG_tienda_save_respaldo`.
  - `sanear()` corrige valores raros al cargar.
  - La bandera `importando` evita que un guardado pise un código importado.
  - El código de partida exporta e importa todo.
- **Estado del juego:** la variable `S` dentro de Game.js; su forma inicial está en `defaultState()`. Campos clave:

| Campo | Qué guarda |
|---|---|
| `money`, `xp`, `level`, `day` | Dinero, experiencia, nivel y día |
| `shelves[i] = {type, count}` | Estantes, 16 sobres máximo cada uno |
| `shelfPos[i] = [x, z, giro]` | Lugar de los estantes que se movieron |
| `extraMain` | Estantes extra comprados (índices 5 y 6) |
| `extraShelves` | Estantes 3 y 4 de la Sala 2 |
| `floorBoxes` | Cajas en el piso |
| `binder` | Álbum |
| `grading[] = {id, tier, listoDia}` | Cartas en gradeo |
| `vitrina` | Gradeadas en exhibición |
| `mesa` | Sueltas a la venta |
| `prices`, `market`, `cardMk`, `mkHist` | Precios y mercado |
| `decor` | Decoración, incluidos los pósters |
| `posterMig` | Migración de pósters para partidas viejas |
| `ampliado` | Si ya tiene la Sala 2 |
| `empleado` | Si contrató a Toño |
| `misiones`, `racha` | Retención |
| `rep`, `cs`, `csStock`, `csHechos`, `csUltimo` | Card Show y reputación |
| `expositor` | Nombre en el gafete |
| `mazo`, `duelos`, `trofeos`, `torneo*` | Duelos y torneos |
| `noche` | Tienda cerrada preparando el día siguiente |

- **Modos:** `modo = 'tienda' | 'show'`.
  - El día dura `DAY_SECONDS = 240` segundos reales.
  - **Pausa:** el mundo se detiene si el teléfono, una ventana (`uiOpen()`) o el modo acomodar están abiertos.
  - **Noche:** al cerrar, «Preparar la tienda» deja la tienda cerrada para resurtir y acomodar. «Abrir la tienda» empieza el día siguiente.
- **Ganchos de prueba:** `window.__game`. Expone `S`, `player`, `customers`, `shelves`, `show`, `tp(x,z)`, `setLook(yaw,pitch)`, `act()`, `spawn()`, `endDay()`, `nextDay()`, `openPhone(tab)`, `entrarShow()`, `abrirPuesto()`, `accionCompra()`, `gradeCard()`, `sendGrade()`, `singleValue()`, `acomodo`, `validarLugar()`, `musicaShow` y otros. Se agregan al objeto del final de Game.js cuando una prueba los necesita.
- **Teléfono:** pantalla de inicio con 9 apps (`APPS`): diario, pedidos, precios, sobres, álbum, mesa, juego, show y tienda (Mejoras). Con `openPhone(tab)` se abre una sección.
- **Atajo `$`:** está definido más abajo en Game.js (línea ~1930). Si se usa en código que corre al cargar, antes de esa línea, el juego no arranca. En ese caso hay que usar `document.getElementById`.

---

## 6. Sistemas y números (ya calibrados con simulaciones)

### Cartas y sobres

**Valores por rareza:**

| Rareza | Valor |
|---|---|
| Común | $0.2 |
| Poco común | $0.4 |
| Rara | $1.5 |
| Despertar | $7 |
| Arte especial | $10 |
| Día de Muertos | $20 |
| Mítica | $50 |
| Mítica arte | $120 |
| Trofeo | $8 |

**Probabilidades por sobre** (común → mítica arte):
- **Origen:** .5805 / .28 / .10 / .02 / .012 / .005 / .0025 / .0005
- **Premium:** .36 / .34 / .18 / .05 / .04 / .018 / .009 / .003

**Garantías:** una carta especial cada 10 sobres. El primer sobre siempre trae una rara.

**Resultado:** el valor en cartas de un sobre Origen es ~0.9× su precio, como en un TCG real.

### Progreso, gradeo y empleado

- **XP:** el siguiente nivel pide `40 + 30·nivel + 8·nivel²`. Cada sobre vendido da 2 XP.
- **Gradeo:**

| Servicio | Precio | Tiempo |
|---|---|---|
| Económico | $2 | 3 días |
| Estándar | $4 | 2 días |
| Exprés (desde nivel 4) | $10 | 1 día |

  Caben máximo 5 cartas en gradeo. «Vender ya» paga el 55 %; la vitrina paga el valor completo con coleccionistas.
- **Toño (empleado):** sueldo de $40 al contratarlo y al abrir cada día. Surte solo.
- **Caja fiada:** si te quedas sin dinero y sin mercancía, el proveedor fía una caja.

### Mercado

- El precio de cada suelta es el valor base × mercado general × tendencia de la carta.
- El mercado general (`cardMk`) se mueve poco y regresa hacia 1.
- La tendencia de cada carta es una ola de varios días: entre ~0.78 y ~1.25.
- Se muestra 📈, 📉 o ➖ (±6 % contra hace 3 días), con una mini gráfica de 7 días.

### Duelos

- **Fuerza del rival:** práctica 0.82, reto 0.97, torneo [0.9, 0.97, 1.03].
- **Cómo se arma el rival:** en práctica, con el promedio de tu mazo. En retos y torneo, con una carta rival por cada carta tuya (±15 %).
- **Desempate:** ataque, luego defensa, luego rareza. Si las rondas quedan empatadas, gana el de más poder total.
- Rendirse no da premio. El mazo no repite criatura.

### Card Show

**Sedes** (se desbloquean por reputación):

| Sede | Reputación | Elemento favorito |
|---|---|---|
| CDMX Tianguis | 0 | Fuego |
| Puebla | 10 | Luz |
| Querétaro | 18 | Tierra |
| Guadalajara | 25 | Agua |
| Oaxaca | 35 | Aire |
| Monterrey | 50 | Fuego |
| Mérida | 60 | Agua |
| Tijuana | 75 | Sombra |
| Expo Nacional | 90 | Ninguno |

- **Cada sede tiene:**
  - cuota, espacio y gente;
  - demanda de sobres, sueltas y gradeadas;
  - el elemento favorito paga +30 %;
  - colores del salón, 4 vendedores locales, frases, saludo y música propia (generada con osciladores).
- **Invitaciones:** casi siempre una de las 3 sedes más grandes que ya tengas desbloqueadas. No repite la última.
- **Regateo:** el visitante ofrece su máximo × (0.68–0.85). El mínimo del vendedor es el valor × (0.95–1.15).
- **Reputación:** puntos × min(1, valor / 5).
- **Lo que compras en el show** se puede revender ahí mismo. Lo que sobra regresa a tu tienda.
- **Maleta:** puedes llevar sobres de tus estantes (5 sobres = 2 espacios).

### Acomodar

- Los estantes se mueven y giran en una cuadrícula de 0.25.
- No se pueden poner en las zonas libres: entregas, entrada, fila de la caja, mostrador y paso a la Sala 2.
- Tampoco pueden chocar con otro mueble ni quedar con el frente tapado o hacia la pared.
- Solo se acomoda con la tienda vacía o de noche.
- **Estantes extra del local:** $120 desde nivel 3 y $200 desde nivel 5.

---

## 7. Publicar en Vercel

Se publica desde la terminal del equipo de JL (`device_bash`), en la carpeta `Juego3D`:

```bash
cd "$HOME/mnt/Criaturas TCG/Juego3D" && export VERCEL_TOKEN=$(cat $HOME/.vtok) && \
npx -y vercel@latest deploy --prod --yes --scope oriomedia-7413s-projects 2>&1 | grep -v -i token | grep -i "ready\|error"
```

**La llave de Vercel:**
- Dura unas 8 horas.
- Si dice `Not authorized`, primero intenta `bash $HOME/vrenovar.sh`, que la renueva sin molestar a JL.
- En una sesión nueva la llave no existe. Hay que pedirla con el flujo de dispositivo: es un código que JL aprueba en su navegador.

**Flujo de dispositivo:**
1. Pide el código:
   ```bash
   curl -s -X POST https://api.vercel.com/login/oauth/device-authorization \
     -d "client_id=cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp" -d "scope=openid offline_access" > $HOME/.vdev.json
   chmod 600 $HOME/.vdev.json
   ```
2. Mándale a JL el enlace `verification_uri_complete`. Dura 10 minutos.
3. En la **misma** llamada de terminal, revisa cada 5 s `https://api.vercel.com/login/oauth/token` con `grant_type=urn:ietf:params:oauth:grant-type:device_code`.
4. Cuando llegue la respuesta, guarda `access_token` en `$HOME/.vtok` y `refresh_token` en `$HOME/.vrefresh` (los dos con `chmod 600`). Borra los JSON intermedios.
5. Recrea `$HOME/vrenovar.sh` si no existe.

**Importante:**
- Los procesos que se dejan corriendo en segundo plano en la terminal del equipo se cierran al terminar cada llamada. Por eso el `vercel login` normal no funciona ahí.
- Nunca imprimas la llave.

**Verificar en vivo:**
- `curl` recibe 403 por el «Security Checkpoint» de Vercel. Verifica con Playwright: abre el sitio, haz `fetch` de cada archivo y compáralo con el local.
- Las `.webp` cambian de bytes al pasar por la compu de JL, pero se ven idénticas.

---

## 8. Pruebas

**Ubicación:** `_herramientas/pruebas/` tiene las pruebas de Playwright, el script `correr_pruebas.sh` y `v_live.py` para comparar con lo publicado.

**Preparación:**
```bash
pip install playwright --break-system-packages && python3 -m playwright install chromium
```
- Las pruebas usan Chromium con `--use-gl=swiftshader` y un celular horizontal de 844×390.
- Guardan capturas en `/tmp/shots/`. Conviene mirarlas: muchas fallas son visuales (botones cortados, avisos encimados).

**Cada prueba:**

| Prueba | Revisa |
|---|---|
| `t_bloqueA` | Noche, teléfono, pausa y avisos |
| `t_bloqueB` | Gradeo en días, tendencia y regateo |
| `t_bloqueC` | Sedes por ciudad |
| `t_bloqueD` | Acomodar estantes |
| `t_gafete` | Gafete personalizado |
| `t_ola1` · `t_ola2` · `t_r2fix` | Correcciones de los testers |
| `t_f2` a `t_f5` | Fases 2 a 5 |
| `t_cobro` | Pantalla de cobro |
| `t_ola4` | Sobre que se rompe, álbum de coleccionista, LA TIENES / TE FALTA |
| `t_reinicio` | Reinicio único y botón «Reiniciar partida» |
| `t_codigo` | Código de partida |

- `t_f3` y `t_bloqueA` a veces fallan por tiempos cuando corren muchas a la vez. Córrelas solas antes de dar algo por roto.

**Simulaciones de economía:** `_herramientas/simulaciones/` tiene scripts de Node que importan `src/data/*.js`; ajusta la ruta del import. Se usaron para calibrar:
- `econ.mjs`: valor por sobre;
- `calib3.mjs`: duelos;
- `novato.mjs`: práctica con un mazo de novato.

**Testers simulados:**
- `_herramientas/testers/CONTEXTO_testers.md` describe 5 perfiles:
  - Diego: 14 años, nunca ha jugado TCG;
  - Mariana: coleccionista casual;
  - Don Ramiro: dueño de una tienda real;
  - Iván: competitivo;
  - Lalo: QA.
- Se lanzan como subagentes que juegan la versión publicada y reportan. Sus hallazgos se juntan en `Reporte de pruebas Criaturas TCG.html`.

---

## 9. Insights y lecciones

### Del juego
- **Lo que más gusta:** el arte de las cartas («las piden como fondo de pantalla»), cobrar con billetes y monedas, voltear cartas y la revelación del gradeo. El Card Show «se siente súper auténtico».
- **El juego engancha cuando se siente tu tienda.** La tienda 2D no enganchaba; la tienda 3D en primera persona sí.
- **La economía tiene que ser de tienda real.**
  - Antes un sobre traía 7× su precio en cartas y el juego se rompía (rico en 3 días, todo desbloqueado).
  - Con valores realistas, ahora se siente como un negocio de verdad.
  - Cada atajo de dinero rompe el juego: «Vender ya» al 100 %, arbitraje en el show, evadir el sueldo de Toño.
- **Los duelos necesitan decisiones reales.**
  - Mostrar el poder en la mano.
  - Que el rival no se arme con el promedio de tu mazo, porque eso abría la puerta al mazo trampa.
  - Que la práctica sea ganable para un novato.
- **En celular, el mundo debe pausarse con cualquier ventana abierta.** Los botones no pueden quedar cortados en horizontal y los avisos no pueden tapar botones.
- **Hay que cerrar el día y poder preparar la tienda sin clientes.** Fue la queja #1 de los amigos de JL.
- **El Día de Muertos debe ser temático, no omnipresente.** Va solo en las cartas de esa línea. Lo demás (pósters, lonas, gafete) sin papel picado ni calaveras ni cempasúchil.
- **Cada ciudad del Card Show tiene que sentirse distinta:** lugar icónico, colores, vendedores, frases, música y lo que más buscan.
- **Los jugadores no sabían en cuánto revender** ni cómo armar la maleta. Mostrar el precio de reventa y explicar la maleta lo resolvió.

### Del arte con ChatGPT
- **Siempre adjuntar la carta real de cada criatura** como referencia.
  - Escribir los prompts solo con la descripción de texto sale mal. Ejemplo: Ceibito salió como un mono realista con un árbol amarrado a la espalda, y en la carta es un monito tierno con una rama.
  - Para arreglar una imagen no se regenera: se edita solo esa criatura, adjuntando la imagen y la carta. Las referencias están en `CardShow/Ciudades/referencias/`.
- Las criaturas en estilo chibi, como en las cartas, se ven mejor que las versiones «heroicas».
- **Formatos que usamos:**
  - **Lonas:** se generan en 3:2 y se recortan a 2:1 (1400×700 webp). El título y la cinta con la ciudad deben ir en la franja central.
  - **Pósters:** 2:3, se convierten a 640×960 webp.
  - **Gafete:** se recorta a la placa (724×1105). El juego pinta encima el nombre del expositor y de la tienda, sobre el código de barras.
- **Dónde se guarda:** PNG originales en la carpeta de arte y versión webp en `Juego3D/img/...`. El juego usa una imagen genérica si falta la de una ciudad.

### Del proceso
- **Antes de entregar:** probar en local, publicar, verificar en vivo con Playwright y mirar las capturas en celular horizontal.
- **Trabajo en paralelo:** mientras JL genera imágenes, se programa el siguiente bloque.

---

## 10. Pendientes y deuda técnica

**Del roadmap:**
- **Conectar PostHog** (los ganchos en `medicion.js` ya están listos).
- **Fase 6, Play Store:** nombre final del juego, monetización y empaquetado (por ejemplo, PWA o TWA).
- **Volver a correr a los 5 testers** sobre los bloques A–D y actualizar el roadmap y el reporte.

**Detalles de pulido sin hacer:**
- Bono de coleccionista del Card Show que nunca aplica y globos de texto cortados.
- **Acomodar:** las mesas de juego de la Sala 2 siguen fijas (estantes, mesa de sueltas y vitrina ya se mueven).

**Temporada Navidad (activa del 1 dic al 6 ene):**
- Sobre Navideño: $6, nivel 1, trae 3 cartas Origen + 2 de temporada (50% común, 28% rara, 15% épica, 7% ilustración; la colección completa sale en ~127 sobres, mediana simulada). Fuera de temporada no se vende y su valor de mercado baja ×0.6.
- Colección de 45 cartas (N01–N45, `temporada.js`): 12 versiones navideñas de criaturas existentes, 9 criaturas nuevas con 3 fases (Ponchín, Esferín, Nochebuenita, Luzbelín, Piñatín, Reyín y los espíritus Recuerdín / Presentín / Porvenín de la Navidad Pasada, Presente y Futura) y 6 ilustraciones especiales. Póster de temporada junto a la puerta.
- **Arte con la API de imágenes de OpenAI** (`_herramientas/arte_api/`): `hacer_trabajos.py` arma `trabajos.json` (prompts y referencias), `generar.py` genera en paralelo y salta lo ya hecho; las fases 2 y 3 usan la imagen de la fase anterior como referencia. Originales en `Navidad/api/`, webp en `Juego3D/img/navidad/`. La llave vive solo en `~/.openai_key` del dispositivo (fuera de la carpeta) y hay que volver a guardarla en cada sesión nueva. Costo aproximado: 9 centavos de dólar por imagen.

**Deuda técnica:**
- `Game.js` es un solo archivo de ~2,200 líneas. Funciona, pero conviene separarlo por sistemas (Card Show, duelos, teléfono, acomodo) antes de la Fase 6.
- Clientes y Toño caminan en línea recta a su destino; no esquivan muebles. Con estantes movidos pueden atravesar uno.
- La música del show es básica (osciladores). Se podría reemplazar por pistas reales con licencia.

**Reinicio único de partidas:** `Game.js` tiene `const REINICIO = '2026-12-06'`. Si alguien abre el juego y no tiene esa marca, su partida (y el respaldo) se borra una sola vez y sale un aviso. Para volver a reiniciar a todos en una versión futura, basta con cambiar esa fecha.

---

## 11. Bitácora

- **5 dic 2026:**
  - Bloques A, B, C y D publicados y verificados en vivo.
  - Arte de las 9 sedes conectado; las criaturas se corrigieron con la carta de referencia.
  - Gafete personalizado.
  - Nueva llave de Vercel con renovación.
  - Se creó este archivo y `_herramientas/`.
  - Ola 4 publicada y verificada en vivo, junto con el reinicio único de partidas (fecha `2026-12-05`; se repitió el 6 dic con `2026-12-06` para estrenar la Navidad). El botón «Reiniciar partida» ahora también borra el respaldo (antes la partida vieja volvía desde la copia de respaldo).
  - Ronda de pendientes + Navidad + app «Sobres» publicada y verificada en vivo (`t_navidad.py` 10/10). La fecha de reinicio NO se cambió.
  - Temporada Navidad ampliada a 45 cartas con arte generado por la API (9 criaturas nuevas × 3 fases, 12 navideñas, 6 ilustraciones, sobre, caja y póster). Publicada y verificada en vivo.
- **6 dic 2026:** mesa vacía con botón para llenarla ahí mismo, código de respaldo robusto («Generar mi código», compartir), análisis de My Card Shop Simulator y Bloque E publicado y verificado en vivo. Siguen los Bloques F (vender y celebrar) y G (coleccionar) del análisis.
- **6 dic 2026 (noche):** Bloque F publicado y verificado en vivo. Falta el Bloque G (álbum como carpeta y logros). Nota: `t_bloqueB` a veces falla por el precio al azar de la carta del puesto (no es por este bloque).
- **6 dic 2026 (noche):** Bloque G publicado y verificado en vivo. Con esto quedó todo lo del análisis de My Card Shop Simulator (Bloques E, F y G).
- **7 dic 2026:** álbum a pantalla completa (fuera del teléfono: filtros arriba, página y salir abajo; el ícono Álbum lo abre directo); arreglado el toque en cartas que a veces no abría (el clic fantasma cerraba el zoom: ahora se abre en «click»); en ✨ Sobres, si no tienes de ese tipo el botón dice «Comprar y abrir» y lo hace de una vez.
