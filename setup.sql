create table items(user_id uuid references auth.users default auth.uid(), id text, doc jsonb not null, primary key(user_id,id));
alter table items enable row level security;
create policy own on items for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
insert into storage.buckets(id,name,public) values('photos','photos',false);
create policy own_photos on storage.objects for all to authenticated
 using (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text)
 with check (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
