# Implementation Plan: Imágenes de platillos

**Branch**: `010-dish-images` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/010-dish-images/spec.md`

## Summary

El administrador sube una imagen por platillo; el backend la guarda en
`backend/uploads/platillos/` y registra la ruta relativa en `platillo.imagen_url`. El menú
público, la caja y las pantallas de administración muestran la imagen cuando existe y un
respaldo por categoría cuando no. La implementación es aditiva: una migración (`007`), una
dependencia (`multer`), dos endpoints admin, y ajustes de contrato y UI. No cambian pagos,
estados ni pedidos.

## Technical Context

**Language/Version**: TypeScript estricto; Node.js LTS + Express (backend); React 19 + TypeScript con Vite (frontend).

**Primary Dependencies**: `express`, `mysql2`, `zod` (existentes); se agrega `multer` + `@types/multer`. Frontend con React 19, React Router v7 y Tailwind 4.

**Storage**: MySQL (`cafeteria_itsh`) con migración aditiva `migrations/007_imagenes_platillos.sql`; archivos en disco en `backend/uploads/platillos/`.

**Testing**: Vitest. Servicios con `pool` mockeado; permisos con servidor efímero (`crearApp()` + `firmar()`); frontend con jsdom. Se amplían pruebas de platillos, menú y `api.ts`, y se agregan pruebas de `TarjetaPlatillo`.

**Target Platform**: Aplicación web responsiva; navegadores modernos en móvil y escritorio.

**Project Type**: Aplicación web de dos paquetes (`backend/` + `frontend/`).

**Performance Goals**: El menú debe seguir respondiendo en < 300 ms p95; la imagen se sirve como estático sin pasar por MySQL. La subida se limita a 5 MB.

**Constraints**:
- Solo el rol administrador sube o quita imágenes.
- Formatos JPEG, PNG y WebP; máximo 5 MB.
- Sin binarios en MySQL; `imagen_url` es nullable y relativa.
- El CRUD JSON existente no cambia; la imagen usa multipart en endpoints propios.
- Sin dependencias frontend nuevas.
- Áreas táctiles ≥ 44 px.

**Scale/Scope**:
- 1 migración aditiva (`007`).
- 1 dependencia backend (`multer`) + tipos.
- 2 endpoints admin nuevos: `POST/DELETE /api/admin/platillos/:id/imagen`.
- 1 middleware de subida y 1 módulo de configuración de rutas.
- Cambios en `platillos.service.ts`, `menu.service.ts`, `platillos.controller.ts`, `platillos.routes.ts` y `app.ts`.
- Cambios en `api.ts`, `TarjetaPlatillo.tsx`, `Menu.tsx`, `Caja.tsx`, `Platillos.tsx` y `MenuDelDia.tsx`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumplimiento | Evidencia |
|---|---|---|
| I. Aplicación única con rutas protegidas por rol | ✅ | Endpoints bajo `/api/admin/platillos` con `autenticar` + `autorizarRol(ROL.ADMINISTRADOR)`; cliente y caja consumen el menú existente. |
| II. TypeScript estricto y arquitectura simple | ✅ | Se mantiene `routes → controllers → services`; la subida es un middleware y el almacenamiento una utilidad. |
| III. Seguridad y manejo de credenciales | ✅ | Solo admin; nombre generado por el servidor, filtro MIME, límite de tamaño y sin secretos nuevos. |
| IV. Flujo de pedidos con estados y anticipación | ✅ | No se alteran pedidos, transiciones, pagos ni la regla de 10 minutos. |
| V. Calidad verificable con pruebas | ✅ | Pruebas de servicio, permisos, API y componentes; `quickstart.md` con validación real. |

**Resultado**: PASA sin violaciones. No se requiere Complexity Tracking.

## Project Structure

```text
specs/010-dish-images/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── imagenes-api.md
└── tasks.md

migrations/
└── 007_imagenes_platillos.sql

backend/
├── src/
│   ├── config/subidas.ts              # Nuevo: rutas y borrado de archivos
│   ├── middlewares/subirImagen.ts     # Nuevo: multer con filtro y límites
│   ├── services/platillos.service.ts  # Extender: imagen_url y actualización
│   ├── services/menu.service.ts       # Extender: imagen_url en menú admin/público
│   ├── controllers/platillos.controller.ts # Nuevo: subir/quitar imagen
│   ├── routes/platillos.routes.ts     # Nuevo: POST/DELETE /:id/imagen
│   └── app.ts                         # Nuevo: express.static('/uploads')
├── tests/
│   ├── platillos.service.test.ts      # Extender
│   ├── menu.service.test.ts           # Extender
│   ├── menu.consulta.test.ts          # Extender
│   └── permisos.menu.test.ts          # Extender: 401/403 de imagen
└── package.json                       # multer + @types/multer

frontend/
├── src/
│   ├── lib/api.ts                     # Extender: FormData + urlArchivo
│   ├── lib/api.test.ts                # Extender
│   ├── components/menu/TarjetaPlatillo.tsx # Extender: imagen
│   ├── components/menu/TarjetaPlatillo.test.tsx # Extender
│   ├── pages/clientes/Menu.tsx        # Extender: imagen_url
│   ├── pages/caja/Caja.tsx            # Extender: miniatura
│   ├── pages/admin/Platillos.tsx      # Extender: subir/quitar imagen
│   └── pages/admin/MenuDelDia.tsx     # Extender: miniatura
└── package.json
```

**Structure Decision**: Se mantiene la arquitectura existente. La subida se aísla en un
middleware y una utilidad para no mezclar archivos con la lógica de platillos.

## Phase 0: Research

Ver `research.md`. Decisiones principales:

1. Archivo en disco + ruta en MySQL.
2. `multer` como única dependencia nueva.
3. Nombre generado por el servidor.
4. Endpoints multipart separados del CRUD JSON.
5. Ruta relativa + `urlArchivo()` en el frontend.
6. Respaldo por categoría cuando no hay imagen.
7. Volumen persistente documentado para despliegue.

## Phase 1: Design

Ver `data-model.md` y `contracts/imagenes-api.md`.

### Reglas de validación centrales

- MIME permitido: `image/jpeg`, `image/png`, `image/webp`.
- Tamaño máximo: 5 MB.
- Campo multipart: `imagen`.
- El platillo debe existir antes de guardar (el archivo se limpia si falla).
- Al reemplazar, se elimina el archivo anterior.
- Quitar imagen es idempotente.

### Orden de implementación

1. Migración y documentación de migraciones.
2. Configuración de subida, middleware y estático.
3. Servicio, controlador y rutas de imagen.
4. Contrato del menú con `imagen_url`.
5. `api.ts` con FormData y helper de URL.
6. Tarjeta del menú y miniaturas de caja.
7. Subida y miniaturas en administración.
8. Pruebas, lint, typecheck y quickstart.

## Complexity Tracking

> Sin violaciones de la constitución; no aplica.
