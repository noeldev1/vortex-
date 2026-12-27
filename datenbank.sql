create table zeiten (
  liste text not null,
  spieler text not null,
  name text check (char_length(name) <= 16),
  land text check (char_length(land) <= 2),
  zeit double precision not null check (zeit > 10),
  primary key (liste, spieler)
);
alter table zeiten enable row level security;
create policy "lesen" on zeiten for select to anon using (true);
create policy "eintragen" on zeiten for insert to anon with check (true);
create policy "verbessern" on zeiten for update to anon using (true) with check (true);
grant select, insert, update on zeiten to anon;
