# 🧮 CalculaPro

**Herramientas online gratuitas para emprendedores.**

CalculaPro es una plataforma estática con calculadoras y generadores pensados para personas que venden productos: precio de venta, ganancias y nombres para emprendimientos.

> 🚀 100% gratis · 100% privado · funciona en cualquier dispositivo

---

## ✨ Herramientas incluidas

| Herramienta | Ruta | Qué hace |
|---|---|---|
| 💲 Calculadora de Precio de Venta | `/calculadoras/precio-venta/` | Calcula precio sugerido con margen sobre el precio final o recargo sobre el costo. |
| 📊 Calculadora de Ganancias | `/calculadoras/ganancias/` | Conoce tu ganancia real descontando costos fijos y variables. |
| ⚖️ Calculadora de Punto de Equilibrio | `/calculadoras/punto-equilibrio/` | Descubre cuántas unidades vender para cubrir costos y empezar a ganar. |
| 🏷️ Calculadora de Markup | `/calculadoras/markup/` | Aplica un porcentaje de recargo sobre el costo y conoce el margen real. |
| ✨ Generador de Nombres | `/generadores/nombres/` | Genera ideas de nombres a partir de palabras clave y rubro. |

---

## 🧱 Stack técnico

- **[Astro](https://astro.build)** — generador de sitios estáticos.
- **JavaScript** puro, sin frameworks ni librerías de UI.
- **CSS plano** con variables personalizadas (sin Tailwind, sin Bootstrap).
- **Cero dependencias externas** en el navegador (sin Google Fonts, sin analytics, sin CDNs).

Todo el procesamiento se realiza en el navegador del usuario. No hay backend, ni base de datos, ni APIs de pago.

---

## 🚀 Cómo empezar

### Requisitos

- **Node.js 18+** y **npm**.

### Instalación

```bash
# 1. Clonar el repositorio (o descargar el código)
git clone <url-del-repo>
cd CalculaPro

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo
npm run dev
```

Abre [http://localhost:4321](http://localhost:4321) en tu navegador.

### Comandos disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo con hot-reload. |
| `npm run build` | Genera el sitio estático en la carpeta `dist/`. |
| `npm run preview` | Sirve localmente la versión construida. |

---

## 📁 Estructura del proyecto

```
CalculaPro/
├── public/                      # Recursos estáticos (favicon, etc.)
├── src/
│   ├── components/              # Componentes reusables (Header, Footer)
│   ├── data/                    # Datos estáticos (listas de palabras)
│   ├── layouts/                 # Layout principal
│   ├── pages/                   # Rutas del sitio (cada herramienta es una carpeta)
│   │   ├── index.astro
│   │   ├── calculadoras/
│   │   │   ├── precio-venta.astro
│   │   │   └── ganancias.astro
│   │   └── generadores/
│   │       └── nombres.astro
│   ├── scripts/                 # Lógica JS de cada herramienta
│   ├── styles/                  # Estilos globales
│   └── utils/                   # Helpers compartidos (formato, toast)
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

---

## ➕ Cómo añadir una nueva herramienta

1. Crea el archivo de la página en `src/pages/<seccion>/<herramienta>.astro`.
2. Crea su script en `src/scripts/<herramienta>.js`.
3. Añade una tarjeta de la herramienta en `src/pages/index.astro`.
4. (Opcional) Si la herramienta genera datos, crea los archivos en `src/data/`.

### Plantilla mínima para una nueva herramienta

```astro
---
// src/pages/seccion/mi-herramienta.astro
import BaseLayout from '../../layouts/BaseLayout.astro';
---

<BaseLayout
  title="Mi herramienta"
  description="Descripción para SEO."
>
  <section class="container">
    <div class="tool-page">
      <a href="/" class="tool-page__back">← Volver al inicio</a>
      <header class="tool-page__header">
        <h1 class="tool-page__title">Mi herramienta</h1>
        <p class="tool-page__desc">Una descripción breve de la herramienta.</p>
      </header>

      <form id="mi-form" class="card" novalidate>
        <h2 class="card__title">Inputs</h2>
        <!-- ...tus campos aquí... -->
        <button type="submit" class="btn btn--primary btn--block">Calcular</button>
      </form>

      <div id="mi-result" class="card mt-6"></div>
    </div>
  </section>
</BaseLayout>

<script>
  import '../../scripts/mi-herramienta.js';
</script>
```

---

## 🌐 Desplegar gratis

El sitio es completamente estático, así que puedes desplegarlo gratis en cualquiera de estos servicios:

- **[Vercel](https://vercel.com)** — recomendado por su integración nativa con Astro.
- **[Netlify](https://www.netlify.com)** — funciona con `npm run build` y la carpeta `dist/`.
- **[Cloudflare Pages](https://pages.cloudflare.com)** — rápido y con CDN global.
- **[GitHub Pages](https://pages.github.com)** — para un despliegue sencillo.

### Despliegue en Vercel (rápido)

1. Sube el proyecto a un repositorio de GitHub.
2. Entra a [vercel.com](https://vercel.com) e importa el repositorio.
3. Vercel detectará automáticamente que es un proyecto Astro y lo desplegará.
4. Cada `git push` redeplegará automáticamente.

---

## 🎨 Personalización

- **Colores y tema:** edita las variables CSS en `src/styles/global.css` (sección `:root`).
- **Tipografía:** modifica `--font-sans` para cambiar la fuente del sistema.
- **Listas del generador de nombres:** edita `src/data/palabras-nombres.js`.

---

## 📜 Licencia

MIT — libre para uso, copia y modificación.

---

Hecho con 💜 para emprendedores.
