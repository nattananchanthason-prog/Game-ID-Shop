/**
 * @file layout.tsx (app/layout.tsx)
 * @description ไฟล์โครงสร้างหลักระดับรากของแอปพลิเคชัน (Root Layout) ใน Next.js App Router
 * ทำหน้าที่กำหนดโครงสร้าง HTML พื้นฐาน ค่า Metadata สำหรับ SEO โหลดสไตล์ชีตส่วนกลาง (Global CSS)
 * และครอบทั้งแอปพลิเคชันด้วย `AuthProvider` รวมถึงแสดงแถบนำทาง `Navbar` ร่วมกันในทุกหน้า
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. โครงสร้างหลักของทุกหน้า (Global Application Shell): เป็นไฟล์บังคับของ Next.js App Router ที่ครอบทุกเส้นทาง (Routes) ช่วยให้ไม่ต้องเขียนแท็ก `<html>`, `<body>` หรือวาง `Navbar` ซ้ำในแต่ละหน้า
 * 2. กระจายสถานะผู้ใช้งานทั่วทั้งแอป (Global Auth Context Wrapper): ครอบ `children` ทั้งหมดด้วย `<AuthProvider>` ทำให้ทุกหน้าและทุกคอมโพเนนต์สามารถเรียกใช้ `useAuth()` ได้อย่างปลอดภัย
 * 3. ตั้งค่า SEO และสไตล์เริ่มต้น (Metadata & Global Styles): กำหนดชื่อเว็บไซต์ คำอธิบาย และโหลดไฟล์ CSS หลัก (`globals.css`) ตั้งแต่เริ่มโหลดแอปพลิเคชัน
 */

// 1. นำเข้าประเภทข้อมูล Metadata, คอมโพเนนต์แถบนำทาง Navbar, ตัวจัดการสิทธิ์ AuthProvider และไฟล์สไตล์หลัก
import type { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { AuthProvider } from '@/context/AuthContext';
import './globals.css';

// 2. กำหนดข้อมูลพื้นฐานของเว็บไซต์สำหรับแสดงบนแท็บเบราว์เซอร์และระบบค้นหา (SEO Metadata)
export const metadata: Metadata = {
  title: 'Astral Game Shop',
  description: 'แพลตฟอร์มซื้อขายไอดีเกมปลอดภัย',
};

/**
 * คอมโพเนนต์โครงสร้างหลักของแอปพลิเคชัน (Root Layout)
 * @param children เนื้อหาของแต่ละหน้า (Page) ที่จะถูกนำมาแสดงผลภายในโครงสร้างหลักนี้
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // 3. กำหนดภาษาหลักของเอกสาร HTML เป็นภาษาไทย (`th`)
    <html lang="th">
      <body>
        {/* 4. ครอบทั้งแอปพลิเคชันด้วย AuthProvider เพื่อให้ทุกส่วนเข้าถึงข้อมูลผู้ใช้งานได้ */}
        <AuthProvider>
          {/* 5. แสดงแถบเมนูนำทางด้านบนค้างไว้ในทุกหน้าของเว็บไซต์ */}
          <Navbar />

          {/* 6. พื้นที่แสดงเนื้อหาหลักของแต่ละหน้า ภายใต้กรอบความกว้างมาตรฐาน (container) */}
          <main className="container">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
