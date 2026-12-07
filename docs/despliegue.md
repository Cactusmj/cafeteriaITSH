# Despliegue

Guía para publicar la aplicación y conservar las imágenes de los platillos.

## Variables del backend

Además de las variables de base de datos y autenticación, el backend acepta:

| Variable | Uso | Valor sugerido en producción |
|---|---|---|
| `UPLOADS_DIR` | Carpeta donde se guardan las imágenes subidas | Ruta absoluta del volumen, por ejemplo `/data/uploads` |

Si `UPLOADS_DIR` no se define, se usa `backend/uploads`. En desarrollo esa ruta
funciona sin configuración adicional; en producción debe apuntar a un volumen
persistente.

## Railway con volumen persistente

1. Crear un volumen en el servicio del backend.
2. Montarlo en una ruta absoluta, por ejemplo `/data/uploads`.
3. Definir `UPLOADS_DIR=/data/uploads` en las variables del servicio.
4. Configurar `NODE_ENV=production` y las variables de MySQL.
5. Ejecutar las migraciones `001` a `007` sobre la base de producción.
6. Desplegar el backend y el frontend.

El backend sirve los archivos en `/uploads/...` tomando la carpeta indicada por
`UPLOADS_DIR`. La base de datos solo guarda la ruta relativa, por ejemplo
`/uploads/platillos/<uuid>.png`.

## Verificación

1. Entrar como administrador y subir una imagen en **Platillos**.
2. Abrir la URL de la imagen (`/uploads/platillos/...`) y confirmar `200`.
3. Reiniciar o redeployar el backend.
4. Confirmar que la misma URL sigue respondiendo `200` y que el archivo sigue
   en el volumen.

## Estado desplegado (2026-12-06)

- Proyecto `CafeITSH-Produccion`, entorno `production`.
- Backend `cafeteriaITSH`, frontend `Cafeteriaitsh`.
- Volumen `cafeteriaitsh-volume` montado en `/data/uploads` en el backend.
- `UPLOADS_DIR=/data/uploads` y migración `007` aplicada en la BD `railway`.
- Cuenta administradora de producción: `admin@cafeteria-itsh.mx`, activa, con
  la contraseña indicada por `SEED_PASSWORD` en el servicio backend.
- Verificado: subida real desde la API admin, catálogo y menú público con
  `imagen_url`, rechazo de formatos inválidos, `/uploads/...` responde `200` y
  la imagen persiste tras reiniciar el backend.
- Durante la demo se subieron 9 imágenes reales; están en el volumen y sirven
  `200` desde `/uploads/...`. El archivo de prueba se eliminó con el endpoint
  `DELETE /api/admin/platillos/:id/imagen`.

## Advertencias

- Sin volumen persistente, el disco de Railway es efímero: las imágenes se
  pierden en cada redeploy o reinicio.
- Las imágenes subidas en local no se copian a producción. Hay que subirlas de
  nuevo o copiar manualmente `backend/uploads` al volumen. En esta demo se
  volvieron a subir desde el admin y ya están en producción.
- Si usas varias réplicas, el volumen local de cada réplica no se comparte; en
  ese caso conviene almacenamiento externo (S3, Cloudinary, R2 u otro).
- Si cambias de carpeta o de volumen, mueve los archivos existentes antes de
  reiniciar el backend para no romper las rutas guardadas en MySQL.
- Las migraciones versionadas usan `USE railway;`, igual que `001`–`006`. La
  validación local se hizo sobre `cafeteria_itsh` con `007` ya aplicada.
