import Link from "next/link";
import { db, ensureSchema } from "@/lib/db";
import CreateForm from "./CreateForm";

export const dynamic = "force-dynamic";
export const LABEL = { scripted: "Có kịch bản", audio_ready: "Chờ duyệt", approved: "Đã duyệt", rejected: "Từ chối" };

export default async function Home() {
  let rows = [], err = "";
  try {
    await ensureSchema();
    rows = await db()`select id, status, coalesce(script->'meta'->>'title', topic->>'topic') as title, created_at from videos order by id desc limit 50`;
  } catch (e) { err = e.message; }
  return (
    <div className="narrow">
      <h1>Cú Khoa Học</h1>
      <CreateForm />
      <h2>Video đã tạo</h2>
      {err && <p className="err">Không đọc được dữ liệu: {err}</p>}
      {!err && !rows.length && <p className="mut">Chưa có video nào. Bấm "Tạo video" để bắt đầu.</p>}
      {rows.map((r) => (
        <Link key={r.id} href={`/videos/${r.id}`} className="card item">
          <span>{r.title}</span><span className="tag">{LABEL[r.status] || r.status}</span>
        </Link>
      ))}
    </div>
  );
}
