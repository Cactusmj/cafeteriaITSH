# Phase 0 — Research: Imágenes de platillos

## Decisiones

### R1. Guardar archivo en disco y la ruta en MySQL

Se sube la imagen al backend, se guarda en `backend/uploads/platillos/` y en
`platillo.imagen_url` se registra la ruta relativa `/uploads/platillos/<archivo>`. No se
guardan binarios en MySQL: evita filas pesadas, respaldos lentos y respuestas grandes.

**Alternativas descartadas**:
- BLOB en MySQL: sin dependencias, pero encarece consultas, respaldos y el payload del menú.
- URL externa manual: sin dependencias, pero depende de que alguien aloje las imágenes.

### R2. `multer` como única dependencia nueva

No existe middleware multipart en el proyecto. `multer` es el estándar para Express,
mantiene el estilo de middlewares y permite filtrar MIME y limitar tamaño. Se agrega
`@types/multer` en desarrollo.

### R3. Nombre de archivo generado por el servidor

Se usa `crypto.randomUUID()` y la extensión derivada del MIME permitido. Nunca se confía en
el nombre original, lo que evita colisiones y path traversal.

### R4. Endpoints separados del CRUD JSON

La imagen se administra con `POST` y `DELETE` sobre `/api/admin/platillos/:id/imagen`, en
multipart. El CRUD existente sigue recibiendo JSON, sin cambios. Así se evita reescribir los
formularios y los tests actuales.

### R5. Ruta relativa + helper en el frontend

La API devuelve `/uploads/platillos/...`. El frontend exporta `urlArchivo()` que antepone
`VITE_API_URL`. Esto mantiene portable el contrato y permite cambiar el origen de las
imágenes sin tocar los componentes.

### R6. Respaldo visual

Sin imagen se conserva el recuadro con el ícono de categoría que ya existe en
`TarjetaPlatillo`; las miniaturas de caja y administración solo se renderizan si hay
`imagen_url`.

### R7. Persistencia en despliegue

El sistema de archivos de algunos servicios gratuitos (por ejemplo Railway) es efímero.
Se documenta que `uploads/` requiere un volumen persistente. El contrato de la API no
cambia si más adelante se migra a almacenamiento externo.

## Riesgos

- **Archivos huérfanos**: si falla la actualización del platillo después de guardar el
  archivo, el controlador elimina el archivo recién guardado.
- **Disco no persistente**: se mitiga con volumen; queda documentado.
- **Pruebas con multipart**: las pruebas de permisos no llegan a guardar archivos; las de
  servicio mockean `pool`. La validación de archivos se cubre con pruebas del middleware.
