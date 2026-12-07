# Arma trabajos.json con todas las imágenes de la temporada navideña.
import json

IMG = 'Juego3D/img/'
REF = 'Navidad/referencias/'
NO = ' No text, no letters, no numbers, no card frame, no border, no logo. No skulls, no marigold flowers, no papel picado.'
ESTILO = (' Same art style as the attached style references: cute 3D-render chibi fantasy creature, big glossy eyes with highlights, '
          'soft glow, vibrant saturated colors, small Mexican folk-art dot and flower patterns on the body.')
FONDO = {
    'fuego': 'warm red-orange glowing gradient background with floating embers',
    'agua': 'deep teal and blue glowing gradient background with floating bubbles and snowflakes',
    'tierra': 'deep green and warm earthy glowing gradient background with floating leaves and sparkles',
    'aire': 'soft sky-blue and lilac glowing gradient background with floating wind swirls and sparkles',
    'sombra': 'deep purple night glowing gradient background with floating soft lights and stars',
    'luz': 'golden cream glowing gradient background with floating light sparkles',
}

# (id, elemento, [fase1, fase2, fase3])
LINEAS = [
    ('ponchin', 'fuego', [
        'a tiny round baby creature shaped like a little Mexican clay jarrito of hot ponche navideno, warm amber body, little tejocote fruits as cheeks, two cinnamon sticks as tiny horns, steam curling from its head, short stubby legs',
        'a bigger playful creature whose body is a decorated Mexican clay olla full of glowing hot ponche, handle-shaped arms, sugar-cane stalks along its back, tejocotes orbiting around it, plumes of fragrant steam, dynamic jumping pose',
        'a large powerful guardian creature made of a giant decorated Mexican clay olla de barro brimming with glowing ponche, antlers of cinnamon sticks, armor of guava slices and sugar cane, an aura of fiery steam, standing heroically over glowing hearth embers',
    ]),
    ('esferin', 'agua', [
        'a tiny baby vaquita porpoise (cute round dark-eyed patches) curled up inside a transparent hand-blown glass Christmas ornament sphere filled with water and floating snowflakes, peeking out happily, a small golden ornament cap on top',
        'a playful young vaquita porpoise swimming freely, wearing the hand-blown glass ornament sphere as a bubble helmet, iridescent frost patterns on its skin, a trail of snowflakes and tiny glass ornaments',
        'a majestic large vaquita porpoise whose body looks like iridescent hand-blown Christmas glass, dozens of glass ornament spheres orbiting it, ice crystals and a swirling underwater snowstorm, powerful and magical',
    ]),
    ('nochebuenita', 'tierra', [
        'a tiny baby teporingo (Mexican volcano rabbit, small round ears) whose ears are red nochebuena poinsettia petals, little green leaf patches on its fur, a golden flower center on its forehead',
        'a bigger young teporingo rabbit hopping energetically, a mane and fluffy tail of bright red nochebuena poinsettia bracts, green vines wrapped on its legs, petals flying around',
        'a majestic large guardian rabbit of the volcano slopes with a huge radiant crown-mane of blooming red nochebuena poinsettias, paws armored with volcanic rock and moss, glowing golden flower-center eyes, standing on a mountain slope',
    ]),
    ('luzbelin', 'sombra', [
        'a chubby tiny comical little devil character from a Mexican pastorela Christmas play: reddish-purple skin, two tiny horns, a toy pitchfork made of a stick and cardboard, a small cape of shiny tinsel, a cardboard theater mask pushed up on its head, mischievous grin, cute and silly, not scary',
        'a taller theatrical villain devil from a Mexican pastorela play striking a dramatic pose under a stage spotlight, sequined purple cape, curled horns, a bigger cardboard pitchfork decorated with tinsel, comedic and family friendly',
        'a grand comedic theater devil king from a Mexican pastorela on a stage with red velvet curtains, huge sequined cape, big curled horns, glowing eyes, dramatic purple stage smoke, a giant tinsel pitchfork, funny and family friendly, not scary',
    ]),
    ('pinaton', 'aire', [
        'a tiny round baby creature that looks like the clay center of a traditional Mexican Christmas pinata, three small colorful paper cones as ears and tail, fluffy fringed tissue-paper fur in bright pink, yellow and turquoise, ribbon tail',
        'a flying creature shaped like a classic seven-point star Mexican pinata, its paper cones as limbs and ears, long colorful streamer ribbons trailing in the wind, cheerful face in the center',
        'a huge majestic flying guardian shaped like a seven-point star Mexican pinata with wings made of layers of shiny foil and tissue paper, candies, tangerines and sugar canes swirling around it in the wind, epic and joyful',
    ]),
    ('reyin', 'luz', [
        'EXACTLY the same creature as the first attached image (a small guardian made of Mexican Rosca de Reyes bread with a crown of candied fruit, holding a tiny baby figurine)',
        'a bigger young guardian whose body is shaped like a ring-shaped Rosca de Reyes bread, golden sugar-crust armor, a taller crown of candied ate strips and figs, several tiny baby figurines peeking from the bread, warm golden light',
        'a majestic regal king guardian inspired by the Three Wise Kings: a flowing royal cape, a grand crown of candied fruit and gold, a glowing ring of rosca bread floating behind it like a halo, holding a shining star, generous and wise',
    ]),
    ('pasado', 'luz', [
        'EXACTLY the same creature as the first attached image (a small gentle glowing ghost spirit of Christmas Past made of warm candle light, holly sprig on its head, holding a tiny lit candle)',
        'a bigger ghost spirit of Christmas Past floating gracefully, translucent body of warm candle light and sepia memories, holding an old brass lantern, faded sepia photographs and old toys floating around it like memories, a crown of holly and small candles',
        'a majestic large ghost spirit of Christmas Past: flowing translucent robes of golden candlelight, a crown of many lit candles, an antique clock with hands turning backwards glowing behind it, swirling sepia memories of old Christmas celebrations around it, wise and kind',
    ]),
    ('presente', 'fuego', [
        'a tiny plump cheerful ghost spirit of Christmas Present, round like a little bell, translucent warm glow, wearing a tiny green robe with white fur trim and a little holly crown, hugging a small steaming tamal, rosy cheeks',
        'a bigger jolly ghost spirit of Christmas Present: translucent round giant-belly body, long green robe with white fur trim, crown of holly with red berries, holding up a glowing torch shaped like a cornucopia, plates of tamales and bunuelos floating around it',
        'a huge majestic jolly ghost giant of Christmas Present seated on a throne of Mexican Christmas feast (tamales, ponche ollas, bunuelos, fruit), flowing green robe with white fur, grand holly crown, raising a blazing golden torch that sprinkles warm sparks, generous and joyful',
    ]),
    ('futuro', 'sombra', [
        'a tiny cute hooded shadow ghost of Christmas Yet to Come: a little dark hooded cloak with nothing visible inside except two soft glowing eyes, tiny sleeves, holding a miniature hourglass of starlight sand, shy and adorable, not scary',
        'a taller mysterious hooded ghost of Christmas Yet to Come gliding over snow, long tattered dark cloak, two glowing eyes in the shadow of the hood, one sleeve pointing forward, an hourglass of starlight sand floating beside it, mysterious but family friendly',
        'a towering majestic hooded ghost of Christmas Yet to Come on a snowy hill at night, an enormous flowing dark cloak that dissolves into stars, two bright glowing eyes inside the hood, a giant floating hourglass of starlight sand and floating clock gears around it, awe-inspiring but family friendly, no skulls, no skeletons',
    ]),
]

