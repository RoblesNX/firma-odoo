<div align="center">

  <img src="docs/icono.svg" width="112" alt="Icono de Firmas Odoo" />

  <h1>Firmas Odoo</h1>

  <p><b>Tu firma de correo. Lista en minutos.</b></p>

  <p>
    Una web para que todo el equipo cree su firma de correo con el mismo diseño.<br/>
    Pon tus datos, elige una plantilla y cópiala. El texto legal se añade solo.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-714B67?logo=react&logoColor=white" alt="React" />
    <img src="https://img.shields.io/badge/JavaScript-714B67?logo=javascript&logoColor=white" alt="JavaScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-714B67?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/esbuild-714B67?logo=esbuild&logoColor=white" alt="esbuild" />
    <img src="https://img.shields.io/badge/Cloudinary-017E84?logo=cloudinary&logoColor=white" alt="Cloudinary" />
    <img src="https://img.shields.io/badge/GitHub_Pages-017E84?logo=github&logoColor=white" alt="GitHub Pages" />
  </p>

  <p>
    <a href="https://roblesnx.github.io/firma-odoo/"><img src="docs/boton-crear.svg" height="46" alt="Crear mi firma" /></a>
    &nbsp;
    <a href="#instalarla-en-odoo"><img src="docs/boton-instalar.svg" height="46" alt="Cómo instalarla" /></a>
  </p>

  <p>
    <a href="#cómo-se-usa">Cómo se usa</a>
    &nbsp;·&nbsp;
    <a href="#plantillas">Plantillas</a>
    &nbsp;·&nbsp;
    <a href="#para-desarrollar">Para desarrollar</a>
    &nbsp;·&nbsp;
    <a href="#créditos">Créditos</a>
  </p>

  <a href="https://roblesnx.github.io/firma-odoo/"><img src="docs/portada.png" width="820" alt="Editor de Firmas Odoo, con los datos a la izquierda y la vista previa del correo a la derecha" /></a>

</div>

---

Cuando cada persona hace su firma por su cuenta, todas acaban siendo distintas. Aquí el diseño, la web y el texto legal son iguales para todos, y cada uno solo pone sus datos. No hace falta registrarse ni saber de código.

- **Foto incluida.** Se sube desde la web, se recorta y se inserta sola.
- **Vista previa real.** Ves la firma dentro de un correo, en claro y en oscuro.
- **Sin errores.** Avisa si falta un dato o si un enlace no es correcto.
- **Hecha para el correo.** Usa tablas y estilos en línea, pensados para Odoo, Gmail y Outlook.
- **Tus datos, contigo.** Se guardan solo en tu navegador. Las fotos se alojan en Cloudinary y puede verlas quien tenga el enlace.

## Cómo se usa

1. Entra en **[roblesnx.github.io/firma-odoo](https://roblesnx.github.io/firma-odoo/)**.
2. En **Datos**, sube tu foto y rellena los campos. Nombre, puesto y email son obligatorios.
3. En **Diseño**, elige una plantilla y, si quieres, cambia los colores.
4. Pulsa **Copiar HTML** para Odoo, o **Copiar firma visual** para Gmail y Outlook.
5. Instálala en tu correo y envíate un mensaje de prueba.

> Si cambias algún dato, vuelve a copiar la firma: la que ya instalaste no se actualiza sola.

## Plantillas

<p align="center">
  <img src="docs/plantillas.png" width="820" alt="Las tres plantillas: Clásica, Compacta y Con agenda" />
</p>

## Instalarla en Odoo

1. **Copia el código.** Pulsa «Copiar HTML» en el editor.
2. **Activa el modo desarrollador.** Añade `?debug=1` al final de la dirección de tu Odoo, por ejemplo `tuempresa.odoo.com/odoo?debug=1`.
3. **Abre el código de tu firma.** Pulsa tu foto → Mis preferencias → pestaña Preferencias → Firma de correo electrónico. Selecciona el texto de la firma y, en la barra que aparece, pulsa `</>`.
4. **Pega, revisa y guarda.** Sustituye el código por el tuyo, pulsa otra vez `</>` para ver la firma y guarda los cambios.

Los pasos para Gmail y Outlook están en [la propia web](https://roblesnx.github.io/firma-odoo/#instalar).

## Para desarrollar

Necesitas [Node.js](https://nodejs.org/).

```bash
git clone https://github.com/RoblesNX/firma-odoo.git
cd firma-odoo
npm install
npm run build
```

Después, abre `index.html` en el navegador. Al fusionar cambios en `main`, GitHub Pages publica la web.

> [!IMPORTANT]
> `index.html` se genera con `npm run build`. No lo edites a mano: haz los cambios en `src/`.

<details>
<summary><b>Qué hay en cada archivo</b></summary>

| Archivo | Contenido |
|---|---|
| `src/signature.js` | Texto legal, plantillas, validación y HTML de la firma |
| `src/app.jsx` | Interfaz y textos de la web |
| `src/styles.css` y `tailwind.config.cjs` | Sistema de diseño: colores, letra y componentes |
| `src/index.html` | Estructura de la página |
| `build.mjs` | Genera el `index.html` optimizado |
| `docs/` | Imágenes de este README |

En `src/signature.js` solo hay datos públicos de Cloudinary (cloud name y preset). No añadas nunca el API secret.

</details>

## Créditos

Creado por **Nicolás Robles** · [GitHub](https://github.com/RoblesNX) · [LinkedIn](https://www.linkedin.com/in/nicolas-x-robles/)

<sub>Las imágenes se alojan en [Cloudinary](https://cloudinary.com/privacy). Odoo es una marca registrada de Odoo S.A.</sub>
