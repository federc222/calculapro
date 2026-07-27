import type { APIRoute } from 'astro';

// Sitemap estático de CalculaPro.
// Generado en tiempo de build a partir del array de URLs declarado más abajo.
// Usa Astro.site para producir URLs absolutas coherentes con el dominio configurado.
// Sin dependencias externas.

const SITE_URL = 'https://calculapro.vercel.app';

// Lista única y manual de URLs públicas que querés indexar.
// Mantener sincronizada con las páginas reales (no agregar rutas inexistentes).
// El lastmod de cada URL se puede actualizar a mano si corresponde.
const urls: Array<{ loc: string; changefreq?: string; priority?: number; lastmod?: string }> = [
  { loc: '/', changefreq: 'weekly', priority: 1.0, lastmod: '2026-07-26' },
  { loc: '/calculadoras/', changefreq: 'weekly', priority: 0.9, lastmod: '2026-07-26' },
  { loc: '/calculadoras/precio-venta/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/markup/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/margen-ganancia/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/precio-minimo-venta/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/descuentos/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/costo-real-unidad/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/precio-por-unidad/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/ganancias/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/margen-markup/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/calculadoras/punto-equilibrio/', changefreq: 'monthly', priority: 0.8 },
  { loc: '/generadores/nombres/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/como-calcular-precio-de-venta/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/margen-vs-markup/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/como-calcular-ganancia/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/como-calcular-punto-de-equilibrio/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/como-calcular-costo-real-producto/', changefreq: 'monthly', priority: 0.7 },
  { loc: '/guias/como-calcular-descuento/', changefreq: 'monthly', priority: 0.7 },
];

const escapeXml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const GET: APIRoute = ({ site }) => {
  const base = site?.toString().replace(/\/+$/, '') ?? SITE_URL;

  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls
      .map((u) => {
        const loc = `${base}${u.loc}`;
        return (
          `  <url>\n` +
          `    <loc>${escapeXml(loc)}</loc>\n` +
          (u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : '') +
          (u.changefreq ? `    <changefreq>${u.changefreq}</changefreq>\n` : '') +
          (typeof u.priority === 'number'
            ? `    <priority>${u.priority.toFixed(1)}</priority>\n`
            : '') +
          `  </url>`
        );
      })
      .join('\n') +
    `\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};