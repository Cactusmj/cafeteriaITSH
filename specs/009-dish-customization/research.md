# Phase 0 — Research: Personalización de platillos

## Contexto

La cafetería necesita que el cliente pueda pedir un platillo con variantes predefinidas
(por ejemplo, "sin cebolla", "salsa roja" o "con queso") y una nota libre. El alcance v1
no cobra extras; el objetivo es reducir errores de preparación y dejar preparada la base
para precios por opción en una fase posterior.

## Decisiones

### 1. Las opciones pertenecen al platillo, no al menú del día

**Decisión**: los grupos y opciones se configuran en `platillo_opcion_grupo` y
`platillo_opcion`, asociados a `platillo.id`. Cuando el platillo se publica en
`menu_dia`, hereda su configuración.

**Rationale**: el administrador configura una vez y no repite el trabajo cada día. Si la
configuración cambiara por fecha, el mantenimiento sería mayor y el historial de pedidos
tendría que resolver otra dimensión.

**Alternativas consideradas**:
- Opciones por `menu_dia`: permite variantes por día, pero duplica configuración y
  complica el catálogo sin una necesidad real en la v1.
- Opciones globales compartidas: menos trabajo, pero impide que cada platillo tenga sus
  propias variantes.

### 2. Reemplazo completo de la configuración en una transacción

**Decisión**: `PUT /api/admin/platillos/:id/opciones` recibe todos los grupos y opciones
del platillo y reemplaza la configuración existente dentro de una transacción.

**Rationale**: el editor del administrador trabaja con el árbol completo; un solo
endpoint evita estados intermedios inconsistentes y muchas llamadas para agregar,
editar o eliminar grupos y opciones. La transacción garantiza que no quede una
configuración parcial si falla una validación o una inserción.

**Alternativas consideradas**:
- Endpoints separados para grupo y opción: más granular, pero multiplica rutas,
  validaciones y llamadas del frontend.
- Actualización por diferencias: más eficiente en teoría, pero más compleja y propensa a
  errores para el tamaño de datos esperado.

### 3. Snapshot de la opción en el detalle del pedido

**Decisión**: `pedido_detalle_opcion` guarda `grupo_nombre`, `opcion_nombre` y
`precio_extra` usados, además de `opcion_id` cuando la opción todavía existe.

**Rationale**: un pedido histórico debe mostrar lo que realmente se pidió aunque el
administrador edite o elimine la opción. El snapshot también permite reconstruir el
detalle sin depender de la configuración vigente.

**Alternativas consideradas**:
- Guardar solo `opcion_id`: si la opción se elimina o cambia de nombre, el historial
  queda incompleto o incorrecto.
- Guardar un JSON en `pedido_detalle`: menos tablas, pero dificulta consultas y pruebas
  relacionales; el proyecto ya usa un modelo relacional simple.

### 4. La v1 no cobra extras

**Decisión**: `precio_extra` existe con valor por defecto cero y el backend lo suma al
precio unitario. El endpoint de administración no lo expone en la v1 y la UI no lo
muestra.

**Rationale**: la patrocinadora pidió primero la personalización operativa, no el cobro
de extras. Reservar la columna evita una migración futura para el caso de uso principal
y permite que el cálculo ya esté preparado.

**Alternativas consideradas**:
- Omitir `precio_extra`: obliga a migrar de nuevo cuando se quiera cobrar.
- Cobrar extras desde la v1: agrega alcance de precios, validaciones y comunicación al
  cliente que no se aprobó para esta fase.

### 5. Identidad de línea: platillo + opciones + nota

**Decisión**: el carrito y el backend consideran que dos líneas son distintas si cambia
el `menu_dia_id`, la selección de opciones o la nota. La selección se normaliza ordenando
los IDs de opción antes de comparar.

**Rationale**: el cliente puede querer dos hamburguesas iguales y una sin cebolla. Si la
identidad fuera solo `menu_dia_id`, el carrito fusionaría pedidos distintos y se perdería
la personalización.

