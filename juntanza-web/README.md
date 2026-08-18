# Juntanza Solidaria por Colombia — Web de trazabilidad

Página web con dashboard de transparencia de los fondos recaudados en el evento
solidario por el terremoto en Colombia (Barcelona, agosto 2026).

- **Portada** con el total recaudado.
- **Mapa interactivo** de Colombia con las zonas destino.
- **Trazabilidad** por asociación.
- **Galería** de fotos del evento.
- **Panel de administrador** con login real: los cambios se guardan en la base de
  datos (Supabase) y se ven al instante para todos los visitantes.

La web funciona **sin configurar nada** (modo demostración con datos de ejemplo).
Para que los administradores guarden cambios de verdad, conéctala a Supabase
siguiendo los pasos de abajo.

---

## Estructura

```
juntanza-web/
├── index.html            La página
├── app.js                Lógica (render + Supabase + login)
├── config.js             ← aquí pegas tus claves de Supabase
├── supabase-schema.sql   El SQL para crear la base de datos
├── assets/photos/        Las fotos del evento
└── README.md
```

---

## Paso 1 — Publicar en internet (GitHub + Netlify)

1. Crea un repositorio nuevo en GitHub (por ejemplo `juntanza-colombia`) y sube
   estos archivos (arrastra la carpeta en la web de GitHub, o usa `git`).
2. Entra en **https://netlify.com** e inicia sesión con GitHub.
3. **Add new site → Import an existing project → GitHub** y elige el repositorio.
4. Deja las opciones por defecto (no hace falta build) y pulsa **Deploy**.
5. En un minuto tendrás una URL pública tipo `https://juntanza-colombia.netlify.app`.
   Puedes cambiar el nombre en *Site settings → Change site name*.

> Cada vez que actualices el repositorio en GitHub, Netlify vuelve a publicar solo.

---

## Paso 2 — Base de datos (Supabase) para el panel de administrador

1. Entra en **https://supabase.com** y crea una cuenta (gratis).
2. **New project**: ponle nombre, contraseña de base de datos y región (Europe).
3. Cuando esté listo, ve a **SQL Editor → New query**, pega **todo** el contenido de
   `supabase-schema.sql` y pulsa **Run**. Esto crea las tablas, la seguridad y los datos.
4. Ve a **Project Settings → API** y copia dos valores:
   - **Project URL**
   - **anon public** key
5. Pégalos en `config.js`:
   ```js
   window.SUPABASE_CONFIG = {
     url: "https://TU-PROYECTO.supabase.co",
     anonKey: "eyJhbGciOi...."
   };
   ```
6. Sube el `config.js` actualizado a GitHub (Netlify republicará solo).

> Las claves `anon`/URL son **públicas y seguras** de publicar. La seguridad la dan
> las políticas (RLS) que crea el SQL: cualquiera puede LEER, pero solo un
> administrador con sesión iniciada puede GUARDAR.

---

## Paso 3 — Crear el/los administrador(es)

1. En Supabase ve a **Authentication → Users → Add user → Create new user**.
2. Escribe el **correo** y una **contraseña** para cada administrador.
   (Marca la opción de confirmar el email automáticamente / *auto confirm*.)
3. Listo: en la web, pulsa **"Modo administrador"**, entra con ese correo y contraseña,
   edita las cifras o los destinos y pulsa **Guardar cambios**.

---

## Actualizar los datos

Desde la web, con sesión de administrador, puedes editar el total, los asistentes y
cada destino (asociación, zona, uso, monto, estado). Se guarda en Supabase y se
publica al instante.

Para el desglose "¿de dónde salieron los fondos?" o para **añadir/quitar destinos**,
se edita en Supabase → **Table editor** (tablas `config` y `destinos`), o pídeselo a
quien te montó la web.

---

## Modo demostración

Si `config.js` está vacío, la web usa datos de ejemplo y el panel de administrador
funciona con la contraseña `demo` (los cambios no se guardan). Útil para probar el
diseño antes de conectar Supabase.
