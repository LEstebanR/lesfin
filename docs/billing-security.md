# Billing: seguridad, observabilidad y operación

Este documento describe los controles y procesos para checkout, portal de billing y webhooks de Polar. El objetivo es que un fallo del proveedor, un reintento o una ejecución manual no conceda acceso indebido ni deje la suscripción local en un estado ambiguo.

## Matriz de amenazas y controles

| Riesgo                                                                    | Control                                                                                                          | Evidencia o revisión                                       |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Checkout manipulado para comprar otro producto o asociarlo a otro usuario | Producto y usuario se resuelven en el servidor; el cliente solo recibe la URL alojada por Polar                  | `createProCheckout` y prueba de autorización               |
| Usuario no autenticado abre checkout, portal o cancelación                | Todas las acciones llaman `getServerSession()`                                                                   | Tests de acciones y revisión de server actions             |
| Webhook falsificado                                                       | `verifyPolarWebhook` verifica la firma sobre el body original y `POLAR_WEBHOOK_SECRET`                           | Respuesta 403 ante firma inválida                          |
| Webhook repetido                                                          | `BillingWebhookEvent.eventId` es único y la actualización se ejecuta dentro de una transacción                   | Reintento devuelve 200 sin repetir efectos                 |
| Dos reintentos concurrentes                                               | Inserción única dentro de la misma transacción; el ganador aplica el efecto y el otro se reconoce como duplicado | Error `P2002` tratado como duplicado                       |
| Evento procesado parcialmente                                             | Registro de evento y mutaciones de billing comparten transacción                                                 | Un fallo hace rollback y permite reintento                 |
| Evento viejo entregado después de uno nuevo                               | `BillingSubscription.providerModifiedAt` guarda el `modifiedAt` de Polar; un evento con fecha anterior se ignora | Tests `out-of-order events` en `lib/polar-webhook.test.ts` |
| Reembolso total sin quitar acceso                                         | `order.refunded` con estado `refunded` marca la suscripción como `refunded` y pasa el plan a FREE                | Tests `order.refunded`                                     |
| Estado local desincronizado                                               | Los webhooks actualizan `BillingSubscription` y `User.plan`; `getUserPlan` deriva el entitlement desde billing   | Reconciliación manual documentada abajo                    |
| Datos de tarjeta o secretos en logs                                       | No se persiste el payload y los logs solo incluyen proveedor, evento, IDs técnicos y nombre del error            | Revisión de logs sin PAN, CVC, tokens ni payloads          |
| Acción administrativa no autorizada                                       | `requireAdmin()` valida sesión y rol en servidor                                                                 | Tests de autorización de acciones admin                    |
| Error sin trazabilidad                                                    | Cada operación genera `correlationId` y lo devuelve en respuestas de webhook                                     | Buscar `scope=billing` y `correlationId`                   |

## Variables y secretos

Solo el servidor puede leer estas variables:

- `POLAR_ACCESS_TOKEN`
- `POLAR_PRO_PRODUCT_ID`
- `POLAR_WEBHOOK_SECRET`
- `NEXT_PUBLIC_APP_URL` en producción, si la URL pública no es `https://www.lesfin.app` (si apunta al apex `lesfin.app`, `getAppUrl()` la normaliza a `www`)

No deben aparecer en el cliente, en commits, en comentarios de issues ni en logs. En local se usa Polar Sandbox; producción debe usar el token, producto y secreto de Polar Production.

## Estados y reintentos

El endpoint `/api/webhooks/polar` acepta eventos `subscription.*`, `customer.state_changed` y `order.refunded`. En Polar, el webhook de producción debe tener habilitados esos tres grupos de eventos.

1. Lee `webhook-id` y genera un `correlationId` interno.
2. Verifica la firma con el body original.
3. Ignora eventos que no pertenecen al flujo de billing.
4. Comprueba si `webhook-id` ya fue procesado.
5. Registra el evento como `processing` y actualiza suscripción y entitlement en una transacción.
6. Marca el evento como `processed` solo después de completar todas las mutaciones.
7. Devuelve el `x-correlation-id` en todas las respuestas del endpoint.

Si una mutación falla, la transacción se revierte y el endpoint devuelve 500 para que Polar reintente. Un evento repetido devuelve 200 y no repite el efecto.

### Firma de los webhooks

Polar firma con dos esquemas según cuándo se generó el secreto del endpoint:

