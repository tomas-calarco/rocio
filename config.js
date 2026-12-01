// =====================================================
//  CONFIGURACIÓN
//  Estos datos NO son secretos: la "anon key" de Supabase está
//  pensada para estar en el navegador. Lo que protege los datos
//  son las reglas (RLS) de supabase/configuracion.sql y tu
//  contraseña, que vive en Supabase y no en este código.
// =====================================================

const CONFIG = {
  nombre: "Rocío",
  anio: 2026,
  mes: 12, // diciembre

  // Completá con los datos de tu proyecto de Supabase
  // (Project Settings > API). Mientras estén vacíos, la página
  // muestra el contenido de ejemplo de contenido.js.
  supabaseUrl: "https://ehzzwdyirrxvbeseehng.supabase.co",
  supabaseKey: "sb_publishable_ENmfV5801ajp0ihUJ0pdiw_PTaFvzcn",
  // Usuario que creás en Supabase (Authentication > Users).
  // No hace falta que sea un mail real.
  emailEditor: "tomas@calendario-rocio.app",
};
