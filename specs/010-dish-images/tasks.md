# Tasks: Imágenes de platillos

**Feature**: `010-dish-images`
**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md)
**Fecha**: 2026-12-06
**Prerrequisitos**: demo del sprint 009 aprobada; migraciones `001`–`006` aplicadas; MySQL disponible para el quickstart.

## Convenciones

- Tests primero: cada tarea de implementación backend/frontend tiene su prueba antes o en el mismo commit.
- Commits pequeños en español, agrupados por fase.
- Se agrega `multer` (backend) como única dependencia; no se agregan dependencias frontend.
- No se guardan binarios en MySQL.
- Al terminar cada fase: `npm test` del paquete tocado y typecheck.

## Fase 0 — Artefactos de especificación

- [x] T001 Crear `specs/010-dish-images/spec.md` con US11, reglas, casos límite, FRs, entidades y criterios de éxito.
- [x] T002 Crear `plan.md`, `research.md`, `data-model.md`, `quickstart.md` y `contracts/imagenes-api.md`.
- [x] T003 Actualizar `specs/001-pedidos-anticipados-cafeteria/spec.md` (US11, FR, entidades, SC, supuestos).
- [x] T004 Actualizar `docs/reglas.md` §27 con las imágenes de platillos.
- [x] T005 Actualizar `docs/sprints.md` con la fila y sección del sprint 010.
- [x] T006 Actualizar `docs/ejecutar-migraciones.md` con la secuencia `001`–`007` y verificación.

## Fase 1 — Migración y almacenamiento

- [x] T007 Crear `migrations/007_imagenes_platillos.sql` con `platillo.imagen_url VARCHAR(255) NULL`.
- [x] T008 Agregar `backend/uploads/` a `.gitignore`.

## Fase 2 — Backend: subida de archivos

- [x] T009 Agregar `multer` y `@types/multer` a `backend/package.json`.
- [x] T010 Crear `backend/src/config/subidas.ts` con directorios, prefijo público y helpers `rutaArchivoDesdeUrl` / `eliminarArchivoImagen`.
- [x] T011 Crear `backend/src/middlewares/subirImagen.ts` con `multer` (diskStorage, filtro MIME, límite 5 MB) y traducción de `MulterError` a errores de aplicación.
- [x] T012 Servir `/uploads` con `express.static` en `backend/src/app.ts`.

## Fase 3 — Backend: contrato de imagen

- [x] T013 Extender `backend/tests/platillos.service.test.ts`: `imagen_url` en mapeo, actualización y borrado.
- [x] T014 Extender `backend/src/services/platillos.service.ts`: `imagen_url` en `FilaPlatillo`, `Platillo`, `CONSULTA_PLATILLO`, `mapear`, `crearPlatillo`; `actualizarImagenPlatillo` y `eliminarImagenPlatillo`.
- [x] T015 Extender `backend/src/controllers/platillos.controller.ts` con `subirImagen` y `quitarImagen`; limpiar el archivo recién guardado si la actualización falla.
- [x] T016 Extender `backend/src/routes/platillos.routes.ts` con `POST /:id/imagen` y `DELETE /:id/imagen`.
- [x] T017 Extender `backend/tests/permisos.menu.test.ts` con 401/403 para los endpoints de imagen.

## Fase 4 — Backend: menú con imagen

- [x] T018 Extender `backend/tests/menu.service.test.ts` y `backend/tests/menu.consulta.test.ts` para exigir `imagen_url`.
- [x] T019 Extender `backend/src/services/menu.service.ts`: `imagen_url` en entradas admin/públicas, `mapearAdmin`, `agregarAlMenu` y `obtenerMenuPublico`.
- [x] T020 Ejecutar `npx vitest run tests/platillos.service.test.ts tests/menu.service.test.ts tests/menu.consulta.test.ts tests/permisos.menu.test.ts` y corregir.

## Fase 5 — Frontend: cliente HTTP

- [x] T021 Extender `frontend/src/lib/api.test.ts` para comprobar que `FormData` no se serializa a JSON ni fija `Content-Type`.
- [x] T022 Extender `frontend/src/lib/api.ts`: detectar `FormData`, exportar `urlArchivo()`.

## Fase 6 — Frontend: menú y caja

- [x] T023 Extender `frontend/src/components/menu/TarjetaPlatillo.test.tsx` para imagen y respaldo.
- [x] T024 Extender `frontend/src/components/menu/TarjetaPlatillo.tsx` con prop `imagenUrl` y `<img>` con respaldo.
- [x] T025 Extender `frontend/src/pages/clientes/Menu.tsx` con `imagen_url` y paso de `imagenUrl`.
- [x] T026 Extender `frontend/src/pages/caja/Caja.tsx` con `imagen_url` y miniatura.