- **Antes del 8 de septiembre de 2026:** el esquema original de Polar, con los bytes UTF-8 del secreto completo como clave. Es el que usa el endpoint de producción (`uses_standard_webhook_signature: false`).
- **Desde esa fecha:** Standard Webhooks, con el secreto `whsec_…` tal cual. Lo usan los endpoints nuevos y cualquier endpoint al que se le haga **Reset Secret**.

`@polar-sh/sdk` 0.x solo verifica el primer esquema, así que `lib/polar-webhook-verify.ts` prueba los dos con `standardwebhooks`, como hace el SDK 1.x. Rotar el secreto de producción ya no rompe el webhook, pero hay que actualizar `POLAR_WEBHOOK_SECRET` en Vercel en el mismo momento, porque el secreto anterior deja de funcionar de inmediato.

Solo se parsean los eventos que aplica el webhook (`subscription.*` manejados, `customer.state_changed` y `order.refunded`). El resto (`order.paid`, `subscription.cycled`, etc.) se responde con 200 sin parsear.

### Eventos fuera de orden

Polar no garantiza el orden de entrega y reintenta con backoff, así que un `subscription.active` viejo puede llegar después de un `subscription.revoked`. Para evitar que eso reactive el acceso:

- Cada evento de suscripción usa su `modifiedAt` (o `createdAt` si viene vacío) y lo guarda en `BillingSubscription.providerModifiedAt`.
- Si el evento es estrictamente más viejo que lo guardado, se ignora con resultado `ignored_stale`. Un evento con la misma fecha se aplica, para permitir reenvíos manuales. La excepción: un evento `canceled` de la misma suscripción con la misma fecha no devuelve el acceso a una fila que ya no lo da (`ignored_stale`), porque Polar manda un `subscription.updated` con la misma fecha y el mismo estado que el `subscription.revoked` y no garantiza cuál llega primero. Un payload `active`/`trialing`/`past_due` con la misma fecha sí se aplica: es la vía para recuperar el acceso tras un `customer.state_changed` vacío tardío.
- Cualquier evento que traiga un `endedAt` pasado deja la suscripción sin acceso (`canceled` con `endsAt` = `endedAt`), no solo `subscription.revoked`.
- Antes de comparar, la transacción bloquea la fila del usuario (`SELECT … FOR UPDATE`). Así dos entregas simultáneas del mismo usuario se aplican una después de la otra y la comparación no se puede saltar.
- `customer.state_changed` no trae una fecha comparable. Cuando reporta que no hay suscripción activa pero la suscripción local todavía da acceso, se ignora (`ignored_stale`) solo si el último evento aplicado tiene menos de 10 minutos, porque puede describir el estado previo a ese evento. Pasado ese margen, se toma como verdad: la suscripción local pasa a `canceled` con `endsAt` igual a ese momento y el usuario a FREE. Es la red de seguridad cuando se pierde un `subscription.revoked`.
- La acción de cancelar desde la app aplica las mismas reglas: no escribe si ya hay un estado más nuevo de Polar o si la suscripción fue reembolsada.

El resultado de cada evento queda en el log `webhook.processed` en el campo `outcome`. Los resultados que descartan algo que hay que revisar (`ignored_unknown_user`, `ignored_refunded`, `ignored_superseded`, `ignored_other_subscription`) también generan un log `warn` con nombre `webhook.<outcome>`. Los dos últimos generan además un `warn` `webhook.subscription_conflict` con `userId`, `storedSubscriptionId` e `incomingSubscriptionId`.

## Revisión de un pago fallido

`past_due` conserva temporalmente el acceso Pro mientras Polar mantenga ese estado. La recuperación de pago debe llegar como evento posterior `subscription.active` o `customer.state_changed`. Si el proveedor pasa a un estado terminal, el siguiente webhook aplica Free; los datos nunca se eliminan.

## Reembolsos y disputas

Política vigente:

