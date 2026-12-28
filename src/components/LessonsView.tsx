import { useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/curriculum';
import { ResilientImage } from './ResilientImage';
import { InteractiveSandbox } from './InteractiveSandboxes';
import type { Lesson, LessonCategory } from '../types';

interface LessonsViewProps {
  lessons: Lesson[];
  completedIds: Set<string>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string | null) => void;
  onToggleComplete: (lessonId: string, nextValue: boolean) => Promise<void>;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function LessonsView({
  lessons,
  completedIds,
  selectedLessonId,
  onSelectLesson,
  onToggleComplete,
  isSignedIn,
  onSignIn,
}: LessonsViewProps) {
  const [filter, setFilter] = useState<LessonCategory | 'all'>('all');
  const [savingId, setSavingId] = useState<string | null>(null);

  const activeLesson = lessons.find((l) => l.lessonId === selectedLessonId) || null;

  const filtered =
    filter === 'all' ? lessons : lessons.filter((l) => l.category === filter);

  const handleToggle = async (lessonId: string) => {
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setSavingId(lessonId);
    try {
      await onToggleComplete(lessonId, !completedIds.has(lessonId));
    } finally {
      setSavingId(null);
    }
  };

  if (activeLesson) {
    const isCompleted = completedIds.has(activeLesson.lessonId);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectLesson(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0C4A6E] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            กลับไปรายการบทเรียนทั้งหมด
          </button>

          <button
            type="button"
            disabled={savingId === activeLesson.lessonId}
            onClick={() => handleToggle(activeLesson.lessonId)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isCompleted
                ? 'bg-sky-50 border border-sky-200 text-[#0C4A6E] hover:bg-sky-100'
                : 'bg-[#0284C7] text-white hover:bg-[#0369A1]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {savingId === activeLesson.lessonId
              ? 'กำลังบันทึก...'
              : isCompleted
                ? 'บันทึกว่าเรียนจบแล้ว'
                : isSignedIn
                  ? 'ทำเครื่องหมายว่าเรียนจบ'
                  : 'เข้าสู่ระบบเพื่อบันทึกการเรียน'}
          </button>
        </div>

        <article className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="aspect-[21/8] min-h-[200px] max-h-[320px] w-full bg-sky-50 border-b border-slate-200 overflow-hidden">
            <ResilientImage
              src={activeLesson.imageUrl}
              alt={activeLesson.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 lg:p-10">
            <p className="text-xs text-slate-500 mb-2">
              <span>หน่วยที่ {String(activeLesson.unitNumber).padStart(2, '0')}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[activeLesson.category]}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>เวลาเรียนรู้ {activeLesson.durationMinutes} นาที</span>
            </p>
            <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A] mb-3 leading-snug">
              {activeLesson.title}
            </h1>
            <p className="text-base text-slate-600 mb-8 max-w-3xl leading-relaxed">
              {activeLesson.summary}
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-4">
                {activeLesson.content.split('\n\n').map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-[15px] text-slate-700 leading-[1.75] whitespace-pre-line"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <aside className="lg:col-span-4">
                <div className="bg-[#F8FBFF] border border-slate-200 rounded-xl p-5">
                  <h2 className="font-display text-base font-semibold text-[#0C4A6E] mb-3">
                    ประเด็นสำคัญที่ควรจดจำ
                  </h2>
                  <ul className="space-y-3">
                    {activeLesson.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                        <span className="font-mono text-xs font-semibold text-[#0284C7] mt-0.5 tabular-nums">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </div>
        </article>

        {activeLesson.sandboxType !== 'none' && (
          <InteractiveSandbox type={activeLesson.sandboxType} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A]">
            บทเรียนกราฟิกและการแปลความหมาย
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ศึกษาเนื้อหาครบทุกหน่วยพร้อมเครื่องมือทดลองสี ตัวอักษร และระบบกริดในหน้าบทเรียน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'narration', label: 'การบรรยาย' },
            { id: 'color', label: 'ทฤษฎีสี' },
            { id: 'typography', label: 'ตัวอักษร' },
            { id: 'composition', label: 'การจัดวาง' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as LessonCategory | 'all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-[#0C4A6E] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <p className="font-display text-base font-medium text-[#0F172A]">
            ยังไม่มีบทเรียนในหมวดหมู่นี้
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((lesson) => {
            const done = completedIds.has(lesson.lessonId);
            return (
              <div
                key={lesson.lessonId}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-[#0284C7]/60 transition-colors"
              >
                <div className="aspect-[16/9] w-full bg-sky-50 border-b border-slate-100 overflow-hidden">
                  <ResilientImage
                    src={lesson.imageUrl}
                    alt={lesson.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <p className="text-xs text-slate-500 mb-2 flex items-center flex-wrap gap-x-1.5">
                    <span>หน่วยที่ {String(lesson.unitNumber).padStart(2, '0')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[lesson.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {lesson.durationMinutes} นาที
                    </span>
                    {done && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#0284C7] font-medium">เรียนจบแล้ว</span>
                      </>
                    )}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#0F172A] mb-2">
                    {lesson.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                    {lesson.summary}
                  </p>
                  <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectLesson(lesson.lessonId)}
                      className="px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap"
                    >
                      เปิดอ่านบทเรียน
                    </button>
                    <button
                      type="button"
                      disabled={savingId === lesson.lessonId}
                      onClick={() => handleToggle(lesson.lessonId)}
                      className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      {done ? 'ยกเลิกเรียนจบ' : 'ทำเครื่องหมายจบ'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
