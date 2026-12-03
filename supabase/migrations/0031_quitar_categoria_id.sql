-- Paso 2 de 2 (ver 0030_categorias_multiples.sql) -- NO CORRER TODAVIA.
-- Solo despues de confirmar que el codigo nuevo (el que usa
-- material_categorias) ya quedo funcionando bien en produccion. Mientras
-- tanto esta columna vieja se queda sin uso, sin estorbar.

alter table public.materiales drop column if exists categoria_id;
