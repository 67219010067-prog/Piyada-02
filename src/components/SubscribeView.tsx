import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Copy, Mail, UserCheck } from 'lucide-react';
import { clampText, isValidEmail } from '../lib/validation';
import type { UserProfile } from '../types';

interface SubscribeViewProps {
  profile: UserProfile | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSubscribe: (payload: {
    fullName: string;
    email: string;
    level: string;
    source: 'form' | 'qr';
  }) => Promise<void>;
  onUpdateProfile: (info: {
    displayName: string;
    studentCode: string;
    classroom: string;
  }) => Promise<void>;
}

export function SubscribeView({
  profile,
  isSignedIn,
  onSignIn,
  onSubscribe,
  onUpdateProfile,
}: SubscribeViewProps) {
  const [fullName, setFullName] = useState(profile?.displayName || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [level, setLevel] = useState('ปวช.1');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [profileName, setProfileName] = useState(profile?.displayName || '');
  const [studentCode, setStudentCode] = useState(profile?.studentCode || '');
  const [classroom, setClassroom] = useState(profile?.classroom || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?source=qr`
      : 'https://graphic-learning.app/?source=qr';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    const safeName = clampText(fullName, 120);
    const safeEmail = clampText(email, 200);
    const safeLevel = clampText(level, 80);

    if (!safeName) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (!isValidEmail(safeEmail)) {
      setErrorMsg('กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }

    const fromQr =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('source') === 'qr';

    setSubmitting(true);
    try {
      await onSubscribe({
        fullName: safeName,
        email: safeEmail,
        level: safeLevel,
        source: fromQr ? 'qr' : 'form',
      });
      setSuccessMsg('ลงทะเบียนรับข้อมูลและเอกสารประกอบการเรียนเรียบร้อยแล้ว');
      if (!isSignedIn) {
        setFullName('');
        setEmail('');
      }
    } catch {
      setErrorMsg('ไม่สามารถบันทึกข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      await onUpdateProfile({
        displayName: profileName || profile?.displayName || 'ผู้เรียน',
        studentCode,
        classroom,
      });
      setProfileMsg('บันทึกข้อมูลประจำตัวนักเรียนเรียบร้อยแล้ว');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A]">
          สแกน QR Code และสมัครรับข้อมูลด้วยอีเมล
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          ลงทะเบียนรับสรุปบทเรียน เอกสารประกอบการเรียน หรือสแกนคิวอาร์โค้ดเพื่อเปิดใช้งานบนโทรศัพท์มือถือ
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Email Subscription Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <Mail className="w-5 h-5 text-[#0284C7]" />
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              ฟอร์มลงทะเบียนรับข้อมูลการเรียน
            </h2>
          </div>

          {successMsg && (
            <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-sm text-[#0C4A6E] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-300 text-sm text-[#0F172A]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="sub-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                ชื่อ-นามสกุล
              </label>
              <input
                id="sub-name"
                type="text"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="เช่น นางสาวปิยะดา ใจดี"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label htmlFor="sub-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                อีเมลสำหรับรับข้อมูล
              </label>
              <input
                id="sub-email"
                type="email"
                maxLength={200}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.ac.th"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label htmlFor="sub-level" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                ระดับชั้น / สาขาวิชา
              </label>
              <select
                id="sub-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] bg-white focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              >
                <option value="ปวช.1">ปวช.1</option>
                <option value="ปวช.2">ปวช.2</option>
                <option value="ปวช.3">ปวช.3</option>
                <option value="ปวส.1">ปวส.1</option>
                <option value="ปวส.2">ปวส.2</option>
                <option value="ครูผู้สอน / บุคคลทั่วไป">ครูผู้สอน / บุคคลทั่วไป</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'กำลังบันทึกข้อมูล...' : 'สมัครรับข้อมูลด้วยอีเมล'}
          </button>

          <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
            การเข้าสู่ระบบด้วยบัญชี Google สามารถใช้งานได้ทันที ส่วนการสมัครสมาชิกแบบรหัสผ่านอีเมลโดยตรง
            ผู้ดูแลสามารถเปิดใช้งาน Email/Password provider เพิ่มเติมได้ในหน้า Firebase Console &gt; Authentication
          </p>
        </form>

        {/* QR Code Share Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 lg:p-8 flex flex-col items-center text-center">
          <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-1">
            QR Code สำหรับสแกนเข้าเรียน
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            ให้นักเรียนสแกนด้วยกล้องมือถือเพื่อเปิดหน้าลงทะเบียนนี้ทันที
          </p>

          <div className="p-5 rounded-2xl bg-[#F8FBFF] border border-sky-200 mb-5">
            <QRCodeSVG
              value={shareUrl}
              size={190}
              bgColor="#F8FBFF"
              fgColor="#0C4A6E"
              level="M"
            />
          </div>

          <p className="font-mono text-xs text-slate-500 break-all mb-4 max-w-xs">
            {shareUrl}
          </p>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-[#0F172A] text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
                คัดลอกลิงก์แล้ว
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                คัดลอกลิงก์เว็บไซต์
              </>
            )}
          </button>
        </div>
      </div>

      {/* Student Profile Details Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8">
        <div className="flex items-center gap-2.5 mb-2">
          <UserCheck className="w-5 h-5 text-[#0284C7]" />
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            ข้อมูลประจำตัวนักเรียน (สำหรับบัญชีที่เข้าสู่ระบบ)
          </h2>
        </div>

        {!isSignedIn ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <p className="text-sm text-slate-600">
              เข้าสู่ระบบด้วย Google เพื่อบันทึกรหัสประจำตัวนักเรียน ห้องเรียน และติดตามประวัติคะแนน
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] whitespace-nowrap self-start sm:self-auto"
            >
              เข้าสู่ระบบด้วย Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 items-end">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                ชื่อที่ใช้แสดง
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={120}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              />
            </div>
            <div>
              <label htmlFor="prof-code" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                รหัสนักเรียน
              </label>
              <input
                id="prof-code"
                type="text"
                maxLength={40}
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                placeholder="เช่น 67219010067"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              />
            </div>
            <div>
              <label htmlFor="prof-room" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                ห้องเรียน / แผนก
              </label>
              <input
                id="prof-room"
                type="text"
                maxLength={80}
                value={classroom}
                onChange={(e) => setClassroom(e.target.value)}
                placeholder="เช่น ปวช.2/1 คอมพิวเตอร์กราฟิก"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
              />
            </div>
            <div className="md:col-span-3 flex flex-wrap items-center gap-4 pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60"
              >
                {savingProfile ? 'กำลังบันทึก...' : 'บันทึกข้อมูลนักเรียน'}
              </button>
              {profileMsg && (
                <span className="text-sm text-[#0284C7] font-medium">{profileMsg}</span>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
