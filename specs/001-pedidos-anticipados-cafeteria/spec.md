# Feature Specification: Sistema de Pedidos Anticipados — Cafetería ITSH

**Feature Branch**: `001-pedidos-anticipados-cafeteria`

**Created**: 2026-10-11

**Status**: Draft

**Input**: User description: "Construir un sistema web de pedidos anticipados llamado 'Sistema de Pedidos Anticipados — Cafetería ITSH' para que alumnos y docentes del Instituto Tecnológico Superior de Huauchinango consulten el menú, hagan pedidos y pagos por adelantado, y reciban una notificación cuando su pedido esté listo, sin interrumpir el servicio actual de mostrador."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Autenticación y acceso por rol (Priority: P1)

Un alumno, docente, cajero, cocinero o administrador se registra o inicia sesión con
su correo y contraseña. Al entrar, solo puede ver y usar el módulo correspondiente a
su rol; no puede acceder a los módulos de otros roles.

**Why this priority**: Es la base de seguridad y de todo el sistema; sin control de
acceso por rol no es posible operar de forma segura ni separar responsabilidades.

**Independent Test**: Registrar un usuario con un rol y verificar que el inicio de
sesión funciona y que el acceso a módulos de otros roles es denegado.

**Acceptance Scenarios**:

1. **Given** un visitante con datos válidos, **When** se registra o inicia sesión, **Then** obtiene una sesión activa y es dirigido a su módulo según su rol.
2. **Given** una sesión activa de un rol, **When** intenta entrar a la ruta de otro rol, **Then** el acceso es denegado.
3. **Given** credenciales incorrectas, **When** intenta iniciar sesión, **Then** el acceso es denegado con un mensaje claro y sin revelar detalles internos.

---

### User Story 2 - Gestión del menú del día y platillos (Priority: P1)

El administrador crea y edita platillos, define el menú del día con sus precios,
marca especiales del día y activa o desactiva la disponibilidad de cada platillo. Los
cambios se reflejan de inmediato para los clientes.

**Why this priority**: Sin un menú publicado y actualizado no existe nada que
consultar ni que pedir; es prerequisito del flujo de pedidos.

**Independent Test**: Crear un platillo, agregarlo al menú del día con precio, marcar
su disponibilidad y verificar que un cliente ve el resultado con los valores definidos.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado, **When** crea un platillo y lo agrega al menú de hoy con un precio, **Then** el platillo aparece para los clientes con ese precio.
2. **Given** un platillo del día, **When** el administrador lo marca como no disponible, **Then** deja de poder seleccionarse en nuevos pedidos y se indica como no disponible.
3. **Given** un platillo marcado como especial, **When** el cliente consulta el menú, **Then** el especial se identifica como tal.

---

### User Story 3 - Consulta del menú del día (Priority: P1)

Un alumno o docente abre el sistema y consulta el menú del día con platillos, precios,
disponibilidad y especiales del día, de forma rápida incluso en horarios de receso.

**Why this priority**: Es el primer paso del flujo principal de aceptación y entrega
valor por sí solo (informar qué hay disponible hoy).

**Independent Test**: Publicar un menú del día y verificar que un cliente ve todos los
platillos con su precio, disponibilidad y marca de especial.

**Acceptance Scenarios**:

1. **Given** un menú publicado para la fecha actual, **When** el cliente abre la consulta, **Then** ve los platillos con nombre, precio y disponibilidad.
2. **Given** un platillo no disponible, **When** el cliente consulta el menú, **Then** el platillo aparece marcado como no disponible y no puede seleccionarse.

---

### User Story 4 - Realizar un pedido anticipado con pago (Priority: P1)

Un alumno o docente selecciona uno o más platillos disponibles del menú del día con
sus cantidades, ve el total, elige un horario de recolección con al menos 10 minutos de
anticipación, paga en línea y confirma el pedido.

**Why this priority**: Es el objetivo central del proyecto y la principal fuente de
valor para los clientes.

**Independent Test**: Seleccionar platillos disponibles, confirmar que no se permite
un horario con menos de 10 minutos de anticipación, completar el pago y verificar que
el pedido queda en estado "Pagado".

**Acceptance Scenarios**:

