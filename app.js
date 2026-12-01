(function () {
  const colores = ["--rojo", "--azul", "--amarillo", "--verde", "--rosa", "--violeta"];
  const meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const CLAVE = "calendario-abiertas";

  const fachada = document.getElementById("fachada");
  const dialogo = document.getElementById("sorpresa");
  const cuerpo = document.getElementById("sorpresa-cuerpo");
  const etiquetaDia = document.getElementById("sorpresa-dia");
  const aviso = document.getElementById("aviso");

  document.getElementById("titulo").textContent = "Diciembre para " + CONFIG.nombre;
  document.title = "Diciembre para " + CONFIG.nombre;

  // ---- fecha de hoy y qué puertas se pueden abrir ----
  const ahora = new Date();
  const mismoMes = ahora.getFullYear() === CONFIG.anio && ahora.getMonth() + 1 === CONFIG.mes;
  const pasado = ahora.getFullYear() > CONFIG.anio ||
    (ahora.getFullYear() === CONFIG.anio && ahora.getMonth() + 1 > CONFIG.mes);
  const diaHoy = mismoMes ? ahora.getDate() : 0;

  function sePuedeAbrir(dia) {
    return CONFIG.modoPrueba || pasado || (mismoMes && dia <= diaHoy);
  }

  const hoy = document.getElementById("hoy");
  if (mismoMes && diaHoy <= 24) hoy.textContent = diaHoy + " y todas las anteriores";
  else if (pasado) hoy.textContent = "cualquier día: ya están todas abiertas";
  else hoy.textContent = "1 de " + meses[CONFIG.mes - 1] + " en adelante";

  // ---- puertas ya abiertas (se guardan en este navegador) ----
  let abiertas = [];
  try { abiertas = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch (e) { abiertas = []; }
  function guardarAbierta(dia) {
    if (abiertas.includes(dia)) return;
    abiertas.push(dia);
    try { localStorage.setItem(CLAVE, JSON.stringify(abiertas)); } catch (e) { /* sin guardado */ }
  }

  // ---- armar la fachada ----
  const candadoSVG = '<svg class="candado" viewBox="0 0 16 20" aria-hidden="true"><rect x="1" y="8" width="14" height="11" rx="2" fill="currentColor"/><path d="M4 8V5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  PUERTAS.slice().sort((a, b) => a.dia - b.dia).forEach((p, i) => {
    const color = "var(" + colores[i % colores.length] + ")";
    const li = document.createElement("li");
    li.className = "hueco";
    li.innerHTML = '<span class="hueco-adentro" aria-hidden="true">♥</span>';

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "puerta";
    boton.style.setProperty("--color", color);
    const disponible = sePuedeAbrir(p.dia);
    boton.innerHTML = '<span class="chapa">' + p.dia + "</span>" + (disponible ? "" : candadoSVG);

    if (disponible) {
      boton.setAttribute("aria-label", "Abrir la puerta del " + p.dia + " de " + meses[CONFIG.mes - 1]);
      if (mismoMes && p.dia === diaHoy && !abiertas.includes(p.dia)) boton.classList.add("de-hoy");
    } else {
      boton.setAttribute("aria-disabled", "true");
      boton.setAttribute("aria-label", "Puerta " + p.dia + ", se abre el " + p.dia + " de " + meses[CONFIG.mes - 1]);
    }
    if (abiertas.includes(p.dia) && disponible) li.classList.add("abierta");

    boton.addEventListener("click", () => {
      if (!disponible) {
        boton.classList.remove("sacudir");
        void boton.offsetWidth;
        boton.classList.add("sacudir");
        mostrarAviso("Paciencia: esta puerta se abre el " + p.dia + " de " + meses[CONFIG.mes - 1] + ".");
        return;
      }
      boton.classList.remove("de-hoy");
      const yaEstaba = li.classList.contains("abierta");
      li.classList.add("abierta");
      guardarAbierta(p.dia);
      const espera = yaEstaba || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
      setTimeout(() => abrirSorpresa(p, color, boton), espera);
    });

    li.appendChild(boton);
    fachada.appendChild(li);
  });

  // ---- mostrar el contenido de una puerta ----
  function texto(etiqueta, clase, valor) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    el.textContent = valor || "";
    return el;
  }

  let ultimoBoton = null;
  function abrirSorpresa(p, color, boton) {
    ultimoBoton = boton;
    dialogo.querySelector(".sorpresa-papel").style.setProperty("--color", color);
    etiquetaDia.textContent = p.dia + " de " + meses[CONFIG.mes - 1];
    cuerpo.replaceChildren();

    if (p.tipo === "frase") {
      cuerpo.append(texto("blockquote", "", p.texto));
    } else if (p.tipo === "foto") {
      const fig = document.createElement("figure");
      const img = document.createElement("img");
      img.src = p.imagen;
      img.alt = p.alt || "";
      fig.append(img);
      if (p.texto) fig.append(texto("figcaption", "", p.texto));
      cuerpo.append(fig);
    } else if (p.tipo === "vale") {
      const v = document.createElement("div");
      v.className = "vale";
      v.append(texto("p", "vale-por", "Vale por"), texto("p", "vale-que", p.vale));
      if (p.detalle) v.append(texto("p", "vale-detalle", p.detalle));
      cuerpo.append(v);
    } else {
      if (p.titulo) cuerpo.append(texto("h2", "", p.titulo));
      cuerpo.append(texto("p", "texto", p.texto));
    }
    dialogo.showModal();
  }

  document.getElementById("cerrar").addEventListener("click", () => dialogo.close());
  dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener("close", () => { if (ultimoBoton) ultimoBoton.focus(); });

  let temporizador;
  function mostrarAviso(msj) {
    aviso.textContent = msj;
    aviso.classList.add("visible");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => aviso.classList.remove("visible"), 2600);
  }
})();