| Caso                                                                                   | Qué hace Polar                                                                         | Qué hace lesfin                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reembolso total de la orden del periodo actual (`order.refunded`, orden en `refunded`) | Devuelve el dinero; la suscripción puede seguir activa si no se revoca                 | La suscripción local pasa a `refunded` y el usuario a FREE de inmediato. Eventos posteriores de esa suscripción se ignoran (`ignored_refunded`), salvo una renovación: si Polar cobra un periodo nuevo (`currentPeriodEnd` posterior), vuelve a dar Pro |
| Reembolso total de la orden de un periodo anterior                                     | Devuelve el dinero de ese periodo                                                      | No cambia el acceso (`ignored_past_period_refund`): el periodo actual ya está pagado                                                                                                                                                                    |
| Reembolso que llega antes que la suscripción                                           | —                                                                                      | Responde 500 para que Polar lo reintente cuando la suscripción ya esté guardada                                                                                                                                                                         |
| Reembolso parcial (`partially_refunded`)                                               | Devuelve parte del dinero                                                              | No cambia el acceso (`ignored_partial_refund`). Es un ajuste de buena voluntad                                                                                                                                                                          |
| Disputa o chargeback                                                                   | Polar gestiona la disputa como Merchant of Record. Si se pierde, revoca la suscripción | `subscription.revoked` pasa el usuario a FREE y deja la suscripción local sin acceso (`canceled` con `endsAt` = `endedAt` de Polar o el momento del evento), aunque Polar reporte un `endsAt` futuro. No hay lógica propia de disputas                  |
| Cancelación sin reembolso                                                              | `subscription.canceled` con `endsAt`                                                   | Conserva Pro hasta `endsAt`                                                                                                                                                                                                                             |

Al reembolsar manualmente desde Polar:

1. Si el reembolso es total, revocar también la suscripción en Polar. Si no se revoca, Polar la renueva el mes siguiente, cobra y lesfin vuelve a dar Pro.
2. Confirmar en logs un `webhook.processed` con `eventType=order.refunded` y `outcome=applied`.
3. Confirmar `BillingSubscription.status = refunded` y `User.plan = FREE`.

Si el usuario vuelve a comprar, Polar crea una suscripción nueva con otro ID, que reemplaza a la reembolsada y vuelve a dar Pro.

## Conciliación mensual

Hacerla el primer día hábil de cada mes, sobre el mes anterior. Es de solo lectura; cualquier corrección sigue el runbook de "Suscripción local desincronizada".

1. **Polar → lesfin.** En Polar Production, exportar las suscripciones del producto Pro (activas, canceladas y revocadas en el mes). Para cada una, comparar `id`, `status`, `ends_at` y `cancel_at_period_end` con `BillingSubscription` (`polarSubscriptionId`, `status`, `endsAt`, `cancelAtPeriodEnd`).
2. **lesfin → Polar.** Listar los usuarios con plan PRO que no son ADMIN y confirmar que cada uno tiene una `BillingSubscription` con acceso vigente que exista en Polar:

   ```sql
   SELECT u.id, u.plan, b."polarSubscriptionId", b.status, b."endsAt", b."providerModifiedAt"
   FROM "User" u
   LEFT JOIN "BillingSubscription" b ON b."userId" = u.id
   WHERE u.plan = 'PRO' AND u.role <> 'ADMIN';
   ```

3. **Órdenes y reembolsos.** Comparar las órdenes pagadas y reembolsadas del mes en Polar con los eventos `order.refunded` registrados en `BillingWebhookEvent`.
4. **Payouts.** Confirmar que la suma de órdenes pagadas menos reembolsos y comisiones de Polar cuadra con el payout del mes.
5. **Eventos no procesados.** `SELECT * FROM "BillingWebhookEvent" WHERE status <> 'processed'` debe estar vacío. Revisar también entregas fallidas en el panel de webhooks de Polar.
6. Anotar el resultado (fecha, totales, diferencias y acción tomada).

Un usuario tiene una sola fila en `BillingSubscription`: la suscripción que hoy define su acceso. Si Polar reporta otra suscripción del mismo usuario (por ejemplo, una compra después de un reembolso), esa fila se reemplaza solo si la actual ya no da acceso y el evento no es más viejo que lo guardado (`ignored_stale`). Mientras la fila actual dé acceso, un evento de otra suscripción se ignora: `ignored_superseded` si esa otra no da acceso, `ignored_other_subscription` si también la da (doble compra). Esto vale aunque el evento de la otra suscripción llegue tarde y sea más viejo que lo guardado: si las dos dan acceso, se registra igual como `ignored_other_subscription` (sin tocar la fila) para que la doble compra aparezca en los logs; si la otra no da acceso, queda como `ignored_stale`. La excepción es `customer.state_changed`: es una foto del estado actual, no un estado viejo de esa suscripción, así que si lista otra suscripción con acceso y la fila guardada ya no lo da, la otra la reemplaza aunque su `modifiedAt` sea anterior (por ejemplo, una doble compra cuya suscripción guardada terminó primero). El historial de la suscripción anterior queda en Polar y en `BillingWebhookEvent`.

