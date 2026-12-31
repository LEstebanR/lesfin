import { LanguageProvider } from '@/components/language-provider'
import { LocaleAlternate } from '@/components/locale-alternate'
import { CtaLink } from '@/components/marketing/cta-link'
import { PrimaCesantiasCalculator } from '@/components/marketing/prima-cesantias-calculator'
import { Button } from '@/components/ui/button'
import { Footer } from '@/components/ui/footer'
import { Header } from '@/components/ui/header'
import { PRIMA_CALCULATOR_PATH, toolCtaHref } from '@/lib/blog-cta'
import {
  type ColombiaLaborConstants,
  colombiaLaborConstantsAt,
} from '@/lib/colombia-labor-constants'
import { PILLAR_PAGE_PATH } from '@/lib/pillar-pages'
import { siteUrl, socialImage } from '@/lib/site'
import type { Metadata } from 'next'
import Link from 'next/link'

// Rendered per request so the year, the constants and the metadata switch at
// midnight in Bogotá on January 1 without a deploy or a stale static page.
export const dynamic = 'force-dynamic'

const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

function pageTitle(year: number) {
  return `Calculadora de prima y cesantías ${year}`
}

function pageDescription(year: number) {
  return `Calcula gratis tu prima de servicios, tus cesantías y los intereses sobre cesantías en Colombia con el salario mínimo y el auxilio de transporte de ${year}.`
}

