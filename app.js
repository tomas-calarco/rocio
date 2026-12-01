(function () {
    const meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const nombreMes = meses[CONFIG.mes - 1];
  const CLAVE_ABIERTAS = "calendario-abiertas";
  const CLAVE_QUIEN = "calendario-quien";
  const ZONA = "America/Argentina/Buenos_Aires";

  const $ = (id) => document.getElementById(id);
  const pantallas = { inicio: $("pantalla-inicio"), login: $("pantalla-login"), calendario: $("pantalla-calendario") };

  // ---------- Supabase (si está configurado) ----------
  const conSupabase = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseKey && window.supabase);
  const db = conSupabase ? window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey) : null;

  // ---------- Fecha de hoy en Argentina ----------
  function hoyArgentina() {
    const partes = {};
    new Intl.DateTimeFormat("en-US", { timeZone: ZONA, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(new Date())
      .forEach((p) => { partes[p.type] = Number(p.value); });
    return partes; // { year, month, day }
  }
  const hoy = hoyArgentina();
  const mismoMes = hoy.year === CONFIG.anio && hoy.month === CONFIG.mes;
  const pasado = hoy.year > CONFIG.anio || (hoy.year === CONFIG.anio && hoy.month > CONFIG.mes);
  const diaHoy = mismoMes ? hoy.day : 0;
  const llegoElDia = (dia) => pasado || (mismoMes && dia <= diaHoy);

  // ---------- Estado ----------
  let modo = "rocio";           // "rocio" o "tomas"
  let puertas = {};             // dia -> contenido
  let aperturas = {};           // dia -> fecha en que Rocío lo abrió (solo lo ve Tomás)

  let abiertas = [];
  try { abiertas = JSON.parse(localStorage.getItem(CLAVE_ABIERTAS)) || []; } catch (e) { abiertas = []; }
  function guardarAbierta(dia) {
    if (abiertas.includes(dia)) return;
    abiertas.push(dia);
    try { localStorage.setItem(CLAVE_ABIERTAS, JSON.stringify(abiertas)); } catch (e) { /* sin guardado */ }
  }
  function recordarQuien(valor) {
    try { valor ? localStorage.setItem(CLAVE_QUIEN, valor) : localStorage.removeItem(CLAVE_QUIEN); } catch (e) { /* nada */ }
  }
  function quienGuardado() {
    try { return localStorage.getItem(CLAVE_QUIEN); } catch (e) { return null; }
  }

  // ---------- Pantallas ----------
  function mostrar(nombre) {
    Object.entries(pantallas).forEach(([k, el]) => { el.hidden = k !== nombre; });
  }

  async function entrarComoRocio() {
    modo = "rocio";
    recordarQuien("rocio");
    await cargarPuertas();
    armarCalendario();
    mostrar("calendario");
  }

  async function entrarComoTomas() {
    modo = "tomas";
    recordarQuien("tomas");
    await cargarPuertas();
    armarCalendario();
    mostrar("calendario");
  }

  // ---------- Datos ----------
  async function cargarPuertas() {
    puertas = {};
    if (!db) {
      (typeof PUERTAS !== "undefined" ? PUERTAS : []).forEach((p) => {
        if (modo === "tomas" || llegoElDia(p.dia)) puertas[p.dia] = p;
      });
      return;
    }
    const { data, error } = await db.from("puertas").select("*");
    if (error) {
      mostrarAviso("No se pudieron cargar las puertas. Revisá la conexión y recargá la página.");
      return;
    }
    data.forEach((p) => { puertas[p.dia] = p; });

    aperturas = {};
    if (modo === "tomas") {
      const r = await db.from("aperturas").select("*");
      if (!r.error) r.data.forEach((a) => { aperturas[a.dia] = new Date(a.abierto_en); });
    }
  }

  // Avisa a Tomás que Rocío abrió una sorpresa (solo la primera vez).
  async function registrarApertura(dia) {
    if (!db) return;
    const { data } = await db.auth.getSession();
    if (data.session) return; // es Tomás mirando como Rocío: no cuenta
    await db.from("aperturas").insert({ dia }); // si ya estaba registrada, no pasa nada
  }

  const formatoFecha = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
  const formatoHora = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  // "sábado 5 de diciembre a las 09:14"
  const formatoApertura = { format: (d) => formatoFecha.format(d).replace(",", "") + " a las " + formatoHora.format(d) };

  // ---------- Calendario ----------
  const candadoSVG = '<svg class="candado" viewBox="0 0 16 20" aria-hidden="true"><rect x="1" y="8" width="14" height="11" rx="2" fill="currentColor"/><path d="M4 8V5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const lapizSVG = '<svg class="lapiz" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 17l1-4L14 3l3 3L7 16z" fill="currentColor"/></svg>';
  const lazoSVG = '<svg class="lazo" viewBox="0 0 60 30" aria-hidden="true"><path d="M30 28C22 10 4 2 3 12c-1 9 14 13 27 16zm0 0C38 10 56 2 57 12c1 9-14 13-27 16z" fill="currentColor"/><circle cx="30" cy="27" r="5" fill="currentColor"/></svg>';

  // Orden mezclado como un calendario de adviento de verdad.
  // [día, forma, tamaño]  tamaño: s = chico, w = ancho, t = alto, b = grande
  const MOSAICO = [
    [4, "sobre", "s"], [8, "regalo", "s"], [12, "sobre", "s"], [11, "sobre", "s"], [15, "regalo", "t"],
    [24, "regalo", "b"], [19, "sobre", "s"], [2, "sobre", "s"], [18, "regalo", "s"], [16, "regalo", "s"],
    [21, "sobre", "s"], [5, "sobre", "w"], [22, "sobre", "s"], [13, "regalo", "t"], [6, "regalo", "t"],
    [17, "regalo", "w"], [7, "sobre", "s"], [1, "regalo", "w"], [23, "regalo", "t"], [20, "regalo", "s"],
    [10, "regalo", "s"], [14, "sobre", "w"], [3, "regalo", "s"], [9, "sobre", "w"],
  ];
  // [color, cinta, color del número]
  const ESTILOS_REGALO = [
    ["#C8233A", "var(--dorado)", "var(--papel)"],
    ["#FBEFE3", "var(--rojo)", "var(--rojo)"],
    ["#6E1226", "var(--dorado-claro)", "var(--papel)"],
    ["#2F6E4C", "#C8233A", "var(--papel)"],
    ["#F6D3D6", "#C8233A", "var(--rojo-oscuro)"],
  ];
  const ESTILOS_SOBRE = [
    ["#F6D3D6", "var(--rojo-oscuro)"],
    ["#FBEFE3", "var(--rojo)"],
    ["#D9B48C", "var(--rojo-oscuro)"],
    ["#C8233A", "var(--papel)"],
  ];

  function htmlForma(forma, dia) {
    if (forma === "regalo") {
      return '<span class="forma regalo" aria-hidden="true">' + lazoSVG + '<span class="adentro">♥</span>' +
        (dia === 24 ? '<span class="etiqueta">Nochebuena</span>' : "") +
        '<span class="num">' + dia + "</span></span>";
    }
    return '<span class="forma sobre" aria-hidden="true"><span class="carta"></span><span class="bolsillo"></span>' +
      '<span class="solapa"></span><span class="sello"></span><span class="num">' + dia + "</span></span>";
  }

  function armarCalendario() {
    const editando = modo === "tomas";
    document.body.classList.toggle("editando", editando);
    $("barra-editor").hidden = !editando;
    $("titulo").textContent = "Diciembre para " + CONFIG.nombre;
    document.title = "Diciembre para " + CONFIG.nombre;

    if (editando) {
      const llenas = Object.keys(puertas).length;
      const dias = Object.keys(aperturas).map(Number);
      let txt = "Tenés " + llenas + " de 24 sorpresas listas. Las transparentes están vacías.";
      if (dias.length) {
        const ultimo = dias.sort((a, b) => aperturas[b] - aperturas[a])[0];
        txt += " Rocío abrió " + dias.length + (dias.length === 1 ? " sorpresa" : " sorpresas") +
          ". La última fue la del " + ultimo + ", el " + formatoApertura.format(aperturas[ultimo]) + ".";
      } else {
        txt += " Rocío todavía no abrió ninguna.";
      }
      $("bajada").textContent = txt;
    } else if (mismoMes && diaHoy <= 24) {
      $("bajada").textContent = "Una sorpresa por día hasta Navidad. Hoy podés abrir la del " + diaHoy + " y todas las anteriores.";
    } else if (pasado) {
      $("bajada").textContent = "Ya se pueden abrir todas. Volvé a mirarlas cuando quieras.";
    } else {
      $("bajada").textContent = "Una sorpresa por día, desde el 1 de " + nombreMes + " hasta Navidad.";
    }

    const mosaico = $("mosaico");
    mosaico.replaceChildren();
    let nRegalo = 0, nSobre = 0;

    MOSAICO.forEach(([dia, forma, tam]) => {
      let color, cinta, num;
      if (forma === "regalo") { [color, cinta, num] = ESTILOS_REGALO[nRegalo++ % ESTILOS_REGALO.length]; }
      else { [color, num] = ESTILOS_SOBRE[nSobre++ % ESTILOS_SOBRE.length]; cinta = "var(--rojo)"; }
      if (dia === 24) { color = "#C99A3A"; cinta = "var(--papel)"; num = "var(--papel)"; }

      const li = document.createElement("li");
      li.className = "t-" + tam + (dia === 24 ? " gran-dia" : "");
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "sorpresa-item";
      boton.style.setProperty("--color", color);
      boton.style.setProperty("--cinta", cinta);
      boton.style.setProperty("--num", num);
      const nombre = forma === "regalo" ? "el regalo" : "el sobre";
      const colorVentana = forma === "regalo" && color !== "#FBEFE3" && color !== "#F6D3D6" ? color : "var(--rojo)";

      if (editando) {
        const llena = Boolean(puertas[dia]);
        if (!llena) boton.classList.add("vacia");
        boton.innerHTML = htmlForma(forma, dia) + (llena ? "" : lapizSVG) +
          (aperturas[dia] ? '<span class="visto"><span class="visto-txt">Abierto</span></span>' : "");
        boton.setAttribute("aria-label", "Editar " + nombre + " del " + dia + " de " + nombreMes + (llena ? "" : ", vacío") +
          (aperturas[dia] ? ", Rocío lo abrió el " + formatoApertura.format(aperturas[dia]) : ""));
        boton.addEventListener("click", () => abrirEditor(dia, colorVentana));
      } else {
        const disponible = llegoElDia(dia);
        boton.innerHTML = htmlForma(forma, dia) + (disponible ? "" : candadoSVG);
        if (disponible) {
          boton.setAttribute("aria-label", "Abrir " + nombre + " del " + dia + " de " + nombreMes);
          if (dia === diaHoy) {
            boton.classList.add("de-hoy");
            boton.insertAdjacentHTML("beforeend", '<span class="hoy">Hoy</span>');
          }
          if (abiertas.includes(dia)) boton.classList.add("abierto");
        } else {
          boton.setAttribute("aria-disabled", "true");
          boton.setAttribute("aria-label", nombre.replace("el ", "") + " " + dia + ", se abre el " + dia + " de " + nombreMes);
        }
        boton.addEventListener("click", () => tocarSorpresa(dia, colorVentana, boton, disponible));
      }

      li.appendChild(boton);
      mosaico.appendChild(li);
    });
  }

  function tocarSorpresa(dia, color, boton, disponible) {
    if (!disponible) {
      boton.classList.remove("sacudir");
      void boton.offsetWidth;
      boton.classList.add("sacudir");
      mostrarAviso("Todavía no: esta sorpresa se abre el " + dia + " de " + nombreMes + ".");
      return;
    }
    const yaEstaba = boton.classList.contains("abierto");
    boton.classList.add("abierto");
    if (!yaEstaba) registrarApertura(dia);
    guardarAbierta(dia);
    const espera = yaEstaba || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 750;
    setTimeout(() => abrirSorpresa(puertas[dia], dia, color, boton), espera);
  }

  // ---------- Mostrar el contenido ----------
  function texto(etiqueta, clase, valor) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    el.textContent = valor || "";
    return el;
  }

  let ultimoFoco = null;
  function abrirSorpresa(p, dia, color, origen) {
    ultimoFoco = origen;
    const cuerpo = $("sorpresa-cuerpo");
    $("sorpresa").querySelector(".sorpresa-papel").style.setProperty("--color", color);
    $("sorpresa-dia").textContent = dia + " de " + nombreMes;
    cuerpo.replaceChildren();

    if (!p) {
      cuerpo.append(texto("p", "texto", "Esta sorpresa todavía está vacía. Volvé un poco más tarde."));
    } else if (p.tipo === "frase") {
      cuerpo.append(texto("blockquote", "", p.texto));
    } else if (p.tipo === "foto") {
      const fig = document.createElement("figure");
      if (p.imagen) {
        const img = document.createElement("img");
        img.src = p.imagen;
        img.alt = p.alt || "";
        fig.append(img);
      }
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
    $("sorpresa").showModal();
  }

  $("cerrar").addEventListener("click", () => $("sorpresa").close());
  $("sorpresa").addEventListener("close", () => { if (ultimoFoco) ultimoFoco.focus(); });
  ["sorpresa", "editor"].forEach((id) => {
    $(id).addEventListener("click", (e) => { if (e.target === $(id)) $(id).close(); });
  });

  // ---------- Editor ----------
  const form = $("form-editor");
  let diaEditando = null;
  let colorEditando = null;

  function tipoElegido() {
    return form.querySelector('input[name="tipo"]:checked').value;
  }

  function actualizarCampos() {
    const tipo = tipoElegido();
    form.querySelectorAll(".campo").forEach((c) => {
      c.hidden = !c.dataset.para.split(" ").includes(tipo);
    });
    $("etiqueta-texto").textContent = { mensaje: "Mensaje", frase: "Frase", foto: "Texto debajo de la foto (opcional)" }[tipo] || "Texto";
  }
  form.querySelectorAll('input[name="tipo"]').forEach((r) => r.addEventListener("change", actualizarCampos));

  function abrirEditor(dia, color) {
    diaEditando = dia;
    colorEditando = color;
    ultimoFoco = document.activeElement;
    const p = puertas[dia] || { tipo: "mensaje" };
    $("form-editor").style.setProperty("--color", color);
    $("editor-dia").textContent = "Sorpresa del " + dia + " de " + nombreMes;
    $("editor-visto").textContent = aperturas[dia]
      ? "Rocío la abrió el " + formatoApertura.format(aperturas[dia]) + "."
      : "Rocío todavía no la abrió.";
    form.querySelector('input[name="tipo"][value="' + p.tipo + '"]').checked = true;
    $("campo-titulo").value = p.titulo || "";
    $("campo-texto").value = p.texto || "";
    $("campo-alt").value = p.alt || "";
    $("campo-vale").value = p.vale || "";
    $("campo-detalle").value = p.detalle || "";
    $("campo-foto").value = "";
    $("foto-actual").hidden = !p.imagen;
    if (p.imagen) { $("foto-actual").src = p.imagen; }
    $("error-editor").textContent = "";
    $("vaciar").hidden = !puertas[dia];
    actualizarCampos();
    $("editor").showModal();
  }
  $("editor").addEventListener("close", () => { if (ultimoFoco) ultimoFoco.focus(); });
  $("cancelar").addEventListener("click", () => $("editor").close());

  function leerFormulario() {
    const tipo = tipoElegido();
    const v = (id) => $(id).value.trim() || null;
    const p = { dia: diaEditando, tipo, titulo: null, texto: null, imagen: null, alt: null, vale: null, detalle: null };
    if (tipo === "mensaje") { p.titulo = v("campo-titulo"); p.texto = v("campo-texto"); }
    if (tipo === "frase") { p.texto = v("campo-texto"); }
    if (tipo === "foto") { p.texto = v("campo-texto"); p.alt = v("campo-alt"); p.imagen = (puertas[diaEditando] || {}).imagen || null; }
    if (tipo === "vale") { p.vale = v("campo-vale"); p.detalle = v("campo-detalle"); }
    return p;
  }

  function validar(p, hayFotoNueva) {
    if ((p.tipo === "mensaje" || p.tipo === "frase") && !p.texto) return "Escribí el " + (p.tipo === "frase" ? "texto de la frase." : "mensaje.");
    if (p.tipo === "foto" && !p.imagen && !hayFotoNueva) return "Elegí una foto.";
    if (p.tipo === "foto" && !p.alt) return "Contá en pocas palabras qué se ve en la foto.";
    if (p.tipo === "vale" && !p.vale) return "Escribí por qué es el vale.";
    return "";
  }

  $("previa").addEventListener("click", async () => {
    const p = leerFormulario();
    const archivo = $("campo-foto").files[0];
    if (archivo) p.imagen = URL.createObjectURL(archivo);
    $("editor").close();
    abrirSorpresa(p, diaEditando, colorEditando, null);
    $("sorpresa").addEventListener("close", () => $("editor").showModal(), { once: true });
  });

  // achica la foto para que cargue rápido en el celular
  function achicarFoto(archivo, maximo = 1600) {
    return new Promise((resolver, rechazar) => {
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, maximo / Math.max(img.width, img.height));
        const lienzo = document.createElement("canvas");
        lienzo.width = Math.round(img.width * escala);
        lienzo.height = Math.round(img.height * escala);
        lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
        lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error("foto"))), "image/jpeg", 0.85);
      };
      img.onerror = () => rechazar(new Error("foto"));
      img.src = URL.createObjectURL(archivo);
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = leerFormulario();
    const archivo = $("campo-foto").files[0];
    const problema = validar(p, Boolean(archivo));
    if (problema) { $("error-editor").textContent = problema; return; }
    if (!db) { $("error-editor").textContent = "Falta conectar Supabase en config.js para poder guardar."; return; }

    const boton = $("guardar");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    $("error-editor").textContent = "";
    try {
      if (p.tipo === "foto" && archivo) {
        const blob = await achicarFoto(archivo);
        const ruta = "dia-" + String(p.dia).padStart(2, "0") + "-" + Date.now() + ".jpg";
        const subida = await db.storage.from("fotos").upload(ruta, blob, { contentType: "image/jpeg" });
        if (subida.error) throw subida.error;
        p.imagen = db.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;
      }
      p.actualizado = new Date().toISOString();
      const { error } = await db.from("puertas").upsert(p);
      if (error) throw error;
      puertas[p.dia] = p;
      $("editor").close();
      armarCalendario();
      mostrarAviso("Guardaste la sorpresa del " + p.dia + ".");
    } catch (err) {
      $("error-editor").textContent = "No se pudo guardar. Revisá la conexión y probá de nuevo.";
    } finally {
      boton.disabled = false;
      boton.textContent = "Guardar";
    }
  });

  $("vaciar").addEventListener("click", async () => {
    if (!db) return;
    const dia = diaEditando;
    const { error } = await db.from("puertas").delete().eq("dia", dia);
    if (error) { $("error-editor").textContent = "No se pudo vaciar. Probá de nuevo."; return; }
    delete puertas[dia];
    $("editor").close();
    armarCalendario();
    mostrarAviso("La sorpresa del " + dia + " quedó vacía.");
  });

  // ---------- Login ----------
  $("soy-rocio").addEventListener("click", entrarComoRocio);
  $("soy-tomas").addEventListener("click", async () => {
    if (db) {
      const { data } = await db.auth.getSession();
      if (data.session) return entrarComoTomas();
    }
    mostrar("login");
    $("clave").value = "";
    $("error-login").textContent = db ? "" : "Falta conectar Supabase en config.js. Seguí los pasos del README.";
    $("clave").focus();
  });
  $("volver-inicio").addEventListener("click", () => mostrar("inicio"));

  $("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!db) return;
    $("entrar").disabled = true;
    const { error } = await db.auth.signInWithPassword({ email: CONFIG.emailEditor, password: $("clave").value });
    $("entrar").disabled = false;
    if (error) {
      $("error-login").textContent = "La contraseña no es correcta. Probá de nuevo.";
      $("clave").select();
      return;
    }
    entrarComoTomas();
  });

  $("salir").addEventListener("click", async () => {
    if (db) await db.auth.signOut();
    recordarQuien(null);
    mostrar("inicio");
  });

  // no cierra la sesión: después tocás "Soy Tomás" y volvés directo
  $("ver-como-rocio").addEventListener("click", entrarComoRocio);

  $("cambiar-quien").addEventListener("click", () => {
    recordarQuien(null);
    mostrar("inicio");
  });

  // ---------- Aviso ----------
  let temporizador;
  function mostrarAviso(msj) {
    const aviso = $("aviso");
    aviso.textContent = msj;
    aviso.classList.add("visible");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => aviso.classList.remove("visible"), 2800);
  }

  // ---------- Arranque ----------
  (async function arrancar() {
    const quien = quienGuardado();
    if (quien === "rocio") return entrarComoRocio();
    if (quien === "tomas" && db) {
      const { data } = await db.auth.getSession();
      if (data.session) return entrarComoTomas();
    }
    mostrar("inicio");
  })();
})();