1. **Given** un cliente con sesión activa y platillos disponibles, **When** selecciona platillos y cantidades válidas, **Then** el sistema muestra el total antes de confirmar.
2. **Given** una selección válida, **When** el cliente intenta confirmar con menos de 10 minutos de anticipación, **Then** el sistema impide la creación del pedido.
3. **Given** un pedido confirmado con pago exitoso, **When** el pago se valida, **Then** el pedido pasa a estado "Pagado".
4. **Given** un intento de incluir un platillo no disponible, **When** el cliente confirma el pedido, **Then** el sistema lo rechaza.

---

### User Story 5 - Preparación de pedidos en cocina (Priority: P2)

El cocinero ve en una sola pantalla los pedidos entrantes (anticipados y de
mostrador), los productos y cantidades a preparar y el orden de preparación, y cambia
el estado del pedido a "En preparación" y luego a "Listo".

**Why this priority**: Habilita la operación real de la cafetería y el avance del
pedido hacia la entrega; depende de que existan pedidos.

**Independent Test**: Con un pedido pagado, verificar que aparece en cocina, que el
cocinero puede marcarlo "En preparación" y luego "Listo", y que no puede saltarse
estados.

**Acceptance Scenarios**:

1. **Given** pedidos pagados existentes, **When** el cocinero abre la pantalla, **Then** ve los pedidos entrantes con sus productos y cantidades.
2. **Given** un pedido en estado "Pagado", **When** el cocinero lo marca "En preparación", **Then** el estado se actualiza.
3. **Given** un pedido "En preparación", **When** el cocinero lo marca "Listo", **Then** el estado se actualiza y se dispara la notificación al cliente.
4. **Given** un pedido "Pagado", **When** el cocinero intenta marcarlo "Listo" directamente, **Then** el sistema rechaza el cambio por ser una transición no válida.

---

### User Story 6 - Pedidos de mostrador y cobro (Priority: P2)

El cajero captura pedidos realizados presencialmente, registra el cobro y opera en
simultáneo con los pedidos anticipados, sin interrumpir el servicio de mostrador.

**Why this priority**: Garantiza que el servicio presencial actual continúe y conviva
con los pedidos anticipados.

**Independent Test**: Registrar un pedido de mostrador, cobrarlo y verificar que
aparece en cocina junto con los pedidos anticipados.

**Acceptance Scenarios**:

1. **Given** un cajero con sesión activa, **When** captura un pedido de mostrador con sus platillos, **Then** el pedido se registra y puede cobrarse.
2. **Given** un pedido de mostrador cobrado, **When** el personal revisa la cocina, **Then** el pedido aparece junto con los anticipados.

---

### User Story 7 - Notificación y seguimiento del pedido (Priority: P2)

Cuando un pedido pasa a "Listo", el alumno o docente recibe una notificación de que ya
puede recogerlo; además puede consultar en cualquier momento la lista y el detalle de
sus pedidos.

**Why this priority**: Cierra el ciclo de valor para el cliente y evita esperas
innecesarias en mostrador.

**Independent Test**: Llevar un pedido a "Listo" y verificar que se genera una
notificación al cliente y que el cliente ve el estado y detalle actualizados.

**Acceptance Scenarios**:

1. **Given** un pedido que pasa a "Listo", **When** el cambio de estado se registra, **Then** se emite una notificación al cliente que hizo el pedido.
2. **Given** un cliente con pedidos, **When** abre el seguimiento, **Then** ve cada pedido con su estado actual y su detalle (platillos, cantidades y total).

---

### User Story 8 - Gestión de usuarios operativos (Priority: P3)

El administrador crea, edita y gestiona las cuentas de cajeros y cocineros.

**Why this priority**: Facilita la operación a largo plazo, pero no bloquea el flujo
principal del MVP.

**Independent Test**: Crear una cuenta de cajero desde el panel de administrador y
verificar que puede iniciar sesión con su rol.

**Acceptance Scenarios**:

1. **Given** un administrador con sesión activa, **When** crea una cuenta operativa con un rol, **Then** la cuenta queda disponible para iniciar sesión con ese rol.
2. **Given** una cuenta operativa existente, **When** el administrador la edita o desactiva, **Then** los cambios se reflejan en el acceso del usuario.

---

### User Story 9 - Historial de ventas y métricas (Priority: P3)

El administrador consulta las ventas de un periodo, revisa ingresos, número de ventas,
ticket promedio, desglose por tipo y método de pago, platillos más vendidos y el
historial de pedidos pagados; puede abrir el detalle de cada venta sin perder los filtros.

