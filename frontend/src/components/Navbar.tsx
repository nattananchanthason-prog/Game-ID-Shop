/**
 * @file Navbar.tsx
 * @description คอมโพเนนต์แถบนำทางด้านบนของเว็บไซต์ (Top Navigation Bar)
 * ทำหน้าที่แสดงโลโก้ชื่อร้านค้า และปรับเปลี่ยนการแสดงผลเมนูด้านขวาตามสถานะการเข้าสู่ระบบของผู้ใช้งาน
 * (กำลังโหลดข้อมูล / เข้าสู่ระบบแล้วพร้อมแสดงโปรไฟล์และปุ่มออกจากระบบ / ยังไม่เข้าสู่ระบบ)
 *
 * @importance ความสำคัญของไฟล์นี้:
 * 1. แสดงสถานะผู้ใช้งานแบบเรียลไทม์ (Real-time Auth State UI): เชื่อมต่อกับ `useAuth()` เพื่อแสดงข้อมูลโปรไฟล์ รูปภาพ และป้ายกำกับสิทธิ์ (ADMIN) ทันทีที่สถานะเปลี่ยน
 * 2. จัดการการแสดงผลรูปโปรไฟล์อย่างปลอดภัย (Safe Avatar Rendering): มีระบบสำรอง (Fallback) แสดงตัวอักษรแรกของชื่อหากไม่มีรูปโปรไฟล์ และใส่ `referrerPolicy="no-referrer"` เพื่อป้องกัน Google บล็อกการโหลดรูปภาพ
 * 3. จุดควบคุมการเข้า-ออกระบบหลัก (Primary Auth Controls): อำนวยความสะดวกให้ผู้ใช้งานสามารถกดเข้าสู่ระบบหรือออกจากระบบได้จากทุกหน้าของเว็บไซต์
 */

// 1. ระบุ Directive `'use client'` เนื่องจากมีการเรียกใช้ React Context Hook (`useAuth`) และ Event Handler (`onClick`)
'use client';

// 2. นำเข้าคอมโพเนนต์ Link ของ Next.js สำหรับเปลี่ยนหน้าแบบรวดเร็ว และ Custom Hook `useAuth`
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

/**
 * คอมโพเนนต์แถบเมนูนำทางด้านบน (Navbar)
 */
export function Navbar() {
    // 1. ดึงข้อมูลผู้ใช้งานปัจจุบัน สถานะการโหลด และฟังก์ชันออกจากระบบมาจาก AuthContext
    const { user, isLoading, logout } = useAuth();

    return (
        <header className="navbar">
            <div className="container navbar-inner">
                {/* 2. ส่วนโลโก้และชื่อแบรนด์ (คลิกเพื่อกลับไปยังหน้าแรกของร้านค้า) */}
                <Link href="/" className="brand">
                    <span className="brand-dot" />
                    <span>Astral Game Shop</span>
                </Link>

                {/* 3. ส่วนเมนูจัดการบัญชีผู้ใช้งานด้านขวา แบ่งการแสดงผลออกเป็น 3 สถานะ */}
                <nav className="nav-actions">
                    {isLoading ? (
                        // สถานะที่ 1: กำลังตรวจสอบ Session กับ Backend
                        <span className="text-muted">กำลังตรวจสอบสิทธิ์...</span>
                    ) : user ? (
                        // สถานะที่ 2: เข้าสู่ระบบสำเร็จแล้ว แสดงข้อมูลโปรไฟล์และปุ่มออกจากระบบ
                        <div className="user-menu">
                            {/* 3.1 รูปโปรไฟล์ (หากมี URL ให้แสดงรูปภาพ พร้อมป้องกัน Google บล็อก Referrer / หากไม่มีให้แสดงตัวอักษรแรกของชื่อ) */}
                            {user.avatarUrl ? (
                                <img
                                    src={user.avatarUrl}
                                    alt={user.name}
                                    className="avatar"
                                    referrerPolicy="no-referrer"
                                />
                            ) : (
                                <div className="avatar-fallback">
                                    {user.name.charAt(0).toUpperCase()}
                                </div>
                            )}

                            {/* 3.2 ชื่อผู้ใช้งาน และป้ายกำกับสิทธิ์ (แสดงเฉพาะกรณีเป็น ADMIN) */}
                            <div className="user-meta">
                                <span className="user-name">{user.name}</span>
                                {user.role === 'ADMIN' && (
                                    <span className="badge-admin">ADMIN</span>
                                )}
                            </div>

                            {/* 3.3 ปุ่มกดสำหรับสั่งออกจากระบบ */}
                            <button type="button" onClick={logout} className="btn-outline">
                                ออกจากระบบ
                            </button>
                        </div>
                    ) : (
                        // สถานะที่ 3: ยังไม่ได้เข้าสู่ระบบ แสดงปุ่มลิงก์ไปยังหน้า Login
                        <Link href="/login" className="btn-primary">
                            เข้าสู่ระบบ
                        </Link>
                    )}
                </nav>
            </div>
        </header>
    );
}
