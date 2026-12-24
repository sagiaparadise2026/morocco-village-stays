create type public.app_role as enum ('admin','owner','tourist');
create type public.house_status as enum ('pending','approved','rejected');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own roles or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  language text not null default 'fr',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Read own profile or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Insert own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "Update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, language)
  values (new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'phone',
    coalesce(nullif(new.raw_user_meta_data->>'language',''), 'fr'))
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role)
  values (new.id, case when new.raw_user_meta_data->>'account_type' = 'owner' then 'owner'::public.app_role else 'tourist'::public.app_role end)
  on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.houses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  host_name text not null default '',
  name text not null,
  description text not null default '',
  region_id text not null,
  province text not null,
  commune text not null default '',
  douar text not null default '',
  lat double precision not null,
  lng double precision not null,
  price_per_night integer not null,
  bedrooms integer not null default 1,
  max_guests integer not null default 2,
  photos text[] not null default '{}',
  services text[] not null default '{}',
  activities jsonb not null default '[]',
  nearest_city text not null default '',
  distance_km numeric not null default 0,
  security jsonb not null default '{}',
  status public.house_status not null default 'pending',
  rating numeric not null default 0,
  reviews_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index houses_owner_idx on public.houses (owner_id);
create index houses_region_idx on public.houses (status, region_id);
grant select on public.houses to anon;
grant select, insert, update, delete on public.houses to authenticated;
grant all on public.houses to service_role;
alter table public.houses enable row level security;
create policy "Public reads approved houses" on public.houses for select to anon using (status = 'approved');
create policy "Read approved, own or admin" on public.houses for select to authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners add houses" on public.houses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners or admin edit houses" on public.houses for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners or admin delete houses" on public.houses for delete to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

