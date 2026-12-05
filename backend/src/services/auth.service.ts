/**
 * @file auth.service.ts
 * @description ไฟล์ Service ศูนย์รวม Logic สำหรับจัดการระบบยืนยันตัวตน (Authentication) ทั้งหมด
 * ครอบคลุมตั้งแต่การสร้างลิงก์ Google OAuth, การแลก Code เป็นข้อมูลโปรไฟล์จาก Google,
 * การบันทึก/อัปเดตข้อมูลผู้ใช้ลงฐานข้อมูล (Upsert) ไปจนถึงการสร้างและตรวจสอบ JWT Token
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. แยก Business Logic ออกจาก Controller (Separation of Concerns): ทำให้โค้ดส่วนรับ-ส่ง HTTP (Controller) สะอาด อ่านง่าย และดูแลรักษาง่าย
 * 2. รวมศูนย์ความปลอดภัย (Security Hub): จัดการเรื่องละเอียดอ่อนอย่าง Secret Key, OAuth Token และข้อมูลผู้ใช้ไว้ในจุดเดียว ลดความเสี่ยงในการเขียนโค้ดซ้ำซ้อนจนเกิดช่องโหว่
 * 3. นำกลับมาใช้ซ้ำได้ง่าย (Reusability): ฟังก์ชันอย่าง `verifyAccessToken` หรือ `getUserById` สามารถถูกเรียกใช้ได้จากทั้ง Controller และ Auth Middleware
 */

// 1. นำเข้าไลบรารีและไฟล์ตั้งค่าที่จำเป็น
import jwt from 'jsonwebtoken';                       // ไลบรารีสำหรับสร้างและตรวจสอบ JWT Token
import { env } from '../config/env';                 // ตัวแปรสภาพแวดล้อมที่ผ่านการตรวจสอบแล้ว (เช่น Client ID, JWT Secret)
import { prisma } from '../config/prisma';           // ตัวเชื่อมต่อฐานข้อมูล Prisma
import { AuthJwtPayload } from '../types/express';   // โครงสร้างข้อมูลที่จะฝังลงใน JWT Token

// 2. กำหนดโครงสร้างข้อมูล (Interface) ที่ได้รับกลับมาเมื่อขอ Token จาก Google
interface GoogleTokenResponse {
    access_token: string; // กุญแจสำหรับนำไปดึงข้อมูลโปรไฟล์ผู้ใช้จาก Google API
    id_token: string;     // ข้อมูลยืนยันตัวตนในรูปแบบ JWT จาก Google
    expires_in: number;   // อายุของ Token (วินาที)
    token_type: string;   // ประเภท Token (ปกติคือ "Bearer")
}

// 3. กำหนดโครงสร้างข้อมูลโปรไฟล์ผู้ใช้ที่ Google ส่งกลับมา
interface GoogleUserProfile {
    sub: string;            // รหัสประจำตัวผู้ใช้ที่ไม่ซ้ำกันของบัญชี Google (ใช้เป็น googleId)
    email: string;          // อีเมลของผู้ใช้
    email_verified: boolean;// สถานะการยืนยันอีเมล
    name: string;           // ชื่อ-นามสกุล
    picture?: string;       // ลิงก์รูปโปรไฟล์ (อาจไม่มีก็ได้ จึงใส่ `?`)
}

