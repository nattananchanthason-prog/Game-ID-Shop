/**
 * @file express.d.ts (หรือ auth.types.ts)
 * @description ไฟล์สำหรับกำหนดโครงสร้างข้อมูล (Type Definitions) ของ JWT Payload
 * และขยายความสามารถ (Extend Type) ของ Express Request Object ให้รองรับการแนบข้อมูลผู้ใช้งาน (`req.user`)
 * เพื่อความสะดวกในการใช้งานร่วมกับ Middleware ตรวจสอบสิทธิ์ (Authentication) และป้องกัน TypeScript แจ้งเตือน Error
 */

// 1. นำเข้า Enum `Role` จาก Prisma Client เพื่อใช้กำหนดสิทธิ์ผู้ใช้งาน (เช่น USER, ADMIN) ให้ตรงกับฐานข้อมูลเป๊ะๆ
import { Role } from '@prisma/client';

// 2. กำหนดโครงสร้างข้อมูล (Interface) ที่จะถูกเข้ารหัสเก็บไว้ใน JWT Token และแนบมากับ Request
export interface AuthJwtPayload {
    userId: string; // รหัสประจำตัวของผู้ใช้งาน
    role: Role;     // บทบาทหรือระดับสิทธิ์ของผู้ใช้งาน (อ้างอิง Type จาก Prisma Schema)
}

// 3. ขยาย Type ของ Express Request ในระดับ Global (Declaration Merging)
// เพื่อให้ไฟล์ทั้งหมดในโปรเจกต์รู้จัก property `user` ที่ถูกเพิ่มเข้าไปใน `req`
declare global {
    // เข้าถึง namespace ของไลบรารี Express
    namespace Express {
        // เปิด Interface `Request` เดิมของ Express เพื่อเพิ่ม property ใหม่เข้าไปผสานรวมกัน
        interface Request {
            // เพิ่ม `user` เข้าไปใน Request (ใส่ `?` ไว้เพราะไม่ใช่ทุก Route ที่ต้อง Login หรือมีข้อมูล user เสมอไป)
            user?: AuthJwtPayload;
        }
    }
}
