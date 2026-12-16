create table if not exists waiting_users (
  session_id text primary key,
  payload jsonb not null,
  started_at timestamptz not null default now(),
  heartbeat_at timestamptz not null default now()
);

create table if not exists chat_rooms (
  id uuid primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 minutes'
);

create table if not exists chat_members (
  room_id uuid references chat_rooms(id) on delete cascade,
  session_id text primary key,
  peer_session_id text not null,
  payload jsonb not null,
  last_seen_at timestamptz not null default now()
);

create table if not exists encrypted_messages (
  id bigserial primary key,
  room_id uuid references chat_rooms(id) on delete cascade,
  sender_id text not null,
  envelope jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists encrypted_messages_room_cursor
  on encrypted_messages(room_id, id);
create index if not exists waiting_users_match
  on waiting_users(started_at, heartbeat_at);

create table if not exists quiz_sessions (
  room_id uuid primary key references chat_rooms(id) on delete cascade,
  tracks jsonb not null
);

create table if not exists rate_limits (
  session_id text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  last_message_at timestamptz
);
