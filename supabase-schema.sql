-- DSP MEAL CONTROL V3
-- Jalankan di Supabase Dashboard > SQL Editor.
-- Pastikan employee master dimuat ke public.employees sebelum operasional.

create extension if not exists pgcrypto;

create table if not exists public.vendor_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vendor_name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  nik text primary key,
  nama text not null,
  departemen text,
  kategori text not null check (kategori in ('LOKAL','NONLOKAL')),
  status text not null default 'AKTIF',
  qr_token text unique not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.meal_transactions (
  id uuid primary key default gen_random_uuid(),
  nik text not null references public.employees(nik),
  work_date date not null,
  meal_slot text not null check (meal_slot in ('PAGI','SIANG','MALAM')),
  employee_name text not null,
  category text not null,
  vendor_user_id uuid not null references auth.users(id),
  vendor_name text not null,
  device_log_id text not null unique,
  created_at timestamptz not null default now(),
  unique (nik, work_date, meal_slot)
);

create table if not exists public.meal_rejections (
  id uuid primary key default gen_random_uuid(),
  nik text,
  employee_name text,
  qr_token text,
  work_date date not null default current_date,
  meal_slot text not null check (meal_slot in ('PAGI','SIANG','MALAM')),
  reason text not null,
  vendor_user_id uuid not null references auth.users(id),
  vendor_name text not null,
  device_log_id text not null unique,
  created_at timestamptz not null default now()
);

alter table public.vendor_profiles enable row level security;
alter table public.employees enable row level security;
alter table public.meal_transactions enable row level security;
alter table public.meal_rejections enable row level security;

drop policy if exists "vendor read own profile" on public.vendor_profiles;
create policy "vendor read own profile" on public.vendor_profiles for select to authenticated using (user_id = auth.uid());

drop policy if exists "vendors read active employee master" on public.employees;
create policy "vendors read active employee master" on public.employees for select to authenticated using (true);

drop policy if exists "vendors read transactions" on public.meal_transactions;
create policy "vendors read transactions" on public.meal_transactions for select to authenticated using (vendor_user_id = auth.uid());

drop policy if exists "vendors read rejections" on public.meal_rejections;
create policy "vendors read rejections" on public.meal_rejections for select to authenticated using (vendor_user_id = auth.uid());

create or replace function public.confirm_meal(
  p_nik text,
  p_meal_slot text,
  p_work_date date,
  p_device_log_id text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_emp public.employees%rowtype;
  v_vendor text;
  v_id uuid;
begin
  select vendor_name into v_vendor
  from public.vendor_profiles
  where user_id = auth.uid() and active = true;
  if v_vendor is null then
    return jsonb_build_object('ok',false,'code','NO_VENDOR_PROFILE','message','Akun vendor belum aktif.');
  end if;

  select * into v_emp from public.employees where nik = p_nik;
  if not found then
    return jsonb_build_object('ok',false,'code','UNKNOWN_EMPLOYEE','message','NIK tidak ditemukan di master pusat.');
  end if;
  if upper(v_emp.status) <> 'AKTIF' then
    return jsonb_build_object('ok',false,'code','INACTIVE','message','Status karyawan tidak aktif.');
  end if;
  if upper(v_emp.kategori) not in ('LOKAL','NONLOKAL') then
    return jsonb_build_object('ok',false,'code','INVALID_CATEGORY','message','Kategori karyawan tidak valid.');
  end if;
  if upper(v_emp.kategori) = 'LOKAL' and p_meal_slot <> 'SIANG' then
    return jsonb_build_object('ok',false,'code','NOT_ENTITLED','message','Karyawan LOKAL hanya berhak makan SIANG.');
  end if;

  insert into public.meal_transactions
    (nik, work_date, meal_slot, employee_name, category, vendor_user_id, vendor_name, device_log_id)
  values
    (v_emp.nik, p_work_date, p_meal_slot, v_emp.nama, v_emp.kategori, auth.uid(), v_vendor, p_device_log_id)
  on conflict do nothing
  returning id into v_id;

  if v_id is null then
    return jsonb_build_object('ok',false,'code','DUPLICATE','message','Karyawan sudah tercatat mengambil makan pada sesi ini.');
  end if;

  return jsonb_build_object('ok',true,'id',v_id,'message','Pengambilan berhasil dikonfirmasi.');
end;
$$;

create or replace function public.log_meal_rejection(
  p_nik text,
  p_employee_name text,
  p_qr_token text,
  p_meal_slot text,
  p_work_date date,
  p_reason text,
  p_device_log_id text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_vendor text;
begin
  select vendor_name into v_vendor from public.vendor_profiles
  where user_id = auth.uid() and active = true;
  if v_vendor is null then
    return jsonb_build_object('ok',false,'message','Akun vendor belum aktif.');
  end if;
  insert into public.meal_rejections
    (nik,employee_name,qr_token,meal_slot,work_date,reason,vendor_user_id,vendor_name,device_log_id)
  values
    (nullif(p_nik,''),nullif(p_employee_name,''),p_qr_token,p_meal_slot,p_work_date,p_reason,auth.uid(),v_vendor,p_device_log_id)
  on conflict (device_log_id) do nothing;
  return jsonb_build_object('ok',true);
end;
$$;

grant execute on function public.confirm_meal(text,text,date,text) to authenticated;
grant execute on function public.log_meal_rejection(text,text,text,text,date,text,text) to authenticated;
grant select on public.vendor_profiles, public.employees, public.meal_transactions, public.meal_rejections to authenticated;

-- Buat akun vendor melalui Authentication > Users.
-- Setelah user dibuat, masukkan profilnya, ganti UUID dan nama vendor:
-- insert into public.vendor_profiles(user_id,vendor_name) values ('UUID_AUTH_USER','Vendor Kantin DSP');

-- Impor master employee melalui Table Editor > employees.
-- Kolom CSV perlu dipetakan: NIK->nik, Nama->nama, Departemen->departemen,
-- Kategori->kategori, Status->status, QRToken->qr_token.