insert into public.houses (host_name,name,description,region_id,province,commune,douar,lat,lng,price_per_night,bedrooms,max_guests,photos,services,activities,nearest_city,distance_km,security,status,rating,reviews_count) values
('Fatima','Dar Akchour','Maison de montagne au bord de l''oued, à deux pas des cascades d''Akchour.','tanger','Chefchaouen','Talembote','Akchour',35.2397,-5.1756,350,3,6,'{/images/house-atlas.jpg,/images/region-tanger.jpg}','{wifi,breakfast,dinner,parking,view_mountain}','[{"id":"hiking","price":150},{"id":"cooking","price":200},{"id":"hammam","price":80}]','Chefchaouen',30,'{"hospital":{"name":"Hôpital provincial de Chefchaouen","address":"Chefchaouen","distance_km":30,"phone":""},"pharmacy":{"name":"Pharmacie du village","hours":"9h–20h","phone":""}}','approved',4.8,42),
('Mohamed','Dar Tafoughalt','Gîte familial dans les monts des Béni Snassen, entre grottes et vergers.','oriental','Berkane','Tafoughalt','Tafoughalt',34.8086,-2.4089,280,2,5,'{/images/house-riad.jpg,/images/region-oriental.jpg}','{breakfast,dinner,parking,heating,view_mountain}','[{"id":"hiking","price":120},{"id":"cooking","price":180}]','Berkane',20,'{"hospital":{"name":"Hôpital provincial de Berkane","address":"Berkane","distance_km":20,"phone":""},"pharmacy":{"name":"Pharmacie Tafoughalt","hours":"9h–19h","phone":""}}','approved',4.6,18),
('Itto','Gîte des Cèdres','Maison en pierre au cœur de la cédraie du Moyen Atlas.','fes','Ifrane','Aïn Leuh','Aïn Leuh',33.2900,-5.3400,320,3,7,'{/images/house-atlas.jpg,/images/region-fes.jpg}','{wifi,breakfast,dinner,parking,heating,view_mountain}','[{"id":"hiking","price":150},{"id":"horse","price":250},{"id":"ski","price":300},{"id":"music","price":100}]','Azrou',30,'{"hospital":{"name":"Hôpital d''Azrou","address":"Azrou","distance_km":30,"phone":""},"pharmacy":{"name":"Pharmacie Aïn Leuh","hours":"9h–20h","phone":""}}','approved',4.9,57),
('Driss','Ferme Maâmora','Ferme d''hôtes entre forêt de chênes-lièges et champs, à 35 km de Rabat.','rabat','Khémisset','Sidi Allal El Bahraoui','Aït Malek',34.0100,-6.5300,300,4,8,'{/images/house-riad.jpg,/images/region-rabat.jpg}','{wifi,breakfast,dinner,parking,pool,ac}','[{"id":"horse","price":200},{"id":"cooking","price":180}]','Rabat',35,'{"hospital":{"name":"Hôpital provincial de Khémisset","address":"Khémisset","distance_km":45,"phone":""},"pharmacy":{"name":"Pharmacie Sidi Allal","hours":"9h–21h","phone":""}}','approved',4.5,23),
('Hassan','Dar Aït Bouguemez','Maison en pisé dans la « vallée heureuse », face au M''Goun.','benimellal','Azilal','Tabant','Agouti',31.6600,-6.4200,300,4,8,'{/images/house-atlas.jpg,/images/region-benimellal.jpg}','{breakfast,dinner,parking,heating,view_mountain}','[{"id":"hiking","price":150},{"id":"cooking","price":180},{"id":"music","price":100},{"id":"hammam","price":70}]','Azilal',78,'{"hospital":{"name":"Hôpital provincial d''Azilal","address":"Azilal","distance_km":78,"phone":""},"pharmacy":{"name":"Pharmacie Tabant","hours":"9h–19h","phone":""}}','approved',4.9,64),
('Khadija','Dar Oualidia','Maison blanche au-dessus de la lagune, huîtres et couchers de soleil.','casablanca','Sidi Bennour','Oualidia','Oualidia',32.7340,-9.0300,400,3,6,'{/images/house-coast.jpg,/images/region-casablanca.jpg}','{wifi,breakfast,dinner,parking,view_sea}','[{"id":"fishing","price":250},{"id":"surf","price":300},{"id":"cooking","price":200}]','El Jadida',78,'{"hospital":{"name":"Hôpital provincial de Sidi Bennour","address":"Sidi Bennour","distance_km":60,"phone":""},"pharmacy":{"name":"Pharmacie Oualidia","hours":"9h–21h","phone":""}}','approved',4.7,35),
('Brahim','Dar Imlil','Maison berbère en terrasses au pied du Toubkal.','marrakech','Al Haouz','Asni','Imlil',31.1360,-7.9190,450,4,8,'{/images/house-atlas.jpg,/images/region-marrakech.jpg}','{wifi,breakfast,dinner,parking,heating,view_mountain}','[{"id":"hiking","price":200},{"id":"horse","price":250},{"id":"cooking","price":200},{"id":"hammam","price":100}]','Marrakech',65,'{"hospital":{"name":"Centre de santé d''Asni","address":"Asni","distance_km":17,"phone":""},"pharmacy":{"name":"Pharmacie Imlil","hours":"9h–20h","phone":""}}','approved',4.9,128),
('Youssef','Kasbah Merzouga','Kasbah en pisé au bord des dunes de l''Erg Chebbi.','draa','Errachidia','Taouz','Merzouga',31.0990,-4.0120,500,5,10,'{/images/house-desert.jpg,/images/region-draa.jpg}','{wifi,breakfast,dinner,parking,pool,ac,view_desert}','[{"id":"camel","price":250},{"id":"desert_night","price":600},{"id":"music","price":100},{"id":"cooking","price":180}]','Errachidia',130,'{"hospital":{"name":"Hôpital de Rissani","address":"Rissani","distance_km":40,"phone":""},"pharmacy":{"name":"Pharmacie Merzouga","hours":"9h–20h","phone":""}}','approved',4.8,96),
('Aïcha','Dar Argane','Maison rose dans les granits de Tafraoute, au milieu des arganiers.','souss','Tiznit','Tafraout','Aguerd Oudad',29.7000,-8.9700,330,3,6,'{/images/house-oasis.jpg,/images/region-souss.jpg}','{wifi,breakfast,dinner,parking,view_mountain}','[{"id":"argan","price":100},{"id":"hiking","price":150},{"id":"cooking","price":180}]','Tiznit',107,'{"hospital":{"name":"Hôpital de Tafraout","address":"Tafraout","distance_km":4,"phone":""},"pharmacy":{"name":"Pharmacie Tafraout","hours":"9h–20h","phone":""}}','approved',4.7,41),
('Salem','Oasis Tighmert','Maison de palmeraie aux portes du Sahara.','guelmim','Guelmim','Asrir','Tighmert',28.9500,-9.9400,260,3,6,'{/images/house-oasis.jpg,/images/region-guelmim.jpg}','{breakfast,dinner,parking,ac,view_desert}','[{"id":"camel","price":200},{"id":"cooking","price":150},{"id":"music","price":100}]','Guelmim',15,'{"hospital":{"name":"Hôpital régional de Guelmim","address":"Guelmim","distance_km":15,"phone":""},"pharmacy":{"name":"Pharmacie Asrir","hours":"9h–20h","phone":""}}','approved',4.6,22),
('Mahjouba','Khaïma Foum El Oued','Khaïma sahraouie confortable entre dunes et océan.','laayoune','Laâyoune','Foum El Oued','Foum El Oued',27.1700,-13.3900,300,2,5,'{/images/house-tent.jpg,/images/region-laayoune.jpg}','{breakfast,dinner,parking,view_sea,view_desert}','[{"id":"camel","price":200},{"id":"fishing","price":250},{"id":"desert_night","price":400}]','Laâyoune',22,'{"hospital":{"name":"Hôpital régional de Laâyoune","address":"Laâyoune","distance_km":22,"phone":""},"pharmacy":{"name":"Pharmacie Foum El Oued","hours":"9h–20h","phone":""}}','approved',4.5,14),
('Sidi','Camp de la Lagune','Bungalows face à la lagune de Dakhla, paradis du kite et du calme.','dakhla','Oued Ed-Dahab','El Argoub','El Argoub',23.6100,-15.8700,550,2,4,'{/images/house-tent.jpg,/images/region-dakhla.jpg}','{wifi,breakfast,dinner,parking,view_sea,view_desert}','[{"id":"surf","price":400},{"id":"fishing","price":300},{"id":"desert_night","price":500}]','Dakhla',40,'{"hospital":{"name":"Hôpital régional de Dakhla","address":"Dakhla","distance_km":40,"phone":""},"pharmacy":{"name":"Pharmacie El Argoub","hours":"9h–20h","phone":""}}','approved',4.8,73);