// 4. ส่งออก Object `authService` ที่รวบรวมฟังก์ชันการทำงานทั้งหมดไว้ด้วยกัน
export const authService = {
    /**
     * สร้าง URL สำหรับส่งผู้ใช้ไปยังหน้า Login ของ Google
     * @param state ค่าสุ่มสำหรับป้องกันการโจมตีแบบ CSRF (Cross-Site Request Forgery)
     */
    buildGoogleAuthUrl(state: string): string {
        const params = new URLSearchParams({
            client_id: env.GOOGLE_CLIENT_ID,
            redirect_uri: env.GOOGLE_REDIRECT_URI,
            response_type: 'code',               // ขอรับเป็น Authorization Code เพื่อนำไปแลก Token ต่อที่หลังบ้าน (ปลอดภัยกว่าขอ Token ตรงๆ)
            scope: 'openid email profile',       // ขออนุญาตเข้าถึงข้อมูลพื้นฐาน: ตัวตน, อีเมล และโปรไฟล์
            state,                               // แนบค่า state ไปตรวจสอบตอน Google ส่งผู้ใช้กลับมา
            prompt: 'select_account',            // บังคับให้แสดงหน้าเลือกบัญชี Google ทุกครั้ง (เผื่อผู้ใช้มีหลายบัญชี)
        });

        return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    },

    /**
     * นำ Authorization Code ที่ได้จาก Google ไปแลกเป็น Access Token และดึงข้อมูลโปรไฟล์ผู้ใช้
     */
    async exchangeCodeForGoogleUser(code: string): Promise<GoogleUserProfile> {
        // ขั้นตอน A: ยิง Request ไปที่ Google เพื่อนำ `code` ไปแลกเป็น `access_token`
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: env.GOOGLE_CLIENT_ID,
                client_secret: env.GOOGLE_CLIENT_SECRET, // ใช้ Secret ยืนยันว่าเซิร์ฟเวอร์เราเป็นเจ้าของแอปตัวจริง
                redirect_uri: env.GOOGLE_REDIRECT_URI,
                grant_type: 'authorization_code',
            }),
        });

        // หากแลก Token ไม่สำเร็จ (เช่น Code หมดอายุหรือถูกใช้ไปแล้ว) ให้โยน Error พร้อมรายละเอียด
        if (!tokenRes.ok) {
            const errorText = await tokenRes.text();
            throw new Error(`Failed to exchange Google code: ${errorText}`);
        }

        const tokenData = (await tokenRes.json()) as GoogleTokenResponse;

        // ขั้นตอน B: นำ `access_token` ที่ได้ไปขอข้อมูลโปรไฟล์ผู้ใช้จาก Google
        const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });

        if (!profileRes.ok) {
            throw new Error('Failed to fetch Google user profile');
        }

        // คืนค่าข้อมูลโปรไฟล์ผู้ใช้กลับไป
        return (await profileRes.json()) as GoogleUserProfile;
    },

    /**
     * บันทึกข้อมูลผู้ใช้ลงฐานข้อมูล (ถ้าเคย Login แล้วให้อัปเดตข้อมูลล่าสุด / ถ้ายังไม่เคยให้สร้างบัญชีใหม่)
     */
    async upsertGoogleUser(profile: GoogleUserProfile) {
        return prisma.user.upsert({
            where: { googleId: profile.sub }, // ค้นหาจาก googleId เป็นหลัก
            update: {
                // หากมีบัญชีอยู่แล้ว ให้อัปเดตอีเมล ชื่อ และรูปโปรไฟล์ให้เป็นปัจจุบันเสมอ
                email: profile.email,
                name: profile.name,
                avatarUrl: profile.picture ?? null,
            },
            create: {
                // หากยังไม่มีบัญชี ให้สร้างแถวใหม่ในตาราง User
                googleId: profile.sub,
                email: profile.email,
                name: profile.name,
                avatarUrl: profile.picture ?? null,
            },
        });
    },

    /**
     * สร้าง JWT Access Token ของระบบเราเอง เพื่อส่งให้ Frontend เก็บไว้ใช้ยืนยันตัวตนในครั้งถัดไป
     */
    signAccessToken(payload: AuthJwtPayload): string {
        return jwt.sign(payload, env.JWT_SECRET, {
            expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
        });
    },

    /**
     * ตรวจสอบความถูกต้องและถอดรหัส JWT Token ที่ส่งมาจาก Frontend
     */
    verifyAccessToken(token: string): AuthJwtPayload {
        return jwt.verify(token, env.JWT_SECRET) as AuthJwtPayload;
    },

    /**
     * ดึงข้อมูลผู้ใช้งานจากฐานข้อมูลด้วย userId (เลือกเฉพาะฟิลด์ที่ปลอดภัย ไม่ส่งข้อมูลอ่อนไหวออกไป)
     */
    async getUserById(userId: string) {
        return prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                name: true,
                avatarUrl: true,
                role: true,
                createdAt: true,
            },
        });
    },
};
