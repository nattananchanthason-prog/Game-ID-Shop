/**
 * @file auth.controller.ts
 * @description ไฟล์ Controller สำหรับจัดการคำขอ (HTTP Request) และการตอบกลับ (HTTP Response) ของระบบยืนยันตัวตน
 * ทำหน้าที่ควบคุม Flow การเข้าสู่ระบบด้วย Google OAuth 2.0 ตั้งแต่การส่งผู้ใช้ไปหน้า Login,
 * การรับค่า Callback กลับมาตรวจสอบความปลอดภัย, การฝัง JWT ลงใน Cookie, การดึงข้อมูลโปรไฟล์ปัจจุบัน และการออกจากระบบ
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ตัวกลางประสานงานหลัก (Orchestrator): เชื่อมต่อการทำงานระหว่างผู้ใช้งาน (Frontend), บริการภายนอก (Google) และระบบจัดการข้อมูล (authService)
 * 2. ป้องกันภัยคุกคามทางเว็บ (Web Security Defense): จัดการการสร้างและตรวจสอบค่า `state` เพื่อป้องกันการโจมตีแบบ CSRF และตั้งค่า `httpOnly` Cookie เพื่อป้องกันการขโมย Token ผ่าน XSS
 * 3. ควบคุมประสบการณ์ผู้ใช้ (UX Flow Control): จัดการการเปลี่ยนเส้นทาง (Redirect) กลับไปยังหน้าเว็บฝั่ง Frontend พร้อมแนบสถานะ Error กรณีล็อกอินไม่สำเร็จ
 */

// 1. นำเข้าโมดูลและไฟล์ที่จำเป็น
import crypto from 'crypto';                                 // โมดูลพื้นฐานของ Node.js สำหรับสุ่มรหัสความปลอดภัย (State)
import { CookieOptions, Request, Response } from 'express';  // Type ของ Express สำหรับจัดการ Request, Response และ Cookie
import { env } from '../config/env';                         // ค่าตัวแปรสภาพแวดล้อมของโปรเจกต์
import { authService } from '../services/auth.service';      // Service ที่รวม Logic การทำงานของระบบ Auth

// 2. ตรวจสอบว่ากำลังรันอยู่ในโหมดใช้งานจริง (Production) หรือไม่
const isProduction = env.NODE_ENV === 'production';

// 3. กำหนดค่าเริ่มต้นความปลอดภัยให้กับ Cookie ทุกตัวในระบบ
const baseCookieOptions: CookieOptions = {
    httpOnly: true,         // ป้องกันไม่ให้ JavaScript ฝั่งหน้าบ้าน (document.cookie) อ่านค่าได้ (กัน XSS)
    sameSite: 'lax',        // ป้องกันการส่ง Cookie ข้ามเว็บโดยไม่ตั้งใจ (กัน CSRF) แต่ยังอนุญาตตอน Google Redirect กลับมาได้
    secure: isProduction,   // บังคับส่งผ่าน HTTPS เท่านั้นเมื่อขึ้น Production (ส่วน localhost ใน Dev ใช้ HTTP ได้)
    path: '/',              // ให้ Cookie นี้มีผลใช้งานได้กับทุกเส้นทาง (Path) ในเว็บไซต์
};