create or replace function public.houses_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.rating := 0; new.reviews_count := 0; new.owner_id := auth.uid();
  else
    new.status := old.status; new.owner_id := old.owner_id; new.rating := old.rating; new.reviews_count := old.reviews_count;
  end if;
  return new;
end $$;
create trigger houses_guard_trg before insert or update on public.houses for each row execute function public.houses_guard();

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references public.houses(id) on delete cascade,
  tourist_id uuid not null,
  check_in date not null,
  check_out date not null,
  guests integer not null default 1,
  activity_ids text[] not null default '{}',
  nights integer not null default 1,
  total_amount integer not null default 0,
  commission_amount integer not null default 0,
  status text not null default 'pending',
  payment_method text,
  payment_status text not null default 'unpaid',
  contact_name text not null default '',
  contact_phone text,
  contact_email text,
  created_at timestamptz not null default now()
);
create index bookings_house_idx on public.bookings (house_id, created_at desc);
create index bookings_tourist_idx on public.bookings (tourist_id, created_at desc);
grant select, insert, update on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;
create policy "Participants read bookings" on public.bookings for select to authenticated
  using (tourist_id = (select auth.uid())
    or house_id in (select id from public.houses where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Tourists create bookings" on public.bookings for insert to authenticated with check (tourist_id = (select auth.uid()));
create policy "Participants update bookings" on public.bookings for update to authenticated
  using (tourist_id = (select auth.uid())
    or house_id in (select id from public.houses where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.bookings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare h public.houses; act integer;
begin
  if tg_op = 'INSERT' then
    select * into h from public.houses where id = new.house_id;
    if h.id is null or h.status <> 'approved' then raise exception 'Maison indisponible'; end if;
    if new.check_out <= new.check_in then raise exception 'Dates invalides'; end if;
    if new.guests < 1 or new.guests > h.max_guests then raise exception 'Nombre de voyageurs invalide'; end if;
    new.nights := new.check_out - new.check_in;
    select coalesce(sum((a->>'price')::int), 0) into act
      from jsonb_array_elements(h.activities) a where a->>'id' = any(new.activity_ids);
    new.total_amount := new.nights * h.price_per_night + act * new.guests;
    new.commission_amount := round(new.total_amount * 0.10);
    if auth.uid() is not null then
      new.tourist_id := auth.uid(); new.status := 'pending'; new.payment_status := 'unpaid';
    end if;
  elsif auth.uid() is not null then
    new.house_id := old.house_id; new.tourist_id := old.tourist_id; new.check_in := old.check_in; new.check_out := old.check_out;
    new.guests := old.guests; new.activity_ids := old.activity_ids; new.nights := old.nights;
    new.total_amount := old.total_amount; new.commission_amount := old.commission_amount; new.payment_status := old.payment_status;
    if new.status not in ('pending','confirmed','cancelled') then raise exception 'Statut invalide'; end if;
    if new.status = 'confirmed' and old.status <> 'confirmed'
       and not public.has_role(auth.uid(), 'admin')
       and not exists (select 1 from public.houses where id = old.house_id and owner_id = auth.uid()) then
      raise exception 'Seul le propriétaire peut confirmer';
    end if;
  end if;
  return new;
end $$;
create trigger bookings_guard_trg before insert or update on public.bookings for each row execute function public.bookings_guard();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sender_id uuid not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index messages_booking_idx on public.messages (booking_id, created_at);
grant select, insert on public.messages to authenticated;
grant all on public.messages to service_role;
alter table public.messages enable row level security;
create policy "Participants read messages" on public.messages for select to authenticated
  using (booking_id in (select id from public.bookings));
create policy "Participants send messages" on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and booking_id in (select id from public.bookings));

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  plan text not null,
  price_dh integer not null default 0,
  status text not null default 'pending',
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "Read own subscription or admin" on public.subscriptions for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Owners choose a plan" on public.subscriptions for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owners change their plan" on public.subscriptions for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create or replace function public.subscriptions_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.plan not in ('basic','pro','vip') then raise exception 'Formule inconnue'; end if;
  new.price_dh := case new.plan when 'basic' then 99 when 'pro' then 199 else 399 end;
  if auth.uid() is null then return new; end if;
  if tg_op = 'INSERT' then
    new.owner_id := auth.uid(); new.status := 'pending'; new.current_period_end := null;
  else
    new.owner_id := old.owner_id; new.current_period_end := old.current_period_end;
    new.status := case when new.plan = old.plan then old.status else 'pending' end;
  end if;
  return new;
end $$;
create trigger subscriptions_guard_trg before insert or update on public.subscriptions for each row execute function public.subscriptions_guard();

revoke execute on function public.houses_guard() from public, anon, authenticated;
revoke execute on function public.bookings_guard() from public, anon, authenticated;
revoke execute on function public.subscriptions_guard() from public, anon, authenticated;

create or replace function public.admin_stats() returns json
language sql stable security invoker set search_path = public as $$
  select json_build_object(
    'houses', (select count(*) from public.houses),
    'pending', (select count(*) from public.houses where status = 'pending'),
    'bookings', (select count(*) from public.bookings),
    'revenue', (select coalesce(sum(total_amount),0) from public.bookings where status <> 'cancelled'),
    'commission', (select coalesce(sum(commission_amount),0) from public.bookings where status <> 'cancelled'),
    'subscriptions', (select count(*) from public.subscriptions where status = 'active'))
$$;
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;