export async function generateMetadata(): Promise<Metadata> {
  const { year } = colombiaLaborConstantsAt()
  const title = pageTitle(year)
  const description = pageDescription(year)
  return {
    title,
    description,
    alternates: { canonical: PRIMA_CALCULATOR_PATH },
    openGraph: {
      title: `${title} · LESFin`,
      description,
      url: PRIMA_CALCULATOR_PATH,
      type: 'website',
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
}

function buildFaqs({
  year,
  smmlv,
  transportAllowance,
}: ColombiaLaborConstants) {
  return [
    {
      question: '¿Cómo se calcula la prima de servicios?',
      answer:
        'La prima equivale a 30 días de salario por año, pagados en dos cuotas: una a más tardar el 30 de junio y otra a más tardar el 20 de diciembre. Para cada semestre se calcula como salario mensual × días trabajados en el semestre ÷ 360. Con el semestre completo (180 días) es medio salario.',
    },
    {
      question: '¿Cómo se calculan las cesantías?',
      answer:
        'Las cesantías equivalen a un mes de salario por cada año trabajado, y a la parte proporcional si trabajaste menos: salario mensual × días trabajados en el año ÷ 360. El empleador las consigna en tu fondo de cesantías a más tardar el 14 de febrero del año siguiente.',
    },
    {
      question: '¿Cómo se calculan los intereses sobre las cesantías?',
      answer:
        'Son el 12 % anual sobre el valor de las cesantías, proporcional al tiempo trabajado: cesantías × días trabajados × 12 % ÷ 360. A diferencia de las cesantías, te los paga directamente el empleador, a más tardar el 31 de enero.',
    },
    {
      question:
        '¿El auxilio de transporte se incluye en la prima y las cesantías?',
      answer: `Sí, cuando corresponda. El auxilio de transporte solo aplica a quien gana hasta dos salarios mínimos (${pesos.format(2 * smmlv)} en ${year}), pero ganar eso no basta: por ejemplo, si el empleador te suministra el transporte, no te lo paga. Cuando lo recibes, se suma al salario para liquidar la prima y las cesantías (no las vacaciones). En ${year} es de ${pesos.format(transportAllowance)}. En la calculadora puedes indicar si lo recibes.`,
    },
    {
      question: '¿Quién no recibe prima ni cesantías?',
      answer:
        'Quienes trabajan por prestación de servicios, porque no tienen contrato laboral, y quienes tienen salario integral, porque el salario ya incluye las prestaciones. Si tu salario cambia durante el año, la base es el promedio de lo devengado y el resultado de esta calculadora es una aproximación.',
    },
  ]
}

const ctaHref = (content: string) =>
  toolCtaHref('calculadora-prima-cesantias', content)

export default function Page() {
  const constants = colombiaLaborConstantsAt()
  const { year } = constants
  const title = pageTitle(year)
  const faqs = buildFaqs(constants)

  return (
    <LanguageProvider initialLanguage="es">
      {/* No English version: the language toggle goes to the English home. */}
      <LocaleAlternate en="/" es={PRIMA_CALCULATOR_PATH}>
        <div className="bg-background text-foreground flex flex-col items-center">
          <Header path="/" />

          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                inLanguage: 'es-CO',
                url: `${siteUrl}${PRIMA_CALCULATOR_PATH}`,
                mainEntity: faqs.map((faq) => ({
                  '@type': 'Question',
                  name: faq.question,
                  acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                })),
              }),
            }}
          />

          <article className="w-full px-4 py-24">
            <div className="mx-auto max-w-2xl">
              <p className="text-muted-foreground mb-3 text-sm font-semibold tracking-[0.2em] uppercase">
                Herramienta gratuita
              </p>
              <h1 className="mb-6 text-4xl leading-tight font-black tracking-tighter sm:text-5xl">
                {title}
              </h1>
              <p className="text-muted-foreground mb-10 text-lg leading-relaxed">
                Escribe tu salario y los días que trabajaste para saber cuánto
                te corresponde de prima, cesantías e intereses sobre cesantías.
                Usa el salario mínimo ({pesos.format(constants.smmlv)}) y el
                auxilio de transporte (
                {pesos.format(constants.transportAllowance)}) de {year}. No
                guardamos nada de lo que escribes.
              </p>

              <PrimaCesantiasCalculator constants={constants} />

              <div className="prose prose-neutral dark:prose-invert prose-headings:font-black prose-headings:tracking-tight mt-16 max-w-none">
                <h2>Las fórmulas</h2>
                <p>
                  La legislación laboral colombiana liquida las prestaciones
                  sobre un año de 360 días. La base es el salario mensual, más
                  el auxilio de transporte cuando lo recibes (solo aplica hasta
                  dos salarios mínimos).
                </p>
                <ul>
                  <li>
                    <strong>Prima de servicios:</strong> base × días trabajados
                    en el semestre ÷ 360.
                  </li>
                  <li>
                    <strong>Cesantías:</strong> base × días trabajados en el año
                    ÷ 360.
                  </li>
                  <li>
                    <strong>Intereses sobre cesantías:</strong> cesantías × días
                    trabajados en el año × 12 % ÷ 360.
                  </li>
                </ul>
                <p>
                  Por ejemplo, con el salario mínimo de {year}, auxilio de
                  transporte y el año completo, la base es{' '}
                  {pesos.format(constants.smmlv + constants.transportAllowance)}
                  : la prima de cada semestre es la mitad de eso, las cesantías
                  son una base completa y los intereses, el 12 % de las
                  cesantías.
                </p>

                <h2>Ya sabes cuánto te llega. ¿Y ahora?</h2>
                <p>
                  La prima es un ingreso extra y las cesantías van a un fondo,
                  así que conviene planearlas antes de que lleguen. En{' '}
                  <Link href="/blog/es/como-distribuir-la-prima">
                    cómo distribuir la prima entre gastos, ahorro y metas
                  </Link>{' '}
                  te mostramos cómo repartirla, y en la{' '}
                  <Link href={PILLAR_PAGE_PATH}>
                    guía de presupuesto personal en Colombia
                  </Link>{' '}
                  cómo encajarla en el presupuesto del año.
                </p>

                <h2>Preguntas frecuentes</h2>
                {faqs.map((faq) => (
                  <section key={faq.question}>
                    <h3>{faq.question}</h3>
                    <p>{faq.answer}</p>
                  </section>
                ))}

                <h2>Fuentes</h2>
                <p>
                  Las fórmulas siguen la legislación laboral vigente y las
                  constantes, los decretos del{' '}
                  <a
                    href="https://www.mintrabajo.gov.co"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Ministerio del Trabajo
                  </a>{' '}
                  para {year}:
                </p>
                <ul>
                  <li>Salario mínimo: {constants.sources.smmlv}.</li>
                  <li>
                    Auxilio de transporte:{' '}
                    {constants.sources.transportAllowance}.
                  </li>
                  <li>
                    Prima de servicios: artículo 306 del{' '}
                    <a
                      href="http://www.secretariasenado.gov.co/senado/basedoc/codigo_sustantivo_trabajo.html"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Código Sustantivo del Trabajo
                    </a>
                    , modificado por la Ley 1788 de 2016.
                  </li>
                  <li>
                    Cesantías: artículo 249 del Código Sustantivo del Trabajo.
                  </li>
                  <li>Intereses sobre cesantías: Ley 52 de 1975.</li>
                  <li>
                    Auxilio de transporte en la base de prestaciones: artículo 7
                    de la Ley 1 de 1963.
                  </li>
                </ul>
                <p>
                  Esta calculadora es una referencia: no reemplaza la
                  liquidación de tu empleador ni la asesoría de un abogado
                  laboral.
                </p>
              </div>

              <div className="bg-card shadow-soft mt-16 rounded-3xl p-8 text-center">
                <h2 className="text-2xl font-black tracking-tight">
                  Planea tu prima en LESFin
                </h2>
                <p className="text-muted-foreground mt-2">
                  Registra la prima como ingreso, pasa el ahorro a otra cuenta y
                  ponle tope a los gastos de diciembre en tu presupuesto. Sin
                  conectar el banco. Gratis y sin tarjeta.
                </p>
                <Button size="lg" className="mt-6" asChild>
                  <CtaLink
                    href={ctaHref('closing')}
                    cta="tool-prima-closing-signup"
                  >
                    Crear cuenta gratis
                  </CtaLink>
                </Button>
              </div>
            </div>
          </article>

          <Footer showBlog />
        </div>
      </LocaleAlternate>
    </LanguageProvider>
  )
}
