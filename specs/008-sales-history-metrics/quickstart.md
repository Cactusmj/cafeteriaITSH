# Quickstart: Validación de Historial de ventas y métricas

## Resumen

Escenarios reutilizables para probar la funcionalidad de ventas del administrador sin ejecutar la aplicación completa. Validan el backend (APIs) y la página del frontend usando fetch/session mocks.

## Requisitos previos

1. Tener una base de datos MySQL (`cafeteria_itsh`) con datos de prueba:
   - Al menos un `admin@itssh.edu.mx` (rol administrador) con contraseña `admin@` (de `seed 002`).
   - Pedidos anticipados pagados y cancelados.
   - Pedidos de mostrador en diferentes estados.
2. Backend levantado (`backend/`).
3. Frontend levantado (`frontend/`) – para pruebas de UI.

## Escenarios

### Escenario A – Resumen del día cero (sin ventas)

Dado que la base de datos está vacía o no hay pagos en el periodo,

Cuando el administrador consulta el resumen (`GET /api/admin/ventas/resumen`),

Entonces la respuesta tiene `ingresos` = "0.00", `numero_ventas` = 0 y arrays desglosados vacíos.

Y la gráfica y el ranking de platillos aparecen vacíos.

**Cuerpo de prueba** (POST `/api/auth/login` para obtener token):

```bash
# Autenticar
RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo": "admin@itssh.edu.mx", "contrasena": "admin@"}')
TOKEN=$(echo $RESPONSE | jq -r '.token')

# Resumen sin ventas (desde=2026-01-01&hasta=2026-01-02)
curl -s -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/admin/ventas/resumen?desde=2026-01-01&hasta=2026-01-02" | jq .
```

**Verificación de resultados esperados**:

```json
{
  "ingresos": "0.00",
  "numero_ventas": 0,
  "ticket_promedio": "0.00",
  "desglose_tipo": { "anticipado": 0, "mostrador": 0 },
  "desglose_metodo_pago": { "online": 0, "efectivo": 0 },
  "evolucion_diaria": [{"fecha": "2026-01-01", "ingresos": "0.00"}, {"fecha": "2026-01-02", "ingresos": "0.00"}],
  "platillos_mas_vendidos": []
}
```

### Escenario B – Resumen con ventas mixtas

Dado que hay pagos por $450 (anticipado, online) y $180 (mostrador, efectivo) en los últimos 3 días,

Cuando el administrador consulta el resumen (`GET /api/admin/ventas/resumen?desde=2026-01-01&hasta=2026-01-03`),

Entonces `ingresos` = "630.00" (suma),
`numero_ventas` = 2,
`ticket_promedio` = "315.00",
`desglose_tipo` = { "anticipado": 1, "mostrador": 1 },
`desglose_metodo_pago` = { "online": 1, "efectivo": 1 },
`evolucion_diaria` muestra ingresos por día,
`platillos_mas_vendidos` refleja cantidades de pedidos.

**Datos de prueba necesarios** (registros mínimos en `pago` con `pedido_id` correspondientes a un `pedido` con `tipo` adecuado):

```sql
INSERT INTO pedido (numero, tipo, estado_id, usuario_id, fecha_recoleccion, total, creado_por, clave_idempotencia)
VALUES ('PED-X1', 'anticipado', (SELECT id FROM estado_pedido WHERE nombre = 'Pagado'), 1, '2026-01-01 12:00:00', '450.00', 1, UUID()), ('PED-X2', 'mostrador', (SELECT id FROM estado_pedido WHERE nombre = 'Pagado'), NULL, NULL, '180.00', 1, UUID());

INSERT INTO pago (pedido_id, metodo, monto, referencia, registrado_por, fecha)
VALUES (LAST_INSERT_ID(), 'online', '450.00', 'REF-ONLINE-1', 1, NOW()), (LAST_INSERT_ID()+1, 'efectivo', '180.00', 'REF-EFECTIVO-1', 1, NOW());

INSERT INTO pedido_detalle (pedido_id, menu_dia_id, cantidad, precio_unitario, subtotal)
VALUES (LAST_INSERT_ID(), 1, 3, '150.00', '450.00'), (LAST_INSERT_ID()+1, 2, 2, '90.00', '180.00');
```

### Escenario C – Historial paginado y filtrado

Dado que hay un total de 42 ventas,

Cuando el administrador consulta el historial (`GET /api/admin/ventas?pagina=1&tamano=10&desde=2026-01-01&hasta=2026-01-31&tipo=anticipado&estado=Pagado`),

Entonces `ventas.length` = 10,
`paginacion.pagina` = 1,
`paginacion.total` = 42,
`paginacion.total_paginas` = 5,
Cada `venta.folio` corresponde a `tipo` = 'anticipado' y `estado` = 'Pagado',
Las `venta.cliente` solo aparecen si `usuario_id` es no nulo.

### Escenario D – Detalle de venta

Dado un `folio` del historial (`PED-X1`),

Cuando el administrador navega a `/admin/ventas` y abre el modal de detalle (llama internamente `GET /api/pedidos/:id`),

Entonces el modal muestra `folio`, `fecha_recoleccion`, `detalle.platillos`, `total` y `pago`.

**Nota de integración**: El frontend usa `api()` de `src/lib/api.ts`; el backend expone `/api/admin/ventas/*` a través de `admin-ventas.routes.ts`.

##Scripts de validación rápida

```bash
#!/usr/bin/env bash
# VALIDACIÓN: historial de ventas y métricas

# 1. Autenticar como admin
ADMIN_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo": "admin@itssh.edu.mx", "contrasena": "admin@"}' \
  | jq -r '.token')

echo "Token obtenido: $ADMIN_TOKEN"

# 2. Probar resumen sin ventas
RESP_NOVENTAS=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:3000/api/admin/ventas/resumen?desde=2026-01-01&hasta=2026-01-02")
echo "Resumen sin ventas:"
echo $RESP_NOVENTAS | jq .

# 3. Probar historial paginado (datos existentes)
RESP_HISTORIAL=$(curl -s -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:3000/api/admin/ventas?pagina=1&tamano=5&desde=2026-01-01&hasta=2026-12-31")
echo "Historial paginado:"
echo $RESP_HISTORIAL | jq .

# 4. Probar validación de rango (mayor a 366 días)
RESP_ERROR=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $ADMIN_TOKEN" \
  "http://localhost:3000/api/admin/ventas/resumen?desde=2025-01-01&hasta=2026-12-31")
echo "Código de estado para rango excesivo: $RESP_ERROR"

# 5. Probar autorización denegada (cajero)
CASH_TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"correo": "cajero@itssh.edu.mx", "contrasena": "cajero@"}' \
  | jq -r '.token')
RESP_FORBIDDEN=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $CASH_TOKEN" \
  "http://localhost:3000/api/admin/ventas/resumen")
echo "Código de estado para cajero: $RESP_FORBIDDEN"

echo "Validación completada."
```

## Próximos pasos

1. Generar `data-model.md`, `quickstart.md` con los detalles de este archivo.
2. Crear `checklists/compliance.md` para verificar los principios del constitution.
3. Ejecutar `/speckit.tasks` para dividir la implementación en tareas.