trabajos = []
for lid, el, fases in LINEAS:
    for i, desc in enumerate(fases, start=1):
        out = f'Navidad/api/{lid}_{i}.png'
        if i == 1:
            if lid in ('reyin', 'pasado'):
                refs = ['Navidad/pruebas/ficha_reyin.png' if lid == 'reyin' else 'Navidad/api/espiritu_1.png', IMG + 'criatura_ajolumbre_1.webp']
                p = (f'Re-render the creature from the first image as trading-card creature art. It is {desc}. Keep its design identical. '
                     f'Use the second image only as composition and background reference: creature centered full body on a {FONDO[el]}.' + ESTILO + NO)
            else:
                refs = [IMG + 'criatura_ajolumbre_1.webp', IMG + 'criatura_cenotin_1.webp']
                p = ('The attached images are STYLE references only; do not copy their species. Create a brand-new original creature for a Mexican-themed trading card game, '
                     f'evolution stage 1 (baby, small and cute): {desc}.' + ESTILO +
                     f' Square composition, creature centered and full body, on a {FONDO[el]}, like the references.' + NO)
            dep = None
        else:
            prev = f'Navidad/api/{lid}_{i-1}.png'
            refs = [prev, IMG + f'criatura_ajolumbre_{i}.webp']
            etapa = 'stage 2 (young, bigger, more dynamic pose)' if i == 2 else 'stage 3 (final, large, powerful, heroic pose, standing on fitting terrain)'
            p = ('The first attached image is the previous evolution stage of this creature. Evolve it into its next evolution, ' + etapa + f': {desc}. '
                 'Keep the same color palette, materials and identity so it is clearly the same evolutionary line. '
                 'The second attached image only shows how this evolution stage looks in this game (style, framing and pose energy); do not copy its species.' + ESTILO +
                 f' Square composition, on a {FONDO[el]}.' + NO)
            dep = prev
        trabajos.append({'out': out, 'refs': refs, 'prompt': p, 'size': '1024x1024', 'dep': dep})

