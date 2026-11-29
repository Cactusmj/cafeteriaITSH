# Quickstart — Personalización de platillos

**Feature**: 009-dish-customization
**Fecha**: 2026-11-17

## Requisitos previos

- MySQL 8.0.16+ corriendo y migraciones `001`–`005` aplicadas.
- `backend/.env` con credenciales de MySQL y `JWT_SECRET`.
- `frontend/.env` con `VITE_API_URL` apuntando al backend (`http://localhost:3000/api`).
- Dependencias instaladas en ambos paquetes.

## 1. Aplicar la migración 006

Desde la raíz del repositorio, en PowerShell 5.1:

```powershell
cmd /c "mysql --default-character-set=utf8mb4 -u cafe_admin -p < migrations\006_personalizacion_platillos.sql"
```

Verificar:

```powershell
mysql -u cafe_admin -p -D cafeteria_itsh -e "SHOW COLUMNS FROM pedido_detalle LIKE 'nota';"
mysql -u cafe_admin -p -D cafeteria_itsh -e "SHOW TABLES LIKE 'platillo_opcion%';"
mysql -u cafe_admin -p -D cafeteria_itsh -e "SHOW TABLES LIKE 'pedido_detalle_opcion';"
```

La migración es de una sola ejecución; no la repitas sin recrear la base.

## 2. Levantar backend y frontend

En dos terminales separadas:

```powershell
# Terminal 1
npm run dev
```

```powershell
# Terminal 2
npm run dev
```

Backend: `http://localhost:3000`; frontend: `http://localhost:5173`.

## 3. Cuentas de prueba

Usa las cuentas sembradas documentadas en `docs/seeds.md`:

- Administrador: `admin@cafeteria-itsh.mx`
- Cajero: `cajero@cafeteria-itsh.mx`
- Cocinero: `cocinero@cafeteria-itsh.mx`

La contraseña es la definida en `SEED_PASSWORD` dentro de `backend/.env`.

## 4. Flujo manual de aceptación

### Administrador

1. Inicia sesión en `/login` con la cuenta de administrador.
2. Abre `/admin/platillos`.
3. Elige un platillo y abre "Opciones".
4. Crea el grupo "Salsa" con `obligatorio = true` y `permite_multiple = false`.
5. Agrega las opciones "Roja" y "Verde".
6. Crea el grupo "Extras" con `obligatorio = false` y `permite_multiple = true`.
7. Agrega "Queso" y "Crema" y guarda.
8. Recarga y verifica que la configuración se conserva.

### Cliente

1. Inicia sesión como alumno/docente y abre `/menu`.
2. Elige el platillo configurado y abre "Personalizar".
3. Intenta agregar sin salsa: debe impedirlo.
4. Elige "Salsa roja", marca "Queso", escribe "Sin cebolla" y agrega.
5. Agrega el mismo platillo con "Salsa verde" y sin nota: debe ser otra línea.
6. Confirma el pedido y completa el pago.
7. Abre "Mis pedidos" y verifica opciones y nota en el detalle.

### Cajero

1. Inicia sesión como cajero y abre `/caja`.
2. Agrega el platillo configurado con opciones y nota.
3. Cobra el pedido.
4. Verifica que el detalle conserva la personalización.

### Cocina

1. Inicia sesión como cocinero y abre `/cocina`.
2. Verifica que cada línea muestra grupo, opción y nota.
3. Avanza el pedido a "En preparación" y "Listo".

### Administrador — ventas

1. Abre `/admin/ventas`.
2. Localiza la venta del pedido personalizado.
3. Abre el detalle y verifica opciones y nota.
4. Cierra el detalle y confirma que los filtros se conservan.

## 5. Pruebas automatizadas

Backend:

```powershell
npm test
npx vitest run tests/opciones.service.test.ts
npx vitest run tests/permisos.opciones.test.ts
npx vitest run tests/pedidos.personalizacion.test.ts
```

Frontend:

```powershell
npm test
npx vitest run src/lib/carrito.test.ts
```

Calidad:

```powershell
# backend
npm run typecheck

# frontend
npm run lint
npm run typecheck
```

## 6. Comprobaciones de API

Con un token de administrador:

```powershell
$token = "<token-admin>"
$headers = @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://localhost:3000/api/admin/platillos/1/opciones" -Headers $headers
```

Guardar configuración:

```powershell
$body = @{
  grupos = @(
    @{
      nombre = "Salsa"
      obligatorio = $true
      permite_multiple = $false
      orden = 1
      activo = $true
      opciones = @(
        @{ nombre = "Roja"; orden = 1; activo = $true },
        @{ nombre = "Verde"; orden = 2; activo = $true }
      )
    }
  )
} | ConvertTo-Json -Depth 6

Invoke-RestMethod -Method Put -Uri "http://localhost:3000/api/admin/platillos/1/opciones" -Headers $headers -ContentType "application/json" -Body $body
```

Menú público:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/menu" -Headers $headers
```

## 7. Criterios de éxito

- [ ] La migración `006` se aplica sin errores y sin afectar datos existentes.
- [ ] El administrador configura, edita y elimina grupos/opciones.
- [ ] Un grupo obligatorio sin selección bloquea el pedido.
- [ ] El cliente agrega líneas separadas para el mismo platillo con distinta personalización.
- [ ] La nota se limita a 200 caracteres.
- [ ] Cocina, "Mis pedidos" y ventas muestran opciones y nota.
- [ ] Ningún pedido muestra ni cobra extras.
- [ ] `npm run lint`, `npm run typecheck` y `npm test` pasan en frontend y backend.

## 8. Problemas comunes

- **`Table 'platillo_opcion_grupo' doesn't exist`**: falta ejecutar `006`.
- **`Duplicate column name 'nota'`**: la migración ya se aplicó; no la repitas.
- **`Cannot add or update a child row` al guardar opciones**: el `platillo_id` no existe.
- **El modal no muestra opciones**: el platillo no tiene grupos activos o el menú no incluye `opciones`.
- **La línea se rechaza como duplicada**: ya existe la misma combinación de platillo, opciones y nota; el frontend debe fusionarla.
- **Cocina no muestra la nota**: revisar que `cocina.service.ts` incluya `nota` y `opciones` en el detalle.
