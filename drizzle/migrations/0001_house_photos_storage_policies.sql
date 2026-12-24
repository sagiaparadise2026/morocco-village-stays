create policy "Owners upload house photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'house-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners read own house photos" on storage.objects for select to authenticated
  using (bucket_id = 'house-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners delete own house photos" on storage.objects for delete to authenticated
  using (bucket_id = 'house-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);