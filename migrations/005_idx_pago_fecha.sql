-- ============================================================
-- 005_idx_pago_fecha.sql
-- Sprint 008 — Historial de ventas y métricas
-- Índice aditivo para los rangos por fecha de pago.
-- Ejecutar una sola vez después de 001–004.
-- ============================================================

USE cafeteria_itsh;

CREATE INDEX idx_pago_fecha ON pago(fecha);
