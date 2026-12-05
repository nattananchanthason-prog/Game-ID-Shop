/**
 * @file AuthContext.tsx
 * @description ไฟล์จัดการสถานะการยืนยันตัวตนส่วนกลางของแอปพลิเคชัน (Global Authentication State)
 * ทำหน้าที่สร้าง React Context เพื่อเก็บข้อมูลผู้ใช้งานปัจจุบัน สถานะการโหลด รวมถึงฟังก์ชันสำหรับรีเฟรชข้อมูลและออกจากระบบ
 * เพื่อให้ทุกหน้าและทุก Component ในโปรเจกต์สามารถเข้าถึงสถานะการเข้าสู่ระบบร่วมกันได้แบบเรียลไทม์
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. ศูนย์กลางข้อมูลผู้ใช้งาน (Single Source of Truth for Auth): ป้องกันการยิง API ตรวจสอบสิทธิ์ซ้ำซ้อนในหลาย Component โดยดึงข้อมูลครั้งเดียวแล้วแชร์ให้ทั้งแอป
 * 2. อัปเดตหน้าจออัตโนมัติ (Reactive UI Updates): เมื่อมีการล็อกอินหรือออกจากระบบ ทุก Component ที่เรียกใช้ `useAuth()` จะอัปเดตการแสดงผลทันที
 * 3. ป้องกันการเรียกใช้งานผิดบริบท (Safe Context Consumption): มี Custom Hook (`useAuth`) ที่คอยตรวจสอบและแจ้งเตือนทันทีหากนำไปใช้นอกขอบเขตของ `AuthProvider`
 */

// 1. ระบุ Directive `'use client'` เพื่อบอก Next.js ว่าไฟล์นี้ทำงานฝั่ง Client (เนื่องจากใช้ React Hooks และ Router)
'use client';

// 2. นำเข้า Hooks จาก React, ตัวจัดการเส้นทางของ Next.js, ฟังก์ชันเรียก API และโครงสร้างข้อมูล User
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { fetchCurrentUser, logoutUser } from '@/lib/api';
import { User } from '@/types/auth';

/**
 * โครงสร้างข้อมูลและฟังก์ชันทั้งหมดที่จะถูกส่งต่อผ่าน AuthContext
 */
interface AuthContextValue {
    user: User | null;                // ข้อมูลผู้ใช้งานที่ล็อกอินอยู่ (เป็น null หากยังไม่ล็อกอิน)
    isLoading: boolean;               // สถานะกำลังตรวจสอบสิทธิ์ (true ระหว่างรอ API ตอบกลับ)
    refreshUser: () => Promise<void>; // ฟังก์ชันสำหรับสั่งดึงข้อมูลผู้ใช้งานใหม่ด้วยตนเอง
    logout: () => Promise<void>;      // ฟังก์ชันสำหรับสั่งออกจากระบบและเปลี่ยนหน้าไปที่ /login
}

// 3. สร้าง Context Object สำหรับเก็บสถานะการยืนยันตัวตน (ค่าเริ่มต้นเป็น undefined เพื่อใช้เช็กการครอบ Provider)
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * คอมโพเนนต์ตัวครอบ (Provider) สำหรับกระจายข้อมูลการยืนยันตัวตนไปยังคอมโพเนนต์ลูกทั้งหมด
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
    // 1. สร้าง State สำหรับเก็บข้อมูลผู้ใช้งานและสถานะการโหลดเริ่มต้น
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const router = useRouter();

    /**
     * ฟังก์ชันดึงข้อมูลผู้ใช้งานล่าสุดจาก Backend และอัปเดตลง State
     * ใช้ useCallback เพื่อจดจำฟังก์ชันไว้ไม่ให้ถูกสร้างใหม่ทุกครั้งที่ Re-render
     */
    const refreshUser = useCallback(async () => {
        setIsLoading(true);
        const currentUser = await fetchCurrentUser();
        setUser(currentUser);
        setIsLoading(false);
    }, []);

    // 2. สั่งตรวจสอบสถานะการเข้าสู่ระบบอัตโนมัติทันทีที่แอปพลิเคชันถูกโหลดครั้งแรก (Initial Mount)
    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    /**
     * ฟังก์ชันจัดการกระบวนการออกจากระบบ (Logout Flow)
     */
    const logout = useCallback(async () => {
        try {
            // 1. เรียก API เพื่อล้าง Session/Cookie ฝั่ง Backend
            await logoutUser();
            // 2. ล้างข้อมูลผู้ใช้งานใน State ฝั่ง Frontend ให้เป็น null
            setUser(null);
            // 3. นำทางผู้ใช้งานกลับไปยังหน้าเข้าสู่ระบบ
            router.push('/login');
        } catch (error) {
            // 4. กรณีออกจากระบบไม่สำเร็จ ให้บันทึก Error ลง Console เพื่อตรวจสอบ
            console.error('Logout error:', error);
        }
    }, [router]);

    // 3. ส่งต่อค่าสถานะและฟังก์ชันทั้งหมดลงไปให้คอมโพเนนต์ลูก (children) ใช้งาน
    return (
        <AuthContext.Provider value={{ user, isLoading, refreshUser, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

/**
 * Custom Hook สำหรับเรียกใช้งานข้อมูลจาก AuthContext ได้อย่างสะดวกและปลอดภัย
 * @returns ค่า AuthContextValue (user, isLoading, refreshUser, logout)
 * @throws Error หากถูกเรียกใช้นอกขอบเขตของ `<AuthProvider>`
 */
export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
