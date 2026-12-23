# Generador de firmas de Odoo

Web: https://roblesnx.github.io/firma-odoo/

`index.html` se genera automáticamente. **No lo edites a mano**: los cambios se hacen en `src/`.

- `src/app.jsx`: formulario, plantillas, textos y texto legal.
- `src/styles.css`: estilos.
- `src/index.html`: estructura de la página.

## Hacer un cambio

1. `npm install` (solo la primera vez).
2. Edita los archivos de `src/`.
3. `npm run build` para generar `index.html`.
4. Sube los cambios. GitHub Pages publica la rama `main`.

Las fotos se guardan en Cloudinary. En `src/app.jsx` solo hay datos públicos (cloud name y preset); no añadas nunca el API secret.
