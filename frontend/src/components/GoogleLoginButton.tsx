/**
 * @file GoogleLoginButton.tsx
 * @description คอมโพเนนต์ปุ่มกดสำหรับเริ่มต้นกระบวนการเข้าสู่ระบบด้วยบัญชี Google (Google OAuth Login Button)
 * ทำหน้าที่แสดงปุ่มพร้อมไอคอนโลโก้ Google อย่างเป็นทางการ และนำทางผู้ใช้งาน (Redirect)
 * ไปยัง Endpoint ของ Backend เพื่อเริ่มขั้นตอนการยืนยันตัวตนกับ Google
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. จุดเริ่มต้นการเข้าสู่ระบบ (Authentication Entry Point): เป็นตัวเชื่อมระหว่างหน้าจอ UI ฝั่ง Frontend กับระบบ Google OAuth ฝั่ง Backend ผ่านลิงก์ `GOOGLE_LOGIN_URL`
 * 2. ใช้การเปลี่ยนหน้าเต็มรูปแบบ (Full-Page Redirect): ใช้แท็ก `<a>` แทนการยิง `fetch` เพื่อหลีกเลี่ยงปัญหา CORS และให้เบราว์เซอร์จัดการ Cookie รวมถึง Redirect ไปหน้าล็อกอินของ Google ได้อย่างสมบูรณ์
 * 3. นำกลับมาใช้ใหม่ได้ (Reusable UI Component): รองรับการปรับเปลี่ยนข้อความบนปุ่มผ่าน Prop `label` ทำให้สามารถนำไปวางได้ทั้งหน้า Login และหน้า Register
 */

// 1. นำเข้า URL ปลายทางสำหรับเริ่มต้นกระบวนการ Google OAuth จากไฟล์ตั้งค่า API
import { GOOGLE_LOGIN_URL } from '@/lib/api';

/**
 * โครงสร้าง Props ที่รับเข้ามาเพื่อปรับแต่งการแสดงผลของปุ่ม
 */
interface GoogleLoginButtonProps {
    label?: string; // ข้อความที่ต้องการแสดงบนปุ่ม (ไม่บังคับระบุ หากไม่ใส่จะใช้ค่าเริ่มต้น)
}

/**
 * คอมโพเนนต์ปุ่มเข้าสู่ระบบด้วย Google
 * @param label ข้อความบนปุ่ม (ค่าเริ่มต้นคือ 'เข้าสู่ระบบด้วย Google')
 */
export function GoogleLoginButton({
    label = 'เข้าสู่ระบบด้วย Google',
}: GoogleLoginButtonProps) {
    return (
        // 1. ใช้แท็ก <a> เพื่อสั่งให้เบราว์เซอร์เปลี่ยนหน้าไปยัง Backend OAuth Endpoint โดยตรง
        <a href={GOOGLE_LOGIN_URL} className="google-btn">
            {/* 2. ไอคอนเวกเตอร์ (SVG) โลโก้ Google 4 สีมาตรฐาน (ซ่อนจาก Screen Reader ด้วย aria-hidden เพราะมีข้อความอธิบายกำกับอยู่แล้ว) */}
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.2 7.24 24 12 24Z"
                />
                <path
                    fill="#FBBC05"
                    d="M5.02 14.03c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.17H1.01C.37 7.45 0 8.89 0 10.42s.37 2.97 1.01 4.25l4.01-3.14Z"
                />
                <path
                    fill="#EA4335"
                    d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.98-5.22Z"
                />
            </svg>

            {/* 3. แสดงข้อความปุ่มตามค่า label ที่ส่งเข้ามา */}
            <span>{label}</span>
        </a>
    );
}
