# Checklist de calidad de requisitos: Personalización de platillos

**Propósito**: validar que `spec.md` está completa, es verificable y no tiene ambigüedades
antes de implementar.
**Feature**: 009-dish-customization
**Fecha**: 2026-11-17

## Completitud

- [x] Cada historia de usuario tiene prioridad y justificación.
- [x] Cada historia tiene al menos un escenario de aceptación verificable.
- [x] Los casos límite cubren opciones inválidas, obligatoriedad, duplicados, nota larga y cambios de configuración.
- [x] Los requisitos funcionales usan notación EARS y numeración única.
- [x] Las entidades clave están identificadas.
- [x] Los criterios de éxito son medibles.
- [x] Los supuestos y el fuera de alcance están explícitos.

## Claridad y verificabilidad

- [x] "Personalización" se define como grupos de opciones más nota libre por línea.
- [x] Se especifica que la v1 no cobra extras y que `precio_extra` siempre vale cero.
- [x] Se especifica el máximo de la nota (200 caracteres).
- [x] Se especifica la identidad de línea (platillo + opciones + nota).
- [x] Se especifica qué ocurre con pedidos históricos cuando cambia una opción.
- [x] Se especifica la autorización de la administración de opciones.
- [x] Se especifica que pedidos anticipados y de mostrador usan las mismas reglas.

## Consistencia

- [x] La spec referencia la spec maestra 001 y la historia US10.
- [x] No contradice la constitución ni las reglas del proyecto.
- [x] No introduce cobro de extras ni inventario por opción.
- [x] Mantiene el flujo de estados, pagos e idempotencia existente.
- [x] Mantiene la separación de responsabilidades del backend.

## Cobertura de pruebas

- [x] Hay criterios para configuración del administrador.
- [x] Hay criterios para validación de grupos obligatorios y de selección única/múltiple.
- [x] Hay criterios para líneas duplicadas y líneas separadas.
- [x] Hay criterios para snapshot histórico.
- [x] Hay criterios para visualización en cocina, cliente y ventas.
- [x] Hay criterios para autorización y regresión.

## Pendientes antes de producción

- [ ] Confirmar que la migración `005` está aplicada en el entorno.
- [ ] Ejecutar la migración `006` en el entorno de desarrollo.
- [ ] Validar el flujo manual del `quickstart.md`.
- [ ] Ejecutar `npm run lint`, `npm run typecheck` y `npm test` en ambos paquetes.
- [ ] Realizar la demo con la patrocinadora.
