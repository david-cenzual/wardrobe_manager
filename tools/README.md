# Herramienta local de administración

Página local para añadir prendas al JSON del armario sin editarlo a mano. Tiene campo de nombre, desplegable de tipo, selector de color y campo de notas. También lista las prendas actuales y permite quitarlas.

## Ejecución

Desde la raíz del repositorio:

```sh
python3 tools/admin.py
```

Abre **http://127.0.0.1:8765** en el navegador. Pulsa `Ctrl+C` en la terminal para detenerlo.

No necesita dependencias aparte de Python 3. El servidor solo escucha en `127.0.0.1`, así que no es accesible desde otros dispositivos. No se despliega en GitHub Pages: `tools/` está fuera de `docs/`.

## Cómo funciona

- Lee y escribe `docs/data/wardrobe.json` (de forma atómica, para no dejar el archivo a medias).
- Carga los tipos permitidos desde `docs/data/wardrobe.schema.json` y los agrupa en el desplegable por categoría según `docs/data/categories.json`. La categoría de cada prenda se calcula a partir del tipo; no se guarda en el JSON.
- **No permite tipos personalizados**: solo se pueden elegir los tipos definidos en el esquema (ropa, calzado y accesorios de uso diario; no joyería/relojes ni ropa interior/calcetines en esta versión).
- Genera un id corto según el tipo, p. ej. `cm-001` para una camisa o `vq-001` para unos vaqueros.
- Actualiza `updatedAt` con la fecha de hoy al añadir o quitar una prenda.
- Los colores con nombre se guardan como nombre (`azul marino`, `beige`, …). El selector de color guarda un valor hexadecimal (`#8a6f4e`) cuando eliges “Color personalizado…”.

Después de añadir prendas, haz commit y push de `docs/data/wardrobe.json` para actualizar el panel público.

## Variables de entorno opcionales

- `PORT` — cambia el puerto (por defecto `8765`).
- `WARDROBE_DATA_FILE` — usa otro archivo JSON (útil para pruebas). El esquema se busca como `wardrobe.schema.json` y las categorías como `categories.json` en el mismo directorio; si falta alguno, la herramienta muestra un error claro.

Ejemplo:

```sh
PORT=9000 WARDROBE_DATA_FILE=/tmp/wardrobe-test.json python3 tools/admin.py
```

## Endpoints

- `GET /` — la página de administración.
- `GET /api/items` — prendas actuales, `types` y `categories` (familias ordenadas con sus tipos).
- `GET /api/types` — tipos permitidos por el esquema.
- `POST /api/items` — añade una prenda (`name`, `type`, `color`, `notes` opcional). Rechaza tipos fuera del esquema.
- `POST /api/items/delete` — elimina una prenda por `id`.
