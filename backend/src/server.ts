/**
 * @file server.ts
 * @description ไฟล์จุดเริ่มต้นหลักของแอปพลิเคชันฝั่ง Backend (Application Entry Point)
 * ทำหน้าที่เริ่มกระบวนการบูตระบบ (Bootstrap) โดยการทดสอบเชื่อมต่อฐานข้อมูล PostgreSQL ผ่าน Prisma ก่อน
 * หากเชื่อมต่อสำเร็จจึงค่อยเปิดพอร์ต (Port) เพื่อให้ Express Server เริ่มรับ-ส่งข้อมูล HTTP ได้
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ประตูเปิดระบบ (Application Entry Point): เป็นไฟล์แรกที่ Node.js เรียกทำงานเพื่อปลุกเซิร์ฟเวอร์ทั้งหมดให้ตื่นขึ้นมาให้บริการ
 * 2. ตรวจสอบความพร้อมก่อนเปิดรับงาน (Database Readiness Check): บังคับเชื่อมต่อฐานข้อมูลให้สำเร็จก่อนเปิดพอร์ต (`app.listen`) ช่วยป้องกันไม่ให้เซิร์ฟเวอร์รับ Request เข้ามาทั้งที่ฐานข้อมูลยังล่มหรือติดต่อไม่ได้
 * 3. แยกส่วนการรันออกจาก Logic ของแอป (Decoupling): การแยก `server.ts` ออกจาก `app.ts` ทำให้สามารถนำ `app` ไปรัน Automated Test ได้โดยไม่ต้องเปิดพอร์ตจริงชนกัน
 */

// 1. นำเข้าแอปพลิเคชัน Express, ค่าตัวแปรสภาพแวดล้อม และตัวเชื่อมต่อฐานข้อมูล Prisma
import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

/**
 * ฟังก์ชันหลักสำหรับเริ่มต้นการทำงานของเซิร์ฟเวอร์ (Bootstrap Sequence)
 */
async function bootstrap() {
    try {
        // 1. ทดสอบเชื่อมต่อกับฐานข้อมูล PostgreSQL ทันที (หากรหัสผ่านผิดหรือฐานข้อมูลปิดอยู่ จะกระโดดไปเข้า catch ทันที)
        await prisma.$connect();
        console.log('Connected to PostgreSQL database');

        // 2. เมื่อฐานข้อมูลพร้อมใช้งานแล้ว จึงสั่งเปิดพอร์ตให้ Express Server เริ่มรับ Request จากภายนอก
        app.listen(env.PORT, () => {
            console.log(`Backend server running at http://localhost:${env.PORT}`);
        });
    } catch (error) {
        // 3. หากเกิดข้อผิดพลาดระหว่างเชื่อมต่อฐานข้อมูลหรือเปิดพอร์ต ให้แสดง Log และสั่งปิดโปรเซสทันที (Exit Code 1 = จบแบบมี Error)
        // เพื่อให้ระบบจัดการเซิร์ฟเวอร์ (เช่น Docker, PM2) รู้ว่าแอปพังและทำการรีสตาร์ทใหม่อัตโนมัติ
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// 4. เรียกใช้งานฟังก์ชัน bootstrap เพื่อเริ่มรันเซิร์ฟเวอร์
bootstrap();