**Why this priority**: Aporta visibilidad operativa y de negocio, pero no bloquea el flujo
de atención al cliente ni la operación diaria.

**Independent Test**: Registrar ventas anticipadas y de mostrador en un rango, abrir la
vista de ventas y verificar que los totales, desglose, historial y detalle coinciden con
los pagos registrados.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado y ventas registradas, **When** consulta el periodo, **Then** ve ingresos, número de ventas, ticket promedio y desglose por tipo y método de pago.
2. **Given** un historial con varias ventas, **When** filtra por rango, tipo o estado, **Then** la lista se actualiza solo con las ventas que cumplen los filtros.
3. **Given** una venta del historial, **When** abre su detalle, **Then** ve folio, cliente, estado, platillos, total y pago, y al cerrar conserva los filtros.

---

### User Story 10 - Personalización de platillos (Priority: P3)

El administrador configura grupos de opciones por platillo (por ejemplo, salsa o
extras), indica si son obligatorios y si permiten una o varias selecciones. El cliente
y el cajero eligen esas opciones y pueden agregar una nota libre por línea; cocina y el
detalle del pedido muestran la personalización. En esta versión las opciones no cambian
el precio.

**Why this priority**: Reduce errores de preparación y mejora la experiencia de pedido,
pero el flujo principal puede operar sin personalización.

**Independent Test**: Configurar un grupo obligatorio para un platillo, agregarlo al
pedido con una opción y una nota, y verificar que cocina y el detalle muestran la
selección.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado, **When** configura grupos y opciones para un platillo, **Then** la configuración queda disponible para pedidos nuevos.
2. **Given** un platillo con un grupo obligatorio, **When** el cliente intenta pedirlo sin elegir una opción, **Then** el sistema impide confirmar el pedido.
3. **Given** un platillo con opciones, **When** el cliente agrega dos combinaciones distintas o notas diferentes, **Then** el carrito las muestra como líneas separadas.
4. **Given** un pedido personalizado, **When** cocina o el cliente consulta el detalle, **Then** ve las opciones y la nota registradas.

---

### User Story 11 - Imágenes de platillos (Priority: P3)

El administrador sube una imagen por platillo desde el catálogo. Los clientes ven la foto
en el menú del día y el cajero la ve en el punto de venta, de modo que reconocen el
platillo antes de pedirlo. Los platillos sin imagen muestran el ícono de su categoría.

**Why this priority**: Mejora la elección y reduce confusiones, pero el flujo de pedidos
puede operar sin imágenes.

**Independent Test**: Subir una imagen a un platillo y verificar que aparece en `/menu`,
`/caja` y `/admin/platillos`; quitar la imagen y verificar el respaldo por categoría.

**Acceptance Scenarios**:

1. **Given** un administrador autenticado y un platillo, **When** sube una imagen válida, **Then** el platillo queda con imagen y se muestra en las vistas.
2. **Given** un platillo con imagen, **When** el administrador la reemplaza o la quita, **Then** la referencia y el archivo se actualizan sin afectar pedidos.
3. **Given** un platillo sin imagen, **When** el cliente o el cajero lo consultan, **Then** se muestra el ícono de su categoría.

---

### Edge Cases

