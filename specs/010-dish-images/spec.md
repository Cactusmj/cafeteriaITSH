# Feature Specification: Imágenes de platillos

**Feature Branch**: `010-dish-images`

**Created**: 2026-12-06

**Status**: Draft — lista para implementar

**Input**: User description: "Agregar imágenes a los platillos para que los usuarios vean cómo es cada platillo y elijan el de su agrado, visibles en el menú del cliente, la caja y la administración."

## Clarifications

### Session 2026-12-06

- Q: ¿Cómo se almacena la imagen? A: El administrador sube un archivo; el backend lo guarda en disco y expone la ruta relativa en `platillo.imagen_url`. No se guardan binarios en MySQL.
- Q: ¿Dónde se visualiza? A: Menú del cliente, lista de caja y pantallas de administración (catálogo y menú del día).
- Q: ¿Qué formatos y tamaño se aceptan? A: `image/jpeg`, `image/png` y `image/webp`, con un máximo de 5 MB por archivo.
- Q: ¿Un platillo puede no tener imagen? A: Sí. Sin imagen se muestra el ícono de su categoría; la imagen es opcional.
- Q: ¿Quién puede subir o quitar imágenes? A: Solo el rol administrador.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Administrar la imagen de un platillo (Priority: P1)

El administrador abre el catálogo de platillos, selecciona la foto de un platillo
existente y la sube. El sistema guarda la imagen, actualiza la vista previa y permite
reemplazarla o quitarla sin afectar pedidos históricos.

**Why this priority**: Sin la carga de imágenes no hay nada que mostrar; es la base de la
funcionalidad.

**Independent Test**: Subir una imagen JPEG a un platillo, ver la miniatura en el catálogo,
reemplazarla por otra y luego quitarla, verificando que la vista previa y la base de datos
quedan consistentes.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado y un platillo existente, **When** sube una imagen válida, **Then** el platillo queda con `imagen_url` y la tabla muestra la miniatura.
2. **Given** un platillo con imagen, **When** el administrador sube una nueva, **Then** se reemplaza la referencia y se elimina el archivo anterior.
3. **Given** un platillo sin imagen, **When** el administrador sube un archivo con formato no permitido o mayor a 5 MB, **Then** el sistema rechaza la subida con un mensaje claro y no modifica el platillo.
4. **Given** un platillo con imagen, **When** el administrador la quita, **Then** `imagen_url` queda vacío, el archivo se elimina y la tarjeta muestra el respaldo por categoría.
5. **Given** un usuario con rol distinto de administrador, **When** intenta subir o quitar una imagen, **Then** el sistema responde 403.

---

### User Story 2 - Cliente elige viendo la foto (Priority: P1)

Un alumno o docente consulta el menú del día y ve una foto de cada platillo dentro de la
tarjeta. Los platillos sin imagen muestran el ícono de su categoría sin romper el diseño.

**Why this priority**: Es el valor visible para el cliente y la razón principal de la
feature.

**Independent Test**: Abrir `/menu` con un platillo con imagen y otro sin imagen; verificar
que el primero muestra la foto y el segundo el ícono de categoría, y que ambos se pueden
agregar al carrito.

**Acceptance Scenarios**:

1. **Given** un platillo con imagen en el menú público, **When** el cliente abre `/menu`, **Then** la tarjeta muestra la imagen con recorte uniforme.
2. **Given** un platillo sin imagen, **When** el cliente abre `/menu`, **Then** la tarjeta muestra el ícono de su categoría como respaldo.
3. **Given** un platillo no disponible, **When** el cliente lo ve, **Then** conserva su imagen y el estado atenuado junto con la etiqueta "No disponible".

---

### User Story 3 - Caja y administración identifican el platillo (Priority: P2)

El cajero ve una miniatura de cada platillo en la lista del punto de venta y el
administrador la ve en el catálogo y en el menú del día, lo que reduce confusiones al
capturar o publicar.

**Why this priority**: Mejora la operación diaria y la lectura rápida, sin cambiar los
flujos existentes.

**Independent Test**: Abrir `/caja`, `/admin/platillos` y `/admin/menu` con un platillo con
imagen y verificar que la miniatura aparece en las tres vistas.

**Acceptance Scenarios**:

1. **Given** un platillo con imagen en el menú de hoy, **When** el cajero abre `/caja`, **Then** la lista muestra una miniatura junto al nombre.
2. **Given** un platillo con imagen, **When** el administrador abre `/admin/platillos`, **Then** la fila muestra la miniatura y la acción para subir o quitar la imagen.
3. **Given** una entrada del menú con platillo con imagen, **When** el administrador abre `/admin/menu`, **Then** la fila muestra la miniatura junto al nombre.

