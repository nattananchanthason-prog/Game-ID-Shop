/**
 * @file page.tsx (app/login/page.tsx)
 * @description ไฟล์หน้าจอเข้าสู่ระบบ (Login Page) ของแอปพลิเคชัน
 * ทำหน้าที่แสดงหน้าต่างให้ผู้ใช้งานกดเข้าสู่ระบบผ่าน Google OAuth พร้อมตรวจสอบรหัสข้อผิดพลาด (Error Query Params)
 * ที่ถูกส่งกลับมาจาก Backend และดีดกลับหน้าหลักอัตโนมัติหากผู้ใช้งานได้เข้าสู่ระบบอยู่แล้ว
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ประตูต้อนรับผู้ใช้งาน (Authentication Gateway): เป็นหน้าหลักสำหรับเริ่มต้นกระบวนการยืนยันตัวตนของระบบ
 * 2. แปลรหัสข้อผิดพลาดให้เข้าใจง่าย (User-Friendly Error Handling): แปลง Query String `?error=...` จากกระบวนการ OAuth ให้เป็นข้อความภาษาไทยที่ชัดเจน เพื่อลดความสับสนของผู้ใช้
 * 3. ป้องกันการเข้าหน้า Login ซ้ำซ้อน (Authenticated Route Guard): หากตรวจพบว่ามี Session ล็อกอินอยู่แล้ว จะเปลี่ยนเส้นทาง (`router.replace('/')`) กลับหน้าแรกทันที
 * 4. รองรับการ Build ของ Next.js (Suspense Boundary): ครอบคอมโพเนนต์ที่ใช้ `useSearchParams()` ด้วย `<Suspense>` เพื่อป้องกัน Error ระหว่างการทำ Static Generation ตอน Build
 */

// 1. ระบุ Directive `'use client'` เนื่องจากมีการใช้ Hooks ฝั่ง Client (`useEffect`, `useRouter`, `useSearchParams`)
'use client';

// 2. นำเข้าเครื่องมือจัดการ Lifecycle และ Suspense จาก React, ตัวจัดการเส้นทางจาก Next.js, ปุ่มล็อกอิน และ AuthContext
import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GoogleLoginButton } from '@/components/GoogleLoginButton';
import { useAuth } from '@/context/AuthContext';

// 3. พจนานุกรมแปลงรหัสข้อผิดพลาด (Error Code) จาก Backend OAuth Callback เป็นข้อความภาษาไทยที่เข้าใจง่าย
const ERROR_MESSAGES: Record<string, string> = {
    invalid_oauth_state:
        'เซสชันการยืนยันตัวตนหมดอายุหรือไม่ถูกต้อง กรุณากดเข้าสู่ระบบใหม่อีกครั้ง',
    oauth_failed:
        'ไม่สามารถเชื่อมต่อกับบัญชี Google ได้ กรุณาลองใหม่อีกครั้ง',
};

/**
 * คอมโพเนนต์เนื้อหาหลักของหน้าเข้าสู่ระบบ (แยกออกมาเพื่อให้อยู่ภายใต้ `<Suspense>`)
 */
function LoginContent() {
    // 1. ดึงสถานะผู้ใช้งานปัจจุบัน ตัวจัดการเส้นทาง และค่า Query Parameter จาก URL
    const { user, isLoading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const errorCode = searchParams.get('error');

    // 2. ตรวจสอบสิทธิ์อัตโนมัติ: หากโหลดข้อมูลเสร็จแล้วพบว่าล็อกอินอยู่ ให้ส่งกลับหน้าแรกทันที (ใช้ replace เพื่อไม่ให้กดปุ่ม Back กลับมาหน้านี้ได้)
    useEffect(() => {
        if (!isLoading && user) {
            router.replace('/');
        }
    }, [isLoading, user, router]);

    // 3. ตรวจสอบและแปลงรหัสข้อผิดพลาดจาก URL (ถ้ามี) ให้เป็นข้อความแจ้งเตือน
    const errorMessage = errorCode
        ? ERROR_MESSAGES[errorCode] || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ'
        : null;

    return (
        <div className="login-wrapper">
            <div className="card login-card">
                {/* 4. ส่วนหัวข้อและคำอธิบายหน้าเข้าสู่ระบบ */}
                <div className="login-header">
                    <h1>เข้าสู่ระบบ</h1>
                    <p className="text-muted">
                        เข้าสู่ระบบ Astral Game Shop ด้วยบัญชี Google ของคุณเพื่อดำเนินการต่อ
                    </p>
                </div>

                {/* 5. กล่องแจ้งเตือนข้อผิดพลาด (จะแสดงผลเฉพาะเมื่อมี errorCode ส่งมากับ URL) */}
                {errorMessage && <div className="alert-error">{errorMessage}</div>}

                {/* 6. ปุ่มกดสำหรับเริ่มกระบวนการเข้าสู่ระบบด้วย Google */}
                <GoogleLoginButton label="ดำเนินการต่อด้วย Google" />
            </div>
        </div>
    );
}

/**
 * คอมโพเนนต์หลักของหน้า Login Page (Export Default สำหรับ Next.js App Router)
 */
export default function LoginPage() {
    return (
        // ครอบด้วย Suspense เพื่อรองรับการทำงานของ `useSearchParams()` ในฝั่ง Client
        <Suspense
            fallback={
                <div className="login-wrapper">
                    <p className="text-muted">กำลังโหลด...</p>
                </div>
            }
        >
            <LoginContent />
        </Suspense>
    );
}
