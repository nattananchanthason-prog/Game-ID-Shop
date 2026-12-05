/**
 * @file auth.middleware.ts
 * @description ไฟล์ Middleware สำหรับตรวจสอบสิทธิ์การเข้าถึง (Authentication Guard)
 * ทำหน้าที่ดักจับ Request ที่เข้ามาในเส้นทาง (Route) ที่ต้องเข้าสู่ระบบก่อนใช้งาน
 * โดยจะดึง JWT Token จาก Cookie มาตรวจสอบความถูกต้อง หากผ่านจะแนบข้อมูลผู้ใช้ลงใน `req.user` แล้วส่งต่อไปยัง Controller
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ด่านหน้าป้องกันความปลอดภัย (Security Gatekeeper): ป้องกันไม่ให้ผู้ที่ยังไม่เข้าสู่ระบบ หรือผู้ที่มี Token ปลอม/หมดอายุ เข้าถึงข้อมูลสำคัญและ API ส่วนตัวได้
 * 2. ลดการเขียนโค้ดตรวจสอบซ้ำซ้อน (DRY Principle): เพียงแค่นำ `requireAuth` ไปแปะคั่นหน้า Route ที่ต้องการ ก็สามารถป้องกันสิทธิ์ได้ทันทีโดยไม่ต้องเขียนโค้ดเช็ก Token ซ้ำในทุก Controller
 * 3. เตรียมข้อมูลผู้ใช้ให้พร้อมใช้งาน (Request Enrichment): แปลง Token ให้กลายเป็นข้อมูล `req.user` (userId และ role) ทำให้ Controller ปลายทางรู้ทันทีว่าใครกำลังเรียกใช้งาน API
 */

// 1. นำเข้า Type พื้นฐานของ Express และ authService สำหรับตรวจสอบความถูกต้องของ Token
import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';

/**
 * Middleware บังคับตรวจสอบการเข้าสู่ระบบ (Authentication)
 * ใช้คั่นกลางก่อนเข้าถึง Controller ที่ต้องการปกป้องสิทธิ์
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
    // 1. ดึง JWT Token ออกมาจาก Cookie ที่ชื่อว่า `access_token` (ต้องติดตั้ง cookie-parser ใน app.ts ด้วย)
    const token = req.cookies?.access_token;

    // 2. หากไม่พบ Token แสดงว่าผู้ใช้ยังไม่ได้เข้าสู่ระบบ ให้ปฏิเสธการเข้าถึงทันทีด้วยรหัส 401 (Unauthorized)
    if (!token) {
        res.status(401).json({ message: 'Unauthorized: No session token provided' });
        return;
    }

    try {
        // 3. ส่ง Token ไปให้ authService ตรวจสอบลายเซ็น (Signature) และวันหมดอายุ
        const payload = authService.verifyAccessToken(token);

        // 4. หาก Token ถูกต้อง ให้บันทึกข้อมูลผู้ใช้ (userId, role) ลงใน `req.user` เพื่อให้ฟังก์ชันถัดไปนำไปใช้งานต่อ
        req.user = payload;

        // 5. อนุญาตให้ Request ผ่านด่านนี้ไปยัง Middleware ถัดไปหรือ Controller ปลายทาง
        next();
    } catch {
        // 6. หาก Token ถูกปลอมแปลง รูปแบบไม่ถูกต้อง หรือหมดอายุแล้ว ให้ส่งสถานะ 401 กลับไปทันที
        res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
    }
}
