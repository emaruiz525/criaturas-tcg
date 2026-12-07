# Criaturas TCG · versión web y celular

Juego de tienda de cartas en 3D (Three.js). Se juega en https://criaturas-tcg.vercel.app

| Carpeta | Qué tiene |
|---|---|
| `index.html`, `styles.css` | Pantalla e interfaz |
| `src/game/` | Lógica del juego (`Game.js`) |
| `src/data/` | Cartas, temporadas, diálogos y datos. **Fuente única de cartas**: la versión de Roblox las convierte desde aquí |
| `src/world/` | Tienda 3D, muebles y clientes |
| `cartas2.js`, `cartas2.css`, `datos.js` | Las cartas y su diseño |
| `img/` | Arte de cartas, sobres y tienda |
| `herramientas/pruebas/` | Pruebas automáticas (Playwright) |
| `herramientas/arte_api/` | Generación de arte con la API de imágenes (la llave nunca va en el repositorio) |
| `docs/` | Contexto del proyecto |

La versión de Roblox vive en el repositorio `criaturas-tcg-roblox`.

Publicar: `vercel deploy --prod` desde la raíz (la carpeta `herramientas`, `docs` y este README no se publican).
