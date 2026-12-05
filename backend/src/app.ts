/**
 * @file app.ts
 * @description ไฟล์ตั้งค่าหลักของแอปพลิเคชัน Express (Express Application Setup)
 * ทำหน้าที่ประกอบร่าง Middleware พื้นฐานทั้งหมดเข้าด้วยกัน (CORS, JSON Parser, Cookie Parser),
 * เชื่อมต่อเส้นทาง API ย่อย (Routes) และกำหนดตัวจัดการ Error ส่วนกลาง (Global Error Handler) ก่อนส่งออกไปให้ไฟล์ `server.ts` สั่งรัน
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ศูนย์กลางการตั้งค่าท่อส่งข้อมูล (Middleware Pipeline): กำหนดลำดับการกรองและแปลงข้อมูลทุก Request ที่วิ่งเข้าสู่ระบบ ตั้งแต่การอนุญาตข้ามโดเมน (CORS) การอ่าน JSON ไปจนถึงการแกะ Cookie
 * 2. หัวใจของการรับ-ส่ง Cookie ข้ามพอร์ต (Cross-Origin Cookie Support): การตั้งค่า `credentials: true` ใน CORS คู่กับ `cookieParser()` ทำให้ Frontend (เช่น พอร์ต 3000) สามารถส่งและรับ `httpOnly` Cookie จาก Backend (พอร์ต 4000) ได้อย่างปลอดภัย
 * 3. เกราะป้องกันเซิร์ฟเวอร์ล่ม (Global Error Boundary): มีตัวดักจับ Error ระดับบนสุด ช่วยให้เมื่อเกิดข้อผิดพลาดที่ไม่คาดคิด เซิร์ฟเวอร์จะตอบกลับสถานะ 500 อย่างสุภาพโดยไม่แครชดับไปทั้งระบบ
 */

// 1. นำเข้าไลบรารีหลักของ Express, Middleware เสริม และไฟล์ตั้งค่าในโปรเจกต์
import cookieParser from 'cookie-parser';                         // สำหรับแปลง Cookie จาก Header ให้กลายเป็น Object `req.cookies`
import cors from 'cors';                                         // สำหรับจัดการสิทธิ์การเรียกใช้งาน API ข้ามโดเมน/พอร์ต (Cross-Origin)
import express, { NextFunction, Request, Response } from 'express';
import { env } from './config/env';                              // ค่าตัวแปรสภาพแวดล้อมที่ผ่านการตรวจสอบแล้ว
import authRoutes from './routes/auth.routes';                   // กลุ่มเส้นทาง API ของระบบยืนยันตัวตน

// 2. สร้าง Instance หลักของแอปพลิเคชัน Express
const app = express();

// 3. ตั้งค่า Global Middlewares (ลำดับการวางตรงนี้สำคัญมาก ต้องวางไว้ก่อน Routes เสมอ)
// 3.1 ตั้งค่า CORS: อนุญาตเฉพาะเว็บ Frontend ของเราเท่านั้นที่เรียก API นี้ได้ และอนุญาตให้แนบ Cookie (credentials) มาด้วย
app.use(
    cors({
        origin: env.FRONTEND_URL,
        credentials: true,
    })
);

// 3.2 แปลงข้อมูล Request Body ที่ส่งมาในรูปแบบ JSON ให้กลายเป็น Object ใน `req.body`
app.use(express.json());

// 3.3 แกะข้อมูล Cookie ที่เบราว์เซอร์แนบมากับ Request เพื่อให้ `requireAuth` และ `authController` อ่านค่า `req.cookies` ได้
app.use(cookieParser());

// 4. เส้นทางตรวจสอบสถานะเซิร์ฟเวอร์ (Health Check Endpoint)
// ใช้สำหรับให้ระบบ Monitoring หรือตัวเราเองเช็กว่า API ยังทำงานปกติอยู่หรือไม่
app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'astral-game-shop-api' });
});

// 5. เชื่อมต่อกลุ่มเส้นทาง API หลัก (Mounting Routes)
// ทุกเส้นทางใน `authRoutes` จะขึ้นต้นด้วย `/api/auth` (เช่น `/api/auth/google`, `/api/auth/me`)
app.use('/api/auth', authRoutes);

// 6. ตัวจัดการ Error ส่วนกลาง (Global Error Handler) - ต้องวางไว้ล่างสุดต่อจาก Routes ทั้งหมด
// คอยดักจับ Error ที่หลุดรอดมาจากส่วนต่างๆ เพื่อบันทึก Log และส่งสถานะ 500 กลับไปโดยไม่เปิดเผยข้อมูลลับของระบบให้ผู้ใช้เห็น
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled server error:', err);
    res.status(500).json({ message: 'Internal server error' });
});

// 7. ส่งออก `app` เพื่อให้ไฟล์ `server.ts` นำไปสั่งเปิดพอร์ต (app.listen) หรือนำไปใช้เขียน Automated Test ได้ง่าย
export default app;
