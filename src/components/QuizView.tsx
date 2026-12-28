import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react';
import { QUIZ_DEFINITIONS } from '../data/curriculum';
import { formatFirestoreDate } from '../lib/firebase';
import type { QuizAttempt, QuizDefinition, QuizType } from '../types';

interface QuizViewProps {
  attempts: QuizAttempt[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onSaveAttempt: (payload: {
    quizType: QuizType;
    quizTitle: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    answers: number[];
  }) => Promise<void>;
}

export function QuizView({
  attempts,
  isSignedIn,
  onSignIn,
  onSaveAttempt,
}: QuizViewProps) {
  const [activeQuiz, setActiveQuiz] = useState<QuizDefinition | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    correctCount: number;
    totalQuestions: number;
    saved: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const chartData = useMemo(() => {
    return QUIZ_DEFINITIONS.map((q) => {
      const matching = attempts.filter((a) => a.quizType === q.type);
      const best = matching.length > 0 ? Math.max(...matching.map((a) => a.score)) : 0;
      return {
        name: q.shortLabel,
        score: best,
      };
    });
  }, [attempts]);

  const startQuiz = (quiz: QuizDefinition) => {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setSubmittedResult(null);
  };

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (submittedResult) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    const total = activeQuiz.questions.length;
    let correct = 0;
    activeQuiz.questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) correct += 1;
    });
    const score = Math.round((correct / total) * 100);

    let saved = false;
    if (isSignedIn) {
      setSaving(true);
      try {
        await onSaveAttempt({
          quizType: activeQuiz.type,
          quizTitle: activeQuiz.title,
          score,
          correctCount: correct,
          totalQuestions: total,
          answers: answers.map((a) => (a < 0 ? 0 : a)),
        });
        saved = true;
      } finally {
        setSaving(false);
      }
    }

    setSubmittedResult({ score, correctCount: correct, totalQuestions: total, saved });
  };

  const allAnswered = answers.length > 0 && answers.every((a) => a >= 0);

  if (activeQuiz) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveQuiz(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0C4A6E]"
          >
            <ArrowLeft className="w-4 h-4" />
            กลับไปรายการแบบทดสอบ
          </button>
          <p className="text-xs text-slate-500">
            <span>{activeQuiz.questions.length} ข้อ</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>แนะนำเวลา {activeQuiz.durationMinutes} นาที</span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 lg:p-8">
          <h1 className="font-display text-2xl font-bold text-[#0F172A] mb-1">
            {activeQuiz.title}
          </h1>
          <p className="text-sm text-slate-600 mb-6">{activeQuiz.description}</p>

          {submittedResult && (
            <div className="mb-8 p-6 rounded-xl bg-[#F0F7FF] border border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#0284C7] mb-1">สรุปผลการทดสอบ</p>
                <p className="font-display text-2xl font-bold text-[#0C4A6E] tabular-nums">
                  {submittedResult.score}% ({submittedResult.correctCount} / {submittedResult.totalQuestions} ข้อ)
                </p>
                <p className="text-sm text-slate-700 mt-1">
                  {submittedResult.saved
                    ? 'บันทึกคะแนนลงฐานข้อมูลเรียบร้อยแล้ว'
                    : 'ยังไม่ได้เข้าสู่ระบบ คะแนนนี้แสดงเฉพาะรอบปัจจุบัน'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] whitespace-nowrap"
                  >
                    เข้าสู่ระบบเพื่อเก็บสถิติ
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => startQuiz(activeQuiz)}
                  className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-[#0F172A] text-sm font-medium hover:bg-slate-50 whitespace-nowrap"
                >
                  ทำใหม่อีกครั้ง
                </button>
              </div>
            </div>
          )}

          <div className="space-y-6">
            {activeQuiz.questions.map((q, qIdx) => {
              const userChoice = answers[qIdx];
              const isCorrect = submittedResult && userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="pb-6 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <p className="font-display text-base font-semibold text-[#0F172A] mb-3">
                    <span className="font-mono text-[#0284C7] mr-2 tabular-nums">
                      {qIdx + 1}.
                    </span>
                    {q.question}
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = userChoice === optIdx;
                      const showRight = submittedResult && optIdx === q.correctIndex;
                      const showWrong = submittedResult && selected && optIdx !== q.correctIndex;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={Boolean(submittedResult)}
                          onClick={() => handleSelectOption(qIdx, optIdx)}
                          className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${
                            showRight
                              ? 'bg-[#EFF6FF] border-[#0284C7] text-[#0C4A6E] font-medium'
                              : showWrong
                                ? 'bg-slate-100 border-slate-400 text-slate-800'
                                : selected
                                  ? 'bg-[#F0F7FF] border-[#0284C7] text-[#0C4A6E] font-medium'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span>{opt}</span>
                          {showRight && <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0" />}
                          {showWrong && <XCircle className="w-4 h-4 text-slate-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {submittedResult && (
                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        isCorrect ? 'text-[#0C4A6E]' : 'text-slate-600'
                      }`}
                    >
                      <span className="font-semibold">คำอธิบาย: </span>
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!submittedResult && (
            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-slate-500 tabular-nums">
                ตอบแล้ว {answers.filter((a) => a >= 0).length} / {activeQuiz.questions.length} ข้อ
              </p>
              <button
                type="button"
                disabled={!allAnswered || saving}
                onClick={handleSubmitQuiz}
                className="px-6 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {saving ? 'กำลังส่งคำตอบและบันทึก...' : 'ส่งคำตอบและดูคะแนน'}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A]">
          แบบทดสอบประเมินความรู้
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          เลือกแบบทดสอบก่อนเรียน หลังเรียน หรือแบบฝึกหัดรายหน่วยเพื่อติดตามพัฒนาการ
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {QUIZ_DEFINITIONS.map((quiz) => {
          const past = attempts.filter((a) => a.quizType === quiz.type);
          const best = past.length > 0 ? Math.max(...past.map((a) => a.score)) : null;
          return (
            <div
              key={quiz.type}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col"
            >
              <p className="text-xs text-slate-500 mb-2">
                <span>{quiz.questions.length} ข้อ</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{quiz.durationMinutes} นาที</span>
                {best !== null && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="text-[#0284C7] font-medium font-mono tabular-nums">
                      คะแนนสูงสุด {best}%
                    </span>
                  </>
                )}
              </p>
              <h2 className="font-display text-xl font-semibold text-[#0F172A] mb-2">
                {quiz.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                {quiz.description}
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => startQuiz(quiz)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  {best !== null ? 'ทำแบบทดสอบอีกครั้ง' : 'เริ่มทำแบบทดสอบ'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Progress Chart & Attempt Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0F172A] mb-1">
            กราฟเปรียบเทียบคะแนนสูงสุด
          </h2>
          <p className="text-xs text-slate-500 mb-4">คะแนนร้อยละ (%) ของแต่ละแบบทดสอบ</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F0F7FF' }}
                  contentStyle={{
                    borderRadius: '10px',
                    borderColor: '#CBD5E1',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="score" name="คะแนน (%)" fill="#0284C7" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              ประวัติการทำแบบทดสอบ ({attempts.length})
            </h2>
          </div>

          {!isSignedIn ? (
            <div className="p-8 text-center text-sm text-slate-600">
              กรุณาเข้าสู่ระบบด้วย Google เพื่อเก็บประวัติคะแนนและกราฟพัฒนาการ
            </div>
          ) : attempts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              ยังไม่มีประวัติการทำแบบทดสอบ
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">แบบทดสอบ</th>
                    <th className="py-3 px-4 text-right">ถูก/ทั้งหมด</th>
                    <th className="py-3 px-4 text-right">คะแนน</th>
                    <th className="py-3 px-5">วันที่ทำ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attempts.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-5 font-medium text-[#0F172A]">{a.quizTitle}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {a.correctCount}/{a.totalQuestions}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#0284C7]">
                        {a.score}%
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {formatFirestoreDate(a.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
