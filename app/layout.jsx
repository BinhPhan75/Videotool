import "./globals.css";
export const metadata = { title: "Cú Khoa Học", description: "Tạo video kể chuyện kiến thức" };
export default function RootLayout({ children }) {
  return <html lang="vi"><body><main>{children}</main></body></html>;
}