**Alternativas consideradas**:
- Una línea por platillo y una nota general: no permite varias combinaciones del mismo
  platillo.
- Clave aleatoria por línea: permite duplicados accidentales y complica la idempotencia.

### 6. Grupos obligatorios, opcionales, únicos y múltiples

**Decisión**: cada grupo tiene `obligatorio` y `permite_multiple`. Un grupo obligatorio
exige al menos una selección; uno de selección única acepta como máximo una opción.

**Rationale**: cubre los casos comunes de una cafetería sin introducir un motor de
reglas. "Salsa" puede ser obligatorio y único; "Extras" puede ser opcional y múltiple.

**Alternativas consideradas**:
- Solo grupos de selección única: insuficiente para extras.
- Reglas condicionales entre grupos: potente, pero fuera del alcance y difícil de probar.

### 7. Nota libre con límite de 200 caracteres

**Decisión**: cada línea puede llevar una nota opcional de hasta 200 caracteres,
recortada en el servidor.

**Rationale**: permite aclaraciones que no caben en opciones predefinidas sin abrir un
campo libre sin límite que ensucie la cocina o la base.

**Alternativas consideradas**:
- Sin nota: obliga a crear una opción para cada variante imaginable.
- Nota sin límite: riesgoso para la UI de cocina y para el almacenamiento.

### 8. Modal de personalización reutilizable

**Decisión**: un componente `ModalPersonalizar` se usa tanto en `Menu.tsx` como en
`Caja.tsx`. Si el platillo no tiene grupos, se agrega directo sin abrir el modal.

**Rationale**: mantiene una sola experiencia y una sola validación visual para clientes y
cajeros. Evita duplicar el formulario en dos flujos.

**Alternativas consideradas**:
- Formularios separados: duplica lógica y estilos.
- Página dedicada por platillo: agrega navegación y pérdida del contexto del carrito.

### 9. Migración aditiva y compatible con datos existentes

**Decisión**: `006_personalizacion_platillos.sql` agrega una columna nullable y tres
tablas nuevas. No modifica pedidos, pagos ni historiales existentes.

**Rationale**: permite desplegar sin migrar datos y mantiene compatibles los pedidos
anteriores, que simplemente tendrán `nota = NULL` y ninguna opción.

**Alternativas consideradas**:
- Recrear tablas: riesgoso e innecesario.
- Guardar todo en JSON: menos tablas, pero peor integridad y consultas.

### 10. Validación y errores

**Decisión**: zod valida la forma de los datos y el servicio valida reglas de negocio
(pertenencia, obligatoriedad, tipo de selección, duplicados y disponibilidad). Los
errores usan `ErrorAplicacion` con el formato `{ error: { codigo, mensaje } }`.

**Rationale**: mantiene consistencia con el backend actual y evita que el frontend sea la
única barrera. Los códigos nuevos permiten mensajes claros sin exponer detalles internos.

**Códigos previstos**:
- `OPCION_NO_ENCONTRADA`
- `OPCION_NO_PERTENECE`
- `OPCION_INACTIVA`
- `GRUPO_OBLIGATORIO`
- `SELECCION_UNICA`
- `LINEA_DUPLICADA`
- `NOTA_DEMASIADO_LARGA`
- `CONFIGURACION_INVALIDA`

## Notas de implementación

- El detalle del pedido debe incluir `id` de `pedido_detalle` para que el frontend pueda
  usar una clave única aunque se repita `menu_dia_id`.
- `validarItemsMenuDia` se extiende para cargar opciones de todos los platillos del
  pedido en una sola consulta y validar cada línea.
- La inserción de detalle y opciones se factoriza en un helper compartido por
  `pedidos.service.ts` y `mostrador.service.ts`.
- La consulta de cocina debe incluir opciones y nota para evitar errores de preparación.
- Las pruebas con `pool` mockeado deben actualizar los conteos de llamadas existentes.
