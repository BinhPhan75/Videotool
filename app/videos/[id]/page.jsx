import Link from "next/link";
import { notFound } from "next/navigation";
import { db, ensureSchema } from "@/lib/db";
import Studio from "./Studio";

export const dynamic = "force-dynamic";

export default async function VideoPage({ params, searchParams }) {
  const { id } = await params;
  const { tab } = await searchParams;
  await ensureSchema();
  const [v] = await db()`select id, status, script, props, error from videos where id = ${id}`;
  if (!v) notFound();
  return (
    <>
      <p><Link href="/">← Danh sách</Link></p>
      <Studio video={v} tab={tab} />
    </>
  );
}
