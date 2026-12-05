/**
 * @file api.ts
 * @description ไฟล์ศูนย์กลางสำหรับติดต่อสื่อสารกับ Backend API ในส่วนของการยืนยันตัวตน (Authentication API Client)
 * ทำหน้าที่เก็บค่า URL หลักของเซิร์ฟเวอร์ และรวบรวมฟังก์ชันสำหรับดึงข้อมูลผู้ใช้งานปัจจุบัน รวมถึงการออกจากระบบ
 * โดยจัดการเรื่องการแนบ Cookie (`credentials: 'include'`) และป้องกันการแคชข้อมูลเก่าให้อัตโนมัติ
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ศูนย์รวม Endpoint (Centralized API Configuration): รวบรวมลิงก์ API ไว้ในที่เดียว หากมีการเปลี่ยนโดเมนหรือพอร์ตของเซิร์ฟเวอร์ในอนาคต สามารถแก้ไขได้ที่จุดเดียว
 * 2. จัดการ Session และความปลอดภัย (Session & Cookie Handling): ตั้งค่า `credentials: 'include'` เพื่อให้เบราว์เซอร์ส่ง HttpOnly Cookie แนบไปยืนยันตัวตนกับ Backend ได้อย่างถูกต้อง
 * 3. แยกส่วนการดึงข้อมูลออกจาก UI (Separation of Concerns): ทำให้ Component ฝั่ง Frontend เรียกใช้งานฟังก์ชันได้ทันทีโดยไม่ต้องเขียนคำสั่ง `fetch` ซ้ำซ้อน
 */

// 1. นำเข้าโครงสร้างข้อมูล User เพื่อใช้ตรวจสอบประเภทข้อมูลที่ได้รับกลับมาจาก API
import { User } from '@/types/auth';

// 2. กำหนด URL หลักของ Backend API (ดึงจาก Environment Variable หากไม่มีให้ใช้ localhost:4000 เป็นค่าเริ่มต้น)
export const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// 3. ลิงก์ Endpoint สำหรับส่งผู้ใช้งานไปเข้าสู่ระบบด้วยบัญชี Google (Google OAuth Flow)
export const GOOGLE_LOGIN_URL = `${API_BASE_URL}/api/auth/google`;

/**
 * ฟังก์ชันสำหรับดึงข้อมูลโปรไฟล์ของผู้ใช้งานที่กำลังเข้าสู่ระบบอยู่ในปัจจุบัน
 * @returns ข้อมูล Object ของ User หากเข้าสู่ระบบอยู่ หรือ null หากยังไม่เข้าสู่ระบบ / Session หมดอายุ
 */
export async function fetchCurrentUser(): Promise<User | null> {
    try {
        // 1. ส่ง Request ไปตรวจสอบสิทธิ์ที่ Endpoint `/api/auth/me`
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
            method: 'GET',
            credentials: 'include', // บังคับแนบ Cookie (Session/JWT) ไปกับ Request ข้ามโดเมน
            cache: 'no-store',      // ป้องกัน Next.js แคชข้อมูลเก่า เพื่อให้ได้สถานะการล็อกอินที่สดใหม่เสมอ
        });

        // 2. หากสถานะไม่ใช่ 200 OK (เช่น 401 Unauthorized) ให้ถือว่าไม่ได้ล็อกอินและคืนค่า null
        if (!response.ok) {
            return null;
        }

        // 3. แปลงผลลัพธ์ JSON เป็นโครงสร้างข้อมูลที่กำหนดไว้ และส่งคืนเฉพาะข้อมูลของ user
        const data = (await response.json()) as { user: User };
        return data.user;
    } catch {
        // 4. กรณีเครือข่ายมีปัญหาหรือเซิร์ฟเวอร์ล่ม ให้คืนค่า null เพื่อไม่ให้หน้าเว็บพัง (Graceful Fallback)
        return null;
    }
}

/**
 * ฟังก์ชันสำหรับสั่งออกจากระบบ (Logout) และล้าง Session ฝั่งเซิร์ฟเวอร์
 * @throws Error หากเซิร์ฟเวอร์ไม่สามารถดำเนินการออกจากระบบได้สำเร็จ
 */
export async function logoutUser(): Promise<void> {
    // 1. ส่งคำสั่ง POST ไปยัง `/api/auth/logout` พร้อมแนบ Cookie เพื่อให้ Backend ลบ Session ทิ้ง
    const response = await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
    });

    // 2. ตรวจสอบผลลัพธ์ หากไม่สำเร็จให้โยน Error ออกไปเพื่อให้หน้า UI แจ้งเตือนผู้ใช้งาน
    if (!response.ok) {
        throw new Error('ออกจากระบบไม่สำเร็จ');
    }
}
