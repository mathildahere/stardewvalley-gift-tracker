-- Run this in Supabase SQL Editor to set up the database schema

create table users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  created_at timestamptz default now()
);

create table tracker_data (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade unique not null,
  data jsonb not null,
  updated_at timestamptz default now()
);

create index idx_tracker_data_user_id on tracker_data(user_id);