- Un cliente intenta crear un pedido con menos de 10 minutos de anticipación o con un horario ya pasado.
- Un cliente incluye un platillo que fue marcado como no disponible entre la selección y la confirmación.
- El pago falla o no se confirma tras confirmar el pedido: el pedido no debe quedar como "Pagado".
- Se intenta una transición de estado no válida (por ejemplo, "Pendiente" → "Listo") o modificar un pedido "Entregado" o "Cancelado".
- Un pedido se cancela antes de ser entregado y debe reflejarse correctamente en cocina y para el cliente.
- El administrador modifica precios del menú mientras hay pedidos en curso (los pedidos ya creados conservan el precio con el que se registraron).
- Dos pedidos coinciden en el horario de recolección y cocina debe distinguir el orden de preparación.
- El cliente pierde la sesión o la conectividad durante el pago y debe poder reintentar sin pedidos duplicados.
- El administrador consulta un periodo sin ventas y debe ver importes en cero y un estado vacío, no un error.
- El administrador elige un rango de fechas invertido o demasiado amplio y debe recibir un mensaje claro para corregirlo.
- Un pedido cancelado conserva su pago registrado, pero no debe contarse como venta ni aparecer en el historial de ventas.
- Un platillo con un grupo obligatorio se intenta pedir sin seleccionar una opción de ese grupo.
- Un cliente envía una opción de otro platillo, una opción inactiva o una opción repetida en un grupo de selección única.
- El administrador elimina o modifica una opción que ya fue usada en pedidos anteriores; el historial debe conservar el snapshot.
- El mismo platillo se envía dos veces con la misma selección y la misma nota; se rechaza como línea duplicada.
- La nota libre supera los 200 caracteres o el platillo se marca no disponible entre la selección y la confirmación.
- Se sube un archivo que no es JPEG, PNG o WebP, o que supera 5 MB, y debe rechazarse sin modificar el platillo.
- Un platillo sin imagen debe mostrar el ícono de su categoría en todas las vistas.
- Se reemplaza o quita la imagen de un platillo y el archivo anterior debe dejar de servirse.

## Requirements *(mandatory)*

### Functional Requirements (notación EARS)

Convención EARS usada en esta especificación:

- **[Ubicuo]**: comportamiento siempre activo → «El sistema deberá…».
- **[Evento]**: dirigido por evento → «Cuando [evento], el sistema deberá…».
- **[Estado]**: dirigido por estado → «Mientras [estado], el sistema deberá…».
- **[No deseado]**: excepciones o fallos → «Si [condición no deseada], el sistema deberá…».
- **[Opcional]**: característica que puede o no estar presente → «El sistema podrá…».

No hay requisitos **[Opcional]** en el MVP; todos los requisitos listados son exigibles.

