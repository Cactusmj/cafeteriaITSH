# Contrato de API: Imágenes de platillos

**Feature**: 010-dish-images
**Versión**: 1.0.0

## Resumen

El administrador sube, reemplaza o quita la imagen de un platillo mediante endpoints
multipart. El menú público y administrado exponen `imagen_url`. Los archivos se sirven
bajo `/uploads`.

## Endpoints de administración

### `POST /api/admin/platillos/:id/imagen`

**Rol**: administrador.

**Contenido**: `multipart/form-data` con el campo `imagen`.

**Ejemplo (curl)**:

```bash
curl -X POST http://localhost:3000/api/admin/platillos/1/imagen \
  -H "Authorization: Bearer <token>" \
  -F "imagen=@foto.jpg"
```

**Respuesta 200**:

```json
{
  "platillo": {
    "id": 1,
    "nombre": "Enchiladas verdes",
    "categoria": "comidas",
    "descripcion": "Con arroz y frijoles",
    "imagen_url": "/uploads/platillos/3f2c1d4e-....jpg",
    "activo": true
  }
}
```

**Reglas**:

- Formatos permitidos: `image/jpeg`, `image/png`, `image/webp`.
- Tamaño máximo: 5 MB.
- Si el platillo ya tenía imagen, el archivo anterior se elimina.
- El nombre del archivo lo genera el servidor.

**Errores**:

- `400 VALIDACION`: falta el archivo.
- `400 ARCHIVO_INVALIDO`: formato no permitido.
- `400 ARCHIVO_DEMASIADO_GRANDE`: supera 5 MB.
- `404 NO_ENCONTRADO`: el platillo no existe.
- `401 NO_AUTORIZADO`: sin token.
- `403 PROHIBIDO`: rol distinto de administrador.

### `DELETE /api/admin/platillos/:id/imagen`

**Rol**: administrador.

**Respuesta 200**:

```json
{
  "platillo": {
    "id": 1,
    "nombre": "Enchiladas verdes",
    "categoria": "comidas",
    "descripcion": "Con arroz y frijoles",
    "imagen_url": null,
    "activo": true
  }
}
```

- Quitar la imagen de un platillo sin imagen responde `200` (idempotente).

**Errores**:

- `404 NO_ENCONTRADO`: el platillo no existe.
- `401 NO_AUTORIZADO` / `403 PROHIBIDO`.

## Recursos estáticos

### `GET /uploads/platillos/:archivo`

Sirve el archivo subido. No requiere autenticación; la URL es opaca (UUID). Las imágenes
se referencian como rutas relativas y el frontend las resuelve con `VITE_API_URL`.

## Catálogo de platillos

### `GET /api/admin/platillos`

Cada platillo incluye `imagen_url`:

```json
{
  "platillos": [
    {
      "id": 1,
      "nombre": "Enchiladas verdes",
      "categoria": "comidas",
      "descripcion": "Con arroz y frijoles",
      "imagen_url": null,
      "activo": true
    }
  ]
}
```

## Menú público

### `GET /api/menu`

Cada platillo incluye `imagen_url`:

```json
{
  "fecha": "2026-12-06",
  "platillos": [
    {
      "id": 10,
      "platillo": "Torta de pollo",
      "categoria": "comidas",
      "descripcion": "Con pollo y verduras",
      "imagen_url": "/uploads/platillos/3f2c1d4e-....jpg",
      "precio": "45.00",
      "disponible": true,
      "especial": false,
      "opciones": []
    }
  ]
}
```

## Menú administrado

### `GET /api/admin/menu`

Cada entrada incluye `imagen_url` con la misma forma que el menú público.

## Autorización

| Endpoint | Administrador | Cajero | Cocinero | Cliente |
|---|---|---|---|---|
| `POST /api/admin/platillos/:id/imagen` | ✅ | ❌ | ❌ | ❌ |
| `DELETE /api/admin/platillos/:id/imagen` | ✅ | ❌ | ❌ | ❌ |
| `GET /uploads/...` | ✅ | ✅ | ✅ | ✅ |
| `GET /api/menu` | ✅ | ✅ | ✅ | ✅ |

## Formato de error

```json
{
  "error": {
    "codigo": "CODIGO_ERROR",
    "mensaje": "Descripción para el usuario"
  }
}
```