# Las 12 navideñas (versiones de criaturas que ya existen)
VARIANTES = [
    (1, 'ajolumbre', 'criatura_ajolumbre_1.webp', 'the fire axolotl wearing a small red Santa hat, happily holding a little clay jarrito of steaming ponche navideno with cinnamon sticks and fruit, warm string lights glowing in the background'),
    (2, 'chilcoyo', 'criatura_chilcoyo_1.webp', 'the chili coyote playfully tangled in colorful Christmas string lights, laughing, a few shiny Christmas ornaments rolling on the floor of a cozy decorated room'),
    (3, 'cenotin', 'criatura_cenotin_1.webp', 'the glowing octopus decorating a small Christmas tree with shiny ornaments using all of its tentacles at once, soft blue and gold light'),
    (4, 'guacamin', 'criatura_guacamin_1.webp', 'the macaw wearing a crown of bright red nochebuena (poinsettia) flowers, surrounded by golden sparkles and twinkling lights'),
    (5, 'monarquin', 'criatura_monarquin_1.webp', 'the butterfly-winged fox flying through the night sky carrying a colorful traditional 7-point star pinata with ribbons'),
    (6, 'ululin', 'criatura_ululin_1.webp', 'the owl wearing a cozy knitted scarf, holding a small lit candle inside a paper lantern for a posada, calm starry night'),
    (7, 'cimarrin', 'criatura_cimarrin_1.webp', 'the little bighorn lamb with rock horns, wearing a small golden bell collar, resting on soft hay and moss under a warm glowing star'),
    (8, 'venadin', 'criatura_venadin_1.webp', 'the fawn with crystal antlers wrapped in tiny golden Christmas lights like a magical reindeer, standing in a gentle snowfall at night'),
    (9, 'nopalin', 'criatura_nopalin_1.webp', 'the hedgehog whose nopal-cactus spines are decorated like a Christmas tree with tiny ornaments and lights and a golden star on top, very proud'),
    (10, 'xolombrita', 'criatura_xolombrita_1.webp', 'the glowing turquoise ghost xolo puppy wearing a red scarf, leading a posada procession holding a small paper farolito lantern, friendly and cute (not spooky)'),
    (11, 'fenixochitl', 'mitica_fenixochitl.webp', 'the majestic fire phoenix flying over a small Mexican town at night full of Christmas lights, fireworks and a giant shining star, epic and celebratory'),
    (12, 'lagunastro', 'mitica_lagunastro.webp', 'the cosmic whale leaping out of a lake that reflects thousands of Christmas lights, a giant nochebuena (poinsettia) made of light glowing in the starry sky, epic'),
]
for num, base, ref, escena in VARIANTES:
    p = ('Square full-art trading card illustration. Same art style as the attached reference: vibrant painterly fantasy, cute creature with big shiny eyes, soft glow, rich saturated colors, high detail. '
         f'Scene: {escena}. Keep the creature EXACTLY as in the attached reference image: same species, body shape, colors, markings and proportions; only add the Christmas items described. '
         'Mexican Christmas mood (posadas, nochebuenas, pinatas, ponche, paper lanterns, string lights).' + NO)
    trabajos.append({'out': f'Navidad/api/nav_{num:02d}_{base}.png', 'refs': [IMG + ref], 'prompt': p, 'size': '1024x1024', 'dep': None})

