(function () {
  const colores = ["--rojo", "--azul", "--amarillo", "--verde", "--rosa", "--violeta"];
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
  }

  // ---------- Calendario ----------
  const candadoSVG = '<svg class="candado" viewBox="0 0 16 20" aria-hidden="true"><rect x="1" y="8" width="14" height="11" rx="2" fill="currentColor"/><path d="M4 8V5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const lapizSVG = '<svg class="candado" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 17l1-4L14 3l3 3L7 16z" fill="currentColor"/></svg>';

  function armarCalendario() {
    const editando = modo === "tomas";
    document.body.classList.toggle("editando", editando);
    $("barra-editor").hidden = !editando;
    $("titulo").textContent = "Diciembre para " + CONFIG.nombre;
    document.title = "Diciembre para " + CONFIG.nombre;

    if (editando) {
      const llenas = Object.keys(puertas).length;
      $("bajada").textContent = "Tenés " + llenas + " de 24 puertas con algo adentro.";
    } else if (mismoMes && diaHoy <= 24) {
      $("bajada").textContent = "Una puerta por día, hasta Navidad. Hoy podés abrir la del " + diaHoy + " y todas las anteriores.";
    } else if (pasado) {
      $("bajada").textContent = "Ya están todas abiertas. Podés volver a mirarlas cuando quieras.";
    } else {
      $("bajada").textContent = "Una puerta por día, desde el 1 de " + nombreMes + " hasta Navidad.";
    }

    const fachada = $("fachada");
    fachada.replaceChildren();

    for (let dia = 1; dia <= 24; dia++) {
      const color = "var(" + colores[(dia - 1) % colores.length] + ")";
      const li = document.createElement("li");
      li.className = "hueco";
      li.innerHTML = '<span class="hueco-adentro" aria-hidden="true">♥</span>';

      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "puerta";
      boton.style.setProperty("--color", color);

      if (editando) {
        const llena = Boolean(puertas[dia]);
        if (!llena) boton.classList.add("vacia");
        boton.innerHTML = '<span class="chapa">' + dia + "</span>" + (llena ? "" : lapizSVG);
        boton.setAttribute("aria-label", "Editar la puerta del " + dia + " de " + nombreMes + (llena ? "" : ", vacía"));
        boton.addEventListener("click", () => abrirEditor(dia, color));
      } else {
        const disponible = llegoElDia(dia);
        boton.innerHTML = '<span class="chapa">' + dia + "</span>" + (disponible ? "" : candadoSVG);
        if (disponible) {
          boton.setAttribute("aria-label", "Abrir la puerta del " + dia + " de " + nombreMes);
          if (dia === diaHoy && !abiertas.includes(dia)) boton.classList.add("de-hoy");
          if (abiertas.includes(dia)) li.classList.add("abierta");
        } else {
          boton.setAttribute("aria-disabled", "true");
          boton.setAttribute("aria-label", "Puerta " + dia + ", se abre el " + dia + " de " + nombreMes);
        }
        boton.addEventListener("click", () => tocarPuerta(dia, color, boton, li, disponible));
      }

      li.appendChild(boton);
      fachada.appendChild(li);
    }
  }

  function tocarPuerta(dia, color, boton, li, disponible) {
    if (!disponible) {
      boton.classList.remove("sacudir");
      void boton.offsetWidth;
      boton.classList.add("sacudir");
      mostrarAviso("Paciencia: esta puerta se abre el " + dia + " de " + nombreMes + ".");
      return;
    }
    boton.classList.remove("de-hoy");
    const yaEstaba = li.classList.contains("abierta");
    li.classList.add("abierta");
    guardarAbierta(dia);
    const espera = yaEstaba || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;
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
      cuerpo.append(texto("p", "texto", "Esta puerta todavía está vacía. Volvé un poco más tarde."));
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
    $("editor-dia").textContent = "Puerta del " + dia + " de " + nombreMes;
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
      mostrarAviso("Guardaste la puerta del " + p.dia + ".");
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
    if (error) { $("error-editor").textContent = "No se pudo vaciar la puerta. Probá de nuevo."; return; }
    delete puertas[dia];
    $("editor").close();
    armarCalendario();
    mostrarAviso("La puerta del " + dia + " quedó vacía.");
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