- **FR-001** [Ubicuo]: El sistema deberá permitir el registro y el inicio de sesión con correo electrónico y contraseña.
- **FR-002** [Ubicuo]: El sistema deberá asignar a cada usuario exactamente un rol: administrador, cajero, cocinero o alumno/docente.
- **FR-003** [Evento]: Cuando un usuario intente acceder a un módulo, el sistema deberá permitir el acceso solo si el módulo corresponde a su rol y denegarlo en caso contrario.
- **FR-004** [Estado]: Mientras no exista una sesión activa, el sistema deberá denegar el acceso a los módulos protegidos.
- **FR-005** [Ubicuo]: El sistema deberá almacenar las contraseñas de forma no legible (nunca en texto plano).
- **FR-006** [Ubicuo]: El sistema deberá permitir al administrador crear, editar y gestionar cuentas de cajeros y cocineros.
- **FR-007** [Ubicuo]: El sistema deberá permitir al administrador crear, editar y gestionar platillos con nombre, categoría y descripción.
- **FR-008** [Ubicuo]: El sistema deberá permitir al administrador definir el menú de cada día seleccionando platillos, con su precio y su estado de disponibilidad.
- **FR-009** [Ubicuo]: El sistema deberá permitir al administrador marcar platillos como especiales del día.
- **FR-010** [Evento]: Cuando el administrador actualice el menú del día, el sistema deberá reflejar los cambios de inmediato para los clientes.
- **FR-011** [Estado]: Mientras un platillo esté marcado como no disponible, el sistema deberá impedir su selección en nuevos pedidos.
- **FR-012** [Ubicuo]: El sistema deberá permitir a los clientes consultar el menú del día con platillos, precios, disponibilidad y especiales.
- **FR-013** [Ubicuo]: El sistema deberá permitir a los clientes seleccionar uno o más platillos disponibles con sus cantidades.
- **FR-014** [Evento]: Cuando el cliente seleccione platillos y cantidades válidas, el sistema deberá mostrar el total del pedido antes de confirmarlo.
- **FR-015** [Ubicuo]: El sistema deberá exigir al menos 10 minutos de anticipación entre la confirmación del pedido y el horario de recolección.
- **FR-016** [No deseado]: Si el horario de recolección solicitado tiene menos de 10 minutos de anticipación o ya pasó, el sistema deberá impedir la creación del pedido anticipado.
- **FR-017** [Ubicuo]: El pago deberá formar parte del flujo de confirmación del pedido anticipado.
- **FR-018** [Ubicuo]: El sistema deberá registrar únicamente la información necesaria para identificar y validar una transacción de pago, sin almacenar datos sensibles de tarjetas.
- **FR-019** [Evento]: Cuando el pago sea confirmado, el sistema deberá marcar el pedido anticipado como "Pagado".
- **FR-020** [Ubicuo]: El sistema deberá mantener cada pedido en un estado que refleje su progreso, con los estados mínimos: Pendiente, Pagado, En preparación, Listo, Entregado y Cancelado.
- **FR-021** [Estado]: Mientras un pedido no esté en estado Entregado ni Cancelado, el sistema deberá permitir únicamente las transiciones válidas del flujo principal (Pendiente → Pagado → En preparación → Listo → Entregado) y el paso a Cancelado antes de la entrega.
- **FR-022** [No deseado]: Si se solicita una transición inválida (saltarse estados) o modificar un pedido en estado Entregado o Cancelado, el sistema deberá rechazar la operación.
- **FR-023** [Ubicuo]: El sistema deberá permitir al cajero capturar pedidos realizados presencialmente con sus platillos y cantidades.
- **FR-023a** [Ubicuo]: El sistema deberá permitir registrar y gestionar el cobro de los pedidos de mostrador.
- **FR-022b** [Ubicuo]: El sistema deberá operar simultáneamente pedidos anticipados y pedidos de mostrador sin interrumpir el servicio presencial.
- **FR-023b** [Estado]: Mientras existan pedidos entrantes (anticipados y de mostrador), la interfaz de cocina deberá mostrarlos con los productos y cantidades a preparar.
- **FR-024** [Ubicuo]: El sistema deberá permitir al cocinero cambiar el estado del pedido a "En preparación" y a "Listo".
- **FR-025** [Ubicuo]: El sistema deberá facilitar la identificación del orden de preparación de los pedidos.
- **FR-026** [Evento]: Cuando se registre un pedido nuevo o cambie el estado de un pedido, la pantalla de cocina deberá actualizarse para reflejar los pedidos que deben prepararse sin recarga manual.
- **FR-027** [Evento]: Cuando un pedido pase a "Listo", el sistema deberá notificar al cliente que hizo el pedido.
- **FR-028** [Ubicuo]: El sistema deberá mantener la funcionalidad de notificaciones separada de la lógica principal de pedidos.
- **FR-029** [Ubicuo]: El sistema deberá permitir a los clientes consultar la lista y el detalle de sus propios pedidos.
- **FR-030** [Ubicuo]: El sistema deberá validar los datos antes de procesarlos o almacenarlos, tanto de entrada como en el servidor.
- **FR-031** [Ubicuo]: El sistema deberá mostrar mensajes de error claros sin exponer detalles internos.
- **FR-032** [Ubicuo]: El sistema deberá registrar los errores necesarios para mantenimiento sin exponer información sensible al usuario.
- **FR-033** [No deseado]: Si el cliente reintenta el pago o se reconecta durante el pago, el sistema deberá evitar la creación de pedidos duplicados.
- **FR-034** [Ubicuo]: El sistema deberá restringir el historial de ventas y las métricas al rol administrador.
- **FR-035** [Evento]: Cuando el administrador abra la vista de ventas, el sistema deberá mostrar por defecto el rango de los últimos 7 días.
- **FR-036** [Ubicuo]: El sistema deberá permitir elegir Hoy, últimos 7 días, últimos 30 días o un rango personalizado.
- **FR-037** [Ubicuo]: El sistema deberá calcular los ingresos como la suma de los pagos de pedidos no cancelados cuya fecha de pago esté dentro del rango seleccionado.
- **FR-038** [Ubicuo]: El sistema deberá mostrar el número de ventas, el ticket promedio, el desglose por tipo de pedido, el desglose por método de pago y la evolución diaria de ingresos.
- **FR-039** [Ubicuo]: El sistema deberá mostrar los platillos más vendidos del periodo por cantidad e ingresos.
- **FR-040** [Evento]: Cuando el administrador consulte el historial, el sistema deberá mostrar las ventas paginadas de la más reciente a la más antigua con folio, fecha, cliente, tipo, estado, método de pago y total.
- **FR-041** [Ubicuo]: El sistema deberá permitir filtrar el historial por rango de fechas, tipo de pedido y estado.
- **FR-042** [Evento]: Cuando el administrador abra una venta, el sistema deberá mostrar su detalle sin perder los filtros del historial.
- **FR-043** [No deseado]: Si el rango de fechas es inválido o supera 366 días, el sistema deberá rechazarlo con un mensaje claro.
- **FR-044** [No deseado]: Si no hay ventas en el rango, el sistema deberá mostrar importes en cero y un estado vacío.
- **FR-045** [Ubicuo]: El sistema deberá excluir de ingresos, métricas e historial los pedidos no pagados y los cancelados.
- **FR-046** [Ubicuo]: El sistema deberá validar los parámetros de consulta y no exponer detalles internos en los errores.
- **FR-047** [Estado]: Mientras se cargan los datos, el sistema deberá mostrar un estado de carga; si falla, deberá permitir reintentar.
- **FR-048** [Ubicuo]: La vista de ventas deberá ser usable en móvil y escritorio, con controles táctiles de al menos 44 px.
- **FR-049** [Ubicuo]: El sistema deberá permitir al administrador crear, editar y eliminar grupos de opciones por platillo.
- **FR-050** [Ubicuo]: Cada grupo de opciones deberá tener nombre, obligatoriedad, tipo de selección (única o múltiple), orden y estado activo.
- **FR-051** [Ubicuo]: Cada opción deberá tener nombre, orden y estado activo; el precio extra quedará reservado y valdrá cero en esta versión.
- **FR-052** [Evento]: Cuando el administrador guarde la configuración de un platillo, el sistema deberá reemplazarla de forma atómica y validar nombres únicos y grupos activos con opciones activas.
- **FR-053** [Ubicuo]: El sistema deberá incluir los grupos y opciones activos en la consulta pública del menú del día.
- **FR-054** [Ubicuo]: El sistema deberá permitir seleccionar una opción en grupos de selección única y una o más en grupos de selección múltiple.
- **FR-055** [No deseado]: Si un grupo obligatorio no tiene una selección válida, el sistema deberá impedir la creación o actualización del pedido.
- **FR-056** [Ubicuo]: El sistema deberá permitir una nota libre opcional por línea de pedido, con un máximo de 200 caracteres.
- **FR-057** [Ubicuo]: El sistema deberá identificar cada línea por platillo, opciones seleccionadas y nota; el mismo platillo podrá repetirse cuando la personalización sea distinta.
- **FR-058** [No deseado]: Si se repite exactamente la misma línea (mismo platillo, mismas opciones y misma nota), el sistema deberá rechazarla como duplicada.
- **FR-059** [Evento]: Cuando se cree un pedido, el sistema deberá guardar un snapshot con el nombre del grupo, el nombre de la opción y el precio extra usado.
- **FR-060** [Ubicuo]: El sistema deberá mostrar las opciones y la nota en el detalle del pedido, en cocina, en "Mis pedidos" y en el detalle de ventas del administrador.
- **FR-061** [Ubicuo]: El sistema deberá calcular el precio unitario como precio del menú más los precios extra de las opciones; en esta versión los extras serán cero.
- **FR-062** [Ubicuo]: El sistema deberá validar que cada opción pertenezca al platillo del menú, esté activa y cumpla las reglas de su grupo.
- **FR-063** [Ubicuo]: El sistema deberá restringir la administración de opciones al rol administrador.
- **FR-064** [Ubicuo]: El sistema deberá mantener la idempotencia y la validación de disponibilidad existentes al crear pedidos personalizados.
- **FR-065** [Estado]: Mientras se cargan o guardan opciones, la interfaz deberá mostrar un estado de carga; si falla, deberá permitir reintentar.
- **FR-066** [Ubicuo]: La personalización deberá ser usable en móvil y escritorio, con áreas táctiles de al menos 44 px.
- **FR-067** [Ubicuo]: La migración de personalización deberá ser aditiva y no alterar pedidos, pagos ni historiales existentes.
- **FR-068** [Ubicuo]: El sistema deberá almacenar una imagen opcional por platillo mediante una ruta relativa en `platillo.imagen_url`.
- **FR-069** [Evento]: Cuando el administrador suba una imagen válida, el sistema deberá guardarla en disco con un nombre generado y actualizar la referencia del platillo.
- **FR-070** [No deseado]: Si el archivo no es JPEG, PNG o WebP, el sistema deberá rechazar la subida con un mensaje claro.
- **FR-071** [No deseado]: Si el archivo supera 5 MB, el sistema deberá rechazarlo sin guardarlo.
- **FR-072** [Estado]: Al reemplazar una imagen, el sistema deberá eliminar el archivo anterior después de actualizar la referencia.
- **FR-073** [Evento]: Cuando el administrador quite una imagen, el sistema deberá limpiar la referencia y eliminar el archivo.
- **FR-074** [Ubicuo]: El sistema deberá permitir subir y quitar imágenes solo al rol administrador.
- **FR-075** [Ubicuo]: El sistema deberá exponer la referencia de la imagen en el menú público y en el menú administrado.
- **FR-076** [Ubicuo]: La tarjeta del menú del cliente deberá mostrar la imagen cuando exista y el ícono de categoría cuando no.
- **FR-077** [Ubicuo]: La caja deberá mostrar una miniatura del platillo cuando exista imagen.
- **FR-078** [Ubicuo]: El catálogo del administrador deberá mostrar la miniatura y permitir subir, reemplazar o quitar la imagen.
- **FR-079** [Ubicuo]: El menú del día del administrador deberá mostrar la miniatura del platillo.
- **FR-080** [Ubicuo]: El sistema deberá servir los archivos subidos bajo `/uploads` y conservar el formato de error `{ error: { codigo, mensaje } }`.
- **FR-081** [Ubicuo]: La funcionalidad deberá ser usable en móvil y escritorio, con áreas táctiles de al menos 44 px.
- **FR-082** [Ubicuo]: La migración de imágenes deberá ser aditiva y no alterar platillos, pedidos, pagos ni historiales existentes.

