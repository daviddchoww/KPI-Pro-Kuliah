-- =====================================================================
-- KPI Pro - Privasi penilaian KPI, penilai otomatis, hapus khusus Admin
-- =====================================================================
-- 1. Policy BACA kpi_assessments: dulu is_member() (Karyawan bisa membaca
--    penilaian semua orang, termasuk Strength/Weakness). Sekarang:
--    Admin & HR/PM (is_editor) -> semua baris; Karyawan -> hanya baris
--    miliknya sendiri (employee_id = karyawan yang sedang login).
-- 2. Policy TULIS dipecah: INSERT/UPDATE tetap is_editor(), DELETE hanya
--    is_admin() (fitur hapus penilaian khusus Admin).
-- 3. Penilai tidak bisa dipalsukan: penilai_id diisi trigger dari akun yang
--    login saat INSERT, dan tidak bisa diubah saat UPDATE.
-- 4. Tidak boleh ada dua penilaian untuk karyawan + periode yang sama
--    (periode dibandingkan tanpa beda huruf besar/kecil & spasi tepi).
-- 5. get_kpi_ranking(): ranking untuk Karyawan — nama, periode & kategori
--    semua orang, tanpa skor dan tanpa komentar evaluasi.
-- =====================================================================

create or replace function public.current_employee_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id from public.employees where auth_user_id = auth.uid();
$$;

drop policy if exists kpi_assessments_read on public.kpi_assessments;
create policy kpi_assessments_read on public.kpi_assessments
  for select to authenticated
  using (public.is_editor() or employee_id = public.current_employee_id());

drop policy if exists kpi_assessments_write on public.kpi_assessments;
drop policy if exists kpi_assessments_insert on public.kpi_assessments;
drop policy if exists kpi_assessments_update on public.kpi_assessments;
drop policy if exists kpi_assessments_delete on public.kpi_assessments;
create policy kpi_assessments_insert on public.kpi_assessments
  for insert to authenticated with check (public.is_editor());
create policy kpi_assessments_update on public.kpi_assessments
  for update to authenticated using (public.is_editor()) with check (public.is_editor());
create policy kpi_assessments_delete on public.kpi_assessments
  for delete to authenticated using (public.is_admin());

create unique index if not exists kpi_assessments_employee_periode_key
  on public.kpi_assessments (employee_id, lower(btrim(periode)));

create or replace function public.set_kpi_assessor()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.penilai_id := public.current_employee_id();
  else
    new.penilai_id := old.penilai_id;
  end if;
  return new;
end;
$$;

drop trigger if exists kpi_assessments_set_assessor on public.kpi_assessments;
create trigger kpi_assessments_set_assessor
  before insert or update on public.kpi_assessments
  for each row execute function public.set_kpi_assessor();

-- Diurutkan dari skor tertinggi, tapi kolom skor hanya diisi untuk Admin/HR-PM.
create or replace function public.get_kpi_ranking()
returns table (assessment_id uuid, employee_id uuid, periode text, rating text, total_score numeric)
language sql
security definer
stable
set search_path = public
as $$
  select
    a.id,
    a.employee_id,
    a.periode,
    a.rating,
    case when public.is_editor() then a.total_score end
  from public.kpi_assessments a
  where public.is_member()
  order by a.total_score desc;
$$;
