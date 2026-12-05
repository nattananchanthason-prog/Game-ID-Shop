/**
 * @file auth.routes.ts
 * @description ไฟล์กำหนดเส้นทาง API (Routing) สำหรับระบบยืนยันตัวตน (Authentication)
 * ทำหน้าที่จับคู่ URL Endpoint และ HTTP Method (GET, POST) ให้วิ่งไปทำงานที่ฟังก์ชันใน `authController`
 * พร้อมระบุว่าเส้นทางไหนต้องผ่านด่านตรวจสอบสิทธิ์ (`requireAuth`) ก่อนเข้าใช้งาน
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. แผนที่นำทางของระบบ Auth (API Endpoint Map): รวมศูนย์ URL ทั้งหมดที่เกี่ยวกับการล็อกอินและจัดการเซสชันไว้ในที่เดียว ทำให้ง่ายต่อการไล่ดูโครงสร้าง API ทั้งหมด
 * 2. กำหนดขอบเขตความปลอดภัยรายเส้นทาง (Route-Level Protection): ควบคุมได้อย่างแม่นยำว่าเส้นทางไหนเปิดเป็นสาธารณะ (เช่น `/google`) และเส้นทางไหนต้องล็อกอินก่อนเท่านั้น (เช่น `/me`)
 * 3. แยกส่วนการจัดการเส้นทางออกจากไฟล์หลัก (Modular Routing): ช่วยให้ไฟล์หลักอย่าง `app.ts` ไม่รกและดูแลรักษาง่ายเมื่อโปรเจกต์ขยายใหญ่ขึ้น
 */

// 1. นำเข้า Router จาก Express, Controller และ Middleware ที่เกี่ยวข้อง
import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth.middleware';

// 2. สร้างตัวจัดการเส้นทางย่อย (Sub-router) สำหรับกลุ่ม API ของ Auth
const router = Router();

// 3. เส้นทางสาธารณะ (Public Routes): ผู้ใช้ที่ยังไม่ล็อกอินสามารถเรียกใช้งานได้
// [GET /auth/google] เริ่มต้นพาผู้ใช้กระโดดไปหน้าล็อกอินของ Google
router.get('/google', authController.googleLogin);

// [GET /auth/google/callback] จุดรับข้อมูลกลับมาจาก Google หลังจากผู้ใช้กดยืนยันตัวตนเสร็จสิ้น
router.get('/google/callback', authController.googleCallback);

// 4. เส้นทางที่ต้องยืนยันตัวตน (Protected Routes): ต้องผ่านด่าน `requireAuth` ก่อนจึงจะเข้าถึงได้
// [GET /auth/me] ดึงข้อมูลโปรไฟล์ของผู้ใช้งานปัจจุบัน (เช็ก Cookie Token -> แนบ req.user -> ส่งข้อมูลกลับ)
router.get('/me', requireAuth, authController.getMe);

// 5. เส้นทางจัดการเซสชัน (Session Management)
// [POST /auth/logout] ออกจากระบบและสั่งล้าง Cookie (ใช้ POST เพื่อป้องกันการถูกหลอกให้กดลิงก์ออกจากระบบผ่านแท็ก <img>)
router.post('/logout', authController.logout);

// 6. ส่งออก router เพื่อนำไปติดตั้งในไฟล์หลัก (เช่น app.use('/api/auth', authRoutes))
export default router;
