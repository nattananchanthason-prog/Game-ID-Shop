/**
 * @file page.tsx (app/page.tsx)
 * @description ไฟล์หน้าแรกของเว็บไซต์ (Home Page / Landing Page)
 * ทำหน้าที่เป็นหน้าหลักต้อนรับผู้ใช้งานและแสดงผลสถานะของระบบยืนยันตัวตน (Authentication Status)
 * โดยจะสลับการแสดงผลระหว่างหน้าต่างข้อมูลบัญชีผู้ใช้งาน (หากเข้าสู่ระบบแล้ว) กับปุ่มเชิญชวนให้เข้าสู่ระบบ (หากยังเป็นผู้เยี่ยมชม)
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. หน้าต่างแรกของแอปพลิเคชัน (Main Entry View): เป็นจุดเริ่มต้นที่ผู้ใช้งานมองเห็นเมื่อเข้าสู่เว็บไซต์หลัก (`/`)
 * 2. ตรวจสอบและแสดงผลข้อมูล Session (Session Verification Display): แสดงข้อมูลจริงที่ดึงมาจากฐานข้อมูล PostgreSQL ผ่าน HttpOnly Cookie เพื่อยืนยันว่าระบบ Auth ทำงานครบวงจร
 * 3. รองรับผู้ใช้งานทุกสถานะ (Adaptive Guest/User UI): แยกประสบการณ์การใช้งานชัดเจนระหว่างผู้ที่ล็อกอินแล้วและผู้เยี่ยมชมทั่วไป (Guest) พร้อมทางลัดเข้าสู่ระบบทันที
 */

// 1. ระบุ Directive `'use client'` เนื่องจากมีการใช้งาน Custom Hook `useAuth()` เพื่ออ่านสถานะการล็อกอินฝั่ง Client
'use client';

// 2. นำเข้าคอมโพเนนต์ Link ของ Next.js, ปุ่มเข้าสู่ระบบด้วย Google และ Hook จัดการสถานะผู้ใช้งาน
import Link from 'next/link';
import { GoogleLoginButton } from '@/components/GoogleLoginButton';
import { useAuth } from '@/context/AuthContext';

/**
 * คอมโพเนนต์หลักของหน้าแรก (Home Page)
 */
export default function HomePage() {
  // 1. ดึงข้อมูลผู้ใช้งานปัจจุบันและสถานะการโหลดจาก AuthContext
  const { user, isLoading } = useAuth();

  // 2. สถานะกำลังโหลด: แสดงข้อความรอระหว่างที่ระบบกำลังตรวจสอบ Cookie กับ Backend
  if (isLoading) {
    return (
      <section className="hero">
        <p className="text-muted">กำลังโหลดข้อมูลบัญชี...</p>
      </section>
    );
  }

  return (
    <section className="hero">
      <div className="card profile-card">
        {/* 3. ส่วนหัวข้อหลักและป้ายสถานะของระบบ */}
        <span className="pill">ระบบยืนยันตัวตนพร้อมใช้งาน</span>
        <h1>Astral Game Shop</h1>

        {/* 4. แยกการแสดงผลตามสถานะการเข้าสู่ระบบ */}
        {user ? (
          // กรณีที่ 1: เข้าสู่ระบบแล้ว -> แสดงตารางข้อมูลโปรไฟล์ที่ดึงมาจากฐานข้อมูล
          <div className="profile-details">
            <p className="text-muted">
              เข้าสู่ระบบสำเร็จ ข้อมูลด้านล่างถูกดึงมาจากฐานข้อมูล PostgreSQL ผ่าน HttpOnly Cookie
            </p>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">ชื่อผู้ใช้</span>
                <span className="info-value">{user.name}</span>
              </div>
              <div className="info-item">
                <span className="info-label">อีเมล</span>
                <span className="info-value">{user.email}</span>
              </div>
              <div className="info-item">
                <span className="info-label">สิทธิ์การใช้งาน (Role)</span>
                <span className="info-value">{user.role}</span>
              </div>
              <div className="info-item">
                <span className="info-label">รหัสอ้างอิง (User ID)</span>
                <span className="info-value mono">{user.id}</span>
              </div>
            </div>
          </div>
        ) : (
          // กรณีที่ 2: ยังไม่ได้เข้าสู่ระบบ (Guest) -> แสดงปุ่มล็อกอินด้วย Google และลิงก์ไปหน้า Login
          <div className="guest-box">
            <p className="text-muted">
              คุณยังไม่ได้เข้าสู่ระบบ กดปุ่มด้านล่างเพื่อทดสอบการยืนยันตัวตนผ่าน Google
            </p>
            <div className="guest-actions">
              <GoogleLoginButton />
              <Link href="/login" className="btn-outline">
                ไปที่หน้า Login
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
