import Link from "next/link";
import { notFound } from "next/navigation";
import { db, ensureSchema } from "@/lib/db";
import Review from "./Review";

export const dynamic = "force-dynamic";

export default async function VideoPage({ params }) {
  const { id } = await params;
  await ensureSchema();
  const [v] = await db()`select id, status, script, props, error from videos where id = ${id}`;
  if (!v) notFound();
  return (
    <>
      <p><Link href="/">← Danh sách</Link></p>
      <Review video={v} />
    </>
  );
}
