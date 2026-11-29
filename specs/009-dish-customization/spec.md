# Feature Specification: Personalización de platillos

**Feature Branch**: `009-dish-customization`

**Created**: 2026-11-17

**Status**: Draft — lista para implementar

**Input**: User description: "Permitir que el administrador defina opciones predefinidas por platillo y que el cliente elija opciones y una nota libre al pedir, sin costo extra en la v1."

## Clarifications

### Session 2026-11-17

- Q: ¿Dónde se configuran las opciones? A: En el catálogo de platillos del administrador, dentro de la pantalla `Platillos`.
- Q: ¿Las opciones cambian el precio? A: No en la v1. Se reserva la columna `precio_extra` para una fase posterior, pero siempre vale cero y no se muestra al cliente.
- Q: ¿Qué personalización puede indicar el cliente? A: Opciones predefinidas por grupo y una nota libre opcional por línea, con un máximo de 200 caracteres.
- Q: ¿Un mismo platillo puede repetirse en el pedido? A: Sí, cuando cambia la selección de opciones o la nota. Cada combinación es una línea distinta.
- Q: ¿Qué tipos de grupo se soportan? A: Grupos obligatorios u opcionales y de selección única o múltiple.
- Q: ¿La personalización aplica a pedidos anticipados y de mostrador? A: Sí, ambos flujos usan la misma validación y el mismo registro histórico.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Administrar opciones por platillo (Priority: P1)

El administrador abre un platillo del catálogo y define sus grupos de opciones (por
ejemplo, "Salsa" o "Extras"), indica si cada grupo es obligatorio y si permite una o
varias selecciones, y agrega las opciones disponibles. Puede editar o eliminar la
configuración sin afectar pedidos ya registrados.

**Why this priority**: Sin la configuración del administrador no existe nada que el
cliente pueda elegir; es la base de toda la funcionalidad.

**Independent Test**: Configurar dos grupos para un platillo, uno obligatorio de
selección única y otro opcional de selección múltiple, y verificar que la configuración
se guarda y se recupera completa.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado y un platillo existente, **When** agrega un grupo con opciones y guarda, **Then** la configuración queda disponible para ese platillo.
2. **Given** un grupo marcado como obligatorio, **When** el administrador intenta guardarlo sin opciones activas, **Then** el sistema rechaza la configuración con un mensaje claro.
3. **Given** un platillo con opciones configuradas, **When** el administrador elimina una opción, **Then** los pedidos históricos conservan el nombre y el precio de la opción usada.
4. **Given** un administrador autenticado, **When** consulta las opciones de un platillo sin configuración, **Then** recibe una lista vacía, no un error.

---

### User Story 2 - Cliente personaliza un pedido anticipado (Priority: P1)

Un alumno o docente elige un platillo del menú, selecciona las opciones que ofrece y,
si lo desea, escribe una nota libre. El sistema valida las opciones obligatorias y
agrega la línea personalizada al carrito. Puede agregar el mismo platillo con otra
combinación de opciones o nota como una línea separada.

**Why this priority**: Es el valor visible para el cliente y la razón principal de la
feature.

**Independent Test**: Agregar un platillo con un grupo obligatorio, seleccionar una
opción, escribir una nota y confirmar el pedido; verificar que el detalle conserva la
selección y la nota.

**Acceptance Scenarios**:

1. **Given** un platillo con grupos de opciones, **When** el cliente abre su personalización, **Then** ve los grupos activos, sus opciones y cuáles son obligatorios.
2. **Given** un grupo obligatorio, **When** el cliente intenta agregar el platillo sin elegir una opción del grupo, **Then** el sistema impide continuar y señala el grupo faltante.
3. **Given** un grupo de selección única, **When** el cliente elige una segunda opción del mismo grupo, **Then** la selección anterior se reemplaza.
4. **Given** un grupo de selección múltiple, **When** el cliente elige varias opciones, **Then** todas se conservan en la línea.
5. **Given** un platillo sin opciones configuradas, **When** el cliente lo agrega, **Then** se agrega directamente al carrito sin abrir un formulario de personalización.
6. **Given** el mismo platillo con dos combinaciones distintas, **When** el cliente agrega ambas, **Then** el carrito muestra dos líneas separadas.
7. **Given** una nota de más de 200 caracteres, **When** el cliente intenta guardarla, **Then** el sistema la rechaza con un mensaje claro.

---

### User Story 3 - Cajero personaliza pedidos de mostrador (Priority: P1)

