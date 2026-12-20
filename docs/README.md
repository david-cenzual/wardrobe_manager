# Panel de armario

Panel estático y sin coste para un armario personal. Lee un archivo JSON y muestra recuentos por **categoría**, **tipo** y **color**, además de gráficos sencillos (Chart.js desde CDN). Sin backend, sin compilación, sin cuentas. Se aloja en GitHub Pages.

## Cómo funciona

- `index.html`, `styles.css`, `app.js` — toda la aplicación (HTML/CSS/JS plano).
- `data/wardrobe.json` — tu inventario. Cada prenda tiene `id`, `name`, `type`, `color` y `notes` opcional.
- `data/wardrobe.schema.json` — JSON Schema que define el modelo de datos y la lista de tipos permitidos (ropa, calzado y accesorios de uso diario).
- `data/categories.json` — familias de prendas y los tipos que agrupa cada una. El panel calcula la categoría de cada prenda a partir de su `type`; no se guarda en `wardrobe.json`.
- `data/target.json` — objetivos de cobertura del armario (grupos básicos, tipos que agrupa cada uno y cantidad objetivo). Se edita en el repositorio y se publica con commit y push; el panel compara el inventario con estos objetivos.
- Los recuentos y gráficos se calculan a partir de las prendas; no hay contadores que mantener.
- Para actualizar: edita `data/wardrobe.json`, haz commit y push. GitHub Pages sirve el archivo nuevo y el panel lo refleja al recargar (la carga de datos no usa caché).

Ejemplo de prenda:

```json
{ "id": "cm-001", "name": "Camisa blanca de lino", "type": "camisa", "color": "blanco", "notes": "verano" }
```

El archivo puede ser una lista de prendas o un objeto `{ "$schema": "./wardrobe.schema.json", "updatedAt": "AAAA-MM-DD", "items": [...] }`. Los colores pueden ser un nombre conocido (`azul marino`, `beige`, …) o un valor hexadecimal (`#8a6f4e`).

## Modelo de datos (JSON Schema)

El modelo está definido en `data/wardrobe.schema.json` (JSON Schema draft 2020-12). Reglas principales:

- Cada prenda necesita `id`, `name`, `type` y `color`; `notes` es opcional.
- `type` debe ser uno de los tipos permitidos por el esquema (lista extensa de ropa, calzado y accesorios de uso diario; **sin tipos personalizados**). Ejemplos: `camisa`, `camiseta`, `pantalón vaquero`, `sudadera`, `jersey`, `chaqueta`, `abrigo`, `vestido`, `zapatillas`, `bolso`, etc.
- El panel agrupa por el texto exacto de `type`, así que usa siempre un tipo del esquema. La categoría (familia) se deriva de ese tipo con `data/categories.json`: `parte superior`, `parte inferior`, `cuerpo entero`, `abrigo`, `calzado`, `accesorio` y `ropa interior`. No hay que guardarla en cada prenda.

Para añadir o quitar prendas sin editar JSON a mano, usa la herramienta local: `python3 tools/admin.py` desde la raíz del repo y abre http://127.0.0.1:8765 (ver `tools/README.md`). Es solo local y no la sirve GitHub Pages.

## Contraseña de acceso (no es seguridad real)

La página pide una contraseña antes de mostrar los datos. Está implementada solo en `app.js` (`PASSPHRASE`) y una marca en `sessionStorage`. Es **solo un disuasorio para accesos casuales**: los archivos de GitHub Pages son públicos y cualquiera puede leer el código fuente y ver la contraseña. No guardes datos realmente sensibles en el JSON.

Para cambiar la contraseña: edita `PASSPHRASE` al principio de `docs/app.js`, haz commit y push. Cámbiala antes de publicar.

Para bloquear el panel, pulsa **Bloquear**.

## Publicar en GitHub Pages (gratis)

1. Sube este repositorio a GitHub.
2. En el repo: **Settings → Pages**.
3. En **Source** elige **Deploy from a branch**, selecciona `master` (o la rama por defecto) y la carpeta **`/docs`**. Guarda.
4. Abre la URL `https://<usuario>.github.io/<repo>/` que muestra GitHub.

## Notas

- Los gráficos usan Chart.js desde CDN, así que hace falta conexión a internet para verlos; los recuentos y la tabla se siguen mostrando.
- Tipografía: Google Fonts con alternativas del sistema.
- Sin telemetría, cookies ni analítica.
