# Contrato de API: Personalización de platillos

**Feature**: 009-dish-customization
**Versión**: 1.0.0

## Resumen

El administrador configura grupos y opciones por platillo. El menú público expone las
opciones activas. Los pedidos anticipados y de mostrador aceptan `opciones` y `nota` por
línea. El detalle del pedido devuelve el snapshot de la personalización.

## Endpoints de administración

### `GET /api/admin/platillos/:id/opciones`

**Rol**: administrador.

**Respuesta 200**:

```json
{
  "platillo": { "id": 10, "nombre": "Torta de pollo" },
  "grupos": [
    {
      "id": 1,
      "nombre": "Salsa",
      "obligatorio": true,
      "permite_multiple": false,
      "orden": 1,
      "activo": true,
      "opciones": [
        { "id": 11, "nombre": "Roja", "precio_extra": "0.00", "orden": 1, "activo": true },
        { "id": 12, "nombre": "Verde", "precio_extra": "0.00", "orden": 2, "activo": true }
      ]
    }
  ]
}
```

- Si el platillo no existe: `404` con `PLATILLO_NO_ENCONTRADO`.
- Si no tiene configuración: `200` con `grupos: []`.

### `PUT /api/admin/platillos/:id/opciones`

**Rol**: administrador.

**Cuerpo**:

```json
{
  "grupos": [
    {
      "nombre": "Salsa",
      "obligatorio": true,
      "permite_multiple": false,
      "orden": 1,
      "activo": true,
      "opciones": [
        { "nombre": "Roja", "orden": 1, "activo": true },
        { "nombre": "Verde", "orden": 2, "activo": true }
      ]
    },
    {
      "nombre": "Extras",
      "obligatorio": false,
      "permite_multiple": true,
      "orden": 2,
      "activo": true,
      "opciones": [
        { "nombre": "Queso", "orden": 1, "activo": true },
        { "nombre": "Crema", "orden": 2, "activo": true }
      ]
    }
  ]
}
```

**Reglas**:

- `grupos` puede ser `[]` para eliminar toda la configuración.
- Máximo 10 grupos; máximo 20 opciones por grupo.
- Nombres de grupo únicos por platillo; nombres de opción únicos por grupo.
- Un grupo activo debe tener al menos una opción activa.
- `precio_extra` no se recibe; el servidor guarda `0.00`.
- El reemplazo es transaccional.

**Respuesta 200**: la misma forma que `GET`.

**Errores**:

- `400 VALIDACION`: nombres vacíos, duplicados, límites excedidos o grupo activo sin
  opciones activas.
- `404 PLATILLO_NO_ENCONTRADO`.
- `403 PROHIBIDO`: rol distinto de administrador.

## Menú público

### `GET /api/menu`

**Rol**: cualquier usuario autenticado (comportamiento existente).

Cada platillo incluye `opciones` con los grupos activos y sus opciones activas:

```json
{
  "fecha": "2026-11-17",
  "platillos": [
    {
      "id": 10,
      "platillo": "Torta de pollo",
      "categoria": "comidas",
      "descripcion": "Con pollo y verduras",
      "precio": "45.00",
      "disponible": true,
      "especial": false,
      "opciones": [
        {
          "id": 1,
          "nombre": "Salsa",
          "obligatorio": true,
          "permite_multiple": false,
          "opciones": [
            { "id": 11, "nombre": "Roja" },
            { "id": 12, "nombre": "Verde" }
          ]
        }
      ]
    }
  ]
}
```

- Si un platillo no tiene configuración: `"opciones": []`.
- Los grupos u opciones inactivos no se devuelven.

## Creación de pedidos

### `POST /api/pedidos` y `POST /api/pedidos/mostrador`

**Cuerpo** (fragmento de `items`):

```json
{
  "items": [
    {
      "menu_dia_id": 10,
      "cantidad": 2,
      "opciones": [11, 13],
      "nota": "Sin cebolla"
    }
  ]
}
```

**Reglas**:

- `opciones` es opcional; por defecto `[]`.
- `nota` es opcional; máximo 200 caracteres.
- Cada opción debe existir, estar activa y pertenecer al platillo del `menu_dia_id`.
- No se permiten IDs repetidos.
- Grupo obligatorio: al menos una opción.
- Grupo de selección única: máximo una opción.
- Línea duplicada exacta: `409 LINEA_DUPLICADA`.
- Platillo no disponible: se mantiene `409 PLATILLO_NO_DISPONIBLE`.
- El precio unitario incluye `precio_extra`; en la v1 siempre es cero.

**Errores nuevos**:

- `400 OPCION_NO_PERTENECE`
- `400 OPCION_INACTIVA`
- `400 GRUPO_OBLIGATORIO`
- `400 SELECCION_UNICA`
- `400 NOTA_DEMASIADO_LARGA`
- `409 LINEA_DUPLICADA`
- `404 OPCION_NO_ENCONTRADA`

## Detalle del pedido

### `GET /api/pedidos/:id`

Cada línea de `detalle` incluye:

```json
{
  "id": 21,
  "menu_dia_id": 10,
  "platillo": "Torta de pollo",
  "cantidad": 2,
  "precio_unitario": "45.00",
  "subtotal": "90.00",
  "nota": "Sin cebolla",
  "opciones": [
    { "grupo": "Salsa", "opcion": "Roja", "precio_extra": "0.00" }
  ]
}
```

- `id` es el identificador de `pedido_detalle` y sirve como clave de UI cuando se repite
  `menu_dia_id`.
- Los pedidos anteriores a la migración devuelven `"nota": null` y `"opciones": []`.

## Cocina

### `GET /api/cocina/pedidos`

Cada línea de `detalle` incluye `nota` y `opciones` con la misma forma del detalle del
pedido. El KDS debe mostrar esa información para preparar correctamente.

## Autorización

| Endpoint | Administrador | Cajero | Cocinero | Cliente |
|---|---|---|---|---|
| `GET /api/admin/platillos/:id/opciones` | ✅ | ❌ | ❌ | ❌ |
| `PUT /api/admin/platillos/:id/opciones` | ✅ | ❌ | ❌ | ❌ |
| `GET /api/menu` | ✅ | ✅ | ✅ | ✅ |
| `POST /api/pedidos` | ❌ | ❌ | ❌ | ✅ |
| `POST /api/pedidos/mostrador` | ❌ | ✅ | ❌ | ❌ |
| `GET /api/pedidos/:id` | ✅ | ✅ (mostrador) | ❌ | ✅ (propio) |
| `GET /api/cocina/pedidos` | ❌ | ❌ | ✅ | ❌ |

## Formato de error

```json
{
  "error": {
    "codigo": "CODIGO_ERROR",
    "mensaje": "Descripción para el usuario"
  }
}
```

## Persistencia

- `platillo_opcion_grupo` y `platillo_opcion` guardan la configuración vigente.
- `pedido_detalle.nota` guarda la nota de la línea.
- `pedido_detalle_opcion` guarda el snapshot histórico.
- La eliminación de una opción deja `opcion_id = NULL` en el snapshot y conserva los
  nombres y el precio usados.
