# Tasks: PersonalizaciÃ³n de platillos

**Feature**: `009-dish-customization`
**Spec**: [spec.md](./spec.md) Â· **Plan**: [plan.md](./plan.md)
**Fecha**: 2026-11-17
**Prerrequisitos**: demo del sprint 008 aprobada; migraciones `001`â€“`005` aplicadas; MySQL disponible para el quickstart.

## Convenciones

- Tests primero: cada tarea de implementaciÃ³n backend/frontend tiene su prueba antes o en el mismo commit.
- Commits pequeÃ±os en espaÃ±ol, agrupados por fase.
- No se agregan dependencias.
- No se implementa cobro de extras ni inventario por opciÃ³n.
- Al terminar cada fase: `npm test` del paquete tocado y typecheck.

## Fase 0 â€” Artefactos de especificaciÃ³n (completada)

- [x] T001 Crear `specs/009-dish-customization/spec.md` con US10, reglas, casos lÃ­mite, FRs, entidades y criterios de Ã©xito.
- [x] T002 Crear `plan.md`, `research.md`, `data-model.md` y `contracts/personalizacion-api.md`.
- [x] T003 Crear `quickstart.md` y `checklists/requirements.md`.
- [x] T004 Crear `migrations/006_personalizacion_platillos.sql` con nota por lÃ­nea, grupos, opciones y snapshot.
- [x] T005 Actualizar `docs/ejecutar-migraciones.md` con la secuencia `001`â€“`006`, verificaciÃ³n y conteo de tablas.
- [x] T006 Actualizar `specs/001-pedidos-anticipados-cafeteria/spec.md` (US10, FR-049â€“FR-067, entidades, SC-013â€“SC-020, supuestos).
- [x] T007 Actualizar `docs/reglas.md` Â§9 y Â§27 con la personalizaciÃ³n de platillos.
- [x] T008 Actualizar `docs/sprints.md` con la fila y secciÃ³n del sprint 009 en estado "listo para implementar".

## Fase 1 â€” Backend: configuraciÃ³n de opciones

- [x] T009 Crear `backend/tests/opciones.schemas.test.ts` y validar payloads vÃ¡lidos, nombres vacÃ­os, duplicados, lÃ­mites y grupos activos sin opciones activas (debe fallar antes de T010).
- [x] T010 Crear `backend/src/schemas/opciones.schemas.ts` con zod para grupo, opciÃ³n y payload completo; exportar tipos `GrupoOpcionesEntrada`, `OpcionEntrada` y `ConfiguracionOpcionesEntrada`.
  - Reglas: nombres 1â€“80, mÃ¡ximo 10 grupos, mÃ¡ximo 20 opciones por grupo, `orden` entero â‰¥ 0, `activo` booleano.
  - No aceptar `precio_extra` en la v1.
- [x] T011 Crear `backend/tests/opciones.service.test.ts` con `pool` mockeado y `conTransaccion` simulado (debe fallar antes de T012):
  - Devuelve `grupos: []` si no hay configuraciÃ³n.
  - 404 si el platillo no existe.
  - 400 `CONFIGURACION_INVALIDA` para grupo activo sin opciones activas.
  - 400 `VALIDACION` para nombres duplicados.
  - Reemplaza la configuraciÃ³n completa y no deja filas parciales si falla.
- [x] T012 Crear `backend/src/services/opciones.service.ts` con:
  - `obtenerOpcionesPlatillo(platilloId)`.
  - `reemplazarOpcionesPlatillo(platilloId, configuracion)`.
  - ValidaciÃ³n de platillo existente y nombres Ãºnicos.
  - Reemplazo transaccional con `conTransaccion`.
  - `precio_extra = 0.00` forzado en el servidor.
