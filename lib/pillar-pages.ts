export const PILLAR_PAGE_PATH = '/es/presupuesto-personal-colombia'

// Spanish posts the pillar page links to inline. lib/pillar-pages.test.ts
// checks that each one exists, so renaming a post fails CI instead of leaving
// a dead link on the page meant to rank.
export const PILLAR_LINKED_POST_SLUGS = [
  'presupuesto-que-si-funciona',
  'como-registrar-gastos',
  'presupuesto-base-cero',
  'presupuesto-ingresos-variables',
  'como-distribuir-la-prima',
  'metodos-para-pagar-deudas',
  'fondo-de-emergencia',
  'controla-tus-suscripciones',
  'no-conectes-tu-banco',
] as const

export type PillarPostSlug = (typeof PILLAR_LINKED_POST_SLUGS)[number]
