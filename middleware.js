import { NextResponse } from "next/server";

// Khóa toàn bộ site bằng mật khẩu (HTTP Basic). Chưa đặt ADMIN_PASSWORD thì từ chối hết.
export function middleware(req) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return new NextResponse("Chưa cấu hình ADMIN_PASSWORD", { status: 503 });
  const h = req.headers.get("authorization") || "";
  if (h.startsWith("Basic ")) {
    const dec = atob(h.slice(6));
    if (dec.slice(dec.indexOf(":") + 1) === pw) return NextResponse.next();
  }
  return new NextResponse("Cần đăng nhập", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Cu Khoa Hoc"' } });
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