El cajero captura un pedido presencial y puede seleccionar las mismas opciones y escribir
la misma nota libre que el cliente anticipado. La personalización se conserva en el
pedido y se envía a cocina.

**Why this priority**: El servicio de mostrador debe seguir operando con las mismas
reglas y no puede quedar fuera de la personalización.

**Independent Test**: Registrar un pedido de mostrador con opciones y nota, cobrarlo y
verificar que cocina y el detalle del pedido muestran la personalización.

**Acceptance Scenarios**:

1. **Given** un cajero autenticado y un platillo con opciones, **When** captura el pedido, **Then** puede elegir opciones y agregar una nota.
2. **Given** un pedido de mostrador personalizado, **When** se cobra, **Then** el detalle conserva las opciones y la nota.
3. **Given** un platillo sin opciones, **When** el cajero lo agrega, **Then** el flujo no se interrumpe con un formulario vacío.

---

### User Story 4 - Cocina y detalle muestran la personalización (Priority: P2)

El cocinero ve las opciones y la nota de cada línea para preparar el pedido correctamente.
El cliente y el administrador también ven esa información en el detalle del pedido y en
el historial de ventas.

**Why this priority**: La personalización solo evita errores si llega completa a quien
prepara y a quien consulta el pedido.

**Independent Test**: Llevar un pedido personalizado a cocina y abrir su detalle; verificar
que se muestran el grupo, la opción y la nota.

**Acceptance Scenarios**:

1. **Given** un pedido pagado con líneas personalizadas, **When** el cocinero abre el tablero, **Then** ve las opciones y la nota de cada línea.
2. **Given** un pedido con personalización, **When** el cliente abre "Mis pedidos", **Then** ve las opciones y la nota en el detalle.
3. **Given** una venta personalizada, **When** el administrador abre su detalle, **Then** ve las opciones y la nota junto con los platillos y cantidades.

---

### Edge Cases

- Un platillo no tiene opciones configuradas: se agrega directo, sin pasos extra.
- Un grupo obligatorio no tiene opciones activas: el administrador no puede guardarlo.
- Un grupo o una opción se desactiva: deja de mostrarse para pedidos nuevos, pero los pedidos históricos conservan su snapshot.
- El cliente envía una opción de otro platillo o una opción inactiva: el backend rechaza la petición.
- El cliente envía una opción repetida dentro de un grupo de selección única: se rechaza.
- El cliente envía una nota de más de 200 caracteres: se rechaza.
- El mismo platillo se envía dos veces con la misma selección y la misma nota: se rechaza como línea duplicada; el frontend las fusiona antes de enviar.
- El mismo platillo se envía con opciones o nota distintas: son líneas válidas y separadas.
- El platillo se marca como no disponible entre la selección y la confirmación: el pedido se rechaza con el mensaje existente de disponibilidad.
- El administrador cambia las opciones mientras hay pedidos en curso: los pedidos ya creados no cambian.
- Una opción se elimina después de un pedido: el snapshot del pedido conserva el nombre y el precio usados.
- La migración de personalización no está aplicada: el backend falla de forma controlada y la documentación indica ejecutarla.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** [Ubicuo]: El sistema deberá permitir al administrador crear, editar y eliminar grupos de opciones por platillo.
- **FR-002** [Ubicuo]: Cada grupo de opciones deberá tener nombre, obligatoriedad, tipo de selección (única o múltiple), orden y estado activo.
- **FR-003** [Ubicuo]: Cada opción deberá tener nombre, orden, estado activo y un `precio_extra` reservado que en la v1 siempre valdrá cero.
- **FR-004** [Evento]: Cuando el administrador guarde la configuración de un platillo, el sistema deberá reemplazarla de forma atómica y validar nombres únicos dentro del platillo y del grupo.
- **FR-005** [No deseado]: Si un grupo activo no tiene al menos una opción activa, el sistema deberá rechazar la configuración con un mensaje claro.
- **FR-006** [Ubicuo]: El sistema deberá incluir los grupos y opciones activos en la consulta pública del menú del día.
- **FR-007** [Ubicuo]: El sistema deberá permitir al cliente seleccionar una opción en grupos de selección única y una o más en grupos de selección múltiple.
- **FR-008** [No deseado]: Si un grupo obligatorio no tiene una selección válida, el sistema deberá impedir la creación o actualización del pedido.
- **FR-009** [Ubicuo]: El sistema deberá permitir una nota libre opcional por línea de pedido, con un máximo de 200 caracteres.
- **FR-010** [Ubicuo]: El sistema deberá identificar cada línea por platillo, opciones seleccionadas y nota; el mismo platillo podrá repetirse cuando la personalización sea distinta.
- **FR-011** [No deseado]: Si se repite exactamente la misma línea (mismo platillo, mismas opciones y misma nota), el sistema deberá rechazarla como duplicada.
- **FR-012** [Evento]: Cuando se cree un pedido, el sistema deberá guardar un snapshot con el nombre del grupo, el nombre de la opción y el precio extra usado.
- **FR-013** [Ubicuo]: El sistema deberá mostrar las opciones y la nota en el detalle del pedido, en cocina, en "Mis pedidos" y en el detalle de ventas del administrador.
- **FR-014** [Ubicuo]: El sistema deberá calcular el precio unitario como precio del menú más los `precio_extra` de las opciones; en la v1 los extras siempre serán cero.
- **FR-015** [Ubicuo]: El sistema deberá validar que cada opción pertenezca al platillo del menú, esté activa y cumpla las reglas de su grupo.
- **FR-016** [Ubicuo]: El sistema deberá restringir la administración de opciones al rol administrador y reutilizar la autenticación existente para los pedidos.
- **FR-017** [Ubicuo]: El sistema deberá mantener la idempotencia y la validación de disponibilidad existentes al crear pedidos personalizados.
- **FR-018** [Estado]: Mientras se cargan o guardan opciones, la interfaz deberá mostrar un estado de carga; si falla, deberá permitir reintentar.
- **FR-019** [Ubicuo]: La personalización deberá ser usable en móvil y escritorio, con áreas táctiles de al menos 44 px.
- **FR-020** [Ubicuo]: La migración de base de datos deberá ser aditiva y no deberá alterar pedidos, pagos ni historiales existentes.

