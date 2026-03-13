-- Run this in your Supabase SQL editor

create table if not exists contacts (
  id text primary key,
  name text not null,
  title text,
  company text,
  email text,
  phone text,
  linked_in text,
  location text,
  category text default 'other',
  deal_stage text default 'None',
  revenue text,
  priority text default 'medium',
  tags text[] default '{}',
  notes text,
  interactions jsonb default '[]',
  connected_date date,
  last_contact date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Auto-update updated_at
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger contacts_updated_at
  before update on contacts
  for each row execute function update_updated_at();

-- Enable Row Level Security (open access - add auth later if needed)
alter table contacts enable row level security;

create policy "Allow all operations" on contacts
  for all using (true) with check (true);
