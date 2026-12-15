import { LanguageProvider } from '@/components/language-provider'
import { LocaleAlternate } from '@/components/locale-alternate'
import { CtaLink } from '@/components/marketing/cta-link'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/ui/footer'
import { Header } from '@/components/ui/header'
import { getAllPostsMeta, getPostMeta } from '@/lib/blog'
import { PRIMA_CALCULATOR_PATH, signupHrefWithUtm } from '@/lib/blog-cta'
import { blogIndexHref } from '@/lib/locale-routes'
import { PILLAR_PAGE_PATH, type PillarPostSlug } from '@/lib/pillar-pages'
import { siteUrl, socialImage } from '@/lib/site'
import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'

const title = 'Presupuesto personal en Colombia: guía para armarlo y sostenerlo'
const description =
  'Cómo armar un presupuesto personal en Colombia paso a paso: ingreso real, gastos fijos, la prima, las cesantías, el 4x1000, las deudas y el fondo de emergencia.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: PILLAR_PAGE_PATH },
  openGraph: {
    title: `${title} · LESFin`,
    description,
    url: PILLAR_PAGE_PATH,
    type: 'article',
    locale: 'es_CO',
    images: [{ ...socialImage, alt: 'LESFin — Finanzas personales' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} · LESFin`,
    description,
    images: [socialImage.url],
  },
}

const signupHref = (content: string) =>
  signupHrefWithUtm({
    source: 'guide',
    medium: 'pillar',
    campaign: 'presupuesto-personal-colombia',
    content,
  })

// The slugs are checked by lib/pillar-pages.test.ts. If one still goes
// missing at runtime, link to the blog index instead of failing the page.
function PostLink({
  slug,
  children,
}: {
  slug: PillarPostSlug
  children?: ReactNode
}) {
  const post = getPostMeta('es', slug)
  return (
    <Link
      href={post ? `/blog/es/${slug}` : blogIndexHref('es')}
      className="text-foreground font-semibold underline underline-offset-4"
    >
      {children ?? post?.title ?? 'nuestras guías'}
    </Link>
  )
}

export default function Page() {
  const posts = getAllPostsMeta('es')

  return (
    <LanguageProvider initialLanguage="es">
      {/* No English version: the language toggle goes to the English home. */}
      <LocaleAlternate en="/" es={PILLAR_PAGE_PATH}>
        <div className="bg-background text-foreground flex flex-col items-center">
          <Header path="/" />

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: title,
                description,
                inLanguage: 'es-CO',
                url: `${siteUrl}${PILLAR_PAGE_PATH}`,
              }),
            }}
          />

          <article className="w-full px-4 py-24">
            <div className="mx-auto max-w-2xl">
              <p className="text-muted-foreground mb-3 text-sm font-semibold tracking-[0.2em] uppercase">
                Guía
              </p>
              <h1 className="mb-8 text-4xl leading-tight font-black tracking-tighter sm:text-5xl">
                {title}
              </h1>

              <div className="prose prose-neutral dark:prose-invert prose-headings:font-black prose-headings:tracking-tight max-w-none">
                <p>
                  Un presupuesto personal es un plan para tu plata del mes:
                  cuánto entra, a dónde va y cuánto queda para ahorrar o pagar
                  deudas. La idea es la misma en cualquier país, pero en
                  Colombia hay cosas que conviene tener en cuenta desde el
                  principio: la prima, las cesantías, el 4x1000 y los cobros en
                  dólares, entre otras.
                </p>
                <p>
                  Esta guía reúne lo esencial y te lleva a los artículos donde
                  profundizamos cada tema.
                </p>

                <h2>Lo que cambia al hacer un presupuesto en Colombia</h2>
                <ul>
                  <li>
                    <strong>La prima de servicios.</strong> Si tienes contrato
                    laboral, la recibes en dos pagos al año, a mitad y a final
                    de año. Es un ingreso extra: decide a qué va antes de que
                    llegue en vez de dejar que se diluya en el mes.
                  </li>
                  <li>
                    <strong>Las cesantías y sus intereses.</strong> Las
                    cesantías van a un fondo, no a tu cuenta, así que no cuentan
                    como ingreso del mes. Sus intereses sí te los pagan
                    directamente a comienzos de año.
                  </li>
                  <li>
                    <strong>El 4x1000.</strong> El Gravamen a los Movimientos
                    Financieros cobra 4 pesos por cada 1.000 que retiras o
                    transfieres desde cuentas gravadas. Si mueves plata seguido
                    entre cuentas, inclúyelo como un gasto más y revisa con tu
                    banco qué cuenta tienes marcada como exenta.
                  </li>
                  <li>
                    <strong>Cobros en dólares.</strong> Muchas suscripciones
                    digitales se cobran en dólares, así que el valor en pesos
                    cambia cada mes con la tasa de cambio. Presupuesta con
                    margen.
                  </li>
                  <li>
                    <strong>Compras a cuotas con tarjeta de crédito.</strong>{' '}
                    Cada cuota es un gasto fijo hasta que termines de pagar, y
                    diferir a varias cuotas suele generar intereses.
                  </li>
                  <li>
                    <strong>Ingresos variables.</strong> Si eres independiente o
                    trabajas por prestación de servicios, separa primero la
                    seguridad social y los impuestos, y presupuesta con tu mes
                    más bajo.
                  </li>
                </ul>

                <h2>Cómo armar tu presupuesto en seis pasos</h2>
                <ol>
                  <li>
                    <strong>Calcula tu ingreso real del mes:</strong> lo que de
                    verdad llega a tu cuenta, después de descuentos de nómina o
                    de lo que separas para seguridad social.
                  </li>
                  <li>
                    <strong>Anota tus gastos fijos:</strong> arriendo o cuota de
                    vivienda, servicios, plan de celular, transporte, cuotas de
                    tarjeta y suscripciones.
                  </li>
                  <li>
                    <strong>Ponle tope a los gastos variables:</strong> mercado,
                    domicilios, salidas, ropa. Un tope por categoría es más
                    fácil de cumplir que un solo número para todo.
                  </li>
                  <li>
                    <strong>Separa el ahorro al comienzo del mes,</strong> no
                    con lo que sobre al final.
                  </li>
                  <li>
                    <strong>Define cuánto va a deudas</strong> además del pago
                    mínimo, si quieres salir de ellas antes.
                  </li>
                  <li>
                    <strong>Registra y revisa:</strong> anota cada gasto y
                    compara con el plan al final del mes para ajustar el
                    siguiente.
                  </li>
                </ol>
                <p>
                  El detalle de cada paso está en{' '}
                  <PostLink slug="presupuesto-que-si-funciona" />. Y para que el
                  registro no se te caiga a la segunda semana, lee{' '}
                  <PostLink slug="como-registrar-gastos" />.
                </p>

                <h2>Elige un método que se ajuste a tus ingresos</h2>
                <p>
                  Si tu sueldo es fijo, el{' '}
                  <PostLink slug="presupuesto-base-cero">
                    presupuesto base cero
                  </PostLink>{' '}
                  le asigna un destino a cada peso antes de que empiece el mes.
                  Si tus ingresos cambian de un mes a otro, lee{' '}
                  <PostLink slug="presupuesto-ingresos-variables" />.
                </p>

                <h2>La prima y los meses que no son normales</h2>
                <p>
                  Diciembre y junio traen ingresos extra y también gastos extra.
                  En <PostLink slug="como-distribuir-la-prima" /> te mostramos
                  cómo repartirla entre gastos, ahorro y metas sin que se acabe
                  en dos semanas. Si no sabes cuánto te va a llegar, calcúlalo
                  con nuestra{' '}
                  <Link
                    href={PRIMA_CALCULATOR_PATH}
                    className="text-foreground font-semibold underline underline-offset-4"
                  >
                    calculadora de prima y cesantías
                  </Link>
                  .
                </p>

                <h2>Deudas, ahorro y suscripciones</h2>
                <ul>
                  <li>
                    Para salir de las deudas en orden:{' '}
                    <PostLink slug="metodos-para-pagar-deudas" />.
                  </li>
                  <li>
                    Para que un imprevisto no se vuelva deuda:{' '}
                    <PostLink slug="fondo-de-emergencia" />.
                  </li>
                  <li>
                    Para que los cobros pequeños no se acumulen:{' '}
                    <PostLink slug="controla-tus-suscripciones" />.
                  </li>
                </ul>

                <h2>¿Y conectar el banco?</h2>
                <p>
                  No hace falta. Registrar a mano te obliga a mirar cada gasto,
                  y no le entregas tus claves a nadie. Lo explicamos en{' '}
                  <PostLink slug="no-conectes-tu-banco" />.
                </p>
              </div>

              <div className="bg-card shadow-soft mt-16 rounded-3xl p-8 text-center">
                <h2 className="text-2xl font-black tracking-tight">
                  Arma tu presupuesto en LESFin
                </h2>
                <p className="text-muted-foreground mt-2">
                  Registra tus cuentas en pesos, ponle un presupuesto a cada
                  categoría y lleva tus deudas y suscripciones en un solo lugar.
                  Sin conectar el banco. Gratis y sin tarjeta.
                </p>
                <Button size="lg" className="mt-6" asChild>
                  <CtaLink href={signupHref('closing')} cta="pillar-signup">
                    Crear cuenta gratis
                  </CtaLink>
                </Button>
              </div>

              <section className="mt-16">
                <h2 className="mb-6 text-2xl font-black tracking-tight">
                  Todas las guías
                </h2>
                <ul className="divide-border divide-y">
                  {posts.map((post) => (
                    <li key={post.slug} className="py-4">
                      <Link
                        href={`/blog/es/${post.slug}`}
                        className="font-semibold hover:underline"
                      >
                        {post.title}
                      </Link>
                      <p className="text-muted-foreground mt-1 text-sm">
                        {post.description}
                      </p>
                    </li>
                  ))}
                </ul>
                <Link
                  href={blogIndexHref('es')}
                  className="text-primary mt-6 inline-block text-sm font-semibold hover:underline"
                >
                  Ir al blog
                </Link>
              </section>
            </div>
          </article>

          <Footer showBlog />
        </div>
      </LocaleAlternate>
    </LanguageProvider>
  )
}