# 6 ilustraciones especiales (estilo de las cartas de ilustración: paisaje pintado, criatura pequeña en la escena)
ILUS = [
    ('ilus_posada', ['criatura_ajolumbre_1.webp', 'criatura_chilcoyo_1.webp'], 'the fire axolotl and the chili coyote (from the attached creature references) walking together at night with small lit candles, asking for posada at the wooden door of a cozy Mexican village house decorated with paper lanterns and nochebuenas'),
    ('ilus_arbol', ['criatura_xolombrita_1.webp'], 'the glowing turquoise ghost xolo puppy (from the attached creature reference) sleeping peacefully curled up under a big decorated Christmas tree, surrounded by wrapped gifts, in a warm living room lit by string lights'),
    ('ilus_farolitos', ['criatura_monarquin_1.webp'], 'the butterfly-winged fox (from the attached creature reference) flying over a Mexican colonial town at night where hundreds of glowing paper farolitos line the streets and rooftops'),
    ('ilus_cenote', ['criatura_cenotin_1.webp'], 'the glowing octopus (from the attached creature reference) floating happily in a cenote cave whose rocks and hanging roots are decorated with thousands of tiny Christmas string lights reflected in the water'),
    ('ilus_rosca', ['criatura_venadin_1.webp'], 'the fawn with crystal antlers (from the attached creature reference) carrying a giant Rosca de Reyes on its back across a snowy pine forest at sunrise'),
    ('ilus_estrella', ['mitica_fenixochitl.webp'], 'the majestic fire phoenix (from the attached creature reference) placing a blazing golden star on top of a gigantic Christmas tree in a crowded Mexican main square at night, fireworks'),
]
for nombre, refs, escena in ILUS:
    p = ('Square full-art special illustration trading card. The FIRST attached image is the art-style reference: painterly landscape illustration with rich textured brushwork, wide scenic environment, '
         'the creature fairly small within a big beautiful scene, cinematic lighting. The other attached image(s) show the creature(s) to include: keep them exactly the same species, colors and markings. '
         f'Scene: {escena}.' + NO)
    trabajos.append({'out': f'Navidad/api/{nombre}.png', 'refs': [IMG + 'ir_ajolumbre_1.webp'] + [IMG + r for r in refs], 'prompt': p, 'size': '1024x1024', 'dep': None})

# Sobre, caja y póster
trabajos.append({'out': 'Navidad/api/sobre_navidad.png', 'refs': [REF + 'ref_sobre.png', IMG + 'criatura_ajolumbre_1.webp', 'Navidad/pruebas/ficha_reyin.png'], 'size': '1024x1536', 'dep': None,
    'prompt': 'Vertical 2:3 illustration for the front of a trading card booster pack, same composition style as the first attached reference. A festive Mexican Christmas night: the cute fire axolotl (second image) wearing a Santa hat and the little Rosca de Reyes guardian (third image) together with a colorful seven-point star pinata, red nochebuenas, warm string lights and a starry sky. Red, green and gold palette, magical glow. Keep the upper and lower 12% simple (they get covered by the pack foil edges).' + NO})
trabajos.append({'out': 'Navidad/api/caja_navidad.png', 'refs': [REF + 'ref_caja.png'], 'size': '1024x1024', 'dep': None,
    'prompt': 'Square image of the top of a cardboard shipping box, exactly the same style as the attached reference: kraft cardboard texture, stamped one-color ink illustration, "this side up" and "fragile" icons in the corners. Change the stamp to a Christmas theme in red ink: cute creatures wearing Santa hats around a booster pack decorated with a Christmas star, a pinata and nochebuenas. No words. No skulls, no marigolds, no papel picado.'})
trabajos.append({'out': 'Navidad/api/poster_navidad.png', 'refs': [IMG + 'criatura_ajolumbre_1.webp', 'Navidad/pruebas/ficha_reyin.png'], 'size': '1024x1536', 'dep': None,
    'prompt': 'Vertical 2:3 store poster for a trading card shop, painterly fantasy collectible card game style. Big festive title text "¡FELIZ NAVIDAD!" in chunky golden letters with a red outline at the top, and a smaller red ribbon banner below it with the text "SOBRES NAVIDEÑOS". Illustration: the cute fire axolotl from the first image wearing a Santa hat and the little Rosca de Reyes guardian from the second image around a shiny booster pack, with a star pinata, nochebuenas and string lights. Red, green and gold. Only those two texts, spelled exactly. No skulls, no marigolds, no papel picado.'})

json.dump(trabajos, open('/mnt/user-data/outputs/arte_api/trabajos.json', 'w'), ensure_ascii=False, indent=1)
print(len(trabajos))
