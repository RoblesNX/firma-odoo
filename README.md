# Generador de firmas de Odoo

Web: https://roblesnx.github.io/firma-odoo/

`index.html` se genera automáticamente. **No lo edites a mano**: los cambios se hacen en `src/`.

- `src/signature.js`: texto legal, plantillas, validación y HTML de la firma.
- `src/app.jsx`: interfaz y textos de la web.
- `src/styles.css` y `tailwind.config.cjs`: sistema de diseño (colores, letra y componentes).
- `src/index.html`: estructura de la página.

## Hacer un cambio

1. `npm install` (solo la primera vez).
2. Edita los archivos de `src/`.
3. `npm run build` para generar `index.html`.
4. Sube los cambios. GitHub Pages publica la rama `main`.

Las fotos se guardan en Cloudinary. En `src/signature.js` solo hay datos públicos (cloud name y preset); no añadas nunca el API secret.
