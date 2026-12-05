/**
 * @file env.ts
 * @description ไฟล์สำหรับโหลด ตรวจสอบความถูกต้อง และรวมศูนย์การตั้งค่า Environment Variables (.env)
 * โดยจะตรวจสอบตัวแปรที่จำเป็น (Required) ตั้งแต่เริ่มรันแอปพลิเคชัน (Fail-Fast) หากขาดตัวใดตัวหนึ่งระบบจะหยุดทำงานและแจ้ง Error ทันที
 * จากนั้นจะแปลงชนิดข้อมูลและกำหนดค่าเริ่มต้น (Default Values) ก่อนส่งออกเป็น Object `env` เพื่อให้ไฟล์อื่นเรียกใช้งานได้อย่างปลอดภัย
 */

// 1. นำเข้าไลบรารี dotenv สำหรับอ่านค่าจากไฟล์ .env เข้าสู่ process.env ของ Node.js
import dotenv from 'dotenv';

// 2. สั่งให้ dotenv โหลดค่าจากไฟล์ .env ทันทีที่ไฟล์นี้ถูกเรียกใช้งาน
dotenv.config();

// 3. กำหนดรายชื่อตัวแปร Environment ที่ระบบ "ขาดไม่ได้" (ใช้ `as const` เพื่อล็อกค่าให้เป็น Literal Types ที่แก้ไขไม่ได้)
const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GOOGLE_REDIRECT_URI',
] as const;

// 4. วนลูปตรวจสอบว่ามีตัวแปรที่จำเป็นครบทุกตัวหรือไม่
for (const key of requiredEnvVars) {
    // หากตัวแปรใดไม่มีค่า หรือเป็นค่าว่าง ให้โยน Error เพื่อหยุดการรันเซิร์ฟเวอร์ทันที (Fail-Fast)
    if (!process.env[key]) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
}

// 5. รวบรวมค่า Environment ทั้งหมดจัดเก็บเป็น Object `env` และส่งออก (Export) เพื่อใช้ทั่วทั้งโปรเจกต์
export const env = {
    // แปลงค่า PORT เป็นตัวเลข (Number) หากไม่ได้ตั้งค่าไว้ให้ใช้ค่าเริ่มต้นเป็น 4000
    PORT: Number(process.env.PORT) || 4000,
    // สภาพแวดล้อมการรันระบบ (เช่น development, production) ค่าเริ่มต้นคือ 'development'
    NODE_ENV: process.env.NODE_ENV || 'development',
    // URL ของฝั่งหน้าบ้าน (Frontend) สำหรับทำ CORS หรือ Redirect ค่าเริ่มต้นคือ 'http://localhost:3000'
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
    // กุญแจลับสำหรับเข้ารหัส JWT (ใช้ `as string` ได้อย่างมั่นใจเพราะผ่านการเช็กในข้อ 4 มาแล้วว่าไม่เป็น undefined แน่นอน)
    JWT_SECRET: process.env.JWT_SECRET as string,
    // อายุการใช้งานของ Token ค่าเริ่มต้นคือ 7 วัน ('7d')
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    // ข้อมูลยืนยันตัวตนสำหรับระบบ Google OAuth Login
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID as string,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET as string,
    GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI as string,
};