### Key Entities *(include if feature involves data)*

- **Grupo de opciones**: Configuración de un platillo con nombre, obligatoriedad, tipo de selección, orden y estado activo.
- **Opción de platillo**: Alternativa dentro de un grupo, con nombre, orden, estado activo y `precio_extra` reservado.
- **Selección de opción**: Snapshot histórico de una opción elegida en una línea de pedido, con nombres de grupo y opción.
- **Línea de pedido personalizada**: Detalle de pedido con platillo, cantidad, precio, nota y opciones seleccionadas.
- **Configuración de personalización**: Conjunto de grupos y opciones asociado a un platillo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El administrador configura un platillo con dos grupos y al menos tres opciones en menos de 2 minutos.
- **SC-002**: El 100 % de los pedidos con grupos obligatorios se rechaza si falta una selección.
- **SC-003**: El 100 % de los pedidos creados conserva en su detalle las opciones y la nota usadas.
- **SC-004**: El 0 % de los pedidos de la v1 muestra o cobra un costo extra por opciones.
- **SC-005**: El cliente completa la personalización de un platillo en menos de 30 segundos.
- **SC-006**: Cocina y detalle muestran la personalización sin recargar manualmente la página.
- **SC-007**: La funcionalidad se usa en móvil sin desplazamientos horizontales obligatorios.
- **SC-008**: Los pedidos existentes y el flujo de ventas no presentan regresiones después de la migración.

## Assumptions

- Las opciones se configuran por platillo, no por entrada del menú del día; la misma configuración aplica cuando el platillo se publica.
- La v1 no cobra extras: `precio_extra` existe para una fase posterior y siempre vale cero.
- La nota libre es opcional y tiene un máximo de 200 caracteres.
- Los grupos pueden ser obligatorios u opcionales y de selección única o múltiple.
- Un mismo platillo puede aparecer en varias líneas si cambia la selección de opciones o la nota.
- Los platillos existentes comienzan sin opciones configuradas.
- El administrador gestiona la personalización desde la pantalla `Platillos`.
- No se administra inventario, disponibilidad por fecha ni stock por opción.

## Fuera del alcance

- Cobro de extras, precios distintos por opción o promociones.
- Inventario o disponibilidad por opción.
- Imágenes, alérgenos o información nutrimental por opción.
- Preferencias guardadas por cliente o combinaciones favoritas.
- Combos, paquetes o reglas de compatibilidad entre grupos.
- Personalización de bebidas por tamaño o sabor en una primera versión.
- Reportes específicos de opciones vendidas.
