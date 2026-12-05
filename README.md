# Lesfin

Aplicación de finanzas personales con una aplicación web en Next.js y una aplicación mobile en Expo / React Native.

## Requisitos

- [Bun](https://bun.sh/)
- Node.js compatible con las versiones usadas por Expo y Next.js
- Para mobile: [Expo Go](https://expo.dev/go) o un emulador de Android / simulador de iOS
- Para compilar iOS localmente: macOS y Xcode
- Para compilar Android localmente: Android Studio y un Android SDK configurado

## Instalación

Instala todas las dependencias desde la raíz del repositorio:

```bash
bun install
```

El repositorio usa Bun como único gestor de paquetes. No uses `npm`, `yarn` ni `pnpm`.

## Aplicación web

Arranca el servidor de desarrollo desde la raíz:

```bash
bun dev
```

Abre [http://localhost:3000](http://localhost:3000).

Comandos útiles:

```bash
bun run lint
bun run build
bun run start
```

La aplicación web vive en la raíz del repositorio. Usa Next.js, React, Prisma, Neon y Better Auth.

## Aplicación mobile

La aplicación mobile está en `apps/mobile` y usa Expo Router.

Desde la raíz del repositorio, inicia Expo con:

```bash
bun --cwd apps/mobile start
```

También puedes entrar al workspace y ejecutar los comandos directamente:

```bash
cd apps/mobile
bun start
```

Comandos específicos:

```bash
bun --cwd apps/mobile android  # Emulador o dispositivo Android
bun --cwd apps/mobile ios      # Simulador o dispositivo iOS
bun --cwd apps/mobile web      # Expo Web
bun --cwd apps/mobile typecheck
```

Al iniciar Expo aparecerá un código QR. Puedes abrirlo con Expo Go en un dispositivo conectado a la misma red. También puedes usar las teclas interactivas que muestra Expo para abrir Android, iOS o la versión web.

El código mobile principal está en `apps/mobile/app`. Actualmente algunas vistas todavía utilizan datos mockeados.

## Variables de entorno

La aplicación web necesita las variables de entorno definidas para Prisma, Better Auth, Google OAuth y, cuando se pruebe billing, Polar. Consulta la configuración del entorno antes de iniciar funcionalidades que dependan de estos servicios.

### Polar billing

Configura un producto Pro recurrente en Polar Sandbox para desarrollo local y otro en Polar Production. Usa las variables correspondientes en cada entorno.

`.env` local:

```text
POLAR_ACCESS_TOKEN=polar_sandbox_oat_...
POLAR_PRO_PRODUCT_ID=<sandbox-product-id>
POLAR_WEBHOOK_SECRET=<sandbox-webhook-secret>
```

Para probar webhooks localmente:

```bash
polar listen http://localhost:3000
```

El webhook se recibe en `/api/webhooks/polar`.

### Política de acceso Pro

El acceso Pro se deriva de la suscripción de Polar, no de un valor enviado por el cliente:

- `active` y `trialing`: acceso Pro.
- `past_due`: acceso Pro mientras Polar mantenga ese estado, para permitir recuperar el pago.
- `canceled`: acceso Pro hasta `endsAt`; después se aplica Free.
- `revoked`, `unpaid` u otros estados terminales: plan Free.
- Los administradores conservan acceso Pro operativo sin necesitar una suscripción facturable.

### PostHog

Errores, pageviews y eventos de producto se envían a PostHog solo desde el navegador y solo en Vercel Production (`VERCEL_ENV=production`), cuando existen `NEXT_PUBLIC_POSTHOG_KEY` y `NEXT_PUBLIC_POSTHOG_HOST`. En previews y en local no se carga el SDK. Los eventos están tipados en `lib/analytics.ts` y nunca llevan montos, descripciones ni nombres de cuentas.

- El usuario se identifica solo por id (`identifyUser`), nunca por email. Si el navegador estaba identificado con otro usuario, primero se hace `reset()` para no fusionar dos cuentas en una persona; cerrar sesión también hace `reset()`.
- `persistence: 'localStorage'`: PostHog no deja cookies. La política de privacidad (`lib/legal.ts`) lo declara así, junto con PostHog como proveedor.
- Proyecto de PostHog: organización **LESFin**, proyecto **LESFin** (US). Tiene activado _Discard client IP data_ y desactivados autocapture, session replay, console logs y heatmaps. Si cambias algo de esto, actualiza la política de privacidad.
- Las variables están solo en el entorno Production de Vercel. La key `phc_…` es pública (va en el bundle), por eso es de tipo Config.

## Estructura principal

```text
app/          Aplicación web Next.js y Server Actions
components/   Componentes de la aplicación web
lib/          Prisma, autenticación, consultas y utilidades compartidas
prisma/       Esquema y migraciones de base de datos
apps/mobile/  Aplicación Expo / React Native
```

## Deploy web en Vercel

La aplicación web se despliega en [Vercel](https://vercel.com/) con el directorio raíz del repositorio (`.`) y el comando de build:

```bash
bun run build
```

`bun run build` ejecuta `scripts/vercel-build.sh`, que decide si migrar según `VERCEL_ENV`:

- `production`: corre `prisma migrate deploy` contra la base de producción (rama `main` de Neon) y luego `next build`.
- `preview`: corre `prisma migrate deploy` contra la rama `preview` de Neon, compartida por todos los previews (Vercel le pasa su `DATABASE_URL`/`DIRECT_URL` solo en el entorno Preview). Si el host de `DIRECT_URL` o el de `DATABASE_URL` es el endpoint de producción, o no se puede leer, el build falla en vez de migrar.
- Cualquier otro valor o sin `VERCEL_ENV` (build local): no migra.

En Vercel, si falta `VERCEL_ENV` el build falla en vez de saltarse la migración en silencio. El log del build muestra el host de la base que se migra (sin credenciales).

Como la rama `preview` es una sola, acumula las migraciones de todos los PRs que se desplegaron. Si un PR con migración se abandona o se reescribe, la rama queda desalineada con `main`: hay que resetearla desde su padre en Neon (Branches → `preview` → Reset from parent) y volver a desplegar el preview. El reset borra los datos de prueba de esa rama.

Por ser compartida, lo que trae un PR afecta a los previews de los demás:

- Si una migración **falla** en `preview`, Prisma la deja marcada como fallida en `_prisma_migrations` y `migrate deploy` corta con `P3009` en **todos** los previews, no solo en el del PR que la trajo.
- Una migración de contract (drop o rename) de un PR rompe en runtime los previews de otros PRs, que siguen con el esquema viejo.

Un preview que falla con `P3009`, o que rompe por columnas que no existen, puede no ser culpa de su propio PR. El remedio es el mismo: Reset from parent de la rama `preview` y volver a desplegar.

La aplicación mobile no forma parte del build de Next.js.
