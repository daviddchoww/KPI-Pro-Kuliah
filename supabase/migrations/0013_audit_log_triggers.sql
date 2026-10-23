-- =====================================================================
-- KPI Pro - Audit log diisi database & tidak bisa diubah/dihapus
-- =====================================================================
-- Masalah: policy audit_log_write (ALL untuk is_editor) -> riwayat bisa
-- diedit/dihapus, dan isinya (termasuk user_email) dikirim dari browser.
--
-- Sekarang:
-- - Audit ditulis trigger AFTER INSERT/UPDATE/DELETE (security definer) di
--   projects, project_phases, man_hours, contributions, kpi_assessments,
--   kpi_criteria, employees. user_email diambil dari auth.uid() di server.
-- - UPDATE dicatat per kolom yang benar-benar berubah. Khusus
--   kpi_assessments.scores dicatat per kriteria (nilai & catatan lama -> baru).
-- - Hak INSERT/UPDATE/DELETE audit_log dicabut dari anon & authenticated;
--   policy audit_log_write dihapus.
-- - Policy BACA audit_log: dulu is_member(); sekarang hanya Admin & HR/PM,
--   karena riwayat memuat nilai lama/baru penilaian KPI orang lain.
-- =====================================================================

create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old     jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new     jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_row     jsonb := coalesce(v_new, v_old);
  v_email   text  := coalesce((select email from auth.users where id = auth.uid()), 'system');
  v_entitas text;
  v_label   text;
  v_id      uuid;
  v_member  text;
  k         text;
begin
  v_entitas := case tg_table_name
    when 'projects'        then 'Project'
    when 'project_phases'  then 'ProjectPhase'
    when 'man_hours'       then 'ManHour'
    when 'contributions'   then 'Project'
    when 'kpi_assessments' then 'KpiAssessment'
    when 'kpi_criteria'    then 'KpiCriteria'
    when 'employees'       then 'Employee'
  end;
  v_label := case tg_table_name
    when 'projects'        then 'Project'
    when 'project_phases'  then 'Tahapan'
    when 'man_hours'       then 'Jam kerja'
    when 'kpi_assessments' then 'Penilaian'
    when 'kpi_criteria'    then 'Kriteria'
    when 'employees'       then 'Karyawan'
  end;

  -- Kontribusi dicatat di riwayat project-nya, dengan nama anggota.
  if tg_table_name = 'contributions' then
    v_id := (v_row ->> 'project_id')::uuid;
    select nama into v_member from public.employees where id = (v_row ->> 'employee_id')::uuid;
    v_label := 'Kontribusi ' || coalesce(v_member, 'anggota');
  else
    v_id := (v_row ->> 'id')::uuid;
  end if;

  if tg_op = 'INSERT' then
    insert into public.audit_log (entitas, entitas_id, user_email, field_diubah, nilai_lama, nilai_baru)
    values (v_entitas, v_id, v_email, v_label || ' dibuat', null,
            case when tg_table_name = 'contributions' then v_new ->> 'persentase' end);
    return null;
  end if;

  if tg_op = 'DELETE' then
    insert into public.audit_log (entitas, entitas_id, user_email, field_diubah, nilai_lama, nilai_baru)
    values (v_entitas, v_id, v_email, v_label || ' dihapus', null, null);
    return null;
  end if;

  -- UPDATE: satu baris per kolom yang berubah
  for k in select jsonb_object_keys(v_new) loop
    continue when k in ('id', 'created_at');
    continue when (v_new -> k) is not distinct from (v_old -> k);

    if tg_table_name = 'kpi_assessments' and k = 'scores' then
      insert into public.audit_log (entitas, entitas_id, user_email, field_diubah, nilai_lama, nilai_baru)
      select v_entitas, v_id, v_email, d.field, d.lama, d.baru
      from (
        select
          coalesce(n.cid, o.cid) as cid,
          o.nilai as o_nilai, n.nilai as n_nilai,
          o.catatan as o_catatan, n.catatan as n_catatan
        from (
          select e ->> 'criteriaId' as cid, e ->> 'nilai' as nilai, e ->> 'catatan' as catatan
          from jsonb_array_elements(coalesce(v_old -> 'scores', '[]'::jsonb)) e
        ) o
        full join (
          select e ->> 'criteriaId' as cid, e ->> 'nilai' as nilai, e ->> 'catatan' as catatan
          from jsonb_array_elements(coalesce(v_new -> 'scores', '[]'::jsonb)) e
        ) n on n.cid = o.cid
      ) s
      left join public.kpi_criteria c on c.id::text = s.cid
      cross join lateral (
        values
          ('skor ' || coalesce(c.nama, s.cid), s.o_nilai, s.n_nilai, s.o_nilai is distinct from s.n_nilai),
          ('catatan ' || coalesce(c.nama, s.cid), nullif(s.o_catatan, ''), nullif(s.n_catatan, ''),
           coalesce(s.o_catatan, '') is distinct from coalesce(s.n_catatan, ''))
      ) as d(field, lama, baru, changed)
      where d.changed;
    else
      insert into public.audit_log (entitas, entitas_id, user_email, field_diubah, nilai_lama, nilai_baru)
      values (
        v_entitas, v_id, v_email,
        case when tg_table_name = 'contributions' then v_label else k end,
        v_old ->> k, v_new ->> k
      );
    end if;
  end loop;

  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'projects', 'project_phases', 'man_hours', 'contributions',
    'kpi_assessments', 'kpi_criteria', 'employees'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_audit', t);
    execute format(
      'create trigger %I after insert or update or delete on public.%I
         for each row execute function public.audit_row_change()',
      t || '_audit', t
    );
  end loop;
end
$$;

drop policy if exists audit_log_write on public.audit_log;
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

drop policy if exists audit_log_read on public.audit_log;
create policy audit_log_read on public.audit_log
  for select to authenticated using (public.is_editor());