- [x] T013 Crear `backend/src/controllers/opciones.controller.ts` con `obtenerOpciones` y `guardarOpciones`, usando `validar(esquemaConfiguracionOpciones, req.body)`; `envolverAsync` se aplica en la ruta.
- [x] T014 Extender `backend/src/routes/platillos.routes.ts` con `GET /:id/opciones` y `PUT /:id/opciones`. El router ya estÃ¡ montado en `/api/admin/platillos` con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`; no hace falta tocar `app.ts`.
- [x] T015 Crear `backend/tests/permisos.opciones.test.ts` con servidor efÃ­mero `crearApp()`:
  - Administrador recibe 200/200.
  - Cajero, cocinero y cliente reciben 403.
  - Sin token recibe 401.
- [x] T016 Ejecutar `npx vitest run tests/opciones.schemas.test.ts tests/opciones.service.test.ts tests/permisos.opciones.test.ts` y corregir hasta verde.

## Fase 2 â€” Backend: menÃº pÃºblico con opciones

- [x] T017 Extender `backend/tests/menu.consulta.test.ts` para exigir `opciones` en cada platillo y confirmar que grupos/opciones inactivos no se devuelven.
- [x] T018 Extender `backend/src/services/menu.service.ts`:
  - Agregar `opciones: GrupoOpcionesPublico[]` a `EntradaMenuPublica`.
  - Consultar grupos y opciones activos de los platillos del menÃº en una sola consulta adicional.
  - Agrupar por `menu_dia.id` y devolver `opciones: []` cuando no haya configuraciÃ³n.
- [x] T019 Ejecutar `npx vitest run tests/menu.consulta.test.ts tests/menu.service.test.ts` y corregir.

## Fase 3 â€” Backend: pedidos anticipados y mostrador

- [x] T020 Actualizar `backend/tests/pedidos.service.test.ts` y crear `backend/tests/pedidos.personalizacion.test.ts` (deben fallar antes de T021â€“T024):
  - Acepta el mismo platillo con opciones distintas.
  - Acepta el mismo platillo con nota distinta.
  - Rechaza lÃ­nea duplicada exacta con `LINEA_DUPLICADA`.
  - Rechaza nota de 201 caracteres.
  - Rechaza opciÃ³n de otro platillo, opciÃ³n inactiva y opciÃ³n repetida en grupo Ãºnico.
  - Rechaza grupo obligatorio sin selecciÃ³n.
- [x] T021 Extender `backend/src/schemas/pedidos.schemas.ts` y `backend/src/schemas/mostrador.schemas.ts`:
  - Agregar `opciones: z.array(z.number().int().positive()).default([])` y `nota: z.string().trim().max(200).optional()` a `lineaItem`.
  - Eliminar la prohibiciÃ³n de `menu_dia_id` repetido.
  - La duplicidad exacta se detecta en servicio con `LINEA_DUPLICADA` (409).
- [x] T022 Extender `backend/tests/mostrador.service.test.ts` para personalizaciÃ³n y snapshot en mostrador (debe fallar antes de T024).
- [x] T023 Extender `backend/src/services/pedidos.service.ts`:
  - Agregar `opciones: number[]` y `nota?: string` a `LineaPedidoEntrada` y `LineaPedidoRespuesta`.
  - Agregar `id`, `nota` y `opciones` a `LineaPedidoRespuesta`.
  - Extender `validarItemsMenuDia` para cargar opciones de todos los platillos del pedido y validar pertenencia, estado, obligatoriedad y tipo de selecciÃ³n.
  - Calcular `precio_unitario = precio + suma(precio_extra)`.
  - Guardar `pedido_detalle.nota` y las filas de `pedido_detalle_opcion` con snapshot.
  - Extender `cargarDetalle` para devolver `id`, `nota` y `opciones`.
  - Factorizar `insertarDetallePedido(conexion | pool, pedidoId, lineas)` para reutilizarlo en mostrador.
- [x] T024 Extender `backend/src/services/mostrador.service.ts` para usar el helper compartido y guardar nota/opciones.
- [x] T025 Ejecutar `npx vitest run tests/pedidos.service.test.ts tests/pedidos.personalizacion.test.ts tests/mostrador.service.test.ts` y corregir.
- [x] T026 Verificar que la creación de pedido y la inserción de detalle/opciones no dejen pedidos parciales; `crearPedido` y `crearMostrador` se ejecutan dentro de `conTransaccion`.

## Fase 4 â€” Backend: cocina y permisos de detalle

- [x] T028 Extender `backend/tests/cocina.service.test.ts` para exigir `nota` y `opciones` por lÃ­nea.
- [x] T029 Extender `backend/src/services/cocina.service.ts`:
  - Agregar `id`, `nota` y `opciones` a `LineaTablero`.
  - Consultar `pedido_detalle_opcion` para los detalles del tablero y agrupar por `pedido_detalle_id`.
- [x] T030 Ejecutar `npx vitest run tests/cocina.service.test.ts tests/permisos.pedidos.test.ts tests/permisos.mostrador-cocina.test.ts` y corregir.
- [x] T031 Ejecutar `npm run typecheck` en `backend/`.

## Fase 5 â€” Frontend: carrito y modal de personalizaciÃ³n

- [x] T032 Extender `frontend/src/lib/carrito.ts`:
  - `LineaCarrito` agrega `opciones: number[]`, `nota?: string` y `clave: string`.
  - `claveLinea(menuDiaId, opciones, nota)` normaliza opciones ordenadas y nota recortada.
  - `agregarLinea` fusiona cantidad solo si coincide la clave; si no, agrega una lÃ­nea nueva.
  - `totalCarrito` sigue calculando con `precio` de la lÃ­nea.
- [x] T033 Crear `frontend/src/lib/carrito.test.ts` con lÃ­neas nuevas, fusiÃ³n por misma personalizaciÃ³n, separaciÃ³n por opciones/nota y compatibilidad con carritos antiguos sin `opciones`/`clave`.
- [x] T034 Crear `frontend/src/components/menu/ModalPersonalizar.tsx`:
  - Props: `platillo`, `abierto`, `onCerrar`, `onAgregar({ opciones, nota })`.
  - Renderiza grupos activos, obligatorios, selecciÃ³n Ãºnica/mÃºltiple y contador de nota (mÃ¡x. 200).
  - Valida grupos obligatorios antes de llamar `onAgregar`.
  - Usa `Boton`, `Campo`, `Tarjeta` y Ã¡reas tÃ¡ctiles â‰¥ 44 px.
  - No muestra precios extra.
- [x] T035 Crear `frontend/src/components/menu/ModalPersonalizar.test.tsx`:
  - Bloquea grupo obligatorio sin selecciÃ³n.
  - Reemplaza selecciÃ³n en grupo Ãºnico.
  - Conserva varias en grupo mÃºltiple.
  - Recorta/limita nota a 200.
  - Llama `onAgregar` con opciones y nota correctas.
- [x] T036 Extender `frontend/src/components/menu/TarjetaPlatillo.tsx` y su test:
  - Nueva acciÃ³n "Personalizar" cuando `opciones.length > 0`.
  - Mantener "Agregar" directo cuando no hay opciones.
  - No romper las props existentes de cantidad/agregar/quitar.

## Fase 6 â€” Frontend: menÃº y confirmaciÃ³n del cliente

- [x] T037 Extender `frontend/src/pages/clientes/Menu.tsx`:
  - Tipar `opciones` en `PlatilloMenu`.
  - Abrir `ModalPersonalizar` con el platillo seleccionado.
  - Agregar al carrito con `agregarLinea` y clave de lÃ­nea.
  - Mostrar cantidad sumada por `menu_dia_id` solo para lÃ­neas sin personalizaciÃ³n; para personalizadas, contar por clave.
- [x] T038 Extender `frontend/src/pages/clientes/ConfirmarPedido.tsx`:
  - Mostrar opciones y nota por lÃ­nea.
  - Enviar `opciones` y `nota` en `items`.
  - Usar `clave` de lÃ­nea como `key` de React.
  - Mantener el flujo de pago e idempotencia.
- [x] T039 Actualizar pruebas de `TarjetaPlatillo`/`Menu` si existen y agregar una prueba de integraciÃ³n ligera para el envÃ­o de `opciones`/`nota` en `ConfirmarPedido`.

## Fase 7 â€” Frontend: administraciÃ³n de opciones

- [x] T040 Crear `frontend/src/components/platillos/EditorOpciones.tsx`:
  - Cargar `GET /api/admin/platillos/:id/opciones`.
  - Editar grupos, obligatoriedad, selecciÃ³n mÃºltiple, orden, activo y opciones.
  - Agregar/eliminar grupos y opciones; validar grupo activo con al menos una opciÃ³n activa.
  - Guardar con `PUT` y mostrar carga/error/reintento.
  - No mostrar `precio_extra`.
- [x] T041 Crear `frontend/src/components/platillos/EditorOpciones.test.tsx` con carga, agregar grupo/opciÃ³n, validaciÃ³n y guardado.
- [x] T042 Extender `frontend/src/pages/admin/Platillos.tsx`:
  - AcciÃ³n "Opciones" por platillo.
  - Abrir `EditorOpciones` y refrescar al cerrar.
  - Mantener ediciÃ³n/estado existentes.

## Fase 8 â€” Frontend: caja, cocina, cliente y ventas

- [x] T043 Extender `frontend/src/pages/caja/Caja.tsx`:
  - Reemplazar `Record<number, number>` por lÃ­neas con `clave`, `opciones` y `nota`.
  - Abrir `ModalPersonalizar` al agregar un platillo con opciones.
  - Enviar `opciones` y `nota` en `items` de mostrador.
  - Mostrar personalizaciÃ³n en el resumen de cobro.
- [x] T044 Extender `frontend/src/pages/cocina/Cocina.tsx`:
  - Tipar `nota` y `opciones` en `LineaTablero`.
  - Mostrar grupo/opciÃ³n y nota por lÃ­nea.
  - Mantener el sondeo y las transiciones existentes.
- [x] T045 Extender `frontend/src/pages/clientes/MisPedidos.tsx`:
  - Tipar `id`, `nota` y `opciones` en `LineaDetalle`.
  - Usar `linea.id` como `key`.
  - Mostrar opciones y nota en el detalle.
- [x] T046 Extender `frontend/src/pages/admin/Ventas.tsx`:
  - Tipar `id`, `nota` y `opciones` en `LineaDetalle`.
  - Usar `linea.id` como `key`.
  - Mostrar opciones y nota en el detalle de la venta.
- [x] T047 Revisar `frontend/src/routes/rutas.test.tsx` y actualizar si cambia alguna ruta o visibilidad por rol.

## Fase 9 â€” Calidad y cierre

- [x] T048 Ejecutar en `backend/`: `npm test` y `npm run typecheck`; corregir cualquier regresiÃ³n por consultas adicionales o mocks.
- [x] T049 Ejecutar en `frontend/`: `npm run lint`, `npm run typecheck` y `npm test`; corregir.
- [x] T050 Aplicar la migraciÃ³n `006` en MySQL local y ejecutar el flujo manual de `quickstart.md`.
- [x] T051 Verificar con SQL que `pedido_detalle.nota` y `pedido_detalle_opcion` conservan el snapshot despuÃ©s de editar/eliminar una opciÃ³n.
- [ ] T052 Actualizar `docs/sprints.md` con el estado real del sprint 009 y la fecha de demo cuando la patrocinadora la apruebe.
- [ ] T053 Preparar commits por fase:
  - `feat(backend): configura opciones de platillos`
  - `feat(backend): personaliza pedidos y mostrador`
  - `feat(frontend): agrega personalizaciÃ³n al menÃº y caja`
  - `feat(frontend): administra opciones y muestra personalizaciÃ³n`
  - `docs(sprints): cierra el sprint 009` (solo tras la demo)

## Dependencias crÃ­ticas

- T011â€“T016 dependen de T009â€“T010.
- T018 depende de T011 (servicio de opciones) y T017.
- T023â€“T026 dependen de T020â€“T022 y T018.
- T029 depende de T023 (snapshot y tipos).
- T032â€“T039 dependen de T018 (menÃº con opciones) y T009 (tipos).
- T040â€“T042 dependen de T013â€“T016.
- T043 depende de T034 y T023â€“T025.
- T044â€“T046 dependen de T023 y T029.
- T048â€“T053 dependen de todas las fases anteriores.

## Criterio de hecho

- Todos los FR de `spec.md` tienen cobertura de prueba o validaciÃ³n manual.
- Un pedido con personalizaciÃ³n conserva opciones y nota en cocina, cliente y ventas.
- No se cobra ni se muestra ningÃºn extra.
- La migraciÃ³n `006` es aditiva y los pedidos existentes siguen funcionando.
- `npm run lint`, `npm run typecheck` y `npm test` pasan en frontend y backend.
- La demo con la patrocinadora queda registrada en `docs/sprints.md`.
