# Quickstart: Imágenes de platillos

## Prerrequisitos

- `001`–`006` aplicadas en MySQL.
- `backend/.env` configurado.
- Dependencias instaladas en `backend/` y `frontend/`.

## 1. Aplicar la migración

```powershell
cmd /c "mysql --default-character-set=utf8mb4 -u cafe_admin -p < migrations\007_imagenes_platillos.sql"
```

Verificar:

```powershell
mysql -u cafe_admin -p -D railway -e "SHOW COLUMNS FROM platillo LIKE 'imagen_url';"
```

> En el entorno local de desarrollo se validó sobre `cafeteria_itsh` con la
> migración `007` ya aplicada. Si recreas la base local, crea `railway` o ajusta
> temporalmente el `USE` para seguir la secuencia `001`–`007`.

## 2. Levantar los paquetes

```powershell
# en backend/
npm run dev
# en frontend/
npm run dev
```

## 3. Validar el flujo

1. Entrar como administrador y abrir `/admin/platillos`.
2. En un platillo, pulsar **Imagen** y subir un JPEG/PNG/WebP menor a 5 MB.
3. Ver la miniatura en la fila y en `/admin/menu` (si el platillo está en el menú de hoy).
4. Abrir `/menu` como cliente: la tarjeta muestra la foto.
5. Abrir `/caja` como cajero: la lista muestra la miniatura.
6. Reemplazar la imagen y confirmar que la anterior se elimina de `backend/uploads/platillos/`.
7. Quitar la imagen y confirmar que vuelve el ícono de categoría.
8. Intentar subir un `.pdf` o un archivo de más de 5 MB: se rechaza con mensaje claro.

## 4. Verificar permisos

```powershell
# sin token
curl -i -X POST http://localhost:3000/api/admin/platillos/1/imagen
# con token de cajero/cliente -> 403
```

## 5. Pruebas

```powershell
# backend/
npm test; npm run typecheck
# frontend/
npm run lint; npm run typecheck; npm test
```
