import { useState, type FormEvent } from 'react';
import { CheckCircle2, Send, Trash2 } from 'lucide-react';
import { CATEGORY_LABELS, GRAPHIC_SPECIMENS } from '../data/curriculum';
import { formatFirestoreDate } from '../lib/firebase';
import { clampText } from '../lib/validation';
import { ResilientImage } from './ResilientImage';
import { SpecimenArtwork } from './SpecimenArtwork';
import type { Submission } from '../types';

interface NarrationLabViewProps {
  submissions: Submission[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onCreateSubmission: (payload: {
    specimenId: string;
    specimenTitle: string;
    visualElements: string;
    focalAndColor: string;
    meaningMessage: string;
  }) => Promise<void>;
  onDeleteSubmission: (submissionId: string) => Promise<void>;
}

export function NarrationLabView({
  submissions,
  isSignedIn,
  onSignIn,
  onCreateSubmission,
  onDeleteSubmission,
}: NarrationLabViewProps) {
  const [selectedId, setSelectedId] = useState(GRAPHIC_SPECIMENS[0].id);
  const [visualElements, setVisualElements] = useState('');
  const [focalAndColor, setFocalAndColor] = useState('');
  const [meaningMessage, setMeaningMessage] = useState('');
  const [checkedRubrics, setCheckedRubrics] = useState<Set<number>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const specimen =
    GRAPHIC_SPECIMENS.find((s) => s.id === selectedId) || GRAPHIC_SPECIMENS[0];

  const handleToggleRubric = (idx: number) => {
    setCheckedRubrics((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackBanner(null);
    setFormError(null);

    if (!isSignedIn) {
      onSignIn();
      return;
    }

    const v1 = clampText(visualElements, 2000);
    const v2 = clampText(focalAndColor, 2000);
    const v3 = clampText(meaningMessage, 2000);

    if (!v1 || !v2 || !v3) {
      setFormError('กรุณากรอกคำบรรยายให้ครบทั้ง 3 หัวข้อก่อนส่งงาน');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateSubmission({
        specimenId: specimen.id,
        specimenTitle: specimen.title,
        visualElements: v1,
        focalAndColor: v2,
        meaningMessage: v3,
      });
      setVisualElements('');
      setFocalAndColor('');
      setMeaningMessage('');
      setCheckedRubrics(new Set());
      setFeedbackBanner('บันทึกงานฝึกบรรยายภาพลงฐานข้อมูลเรียบร้อยแล้ว ครูผู้สอนสามารถตรวจให้คะแนนได้ทันที');
    } catch {
      setFormError('เกิดข้อผิดพลาดในการส่งงาน กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A]">
          ห้องฝึกบรรยายและแปลความหมายภาพกราฟิก
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          เลือกตัวอย่างชิ้นงานกราฟิกด้านล่าง แล้วเขียนวิเคราะห์ตามโครงสร้าง 3 ระดับเพื่อส่งให้ครูผู้สอนประเมิน
        </p>
      </div>

      {/* Specimen Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {GRAPHIC_SPECIMENS.map((item) => {
          const active = item.id === specimen.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedId(item.id);
                setCheckedRubrics(new Set());
                setFeedbackBanner(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors ${
                active
                  ? 'bg-[#EFF6FF] border-[#0284C7] text-[#0C4A6E]'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
              }`}
            >
              <p className="text-xs text-slate-500 mb-1">
                {CATEGORY_LABELS[item.category]}
              </p>
              <p className="font-display text-sm font-semibold leading-snug">
                {item.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Two-Zone Practice Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] w-full bg-sky-50 border-b border-slate-100 overflow-hidden">
              {specimen.svgType ? (
                <SpecimenArtwork type={specimen.svgType} className="w-full h-full object-contain" />
              ) : (
                <ResilientImage
                  src={specimen.imageUrl || ''}
                  alt={specimen.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 mb-1">{specimen.context}</p>
              <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-2">
                {specimen.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                คำแนะนำ: {specimen.promptHint}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
              เกณฑ์ตรวจสอบตนเองก่อนส่งงาน
            </h3>
            <div className="space-y-2.5">
              {specimen.rubricChecklist.map((text, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checkedRubrics.has(idx)}
                    onChange={() => handleToggleRubric(idx)}
                    className="mt-1 w-4 h-4 accent-[#0284C7] rounded"
                  />
                  <span>{text}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
        >
          <h3 className="font-display text-lg font-semibold text-[#0F172A]">
            แบบฟอร์มบันทึกคำบรรยายกราฟิก
          </h3>

          {feedbackBanner && (
            <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-sm text-[#0C4A6E] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0284C7]" />
              <span>{feedbackBanner}</span>
            </div>
          )}

          {formError && (
            <div className="p-3.5 rounded-lg bg-slate-100 border border-slate-300 text-sm text-[#0F172A]">
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="lab-visual"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              1. องค์ประกอบที่เห็นจริง (Denotation)
            </label>
            <textarea
              id="lab-visual"
              rows={3}
              maxLength={2000}
              value={visualElements}
              onChange={(e) => setVisualElements(e.target.value)}
              placeholder="เช่น ระบุรูปทรง ภาพสัญลักษณ์ ตัวเลข กราฟ หรือข้อความหลักที่ปรากฏบนภาพ..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label
              htmlFor="lab-focal"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              2. จุดเด่น สี และเส้นทางสายตา (Focal Point & Color)
            </label>
            <textarea
              id="lab-focal"
              rows={3}
              maxLength={2000}
              value={focalAndColor}
              onChange={(e) => setFocalAndColor(e.target.value)}
              placeholder="เช่น สายตาเริ่มมองที่ส่วนใดก่อน สีใดถูกใช้เป็นสีเน้น และความคมชัดเหมาะสมหรือไม่..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
            />
          </div>

          <div>
            <label
              htmlFor="lab-meaning"
              className="block text-sm font-medium text-[#0F172A] mb-1.5"
            >
              3. ความหมายและการสื่อสาร (Connotation)
            </label>
            <textarea
              id="lab-meaning"
              rows={3}
              maxLength={2000}
              value={meaningMessage}
              onChange={(e) => setMeaningMessage(e.target.value)}
              placeholder="เช่น งานนี้ต้องการโน้มน้าวหรือให้ข้อมูลอะไรแก่กลุ่มเป้าหมาย และมีข้อเสนอแนะใดเพิ่มเติม..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/30 focus:border-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting
              ? 'กำลังส่งคำบรรยาย...'
              : isSignedIn
                ? 'ส่งงานบรรยายภาพ'
                : 'เข้าสู่ระบบด้วย Google เพื่อส่งงาน'}
          </button>
        </form>
      </div>

      {/* Submission History */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            ประวัติชิ้นงานของฉัน ({submissions.length})
          </h2>
        </div>

        {!isSignedIn ? (
          <div className="p-8 text-center text-sm text-slate-600">
            กรุณาเข้าสู่ระบบด้วย Google เพื่อดูประวัติการส่งงานและคะแนนตรวจจากครูผู้สอน
          </div>
        ) : submissions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            ยังไม่มีประวัติการส่งงาน ลองเลือกชิ้นงานด้านบนและส่งคำบรรยายแรกของคุณ
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {submissions.map((item) => (
              <div key={item.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      {item.specimenTitle}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span>{formatFirestoreDate(item.createdAt)}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span
                        className={
                          item.status === 'reviewed'
                            ? 'text-[#0284C7] font-medium'
                            : 'text-slate-600'
                        }
                      >
                        {item.status === 'reviewed' ? 'ตรวจให้คะแนนแล้ว' : 'รอครูผู้สอนตรวจ'}
                      </span>
                      {typeof item.score === 'number' && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#0C4A6E] tabular-nums">
                            {item.score}/100 คะแนน
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {item.status === 'submitted' && item.id && (
                    <button
                      type="button"
                      onClick={() => onDeleteSubmission(item.id!)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F172A] px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ลบงาน
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-700 pt-1">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">สิ่งที่เห็นจริง</p>
                    <p className="leading-relaxed">{item.visualElements}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">จุดเด่นและสี</p>
                    <p className="leading-relaxed">{item.focalAndColor}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">ความหมาย</p>
                    <p className="leading-relaxed">{item.meaningMessage}</p>
                  </div>
                </div>

                {item.feedback && (
                  <div className="mt-2 p-3.5 rounded-lg bg-[#F0F7FF] border border-sky-200 text-sm text-[#0C4A6E]">
                    <span className="font-semibold">ข้อเสนอแนะจากครูผู้สอน: </span>
                    {item.feedback}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
