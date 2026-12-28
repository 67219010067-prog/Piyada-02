import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Copy,
  Database,
  Download,
  Plus,
  Search,
  Send,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  GOOGLE_APPS_SCRIPT_CODE,
  HERO_IMAGE_PATH,
  QUIZ_DEFINITIONS,
} from '../data/curriculum';
import { formatFirestoreDate } from '../lib/firebase';
import { downloadCsv, pushToAppsScript } from '../lib/exportCsv';
import { clampText, sanitizeId } from '../lib/validation';
import type {
  IntegrationSettings,
  Lesson,
  LessonCategory,
  QuizAttempt,
  SandboxType,
  Submission,
  Subscriber,
  UserProfile,
} from '../types';

type AdminTab = 'analytics' | 'lessons' | 'submissions' | 'quizzes' | 'subscribers' | 'sheets' | 'users';

interface AdminDashboardViewProps {
  lessons: Lesson[];
  allAttempts: QuizAttempt[];
  allSubmissions: Submission[];
  subscribers: Subscriber[];
  allUsers: UserProfile[];
  settings: IntegrationSettings;
  adminUids: Set<string>;
  currentUid: string;
  onSeedLessons: () => Promise<void>;
  onSaveLesson: (lesson: Omit<Lesson, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  onDeleteLesson: (lessonId: string) => Promise<void>;
  onGradeSubmission: (submissionId: string, score: number, feedback: string) => Promise<void>;
  onDeleteSubscriber: (subscriberId: string) => Promise<void>;
  onSaveSettings: (next: Omit<IntegrationSettings, 'updatedAt'>) => Promise<void>;
  onToggleAdminRole: (user: UserProfile, makeAdmin: boolean) => Promise<void>;
}

export function AdminDashboardView({
  lessons,
  allAttempts,
  allSubmissions,
  subscribers,
  allUsers,
  settings,
  adminUids,
  currentUid,
  onSeedLessons,
  onSaveLesson,
  onDeleteLesson,
  onGradeSubmission,
  onDeleteSubscriber,
  onSaveSettings,
  onToggleAdminRole,
}: AdminDashboardViewProps) {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Lesson Form state
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lTitle, setLTitle] = useState('');
  const [lUnit, setLUnit] = useState(5);
  const [lSummary, setLSummary] = useState('');
  const [lContent, setLContent] = useState('');
  const [lCategory, setLCategory] = useState<LessonCategory>('narration');
  const [lDuration, setLDuration] = useState(20);
  const [lSandbox, setLSandbox] = useState<SandboxType>('none');
  const [lKeyPoints, setLKeyPoints] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);
  const [lessonMsg, setLessonMsg] = useState<string | null>(null);

  // Grading state
  const [gradeScores, setGradeScores] = useState<Record<string, string>>({});
  const [gradeFeedbacks, setGradeFeedbacks] = useState<Record<string, string>>({});
  const [gradingId, setGradingId] = useState<string | null>(null);

  // Sheets Integration state
  const [appsScriptUrl, setAppsScriptUrl] = useState(settings.appsScriptUrl);
  const [googleSheetUrl, setGoogleSheetUrl] = useState(settings.googleSheetUrl);
  const [autoSync, setAutoSync] = useState(settings.autoSync);
  const [savingSettings, setSavingSettings] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const avgQuizScore = useMemo(() => {
    if (allAttempts.length === 0) return 0;
    return Math.round(allAttempts.reduce((s, a) => s + a.score, 0) / allAttempts.length);
  }, [allAttempts]);

  const quizChartData = useMemo(() => {
    return QUIZ_DEFINITIONS.map((q) => {
      const items = allAttempts.filter((a) => a.quizType === q.type);
      const avg = items.length > 0 ? Math.round(items.reduce((s, a) => s + a.score, 0) / items.length) : 0;
      return { name: q.shortLabel, avg, count: items.length };
    });
  }, [allAttempts]);

  const filteredAttempts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allAttempts;
    return allAttempts.filter(
      (a) =>
        a.userName.toLowerCase().includes(q) ||
        a.userEmail.toLowerCase().includes(q) ||
        a.quizTitle.toLowerCase().includes(q)
    );
  }, [allAttempts, searchQuery]);

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.level.toLowerCase().includes(q)
    );
  }, [subscribers, searchQuery]);

  const resetLessonForm = () => {
    setEditingLessonId(null);
    setLTitle('');
    setLUnit(lessons.length + 1);
    setLSummary('');
    setLContent('');
    setLCategory('narration');
    setLDuration(20);
    setLSandbox('none');
    setLKeyPoints('');
  };

  const handleEditLesson = (lesson: Lesson) => {
    setEditingLessonId(lesson.lessonId);
    setLTitle(lesson.title);
    setLUnit(lesson.unitNumber);
    setLSummary(lesson.summary);
    setLContent(lesson.content);
    setLCategory(lesson.category);
    setLDuration(lesson.durationMinutes);
    setLSandbox(lesson.sandboxType);
    setLKeyPoints(lesson.keyPoints.join('\n'));
    setLessonMsg(null);
  };

  const handleLessonSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLessonMsg(null);
    const title = clampText(lTitle, 180);
    const summary = clampText(lSummary, 500);
    const content = clampText(lContent, 8000);
    if (!title || !summary || !content) {
      setLessonMsg('กรุณากรอกชื่อบทเรียน คำอธิบายย่อ และเนื้อหาให้ครบถ้วน');
      return;
    }

    const lessonId = editingLessonId
      ? editingLessonId
      : sanitizeId(`unit-${String(lUnit).padStart(2, '0')}-${Date.now().toString(36)}`);
    const keyPoints = lKeyPoints
      .split('\n')
      .map((k) => clampText(k, 300))
      .filter(Boolean)
      .slice(0, 10);

    setSavingLesson(true);
    try {
      await onSaveLesson(
        {
          lessonId,
          unitNumber: Math.max(1, Math.min(99, Number(lUnit) || 1)),
          title,
          summary,
          content,
          category: lCategory,
          durationMinutes: Math.max(1, Math.min(600, Number(lDuration) || 20)),
          imageUrl: HERO_IMAGE_PATH,
          keyPoints: keyPoints.length > 0 ? keyPoints : ['สรุปสาระสำคัญของหน่วยการเรียนรู้'],
          sandboxType: lSandbox,
          published: true,
        },
        !editingLessonId
      );
      setLessonMsg(editingLessonId ? 'อัปเดตบทเรียนเรียบร้อยแล้ว' : 'เพิ่มบทเรียนใหม่เรียบร้อยแล้ว');
      resetLessonForm();
    } finally {
      setSavingLesson(false);
    }
  };

  const handleGrade = async (sub: Submission) => {
    if (!sub.id) return;
    const rawScore = gradeScores[sub.id] ?? String(sub.score ?? 80);
    const score = Math.max(0, Math.min(100, Number(rawScore) || 0));
    const feedback = clampText(gradeFeedbacks[sub.id] ?? sub.feedback ?? 'วิเคราะห์ได้ชัดเจนดีมาก', 1500);
    setGradingId(sub.id);
    try {
      await onGradeSubmission(sub.id, score, feedback);
    } finally {
      setGradingId(null);
    }
  };

  const handleSaveIntegration = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSyncStatus(null);
    try {
      await onSaveSettings({
        appsScriptUrl: clampText(appsScriptUrl, 500),
        googleSheetUrl: clampText(googleSheetUrl, 500),
        autoSync,
      });
      setSyncStatus('บันทึกการตั้งค่า Google Apps Script และ Google Sheets เรียบร้อยแล้ว');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTestWebhook = async () => {
    setSyncStatus('กำลังทดสอบส่งสัญญาณไปยัง Google Apps Script...');
    const res = await pushToAppsScript(appsScriptUrl, 'ping', {
      source: 'GRAPHIC LEARNING Admin Dashboard',
    });
    setSyncStatus(res.message);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0284C7] mb-1">
            ระบบผู้ดูแลเว็บไซต์ · แยกสิทธิ์การใช้งาน (RBAC)
          </p>
          <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A]">
            Admin Dashboard &amp; รายงานสรุปผล
          </h1>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={async () => {
            setSeeding(true);
            try {
              await onSeedLessons();
            } finally {
              setSeeding(false);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
        >
          <Database className="w-4 h-4 text-[#0284C7]" />
          {seeding ? 'กำลังนำเข้า...' : 'นำเข้าบทเรียนมาตรฐานลงฐานข้อมูล'}
        </button>
      </div>

      {/* Admin Tab Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
        {[
          { id: 'analytics', label: 'ภาพรวมรายงาน' },
          { id: 'submissions', label: `ตรวจงาน (${allSubmissions.filter((s) => s.status === 'submitted').length})` },
          { id: 'quizzes', label: 'ผลแบบทดสอบ' },
          { id: 'lessons', label: 'จัดการบทเรียน' },
          { id: 'subscribers', label: `ผู้สมัครอีเมล (${subscribers.length})` },
          { id: 'sheets', label: 'Google Sheets' },
          { id: 'users', label: 'สิทธิ์ผู้ใช้' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id as AdminTab);
              setSearchQuery('');
            }}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white text-[#0C4A6E] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab: Analytics */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'นักเรียนที่ลงทะเบียน', value: allUsers.length, sub: 'บัญชี Google ทั้งหมด' },
              { label: 'คะแนนเฉลี่ยรวม', value: `${avgQuizScore}%`, sub: `จาก ${allAttempts.length} ครั้งที่ทดสอบ` },
              { label: 'ชิ้นงานฝึกบรรยายภาพ', value: allSubmissions.length, sub: `รอตรวจ ${allSubmissions.filter((s) => s.status === 'submitted').length} ชิ้น` },
              { label: 'ผู้สมัครรับอีเมล / QR', value: subscribers.length, sub: 'รายชื่อพร้อมส่งออก CSV' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500 mb-2">{kpi.label}</p>
                <p className="font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
                  {kpi.value}
                </p>
                <p className="text-xs text-slate-500 mt-1">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-1">
              คะแนนเฉลี่ยรายแบบทดสอบทั้งห้อง
            </h2>
            <p className="text-xs text-slate-500 mb-5">เปรียบเทียบค่าเฉลี่ยร้อยละ (%) ของแต่ละชุดแบบทดสอบ</p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={quizChartData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 13 }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: '#F0F7FF' }}
                    contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '13px' }}
                  />
                  <Bar dataKey="avg" name="คะแนนเฉลี่ย (%)" fill="#0284C7" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Submissions Grading */}
      {tab === 'submissions' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              ตรวจชิ้นงานฝึกบรรยายภาพ ({allSubmissions.length})
            </h2>
          </div>

          {allSubmissions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">ยังไม่มีนักเรียนส่งชิ้นงานเข้ามา</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allSubmissions.map((sub) => {
                const key = sub.id || '';
                return (
                  <div key={key} className="p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-semibold text-[#0F172A]">
                          {sub.specimenTitle}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span>{sub.userName}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{sub.userEmail}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{formatFirestoreDate(sub.createdAt)}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className={sub.status === 'reviewed' ? 'text-[#0284C7] font-medium' : 'text-slate-700'}>
                            {sub.status === 'reviewed' ? 'ตรวจแล้ว' : 'รอตรวจ'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-700 bg-[#F8FBFF] border border-slate-200 rounded-xl p-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1">1. สิ่งที่เห็นจริง</p>
                        <p className="leading-relaxed">{sub.visualElements}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1">2. จุดเด่นและสี</p>
                        <p className="leading-relaxed">{sub.focalAndColor}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1">3. ความหมาย</p>
                        <p className="leading-relaxed">{sub.meaningMessage}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          คะแนน (0–100)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={gradeScores[key] ?? String(sub.score ?? 85)}
                          onChange={(e) =>
                            setGradeScores((p) => ({ ...p, [key]: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:border-[#0284C7]"
                        />
                      </div>
                      <div className="md:col-span-7">
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          ข้อเสนอแนะถึงนักเรียน
                        </label>
                        <input
                          type="text"
                          maxLength={1500}
                          value={gradeFeedbacks[key] ?? sub.feedback ?? ''}
                          onChange={(e) =>
                            setGradeFeedbacks((p) => ({ ...p, [key]: e.target.value }))
                          }
                          placeholder="เช่น บรรยายองค์ประกอบได้ดีมาก ลองขยายเหตุผลเรื่องสีเน้นเพิ่มเติม..."
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-[#0284C7]"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <button
                          type="button"
                          disabled={gradingId === key}
                          onClick={() => handleGrade(sub)}
                          className="w-full px-4 py-2 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 whitespace-nowrap"
                        >
                          {gradingId === key ? 'กำลังบันทึก...' : 'บันทึกคะแนนตรวจ'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Quiz Results */}
      {tab === 'quizzes' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อนักเรียน อีเมล หรือชื่อชุดข้อสอบ"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0284C7]"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'graphic-learning-quiz-results.csv',
                  ['ชื่อนักเรียน', 'อีเมล', 'แบบทดสอบ', 'ถูก', 'ทั้งหมด', 'คะแนน(%)', 'วันที่'],
                  filteredAttempts.map((a) => [
                    a.userName,
                    a.userEmail,
                    a.quizTitle,
                    a.correctCount,
                    a.totalQuestions,
                    a.score,
                    formatFirestoreDate(a.createdAt),
                  ])
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
            >
              <Download className="w-4 h-4 text-[#0284C7]" />
              ส่งออก CSV (เปิดใน Google Sheets)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">นักเรียน</th>
                  <th className="py-3 px-4">แบบทดสอบ</th>
                  <th className="py-3 px-4 text-right">ถูก/ทั้งหมด</th>
                  <th className="py-3 px-4 text-right">คะแนน</th>
                  <th className="py-3 px-5">วันที่</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttempts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      ไม่พบข้อมูลคะแนนแบบทดสอบ
                    </td>
                  </tr>
                ) : (
                  filteredAttempts.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-5">
                        <p className="font-medium text-[#0F172A]">{a.userName}</p>
                        <p className="text-xs text-slate-500">{a.userEmail}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{a.quizTitle}</td>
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Lesson Management CRUD */}
      {tab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleLessonSubmit}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                {editingLessonId ? 'แก้ไขบทเรียน' : 'เพิ่มบทเรียนใหม่'}
              </h2>
              {editingLessonId && (
                <button
                  type="button"
                  onClick={resetLessonForm}
                  className="text-xs text-slate-500 hover:text-[#0F172A]"
                >
                  ยกเลิก
                </button>
              )}
            </div>

            {lessonMsg && (
              <p className="text-sm text-[#0284C7] font-medium">{lessonMsg}</p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">หน่วยที่</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={lUnit}
                  onChange={(e) => setLUnit(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">เวลาเรียน (นาที)</label>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={lDuration}
                  onChange={(e) => setLDuration(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ชื่อบทเรียน</label>
              <input
                type="text"
                maxLength={180}
                value={lTitle}
                onChange={(e) => setLTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">หมวดหมู่</label>
                <select
                  value={lCategory}
                  onChange={(e) => setLCategory(e.target.value as LessonCategory)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="narration">การบรรยาย</option>
                  <option value="color">ทฤษฎีสี</option>
                  <option value="typography">ตัวอักษร</option>
                  <option value="composition">การจัดวาง</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">ห้องทดลองประกอบ</label>
                <select
                  value={lSandbox}
                  onChange={(e) => setLSandbox(e.target.value as SandboxType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="none">ไม่มี</option>
                  <option value="interpretation">วิเคราะห์ภาพ</option>
                  <option value="color">คู่สี WCAG</option>
                  <option value="typography">ตัวอักษรไทย</option>
                  <option value="grid">เส้นกริด</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">คำอธิบายย่อ</label>
              <textarea
                rows={2}
                maxLength={500}
                value={lSummary}
                onChange={(e) => setLSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">เนื้อหาบทเรียน</label>
              <textarea
                rows={4}
                maxLength={8000}
                value={lContent}
                onChange={(e) => setLContent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                ประเด็นสำคัญ (บรรทัดละ 1 ข้อ)
              </label>
              <textarea
                rows={2}
                value={lKeyPoints}
                onChange={(e) => setLKeyPoints(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingLesson}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {savingLesson ? 'กำลังบันทึก...' : editingLessonId ? 'อัปเดตบทเรียน' : 'บันทึกบทเรียนใหม่'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
            {lessons.map((l) => (
              <div key={l.lessonId} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    หน่วยที่ {String(l.unitNumber).padStart(2, '0')} · {CATEGORY_LABELS[l.category]} · {l.durationMinutes} นาที
                  </p>
                  <h3 className="font-display text-base font-semibold text-[#0F172A] mt-0.5">
                    {l.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditLesson(l)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                  >
                    แก้ไข
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLesson(l.lessonId)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100"
                    aria-label={`ลบบทเรียน ${l.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Email Subscribers */}
      {tab === 'subscribers' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ อีเมล หรือระดับชั้น"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#0284C7]"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'graphic-learning-subscribers.csv',
                  ['ชื่อ-นามสกุล', 'อีเมล', 'ระดับชั้น', 'ช่องทาง', 'วันที่สมัคร'],
                  filteredSubscribers.map((s) => [
                    s.fullName,
                    s.email,
                    s.level,
                    s.source === 'qr' ? 'QR Code' : 'แบบฟอร์มเว็บ',
                    formatFirestoreDate(s.createdAt),
                  ])
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#0284C7]" />
              ส่งออก CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">ชื่อ-นามสกุล</th>
                  <th className="py-3 px-4">อีเมล</th>
                  <th className="py-3 px-4">ระดับชั้น</th>
                  <th className="py-3 px-4">ช่องทาง</th>
                  <th className="py-3 px-5">วันที่</th>
                  <th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubscribers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      ยังไม่มีผู้สมัครรับข้อมูลทางอีเมล
                    </td>
                  </tr>
                ) : (
                  filteredSubscribers.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-5 font-medium text-[#0F172A]">{s.fullName}</td>
                      <td className="py-3 px-4 text-slate-700">{s.email}</td>
                      <td className="py-3 px-4 text-slate-600">{s.level}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {s.source === 'qr' ? 'QR Code' : 'แบบฟอร์ม'}
                      </td>
                      <td className="py-3 px-5 text-xs text-slate-500 whitespace-nowrap">
                        {formatFirestoreDate(s.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {s.id && (
                          <button
                            type="button"
                            onClick={() => onDeleteSubscriber(s.id!)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100"
                            aria-label={`ลบ ${s.email}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Google Apps Script & Sheets Integration */}
      {tab === 'sheets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveIntegration}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-1">
                เชื่อมต่อ Google Apps Script &amp; Google Sheets
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                ระบบหลักบันทึกข้อมูลแบบเรียลไทม์บน Firebase Firestore และสามารถส่งสำเนาผลสอบ งานนักเรียน
                และผู้สมัครอีเมลไปยัง Google Sheets ผ่าน Web App URL ของคุณได้จริง
              </p>
            </div>

            {syncStatus && (
              <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-sm text-[#0C4A6E] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5" />
                <span>{syncStatus}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                Google Apps Script Web App URL
              </label>
              <input
                type="url"
                maxLength={500}
                value={appsScriptUrl}
                onChange={(e) => setAppsScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-1.5">
                ลิงก์ Google Sheet (สำหรับอ้างอิงเปิดดู)
              </label>
              <input
                type="url"
                maxLength={500}
                value={googleSheetUrl}
                onChange={(e) => setGoogleSheetUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0284C7]"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="w-4 h-4 accent-[#0284C7]"
              />
              <span>ซิงค์ข้อมูลใหม่อัตโนมัติไปยัง Google Sheets เมื่อมีรายการใหม่</span>
            </label>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60"
              >
                {savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
              </button>
              <button
                type="button"
                onClick={handleTestWebhook}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                <Send className="w-4 h-4 text-[#0284C7]" />
                ทดสอบเชื่อมต่อ Sheets
              </button>
            </div>
          </form>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                โค้ด Google Apps Script (Code.gs) พร้อมใช้งาน
              </h3>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
              >
                {copiedCode ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7]" /> คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> คัดลอกโค้ด
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-[#0F172A] text-sky-100 text-xs font-mono overflow-x-auto max-h-[380px] leading-relaxed">
              {GOOGLE_APPS_SCRIPT_CODE}
            </pre>
          </div>
        </div>
      )}

      {/* Tab: User Roles (RBAC) */}
      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#0284C7]" />
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              จัดการสิทธิ์ผู้ใช้งาน ({allUsers.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">ชื่อ-นามสกุล</th>
                  <th className="py-3 px-4">อีเมล</th>
                  <th className="py-3 px-4">รหัสนักเรียน / ห้อง</th>
                  <th className="py-3 px-4">สิทธิ์</th>
                  <th className="py-3 px-5 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allUsers.map((u) => {
                  const isRowAdmin = u.role === 'admin' || adminUids.has(u.uid);
                  const isSelf = u.uid === currentUid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#F8FBFF]">
                      <td className="py-3 px-5 font-medium text-[#0F172A]">{u.displayName}</td>
                      <td className="py-3 px-4 text-slate-600">{u.email}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-xs">
                        {u.studentCode || '-'} {u.classroom ? `· ${u.classroom}` : ''}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#0C4A6E]">
                        {isRowAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'นักเรียน (Student)'}
                      </td>
                      <td className="py-3 px-5 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onToggleAdminRole(u, !isRowAdmin)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
                          >
                            {isRowAdmin ? 'เปลี่ยนเป็นนักเรียน' : 'ตั้งเป็นผู้ดูแล'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
