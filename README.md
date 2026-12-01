# Calendario de diciembre para Rocío

Una puerta por día del 1 al 24 de diciembre. Cada puerta guarda un mensaje, una frase, una foto o un vale.

Al entrar, la página pregunta quién sos:
- **Rocío** entra directo y ve las puertas. Cada una se abre el día que le toca (hora de Argentina).
- **Tomás** pone su contraseña y puede editar cualquier puerta: textos, fotos y vales.

## Configurar Supabase (una sola vez)

El contenido y las fotos se guardan en [Supabase](https://supabase.com) (gratis).

1. Creá una cuenta y un proyecto nuevo (por ejemplo `calendario-rocio`, región São Paulo).
2. En **SQL Editor → New query**, pegá todo `supabase/configuracion.sql` y tocá **Run**.
3. En **Authentication → Users → Add user → Create new user**: mail `tomas@calendario-rocio.app` (el de `config.js`), tu contraseña, y marcá **Auto Confirm User**.
4. En **Authentication → Sign In / Providers**, desactivá **Allow new users to sign up**.
5. En **Project Settings → API** copiá la **Project URL** (en Data API) y la **Publishable key** (`sb_publishable_...`, en API Keys) y pegalas en `config.js`.

La contraseña vive en Supabase, no en el código. La publishable key sí está en el código y no es un secreto: lo que protege los datos son las reglas del SQL.

## Privacidad

- Rocío (y cualquiera con el link) solo puede leer las puertas de días que ya llegaron: la base de datos no entrega las de días futuros.
- Las fotos se guardan en una carpeta pública de Supabase con nombres difíciles de adivinar. No subas nada que te moleste que alguien vea si consigue el link.

## Modo de ejemplo

Mientras `config.js` no tenga los datos de Supabase, la página muestra el contenido de ejemplo de `contenido.js` y no se puede editar.