### Key Entities *(include if feature involves data)*

- **Usuario**: Persona que accede al sistema; tiene nombre, correo, credenciales y estado activo.
- **Rol**: Tipo de usuario (administrador, cajero, cocinero, alumno/docente) que determina los permisos.
- **Platillo**: Producto de la cafetería con nombre, categoría, descripción, imagen opcional y estado activo.
- **Menú del día**: Conjunto de platillos ofrecidos en una fecha, cada uno con su precio, disponibilidad y marca de especial.
- **Pedido**: Solicitud de un cliente o capturada en mostrador; tiene tipo (anticipado/mostrador), estado, total y horario de recolección.
- **Detalle de pedido**: Líneas de un pedido con platillo, cantidad, precio unitario, subtotal, nota y opciones seleccionadas.
- **Pago**: Registro de la transacción asociada a un pedido (método, monto y referencia de validación).
- **Estado del pedido**: Etapa del ciclo de vida del pedido dentro del flujo permitido.
- **Transición de estado**: Regla que define qué cambios de estado son válidos.
- **Historial de estados**: Registro de los cambios de estado de un pedido con quién y cuándo los realizó.
- **Notificación**: Aviso enviado al cliente cuando su pedido está listo, con su canal y resultado de envío.
- **Venta**: Pago confirmado de un pedido no cancelado; se asocia a una fecha, un monto, un método de pago, un tipo de pedido y un cliente.
- **Resumen de ventas**: Conjunto de importes y conteos agregados de las ventas de un periodo (ingresos, número de ventas, ticket promedio, desgloses y platillos más vendidos).
- **Grupo de opciones**: Configuración de un platillo con nombre, obligatoriedad, tipo de selección, orden y estado activo.
- **Opción de platillo**: Alternativa dentro de un grupo, con nombre, orden, estado activo y precio extra reservado.
- **Selección de opción**: Snapshot histórico de una opción elegida en una línea de pedido, con nombres de grupo y opción.
- **Configuración de personalización**: Conjunto de grupos y opciones asociado a un platillo.
- **Imagen de platillo**: Archivo JPEG, PNG o WebP asociado a un platillo mediante una ruta relativa; es opcional.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El tiempo de espera en caja durante los recesos se reduce al menos un 50 % respecto a la operación actual.
- **SC-002**: El 100 % de los pedidos anticipados se registra con al menos 10 minutos de anticipación (ninguno con menos).
- **SC-003**: Un cliente completa la consulta del menú y la creación de un pedido anticipado en menos de 3 minutos.
- **SC-004**: Un cliente ve el menú del día en pocos segundos incluso en horarios de mayor demanda.
- **SC-005**: El 90 % de los clientes completa su primer pedido anticipado sin asistencia.
- **SC-006**: Los errores por interpretación verbal de pedidos en mostrador se reducen al capturarse en el sistema.
- **SC-007**: Al menos el 95 % de las notificaciones de "pedido listo" se entrega correctamente al cliente (canal que corresponda).
- **SC-008**: El sistema atiende pedidos anticipados y de mostrador de forma simultánea sin degradar la operación de mostrador.
- **SC-009**: Los ingresos mostrados coinciden al 100 % con la suma de los pagos de pedidos no cancelados del periodo seleccionado.
- **SC-010**: El administrador consulta un periodo y abre el detalle de una venta en menos de 1 minuto.
- **SC-011**: El 0 % de los pedidos no pagados o cancelados aparece en las métricas o en el historial de ventas.
- **SC-012**: El resumen de ventas se muestra en menos de 2 segundos en condiciones normales de operación.
- **SC-013**: El administrador configura un platillo con dos grupos y al menos tres opciones en menos de 2 minutos.
- **SC-014**: El 100 % de los pedidos con grupos obligatorios se rechaza si falta una selección.
- **SC-015**: El 100 % de los pedidos creados conserva en su detalle las opciones y la nota usadas.
- **SC-016**: El 0 % de los pedidos de esta versión muestra o cobra un costo extra por opciones.
- **SC-017**: El cliente completa la personalización de un platillo en menos de 30 segundos.
- **SC-018**: Cocina y detalle muestran la personalización sin recargar manualmente la página.
- **SC-019**: La personalización se usa en móvil sin desplazamientos horizontales obligatorios.
- **SC-020**: Los pedidos existentes y el flujo de ventas no presentan regresiones después de la migración.
- **SC-021**: El administrador sube o reemplaza la imagen de un platillo en menos de 1 minuto.
- **SC-022**: El 100 % de las imágenes con formato y tamaño válidos se sirven correctamente desde `/uploads`.
- **SC-023**: El 100 % de los archivos inválidos por formato o tamaño se rechaza sin dejar registros ni archivos.
- **SC-024**: Las tarjetas del menú del cliente con imagen la muestran sin distorsión y sin romper el grid en móvil.
- **SC-025**: Los platillos sin imagen muestran el respaldo por categoría en cliente, caja y administración.
- **SC-026**: Los pedidos, pagos y métricas existentes no presentan regresiones después de la migración de imágenes.

