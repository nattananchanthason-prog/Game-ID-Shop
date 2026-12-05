/**
 * @file prisma.ts
 * @description ไฟล์สำหรับสร้างและจัดการการเชื่อมต่อฐานข้อมูล (Database Connection) ผ่าน Prisma ORM
 * โดยใช้รูปแบบ Singleton Pattern เพื่อจำกัดให้มีตัวเชื่อมต่อ (Instance) เพียงตัวเดียวทั้งโปรเจกต์
 * ช่วยป้องกันปัญหาการเปิด Connection ซ้ำซ้อนจนเต็มเมื่อระบบทำการโหลดโค้ดใหม่ (Hot Reload) ในช่วงพัฒนา (Development)
 */

// 1. นำเข้า PrismaClient ที่ถูกสร้างขึ้นอัตโนมัติจาก Schema เพื่อใช้เชื่อมต่อและสั่งงานฐานข้อมูล
import { PrismaClient } from '@prisma/client';

// 2. แปลงชนิดข้อมูล (Type Casting) ของ globalThis ให้ TypeScript รู้จักตัวแปร prisma
// globalThis คือพื้นที่หน่วยความจำส่วนกลางของระบบที่จะไม่ถูกล้างค่าทิ้งเวลาไฟล์โค้ดถูกโหลดใหม่ (Hot Reload)
const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

// 3. สร้างและส่งออก (Export) ตัวแปร prisma โดยใช้หลักการ Singleton Pattern (มีตัวเดียวทั้งระบบ)
export const prisma =
    // เช็กว่าใน globalThis มี instance ของ PrismaClient ถูกสร้างไว้แล้วหรือยัง (?? คือ Nullish Coalescing)
    globalForPrisma.prisma ??
    // ถ้ายังไม่มี ให้สร้าง instance ใหม่ขึ้นมา
    new PrismaClient({
        // ตั้งค่าการแสดงผล Log: หากอยู่ในโหมดพัฒนา (development) ให้แสดงทั้ง error และคำเตือน (warn)
        // แต่ถ้าเป็นโหมดใช้งานจริง (production) ให้แสดงเฉพาะ error เพื่อความปลอดภัยและประสิทธิภาพ
        log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });

// 4. บันทึก instance ที่สร้างไว้ลงใน globalThis หากไม่ได้อยู่ในโหมด Production
// เพื่อว่าเวลาแก้ไขโค้ดและเกิด Hot Reload รอบถัดไป ระบบจะได้ดึงตัวเดิมจากข้อ 3 มาใช้ต่อ ไม่สร้าง Connection ใหม่เรื่อยๆ
if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}