// 4. ส่งออก Object `authController` ที่รวบรวม Handler ของแต่ละ Endpoint ไว้ด้วยกัน
export const authController = {
    /**
     * [GET /auth/google] เริ่มต้นกระบวนการเข้าสู่ระบบด้วย Google
     */
    googleLogin(_req: Request, res: Response): void {
        // 1. สุ่มรหัสลับ 48 ตัวอักษร (24 bytes) เพื่อใช้ยืนยันตัวตนตอน Google ส่งผู้ใช้กลับมา (ป้องกัน CSRF)
        const state = crypto.randomBytes(24).toString('hex');

        // 2. เก็บค่า state ไว้ใน Cookie ชั่วคราว (มีอายุแค่ 10 นาที)
        res.cookie('oauth_state', state, {
            ...baseCookieOptions,
            maxAge: 10 * 60 * 1000, // 10 นาที
        });

        // 3. สร้าง URL ของหน้า Login Google พร้อมแนบ state แล้วสั่งให้เบราว์เซอร์เด้งไปหน้านั้นทันที
        const authUrl = authService.buildGoogleAuthUrl(state);
        res.redirect(authUrl);
    },

    /**
     * [GET /auth/google/callback] รับข้อมูลกลับมาจาก Google หลังจากผู้ใช้กดอนุญาตสิทธิ์
     */
    async googleCallback(req: Request, res: Response): Promise<void> {
        // 1. ดึงค่า `code` และ `state` ที่ Google ส่งกลับมาทาง URL Query พร้อมดึง `savedState` ที่เราฝากไว้ใน Cookie
        const code = req.query.code as string | undefined;
        const state = req.query.state as string | undefined;
        const savedState = req.cookies?.oauth_state as string | undefined;

        // 2. ลบ Cookie `oauth_state` ทิ้งทันทีเพราะใช้งานเสร็จแล้ว (ใช้ได้ครั้งเดียว)
        res.clearCookie('oauth_state', baseCookieOptions);

        // 3. ตรวจสอบความปลอดภัย: ต้องมีข้อมูลครบ และค่า state ที่ส่งกลับมาต้องตรงกับที่เราสร้างไว้เป๊ะๆ
        if (!code || !state || !savedState || state !== savedState) {
            res.redirect(`${env.FRONTEND_URL}/login?error=invalid_oauth_state`);
            return;
        }

        try {
            // 4. นำ `code` ไปแลกเป็นข้อมูลโปรไฟล์จาก Google และบันทึก/อัปเดตลงฐานข้อมูลของเรา
            const googleProfile = await authService.exchangeCodeForGoogleUser(code);
            const user = await authService.upsertGoogleUser(googleProfile);

            // 5. สร้าง JWT Access Token ของระบบเราเองโดยฝัง userId และ role ไว้ข้างใน
            const accessToken = authService.signAccessToken({
                userId: user.id,
                role: user.role,
            });

            // 6. ฝัง JWT Token ลงใน httpOnly Cookie (มีอายุ 7 วัน)
            res.cookie('access_token', accessToken, {
                ...baseCookieOptions,
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 วัน
            });

            // 7. ส่งผู้ใช้กลับไปยังหน้าหลักของฝั่ง Frontend
            res.redirect(env.FRONTEND_URL);
        } catch (error) {
            // หากเกิดข้อผิดพลาดระหว่างติดต่อ Google หรือฐานข้อมูล ให้บันทึก Log และส่งผู้ใช้กลับหน้า Login พร้อมแจ้ง Error
            console.error('Google OAuth callback error:', error);
            res.redirect(`${env.FRONTEND_URL}/login?error=oauth_failed`);
        }
    },

    /**
     * [GET /auth/me] ดึงข้อมูลโปรไฟล์ของผู้ใช้งานที่กำลังล็อกอินอยู่ (ต้องผ่าน Middleware `requireAuth` มาก่อน)
     */
    async getMe(req: Request, res: Response): Promise<void> {
        // 1. ตรวจสอบว่ามีข้อมูลผู้ใช้แนบมากับ Request หรือไม่
        if (!req.user) {
            res.status(401).json({ message: 'Unauthorized' });
            return;
        }

        // 2. ค้นหาข้อมูลล่าสุดของผู้ใช้จากฐานข้อมูล
        const user = await authService.getUserById(req.user.userId);

        // 3. หากไม่พบผู้ใช้ในระบบ (เช่น บัญชีอาจถูกลบไปแล้ว) ให้ล้าง Cookie ทิ้งและแจ้ง 404
        if (!user) {
            res.clearCookie('access_token', baseCookieOptions);
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // 4. ส่งข้อมูลผู้ใช้กลับไปให้ Frontend
        res.json({ user });
    },

    /**
     * [POST /auth/logout] ออกจากระบบโดยการลบ Cookie ที่เก็บ Token ทิ้ง
     */
    logout(_req: Request, res: Response): void {
        // สั่งล้าง Cookie `access_token` (ต้องส่ง baseCookieOptions ที่ตรงกับตอนสร้างไปด้วยเบราว์เซอร์จึงจะลบให้)
        res.clearCookie('access_token', baseCookieOptions);
        res.json({ message: 'Logged out successfully' });
    },
};