### Doble compra

`createProCheckout` no crea un checkout si el usuario ya tiene una suscripción con acceso (log `checkout.already_subscribed`; la UI muestra un aviso). Aun así puede haber dos suscripciones Pro activas del mismo usuario, por ejemplo si abrió dos checkouts antes de que llegara el primer webhook. En ese caso lesfin sigue con la suscripción guardada y no alterna entre las dos, pero la otra sigue cobrando y cancelar desde la app no la toca.

Para detectarla en la conciliación:

1. Buscar en los logs de producción `webhook.subscription_conflict` con `outcome=ignored_other_subscription` en el mes.
2. En la exportación de Polar del paso 1, buscar clientes con más de una suscripción del producto Pro en estado `active`, `trialing` o `past_due`.

Para resolverla:

1. Confirmar con `storedSubscriptionId` cuál es la suscripción que guarda lesfin (`BillingSubscription.polarSubscriptionId`).
2. Confirmar en Polar que `incomingSubscriptionId` sigue en `active`, `trialing` o `past_due`. Si ya terminó (por ejemplo, revocada y reembolsada antes de una recompra), el aviso vino de un evento tardío de una suscripción anterior y no es una doble compra: no hay nada que revocar ni reembolsar; solo anotarlo en la conciliación.
3. En Polar, revocar la **otra** suscripción y reembolsar sus órdenes. No tocar la guardada.
4. Confirmar que el `subscription.revoked` de la otra llegó como `ignored_superseded`, que cada `order.refunded` de sus órdenes llegó como `ignored_other_subscription` (no se reintenta: la otra suscripción nunca se guardó) y que `BillingSubscription` y `User.plan` del usuario no cambiaron. Si la orden no trae `metadata.userId` ni `customer.externalId`, el webhook no puede ligarla al usuario y Polar la reintenta: marcar ese evento como revisado en la conciliación.
5. Anotarlo en el resultado de la conciliación.

## Go/no-go

Pro se muestra públicamente solo si se cumple todo esto:

- [x] La prueba controlada en Polar Sandbox (abajo) pasó completa y quedó anotada en el issue #3 (2026-12-02).
- [x] El webhook de producción apunta a `https://www.lesfin.app/api/webhooks/polar` y tiene habilitados `subscription.*`, `customer.state_changed` y `order.refunded` (verificado el 2026-12-01).
- [x] Las migraciones `billing_provider_modified_at` y `billing_current_period_start` están aplicadas en la rama `main` de Neon (verificado el 2026-12-02).
- [x] Los términos publicados (`lib/legal.ts`, sección "Cancelación y reembolsos") cubren cancelación, reembolsos y disputas y coinciden con la política de este documento (2026-12-02).
- [x] La organización LESFin en Polar está aprobada para cobrar y con payouts configurados (`status: active`, capacidades de cobro, renovación, reembolso y payout habilitadas; verificado el 2026-12-02).

Se decidió no hacer una prueba con cobro real en producción. Por eso la configuración de producción (token, ID del producto y secreto del webhook en Vercel, firma con el secreto real, payout) se valida con la primera compra real: ver "Primera compra en producción".

### Pausar nuevas altas

En orden, de menor a mayor impacto:

1. **Archivar el producto Pro en Polar.** Los checkouts nuevos fallan (`checkout.failed` en logs) y las suscripciones existentes siguen funcionando. Es lo más rápido y no requiere deploy.
2. **Quitar `POLAR_PRO_PRODUCT_ID` en Vercel y redeplegar.** `createProCheckout` falla antes de llamar a Polar. Ojo: el webhook también usa esa variable para filtrar el producto y empezaría a ignorar los eventos de suscriptores existentes (`ignored_product`). Usar solo si no hay suscriptores.
3. **Ocultar el CTA de upgrade** en `components/dashboard/pricing.tsx` y `components/dashboard/plan.tsx` con un PR. Requiere cambio de código.

Para reanudar, se revierte el paso aplicado y se confirma un checkout de prueba.

## Prueba controlada en Polar Sandbox

