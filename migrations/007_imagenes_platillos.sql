-- ============================================================
-- 007_imagenes_platillos.sql
-- Sprint 010 — Imágenes de platillos
-- Migración aditiva: ruta relativa de la imagen opcional por platillo.
-- Ejecutar una sola vez después de 001–006.
-- ============================================================

USE railway;

ALTER TABLE platillo
  ADD COLUMN imagen_url VARCHAR(255) NULL AFTER descripcion;