## Fase 7 — Frontend: administración

- [x] T027 Extender `frontend/src/pages/admin/Platillos.tsx`: `imagen_url`, miniatura, subida con `FormData` y acción para quitar imagen.
- [x] T028 Extender `frontend/src/pages/admin/MenuDelDia.tsx` con `imagen_url` y miniatura.

## Fase 8 — Calidad y cierre

- [x] T029 Ejecutar en `backend/`: `npm test` y `npm run typecheck`; corregir.
- [x] T030 Ejecutar en `frontend/`: `npm run lint`, `npm run typecheck` y `npm test`; corregir.
- [x] T031 Aplicar la migración `007` en MySQL local y ejecutar el flujo manual de `quickstart.md`.
- [x] T032 Actualizar `docs/sprints.md` con el estado real del sprint 010 y la fecha de demo cuando la patrocinadora la apruebe.
- [x] T033 Preparar commits por fase:
  - `feat(backend): agrega imágenes a los platillos`
  - `feat(frontend): muestra imágenes en menú y caja`
  - `feat(frontend): administra imágenes de platillos`
  - `docs(sprints): cierra el sprint 010` (solo tras la demo)

## Fase 9 — Almacenamiento configurable y avisos (2026-12-06)

- [x] T034 Agregar `UPLOADS_DIR` al backend y resolver `backend/uploads` de forma estable en dev y build.
- [x] T035 Validar tamaño/formato en el cliente y mostrar el error junto al platillo.
- [x] T036 Agregar pruebas de `validarImagen` y de la configuración de subidas.
- [x] T037 Documentar el volumen persistente y las advertencias en `docs/despliegue.md`.
- [x] T038 Verificar localmente con `UPLOADS_DIR` que la imagen sigue disponible tras reiniciar.
- [x] T039 Configurar el volumen real en Railway y validar la persistencia tras un redeploy.

## Dependencias críticas

- T009–T012 dependen de T007.
- T013–T017 dependen de T010–T012.
- T019 depende de T014 (campo `imagen_url`) y T018.
- T021–T022 no dependen del backend.
- T024–T028 dependen de T022 (`urlArchivo`) y T019 (contrato).
- T029–T033 dependen de todas las fases anteriores.
- T034–T039 refuerzan el despliegue y la experiencia de subida; T039 requiere acceso a Railway.

## Estado de verificación (2026-12-06)

- `backend`: `npm run typecheck` en verde; `npm test` con 193 pruebas aprobadas (1 omitida).
- `frontend`: `npm run lint`, `npm run typecheck` y `npm test` en verde (66 pruebas, 16 archivos).
- Migración `007` aplicada en local (`cafeteria_itsh`) y validada por API; columna
  `imagen_url` verificada. Persistencia local comprobada con `UPLOADS_DIR` temporal,
  reinicio del backend y URL `/uploads/...` respondiendo `200`.
- `007`, `data-model.md`, `quickstart.md` y `docs/despliegue.md` apuntan a `railway`
  para producción, igual que `001`–`006`.
- Producción verificada: backend y frontend desplegados desde `a9bca84`; volumen
  `cafeteriaitsh-volume` montado en `/data/uploads`; `UPLOADS_DIR=/data/uploads`;
  migración `007` aplicada en `railway`. Se habilitó el admin de producción y se
  comprobó subida real por API, catálogo y menú público con `imagen_url`, rechazo
  de formatos inválidos, URL `200` y persistencia tras reiniciar el backend.
- Archivo de prueba eliminado mediante `DELETE /api/admin/platillos/:id/imagen`.
  Durante la demo se subieron 9 imágenes reales; ya están en el volumen y sirven
  `200` desde `/uploads/...`.
- Demo aprobada por la patrocinadora el 2026-12-06 y cierre del sprint registrado
  en `docs/sprints.md`. Todos los commits están subidos a `main`.

## Criterio de hecho

- El administrador sube, reemplaza y quita imágenes válidas; los archivos inválidos se rechazan.
- Cliente, caja y administración muestran la imagen o el respaldo.
- Los archivos anteriores se eliminan al reemplazar y la carpeta `uploads/` no se versiona.
- El aviso de error aparece junto al platillo y permanece hasta el siguiente intento.
- En producción las imágenes se sirven desde el volumen persistente y sobreviven al reinicio.
- `npm run lint`, `npm run typecheck` y `npm test` pasan en frontend y backend.
- La demo con la patrocinadora queda registrada en `docs/sprints.md`.
