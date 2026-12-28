import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, PenTool, QrCode } from 'lucide-react';
import { CATEGORY_LABELS, HERO_IMAGE_PATH } from '../data/curriculum';
import { ResilientImage } from './ResilientImage';
import { InteractiveSandbox } from './InteractiveSandboxes';
import type { Lesson, NavSection, QuizAttempt, Submission } from '../types';

interface OverviewViewProps {
  lessons: Lesson[];
  completedIds: Set<string>;
  attempts: QuizAttempt[];
  submissions: Submission[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenLesson: (lessonId: string) => void;
}

export function OverviewView({
  lessons,
  completedIds,
  attempts,
  submissions,
  isSignedIn,
  onSignIn,
  onNavigate,
  onOpenLesson,
}: OverviewViewProps) {
  const totalLessons = lessons.length;
  const completedCount = lessons.filter((l) => completedIds.has(l.lessonId)).length;
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const avgScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
      : null;

  const reviewedCount = submissions.filter((s) => s.status === 'reviewed').length;

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-center">
          <p className="text-xs font-medium text-[#0284C7] mb-3">
            รายวิชากราฟิกเบื้องต้น · สำหรับนักเรียนอาชีวศึกษา
          </p>
          <h1 className="font-display text-3xl lg:text-4xl font-bold text-[#0F172A] leading-tight mb-4">
            ฝึกบรรยายและแปลความหมายกราฟิกอย่างเป็นระบบ
          </h1>
          <p className="text-base text-slate-600 leading-relaxed mb-7 max-w-xl">
            เรียนรู้หลักการสังเกตองค์ประกอบ ทฤษฎีสี ตัวอักษร และการจัดวางกริด
            พร้อมห้องปฏิบัติการวิเคราะห์ภาพจริงและแบบทดสอบประเมินพัฒนาการก่อน-หลังเรียน
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('lessons')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0"
            >
              เริ่มเรียนบทที่ 1
              <ArrowRight className="w-4 h-4" />
            </button>

            {!isSignedIn ? (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-[#0F172A] text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                เข้าสู่ระบบด้วย Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-slate-300 text-[#0F172A] text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                ไปที่ห้องฝึกบรรยายภาพ
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px] relative bg-sky-50">
          <ResilientImage
            src={HERO_IMAGE_PATH}
            alt="โต๊ะออกแบบกราฟิกสไตล์โมเดิร์นโทนสีฟ้า-ขาว"
            className="w-full h-full object-cover"
            fallbackTitle="GRAPHIC LEARNING Studio"
          />
        </div>
      </section>

      {/* Full-width 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">บทเรียนทั้งหมด</span>
            <BookOpen className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {totalLessons}
          </p>
          <p className="text-xs text-slate-500 mt-1">หน่วยการเรียนรู้พื้นฐาน</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">ความคืบหน้าการเรียน</span>
            <CheckCircle2 className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {isSignedIn ? `${progressPct}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isSignedIn
              ? `เรียนจบแล้ว ${completedCount} จาก ${totalLessons} หน่วย`
              : 'เข้าสู่ระบบเพื่อบันทึกความคืบหน้า'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">คะแนนเฉลี่ยแบบทดสอบ</span>
            <ClipboardCheck className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {avgScore !== null ? `${avgScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isSignedIn ? `บันทึกแล้ว ${attempts.length} ครั้ง` : 'ทำแบบทดสอบก่อน-หลังเรียนได้'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">ชิ้นงานฝึกบรรยายภาพ</span>
            <PenTool className="w-4 h-4 text-[#0284C7]" />
          </div>
          <p className="font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {isSignedIn ? submissions.length : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {isSignedIn ? `ตรวจให้คะแนนแล้ว ${reviewedCount} ชิ้น` : 'ส่งงานวิเคราะห์ภาพรับผลตรวจ'}
          </p>
        </div>
      </section>

      {/* Curriculum Units Grid */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              เส้นทางการเรียนรู้ 4 หน่วยหลัก
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              คลิกเลือกหน่วยการเรียนรู้เพื่ออ่านเนื้อหาและทดลองปรับค่าในห้องทดลองโต้ตอบ
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lessons')}
            className="text-sm font-medium text-[#0284C7] hover:text-[#0369A1] inline-flex items-center gap-1 whitespace-nowrap self-start sm:self-auto"
          >
            ดูบทเรียนทั้งหมด
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {lessons.slice(0, 4).map((lesson) => {
            const done = completedIds.has(lesson.lessonId);
            return (
              <button
                key={lesson.lessonId}
                type="button"
                onClick={() => onOpenLesson(lesson.lessonId)}
                className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#0284C7]/60 transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-sky-50 border-b border-slate-100">
                  <ResilientImage
                    src={lesson.imageUrl}
                    alt={lesson.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={lesson.title}
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 mb-2">
                    <span>หน่วยที่ {String(lesson.unitNumber).padStart(2, '0')}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{lesson.durationMinutes} นาที</span>
                    {done && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#0284C7] font-medium">เรียนจบแล้ว</span>
                      </>
                    )}
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#0F172A] mb-2 leading-snug">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2 flex-1">
                    {lesson.summary}
                  </p>
                  <p className="text-xs text-slate-500 mt-4 pt-3 border-t border-slate-100">
                    {CATEGORY_LABELS[lesson.category]}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Interpretation Preview */}
      <section>
        <InteractiveSandbox type="interpretation" />
      </section>

      {/* Quick Action Footer Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-1.5">
              ประเมินความรู้ก่อนและหลังเรียน
            </h3>
            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              ทำแบบทดสอบพร้อมเฉลยละเอียดทุกข้อ และเปรียบเทียบกราฟคะแนนพัฒนาการส่วนตัว
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap"
            >
              เข้าสู่หน้าแบบทดสอบ
            </button>
          </div>
          <ClipboardCheck className="w-8 h-8 text-[#0284C7] shrink-0 hidden sm:block" />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0F172A] mb-1.5">
              สแกน QR Code และสมัครรับเอกสาร
            </h3>
            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              แชร์เว็บไซต์ให้เพื่อนในห้องเรียนสแกนเปิดใช้งานบนมือถือ หรือลงทะเบียนรับข่าวสารด้วยอีเมล
            </p>
            <button
              type="button"
              onClick={() => onNavigate('subscribe')}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-[#0F172A] text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              เปิด QR Code และฟอร์มอีเมล
            </button>
          </div>
          <QrCode className="w-8 h-8 text-[#0284C7] shrink-0 hidden sm:block" />
        </div>
      </section>
    </div>
  );
}
