// ===== Carta v2: estadísticas y render (propuesta) =====
(function () {
  const EL2 = {
    fuego: { c: "#ff6b3d", nom: "Fuego", ico: '<path d="M12 2c1.2 4.2 5.5 6.2 5.5 11.3A5.5 5.5 0 0 1 6.5 13.6c0-2.6 1.4-4 2.4-6 .9 1.2 1.5 2.4 1.6 4.1C11.8 9.3 12.4 6 12 2z"/>' },
    agua: { c: "#3b9bff", nom: "Agua", ico: '<path d="M12 2.5C9 7.3 5.8 10.6 5.8 14.6a6.2 6.2 0 0 0 12.4 0c0-4-3.2-7.3-6.2-12.1z"/>' },
    tierra: { c: "#5fbf3f", nom: "Tierra", ico: '<path d="M4.5 19.5C4.5 9.5 10.5 4 20 4c0 9.5-5.5 15.5-15.5 15.5zm2.2-2.3 8.6-8.6-.9-.9-8.6 8.6z"/>' },
    aire: { c: "#5fd4f0", nom: "Aire", ico: '<path d="M3 9h10.5a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H3zm0 4h14.5a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3zm0 4h6v2H3z"/>' },
    sombra: { c: "#a66bff", nom: "Sombra", ico: '<path d="M14.5 2.5a9.5 9.5 0 1 0 7 16A8 8 0 0 1 14.5 2.5z"/>' },
    luz: { c: "#f5b93a", nom: "Luz", ico: '<circle cx="12" cy="12" r="4.6"/><path d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4.2 5.6l1.4-1.4 2.8 2.8L7 8.4zm11.4 11.4 1.4-1.4 2.8 2.8-1.4 1.4zM4.2 18.4l2.8-2.8 1.4 1.4-2.8 2.8zM15.6 7l2.8-2.8 1.4 1.4L17 8.4z"/>' }
  };
  const ICO = {
    atk: '<path d="M14.5 3H21v6.5l-9.6 9.6 1.6 1.6-1.4 1.4-2.9-2.9-3.2 3.2-1.5-1.5 3.2-3.2-2.9-2.9 1.4-1.4 1.6 1.6z"/>',
    def: '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/>',
    vid: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>'
  };
  // efectos por elemento (ejemplos para el juego en mesas)
  // el texto dice exactamente la regla del duelo: +25 de poder contra el elemento al que le gana
  const EFECTO = {
    fuego: ["Llamarada", "En duelo: +25 de poder contra criaturas de Aire."],
    agua: ["Marea", "En duelo: +25 de poder contra criaturas de Fuego."],
    tierra: ["Raíces", "En duelo: +25 de poder contra criaturas de Agua."],
    aire: ["Ráfaga", "En duelo: +25 de poder contra criaturas de Tierra."],
    sombra: ["Susto", "En duelo: +25 de poder contra criaturas de Luz."],
    luz: ["Destello", "En duelo: +25 de poder contra criaturas de Sombra."]
  };
  const MOD = { // ajuste por elemento: [ataque, defensa, vida]
    fuego: [15, -5, 0], agua: [0, 0, 20], tierra: [-5, 15, 10], aire: [5, -5, -10], sombra: [10, 0, -10], luz: [0, 5, 10] };
  const RZ = {
    comun: ["●", "m-bronce", "Común"], poco_comun: ["◆", "m-plata", "Poco común"], rara: ["★", "m-oro", "Rara"],
    despertar: ["✸", "m-brasa", "Despertar"], arte_especial: ["★★", "m-oro", "Arte Especial"], dia_de_muertos: ["✿", "m-oro", "Día de Muertos"],
    mitica: ["♛", "m-oro", "Mítica"], mitica_arte_especial: ["♛★", "m-oro", "Mítica Arte"], trofeo: ["🏆", "m-oro", "Familia"],
    navidad: ["❄", "m-plata", "Navideña"], navidad_rara: ["❄★", "m-oro", "Navideña rara"], navidad_epica: ["❄♛", "m-oro", "Navideña épica"], navidad_ilustracion: ["❄✦", "m-oro", "Ilustración"]
  };
  // pequeña variación fija por familia (o por nombre): así dos cartas del mismo nivel no salen idénticas
  const semilla = t => { let h = 0; for (const ch of String(t || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  // estadísticas: dependen de la etapa y el elemento; las versiones especiales comparten las de su carta base
  function stats(c) {
    if (c.tipo === "lugar" || c.tipo === "familia") return null;
    let et = c.etapa || 3, mult = 1, costo = et;
    if (c.tipo === "despertar") { mult = 1.25; costo = 4; }
    const h = semilla(c.familia || c.base || c.nombre), va = (h % 5) - 2, vd = ((h >> 7) % 3) - 1, vv = ((h >> 4) % 3) - 1; // ataque -2..2 · defensa -1..1 · vida -1..1 (en pasos de 5 o 10)
    if (c.tipo === "mitica" || c.tipo === "mitica_arte_especial" || c.mitica_nav) {
      const m = MOD[c.elemento] || [0, 0, 0]; // cada mítica tiene las de su elemento
      return { atk: 120 + m[0] * 2, def: 90 + m[1] * 2, vid: 200 + m[2] * 2, costo: 5 };
    }
    const base = [[0, 0, 0], [20, 15, 40], [45, 30, 80], [80, 55, 130]][et], m = MOD[c.elemento] || [0, 0, 0];
    const r = i => Math.max(5, Math.round((base[i] + m[i] * (et / 2)) * mult / 5) * 5);
    return { atk: Math.max(5, r(0) + va * 5), def: Math.max(5, r(1) + vd * 5), vid: Math.max(10, r(2) + vv * 10), costo };
  }
  const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
  function carta2(c, o = {}) {
    const e = EL2[c.elemento] || { c: "#a89c7a", nom: "Lugar", ico: '<path d="M2 20 9 7l4 7 3-4 6 10z"/>' };
    const rz = RZ[c.rareza] || RZ.comun, st = stats(c);
    const full = ["arte_especial", "mitica_arte_especial", "dia_de_muertos", "navidad"].includes(c.tipo);
    const metal = c.tipo === "lugar" ? "m-piedra" : rz[1];
    const nom = c.tipo === "despertar" ? c.nombre.replace(" Despertar", "") : c.nombre;
    const sub = c.tipo === "criatura" ? ["", "Bebé", "Joven", "Final"][c.etapa] + " · " + e.nom
      : c.tipo === "lugar" ? "Lugar" : c.tipo === "despertar" ? "Despertar · " + e.nom
      : c.tipo === "mitica" || c.tipo === "mitica_arte_especial" ? "Mítica · " + e.nom : c.tipo === "familia" ? "Trofeo" : c.tipo === "navidad" ? rz[2] + " · " + e.nom : rz[2];
    const ef = c.tipo === "lugar" ? ["Terreno", "Mientras esté en juego, tus criaturas hacen +10 de daño."] : EFECTO[c.elemento] || ["", ""];
    const cls = ["c2", metal, "q-" + c.rareza, "t-" + c.tipo, c.set === "N" ? "navset" : "", full ? "full" : "", o.brillante ? "brill" : "", o.cls || ""].join(" ");
    const mit = c.tipo === "mitica" || c.tipo === "mitica_arte_especial";
    return `<div class="${cls}" data-n="${c.n}" data-b="${o.brillante ? 1 : 0}" style="--el:${e.c}">
      <div class="pan">
        ${c.tipo === "dia_de_muertos" ? `<div class="papel">${"<span></span>".repeat(10)}</div>` : ""}
        <div class="cab">${st && !full ? `<div class="costo">${st.costo}</div>` : ""}
          <div class="nomb"><div class="nom">${nom}</div><span class="sub">${sub}</span></div>
          <div class="gema">${svg(e.ico)}</div></div>
        <div class="ven"><div class="arte"><img src="${c.img}" alt="" loading="${o.lazy ? "lazy" : "eager"}" decoding="async"></div></div>
        ${st && o.stats !== false ? `<div class="stats"><span class="st atk"><i>${svg(ICO.atk)}</i>${st.atk}</span><span class="st def"><i>${svg(ICO.def)}</i>${st.def}</span><span class="st vid"><i>${svg(ICO.vid)}</i>${st.vid}</span></div>` : ""}
        ${c.tipo === "familia" ? "" : `<div class="txtc"><div class="efe"><b>${ef[0]}.</b> ${ef[1]}</div>${c.desc && !full ? `<div class="sab">${c.desc}</div>` : ""}</div>`}
        <div class="pie"><span class="set"><em>${c.set || "O"}</em><span>${c.numero}</span></span><span class="rz"><s>${rz[0]}</s></span></div>
      </div>
      ${c.tipo === "despertar" ? `<div class="liston">DESPERTAR</div>` : ""}
      ${c.tipo === "familia" ? `<div class="liston">FAMILIA</div>` : ""}
      ${c.set === "N" ? `<div class="liston nav">${c.ilustracion ? "✦ ILUSTRACIÓN ✦" : "❄ NAVIDAD ❄"}</div>` : ""}
      ${mit ? `<span class="orn a"></span><span class="orn b"></span><span class="orn c"></span><span class="orn d"></span><div class="cresta">MÍTICA</div>` : ""}
      <div class="foil"></div><div class="brillo"></div>
      ${o.cnt > 1 ? `<span class="cnt">×${o.cnt}</span>` : ""}${o.nueva ? `<span class="nueva">NUEVA</span>` : ""}
    </div>`;
  }
  // inclinación con el dedo o el mouse: mueve la luz y el foil
  function inclinar(el) {
    const mover = (x, y) => {
      const r = el.getBoundingClientRect(), px = (x - r.left) / r.width, py = (y - r.top) / r.height;
      el.style.setProperty("--mx", px * 100 + "%"); el.style.setProperty("--my", py * 100 + "%"); el.style.setProperty("--tilt", 1);
      el.style.transform = `perspective(900px) rotateY(${(px - .5) * 18}deg) rotateX(${(.5 - py) * 18}deg)`;
    };
    el.addEventListener("pointermove", e => mover(e.clientX, e.clientY));
    el.addEventListener("pointerdown", e => mover(e.clientX, e.clientY));
    const soltar = () => { el.style.transform = ""; el.style.setProperty("--tilt", 0); el.style.setProperty("--mx", "50%"); el.style.setProperty("--my", "50%"); };
    el.addEventListener("pointerleave", soltar); el.addEventListener("pointerup", soltar);
    el.style.transition = "transform .15s ease-out"; el.style.touchAction = "none";
  }
  window.carta2 = carta2; window.statsCarta = stats; window.inclinarCarta = inclinar;
})();
