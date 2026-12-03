import { neon } from "@neondatabase/serverless";

let client, ready;
export const db = () => (client ??= neon(process.env.DATABASE_URL));

// Tự tạo bảng ở lần chạy đầu tiên.
export async function ensureSchema() {
  ready ??= db()`create table if not exists videos (
    id serial primary key,
    mode text,
    topic jsonb,
    script jsonb,
    props jsonb,
    status text not null default 'scripted',
    error text,
    created_at timestamptz not null default now()
  )`;
  await ready;
}
