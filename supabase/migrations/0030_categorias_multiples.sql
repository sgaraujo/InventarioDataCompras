-- Permite que un material tenga varias categorias a la vez (antes era una
-- sola, materiales.categoria_id). Las referencias/seriales no tienen
-- categoria propia -- siguen mostrando las del material.
--
-- Paso 1 de 2: solo agrega, no borra nada todavia -- materiales.categoria_id
-- se queda intacta a proposito para que el codigo viejo (el que sigue en
-- produccion mientras se prueba esto en local) no se rompa. El paso 2
-- (quitar la columna vieja, ver 0031) se corre recien cuando el codigo nuevo
-- ya este confirmado funcionando en produccion.

create table if not exists public.material_categorias (
  material_id bigint not null references public.materiales (id) on delete cascade,
  categoria_id bigint not null references public.categorias (id) on delete cascade,
  primary key (material_id, categoria_id)
);

insert into public.material_categorias (material_id, categoria_id)
select id, categoria_id from public.materiales where categoria_id is not null
on conflict do nothing;

alter table public.material_categorias enable row level security;

drop policy if exists "material_categorias: lectura activos" on public.material_categorias;
create policy "material_categorias: lectura activos" on public.material_categorias for select
  using (public.es_activo());

drop policy if exists "material_categorias: escritura editores" on public.material_categorias;
create policy "material_categorias: escritura editores" on public.material_categorias for all
  using (public.es_editor()) with check (public.es_editor());