Se hizo el 2026-12-02 (resultado en el issue #3). Para repetirla:

1. Levantar la app en local con `bun dev` en el puerto 3000. Fuera de producción, `lib/polar.ts` usa el sandbox; `POLAR_ACCESS_TOKEN` y `POLAR_PRO_PRODUCT_ID` del `.env` deben ser del sandbox.
2. Exponer el webhook: `polar webhook listen 3000/api/webhooks/polar` (CLI de Polar, imprime el secreto a usar), o un túnel (`cloudflared tunnel --url http://localhost:3000`) más un endpoint de webhook en el sandbox apuntando a `<túnel>/api/webhooks/polar`. Verificar antes que el túnel llega a lesfin y no a otra app que use el puerto.
3. Poner el secreto del endpoint en `POLAR_WEBHOOK_SECRET` del `.env`.
4. Con una cuenta que **no** sea ADMIN (los ADMIN siempre son Pro), y sin cookies de otra app en `localhost`:
   - [ ] Confirmar que el plan es Free. Si Polar dice que ya hay una suscripción activa, revocar la del sandbox primero.
   - [ ] Completar el checkout con la tarjeta `4242 4242 4242 4242`.
   - [ ] Confirmar `BillingSubscription.status = active`, `providerModifiedAt` y `currentPeriodStart` con valor, y `User.plan = PRO`.
   - [ ] Cancelar desde la app. Confirmar `cancelAtPeriodEnd = true` y que Pro sigue hasta `endsAt`.
   - [ ] Reembolsar la orden completa desde Polar. Confirmar `outcome=applied` para `order.refunded`, `BillingSubscription.status = refunded` y `User.plan = FREE`.
   - [ ] Revisar que no haya filas en `BillingWebhookEvent` con estado distinto de `processed`.
5. Borrar el endpoint de prueba del sandbox y restaurar el `.env`.

## Primera compra en producción

Como no hubo prueba con cobro real, la primera compra real se revisa a mano en cuanto ocurra:

- [ ] En Polar Production, la entrega del webhook respondió 200 (si responde 403, revisar `POLAR_WEBHOOK_SECRET` en Vercel).
- [ ] En la rama `main` de Neon, la `BillingSubscription` del usuario está `active` y su `User.plan` es PRO.
- [ ] No hay filas en `BillingWebhookEvent` con estado distinto de `processed`.
- [ ] El monto aparece en el siguiente payout (ver "Conciliación mensual").

Si algo falla, pausar nuevas altas (arriba) y seguir el runbook.

## Runbook de incidente

### Webhook fallido

1. Buscar el `correlationId` en los logs de producción.
2. Confirmar `eventId`, `eventType`, respuesta HTTP y `errorName`.
3. Revisar si existe un registro `BillingWebhookEvent` para ese evento.
4. Si no está en estado `processed`, corregir la causa y solicitar/repetir la entrega desde Polar.
5. Confirmar que `BillingSubscription.status`, `endsAt`, `cancelAtPeriodEnd` y `User.plan` coinciden con Polar.

### Suscripción local desincronizada

1. No cambiar `User.plan` manualmente para un usuario normal.
2. Consultar el estado actual en Polar usando `polarSubscriptionId` o `polarCustomerId`.
3. Reenviar el webhook correspondiente desde Polar.
4. Si no es posible, ejecutar una corrección controlada en base de datos con respaldo previo y registrar motivo, operador, fecha y valores anterior/nuevo.
5. Verificar que `getUserPlan` devuelve el entitlement esperado y que los locks se reconcilian al consultar cuentas, deudas o suscripciones.

### Rollback

- No borrar `BillingWebhookEvent` para corregir un evento; su unicidad protege contra duplicados.
- Si se despliega una versión defectuosa, detener nuevas altas si el checkout está afectado y revertir el despliegue de aplicación.
- Mantener el webhook apuntando a una versión que rechace de forma segura eventos no procesables con 500, para permitir reintento.
- Restaurar datos solo con backup verificable y registrar la operación.

## Pruebas antes de producción

- Firma válida e inválida en Polar Sandbox.
- Evento repetido y dos entregas concurrentes.
- Alta, renovación, cancelación, reactivación, pago fallido y revocación.
- Reembolso total y parcial.
- Evento viejo entregado después de uno nuevo.
- Evento sin `webhook-id`.
- Usuario no encontrado o sin `externalId`.
- Error de base de datos durante la transacción y reintento posterior.
- Checkout y portal con sesión ausente.

Las pruebas unitarias locales se ejecutan con:

```bash
bun test
```

Las pruebas de firma y entrega deben ejecutarse con fixtures de Polar Sandbox; nunca con datos o secretos de producción.