---

### Edge Cases

- Un archivo con extensión de imagen pero contenido inválido se rechaza si no coincide con un MIME permitido.
- Un archivo mayor a 5 MB se rechaza sin guardarse.
- Un platillo sin imagen muestra el respaldo por categoría en todas las vistas.
- El archivo anterior se elimina al reemplazar la imagen; si el borrado falla, el platillo ya quedó actualizado y el sistema continúa.
- La subida de una imagen a un platillo inexistente responde 404 y no deja archivos huérfanos.
- La API devuelve `imagen_url` como ruta relativa (`/uploads/platillos/...`); el frontend la resuelve contra `VITE_API_URL`.
- La carpeta `backend/uploads/` no se versiona; en despliegue requiere volumen persistente.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** [Ubicuo]: El sistema deberá almacenar la referencia de la imagen de cada platillo en `platillo.imagen_url`, nullable y con ruta relativa.
- **FR-002** [Evento]: Cuando el administrador suba una imagen válida, el sistema deberá guardarla en disco con un nombre generado y actualizar `imagen_url`.
- **FR-003** [No deseado]: Si el archivo no es JPEG, PNG o WebP, el sistema deberá rechazar la subida con un mensaje claro.
- **FR-004** [No deseado]: Si el archivo supera 5 MB, el sistema deberá rechazarlo sin guardarlo.
- **FR-005** [Estado]: Al reemplazar una imagen, el sistema deberá eliminar el archivo anterior después de actualizar la referencia.
- **FR-006** [Evento]: Cuando el administrador quite una imagen, el sistema deberá limpiar `imagen_url` y eliminar el archivo.
- **FR-007** [Ubicuo]: El sistema deberá permitir subir y quitar imágenes solo al rol administrador.
- **FR-008** [Ubicuo]: El sistema deberá exponer `imagen_url` en el menú público y en el menú administrado.
- **FR-009** [Ubicuo]: La tarjeta del menú del cliente deberá mostrar la imagen cuando exista y el ícono de categoría cuando no.
- **FR-010** [Ubicuo]: La caja deberá mostrar una miniatura del platillo cuando exista imagen.
- **FR-011** [Ubicuo]: El catálogo del administrador deberá mostrar la miniatura y permitir subir, reemplazar o quitar la imagen.
- **FR-012** [Ubicuo]: El menú del día del administrador deberá mostrar la miniatura del platillo.
- **FR-013** [Ubicuo]: El sistema deberá servir los archivos subidos bajo `/uploads` y conservar el formato de error `{ error: { codigo, mensaje } }`.
- **FR-014** [Ubicuo]: La migración de base de datos deberá ser aditiva y no alterar platillos, pedidos, pagos ni historiales existentes.
- **FR-015** [Ubicuo]: La funcionalidad deberá ser usable en móvil y escritorio, con áreas táctiles de al menos 44 px.

### Key Entities *(include if feature involves data)*

- **Imagen de platillo**: Archivo de imagen asociado a un platillo mediante `platillo.imagen_url`.
- **Platillo**: Entidad existente que gana la referencia opcional a su imagen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El administrador sube o reemplaza la imagen de un platillo en menos de 1 minuto.
- **SC-002**: El 100 % de las imágenes subidas con formato permitido y tamaño válido se sirven correctamente desde `/uploads`.
- **SC-003**: El 100 % de los archivos inválidos por formato o tamaño se rechaza sin dejar registros ni archivos.
- **SC-004**: Las tarjetas del menú del cliente con imagen la muestran sin distorsión y sin romper el grid en móvil.
- **SC-005**: Los platillos sin imagen muestran el respaldo por categoría en cliente, caja y administración.
- **SC-006**: Los pedidos, pagos y métricas existentes no presentan regresiones después de la migración.

## Assumptions

- La imagen pertenece al platillo, no a la entrada de `menu_dia`; la misma imagen aplica a cualquier fecha en que se publique.
- La imagen es opcional; los platillos existentes comienzan sin imagen.
- El backend se ejecuta con la carpeta `backend/` como directorio de trabajo y guarda los archivos en `backend/uploads/platillos`.
- El contrato devuelve rutas relativas para que el frontend las resuelva con `VITE_API_URL`.
- En despliegue se montará un volumen persistente para `backend/uploads/`; cambiar a almacenamiento externo no requiere cambios de contrato.

## Fuera del alcance

- Recorte o edición de imágenes dentro de la aplicación.
- Múltiples imágenes por platillo o galerías.
- Optimización/transformación de imágenes o CDN.
- Imágenes en opciones de personalización.
- Almacenamiento en un servicio externo (S3, Cloudinary) en esta versión.