## Assumptions

- Los usuarios cuentan con un dispositivo con navegador y conectividad a internet dentro del plantel.
- El alcance del MVP corresponde a una única cafetería dentro del plantel.
- La aceptación final requiere una demostración funcional y la validación de la patrocinadora del proyecto.
- El servicio presencial de mostrador se mantiene y no debe interrumpirse durante la operación del sistema.
- Se reutiliza el stack tecnológico y las reglas definidas en la constitución del proyecto; esta especificación permanece en términos de negocio.
- Existen cuentas base de administrador para operar el sistema y cuentas operativas (cajero y cocinero) que el administrador gestiona.
- El pago en línea se apoya en un servicio externo; solo se persiste la información mínima de validación de la transacción.
- La recolección del pedido es presencial en la cafetería; no se contemplan envíos.
- Cada pedido tiene como máximo un pago registrado y la fecha de venta corresponde a la fecha de pago en horario local de la cafetería.
- Los pedidos cancelados no se consideran ventas aunque conserven un pago registrado; no se gestionan reembolsos en este alcance.
- Las opciones de personalización se configuran por platillo, no por fecha del menú; la misma configuración aplica cuando el platillo se publica.
- La personalización de esta versión no cobra extras: el precio extra existe en la base para una fase posterior y siempre vale cero.
- La nota libre es opcional y tiene un máximo de 200 caracteres.
- Un mismo platillo puede aparecer en varias líneas del pedido si cambia la selección de opciones o la nota.
- Los platillos existentes comienzan sin opciones configuradas.
- La imagen pertenece al platillo y aplica a cualquier fecha en que se publique; es opcional y los platillos existentes comienzan sin imagen.
- Las imágenes se guardan en el servidor y se sirven desde `/uploads`; en despliegue requieren un volumen persistente.
- No se incluyen en el alcance: programa de lealtad, gestión de inventario, venta en línea a terceros ni soporte multilenguaje.
