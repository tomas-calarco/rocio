// =====================================================
//  CONTENIDO DEL CALENDARIO
//  Este es el único archivo que tenés que editar.
//
//  Cada puerta tiene un "tipo":
//    "mensaje" -> un texto largo (podés usar varias líneas)
//    "frase"   -> una frase corta, se muestra grande
//    "foto"    -> una imagen de la carpeta fotos/ + un texto
//    "vale"    -> un vale canjeable ("Vale por ...")
//
//  Todo lo que dice PLACEHOLDER es de ejemplo: cambialo.
//  Ojo: el sitio es público. No subas fotos ni textos que
//  no quieras que vea cualquiera que tenga el link.
// =====================================================

const CONFIG = {
  nombre: "Rocío",
  anio: 2026,
  mes: 12, // diciembre
  // true = todas las puertas abiertas, para que pruebes cómo se ve.
  // Acordate de ponerlo en false antes de mandarle el link.
  modoPrueba: true,
};

const PUERTAS = [
  { dia: 1,  tipo: "mensaje", titulo: "Empieza la cuenta", texto: "PLACEHOLDER: Hoy arranca diciembre y arranca esto. Cada día vas a poder abrir una puerta nueva, hasta Navidad.\n\nNo hagas trampa." },
  { dia: 2,  tipo: "frase",   texto: "PLACEHOLDER: Sos mi lugar favorito." },
  { dia: 3,  tipo: "foto",    imagen: "fotos/ejemplo.svg", alt: "PLACEHOLDER: describí la foto, por ejemplo 'Rocío y yo en la playa'", texto: "PLACEHOLDER: ¿Te acordás de este día?" },
  { dia: 4,  tipo: "vale",    vale: "PLACEHOLDER: un desayuno en la cama", detalle: "Canjeable cualquier domingo." },
  { dia: 5,  tipo: "mensaje", titulo: "PLACEHOLDER", texto: "PLACEHOLDER: Escribí tu mensaje acá." },
  { dia: 6,  tipo: "frase",   texto: "PLACEHOLDER: Una frase corta." },
  { dia: 7,  tipo: "vale",    vale: "PLACEHOLDER: elegir la peli sin discutir", detalle: "Válido una vez." },
  { dia: 8,  tipo: "mensaje", titulo: "PLACEHOLDER", texto: "PLACEHOLDER: Escribí tu mensaje acá." },
  { dia: 9,  tipo: "foto",    imagen: "fotos/ejemplo.svg", alt: "PLACEHOLDER: descripción de la foto", texto: "PLACEHOLDER: Texto de la foto." },
  { dia: 10, tipo: "frase",   texto: "PLACEHOLDER: Una frase corta." },
  { dia: 11, tipo: "vale",    vale: "PLACEHOLDER: una salida a donde vos quieras", detalle: "Yo invito." },
  { dia: 12, tipo: "mensaje", titulo: "PLACEHOLDER", texto: "PLACEHOLDER: Escribí tu mensaje acá." },
  { dia: 13, tipo: "foto",    imagen: "fotos/ejemplo.svg", alt: "PLACEHOLDER: descripción de la foto", texto: "PLACEHOLDER: Texto de la foto." },
  { dia: 14, tipo: "frase",   texto: "PLACEHOLDER: Una frase corta." },
  { dia: 15, tipo: "vale",    vale: "PLACEHOLDER: un masaje de 20 minutos", detalle: "Sin mirar el reloj." },
  { dia: 16, tipo: "mensaje", titulo: "PLACEHOLDER", texto: "PLACEHOLDER: Escribí tu mensaje acá." },
  { dia: 17, tipo: "frase",   texto: "PLACEHOLDER: Una frase corta." },
  { dia: 18, tipo: "foto",    imagen: "fotos/ejemplo.svg", alt: "PLACEHOLDER: descripción de la foto", texto: "PLACEHOLDER: Texto de la foto." },
  { dia: 19, tipo: "vale",    vale: "PLACEHOLDER: un helado cuando quieras", detalle: "Gustos a elección." },
  { dia: 20, tipo: "mensaje", titulo: "PLACEHOLDER", texto: "PLACEHOLDER: Escribí tu mensaje acá." },
  { dia: 21, tipo: "frase",   texto: "PLACEHOLDER: Una frase corta." },
  { dia: 22, tipo: "foto",    imagen: "fotos/ejemplo.svg", alt: "PLACEHOLDER: descripción de la foto", texto: "PLACEHOLDER: Texto de la foto." },
  { dia: 23, tipo: "vale",    vale: "PLACEHOLDER: un día entero sin celulares", detalle: "Solo nosotros dos." },
  { dia: 24, tipo: "mensaje", titulo: "Feliz Navidad", texto: "PLACEHOLDER: El último mensaje, el más largo.\n\nTe quiero." },
];
