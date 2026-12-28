import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PenTool,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { LessonsView } from './components/LessonsView';
import { NarrationLabView } from './components/NarrationLabView';
import { QuizView } from './components/QuizView';
import { SubscribeView } from './components/SubscribeView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { DEFAULT_LESSONS } from './data/curriculum';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { pushToAppsScript } from './lib/exportCsv';
import { generateDocId } from './lib/validation';
import type {
  IntegrationSettings,
  Lesson,
  NavSection,
  QuizAttempt,
  QuizType,
  Submission,
  Subscriber,
  UserProfile,
} from './types';

function WorkspaceApp() {
  const {
    user,
    profile,
    authReady,
    authLoading,
    isAdmin,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
    updateStudentInfo,
  } = useAuth();

  const [section, setSection] = useState<NavSection>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('source') === 'qr') {
      return 'subscribe';
    }
    return 'overview';
  });
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Public lessons (fallback cleanly to default curriculum until seeded in Firestore)
  const [remoteLessons, setRemoteLessons] = useState<Lesson[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [myAttempts, setMyAttempts] = useState<QuizAttempt[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Submission[]>([]);

  // Admin datasets
  const [allAttempts, setAllAttempts] = useState<QuizAttempt[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<Submission[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [adminUids, setAdminUids] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<IntegrationSettings>({
    appsScriptUrl: '',
    googleSheetUrl: '',
    autoSync: false,
  });

  const lessons = useMemo<Lesson[]>(() => {
    if (remoteLessons.length > 0) {
      return [...remoteLessons].sort((a, b) => a.unitNumber - b.unitNumber);
    }
    return DEFAULT_LESSONS.map((l) => ({ ...l }));
  }, [remoteLessons]);

  const loadLessons = useCallback(async () => {
    try {
      const q = isAdmin
        ? query(collection(db, 'lessons'), orderBy('unitNumber', 'asc'), limit(50))
        : query(collection(db, 'lessons'), where('published', '==', true), limit(50));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ ...(d.data() as Lesson), lessonId: d.id }));
      setRemoteLessons(list);
    } catch {
      // If rules restrict or collection empty, keep default curriculum viewable
      setRemoteLessons([]);
    }
  }, [isAdmin]);

  const loadUserData = useCallback(async (uid: string) => {
    try {
      const progSnap = await getDocs(
        query(collection(db, 'users', uid, 'progress'), limit(100))
      );
      const done = new Set<string>();
      progSnap.forEach((d) => {
        if ((d.data() as { completed?: boolean }).completed) {
          done.add(d.id);
        }
      });
      setCompletedIds(done);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `users/${uid}/progress`);
    }

    try {
      const attSnap = await getDocs(
        query(
          collection(db, 'quizAttempts'),
          where('userId', '==', uid),
          limit(50)
        )
      );
      const list = attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as QuizAttempt) }));
      setMyAttempts(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'quizAttempts');
    }

    try {
      const subSnap = await getDocs(
        query(
          collection(db, 'submissions'),
          where('userId', '==', uid),
          limit(50)
        )
      );
      const list = subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Submission) }));
      setMySubmissions(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'submissions');
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    try {
      const [attSnap, subSnap, subscriberSnap, userSnap, adminSnap, settingSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'quizAttempts'), limit(200))),
          getDocs(query(collection(db, 'submissions'), limit(200))),
          getDocs(query(collection(db, 'subscribers'), limit(200))),
          getDocs(query(collection(db, 'users'), limit(200))),
          getDocs(query(collection(db, 'admins'), limit(100))),
          getDocs(query(collection(db, 'settings'), limit(10))),
        ]);

      setAllAttempts(attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as QuizAttempt) })));
      setAllSubmissions(subSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Submission) })));
      setSubscribers(subscriberSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Subscriber) })));
      setAllUsers(userSnap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
      setAdminUids(new Set(adminSnap.docs.map((d) => d.id)));

      const intDoc = settingSnap.docs.find((d) => d.id === 'integrations');
      if (intDoc) {
        const data = intDoc.data() as IntegrationSettings;
        setSettings({
          appsScriptUrl: data.appsScriptUrl || '',
          googleSheetUrl: data.googleSheetUrl || '',
          autoSync: Boolean(data.autoSync),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin-dashboard');
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    void loadLessons();
    if (user) {
      void loadUserData(user.uid);
      if (isAdmin) {
        void loadAdminData();
      }
    } else {
      setCompletedIds(new Set());
      setMyAttempts([]);
      setMySubmissions([]);
      setAllAttempts([]);
      setAllSubmissions([]);
      setSubscribers([]);
      setAllUsers([]);
      setAdminUids(new Set());
    }
  }, [authReady, user, isAdmin, loadLessons, loadUserData, loadAdminData]);

  // Handlers
  const handleToggleLessonComplete = async (lessonId: string, nextValue: boolean) => {
    if (!user) return;
    const path = `users/${user.uid}/progress/${lessonId}`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'progress', lessonId), {
        lessonId,
        userId: user.uid,
        completed: nextValue,
        completedAt: serverTimestamp(),
      });
      setCompletedIds((prev) => {
        const next = new Set(prev);
        if (nextValue) next.add(lessonId);
        else next.delete(lessonId);
        return next;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleSaveQuizAttempt = async (payload: {
    quizType: QuizType;
    quizTitle: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    answers: number[];
  }) => {
    if (!user) return;
    const docId = generateDocId('quiz');
    const record = {
      userId: user.uid,
      userName: profile?.displayName || user.displayName || 'ผู้เรียน',
      userEmail: profile?.email || user.email || '',
      quizType: payload.quizType,
      quizTitle: payload.quizTitle,
      score: payload.score,
      correctCount: payload.correctCount,
      totalQuestions: payload.totalQuestions,
      answers: payload.answers,
    };
    try {
      await setDoc(doc(db, 'quizAttempts', docId), {
        ...record,
        createdAt: serverTimestamp(),
      });
      setMyAttempts((prev) => [{ id: docId, ...record, createdAt: new Date() }, ...prev]);
      if (isAdmin) {
        setAllAttempts((prev) => [{ id: docId, ...record, createdAt: new Date() }, ...prev]);
      }
      if (settings.autoSync && settings.appsScriptUrl) {
        void pushToAppsScript(settings.appsScriptUrl, 'quizAttempt', record);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `quizAttempts/${docId}`);
    }
  };

  const handleCreateSubmission = async (payload: {
    specimenId: string;
    specimenTitle: string;
    visualElements: string;
    focalAndColor: string;
    meaningMessage: string;
  }) => {
    if (!user) return;
    const docId = generateDocId('sub');
    const record: Omit<Submission, 'id'> = {
      userId: user.uid,
      userName: profile?.displayName || user.displayName || 'ผู้เรียน',
      userEmail: profile?.email || user.email || '',
      specimenId: payload.specimenId,
      specimenTitle: payload.specimenTitle,
      visualElements: payload.visualElements,
      focalAndColor: payload.focalAndColor,
      meaningMessage: payload.meaningMessage,
      status: 'submitted',
    };
    try {
      await setDoc(doc(db, 'submissions', docId), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const localRecord: Submission = {
        id: docId,
        ...record,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      setMySubmissions((prev) => [localRecord, ...prev]);
      if (isAdmin) {
        setAllSubmissions((prev) => [localRecord, ...prev]);
      }
      if (settings.autoSync && settings.appsScriptUrl) {
        void pushToAppsScript(settings.appsScriptUrl, 'submission', record as Record<string, unknown>);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `submissions/${docId}`);
    }
  };

  const handleDeleteSubmission = async (submissionId: string) => {
    try {
      await deleteDoc(doc(db, 'submissions', submissionId));
      setMySubmissions((prev) => prev.filter((s) => s.id !== submissionId));
      setAllSubmissions((prev) => prev.filter((s) => s.id !== submissionId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `submissions/${submissionId}`);
    }
  };

  const handleSubscribe = async (payload: {
    fullName: string;
    email: string;
    level: string;
    source: 'form' | 'qr';
  }) => {
    const docId = generateDocId('mail');
    try {
      await setDoc(doc(db, 'subscribers', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      if (isAdmin) {
        setSubscribers((prev) => [{ id: docId, ...payload, createdAt: new Date() }, ...prev]);
      }
      if (settings.autoSync && settings.appsScriptUrl) {
        void pushToAppsScript(settings.appsScriptUrl, 'subscriber', payload as Record<string, unknown>);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `subscribers/${docId}`);
    }
  };

  // Admin handlers
  const handleSeedLessons = async () => {
    for (const lesson of DEFAULT_LESSONS) {
      await setDoc(doc(db, 'lessons', lesson.lessonId), {
        ...lesson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await loadLessons();
  };

  const handleSaveLesson = async (
    lesson: Omit<Lesson, 'createdAt' | 'updatedAt'>,
    isNew: boolean
  ) => {
    const ref = doc(db, 'lessons', lesson.lessonId);
    try {
      if (isNew) {
        await setDoc(ref, {
          ...lesson,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          unitNumber: lesson.unitNumber,
          title: lesson.title,
          summary: lesson.summary,
          content: lesson.content,
          category: lesson.category,
          durationMinutes: lesson.durationMinutes,
          imageUrl: lesson.imageUrl,
          keyPoints: lesson.keyPoints,
          sandboxType: lesson.sandboxType,
          published: lesson.published,
          updatedAt: serverTimestamp(),
        });
      }
      await loadLessons();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `lessons/${lesson.lessonId}`);
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    try {
      await deleteDoc(doc(db, 'lessons', lessonId));
      setRemoteLessons((prev) => prev.filter((l) => l.lessonId !== lessonId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `lessons/${lessonId}`);
    }
  };

  const handleGradeSubmission = async (
    submissionId: string,
    score: number,
    feedback: string
  ) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'submissions', submissionId), {
        status: 'reviewed',
        score,
        feedback,
        reviewedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setAllSubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? { ...s, status: 'reviewed', score, feedback, reviewedBy: user.uid }
            : s
        )
      );
      setMySubmissions((prev) =>
        prev.map((s) =>
          s.id === submissionId
            ? { ...s, status: 'reviewed', score, feedback, reviewedBy: user.uid }
            : s
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `submissions/${submissionId}`);
    }
  };

  const handleDeleteSubscriber = async (subscriberId: string) => {
    try {
      await deleteDoc(doc(db, 'subscribers', subscriberId));
      setSubscribers((prev) => prev.filter((s) => s.id !== subscriberId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `subscribers/${subscriberId}`);
    }
  };

  const handleSaveSettings = async (next: Omit<IntegrationSettings, 'updatedAt'>) => {
    try {
      await setDoc(doc(db, 'settings', 'integrations'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      setSettings(next);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/integrations');
    }
  };

  const handleToggleAdminRole = async (target: UserProfile, makeAdmin: boolean) => {
    try {
      if (makeAdmin) {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          email: target.email,
          displayName: target.displayName,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', target.uid), {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
        setAdminUids((prev) => new Set(prev).add(target.uid));
      } else {
        await deleteDoc(doc(db, 'admins', target.uid));
        await updateDoc(doc(db, 'users', target.uid), {
          role: 'student',
          updatedAt: serverTimestamp(),
        });
        setAdminUids((prev) => {
          const n = new Set(prev);
          n.delete(target.uid);
          return n;
        });
      }
      setAllUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: makeAdmin ? 'admin' : 'student' } : u))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${target.uid}`);
    }
  };

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'ภาพรวมหน้าหลัก', icon: LayoutDashboard },
    { id: 'lessons', label: 'บทเรียนกราฟิก', icon: BookOpen },
    { id: 'lab', label: 'ห้องฝึกบรรยายภาพ', icon: PenTool },
    { id: 'quiz', label: 'แบบทดสอบ', icon: ClipboardCheck },
    { id: 'subscribe', label: 'QR Code และอีเมล', icon: QrCode },
    ...(isAdmin ? [{ id: 'admin' as NavSection, label: 'ผู้ดูแลระบบ', icon: ShieldCheck }] : []),
  ];

  const handleNav = (id: NavSection) => {
    setSection(id);
    if (id !== 'lessons') setSelectedLessonId(null);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#0F172A] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[252px] lg:shrink-0 bg-white border-r border-slate-200 flex-col sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-100">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="font-display text-lg font-bold tracking-tight text-[#0C4A6E] whitespace-nowrap"
          >
            GRAPHIC LEARNING
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#EFF6FF] text-[#0C4A6E]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0284C7]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {user ? (
            <div className="space-y-3">
              <div className="px-1">
                <p className="text-sm font-semibold text-[#0F172A] truncate">
                  {profile?.displayName || user.displayName || 'ผู้เรียน'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {isAdmin ? 'ผู้ดูแลระบบ' : 'นักเรียน'} · {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                ออกจากระบบ
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void signInWithGoogle()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] disabled:opacity-60 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              {authLoading ? 'กำลังเชื่อมต่อ...' : 'เข้าสู่ระบบ Google'}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#0C4A6E]">
                GRAPHIC LEARNING
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="ปิดเมนู"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#EFF6FF] text-[#0C4A6E]' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    void signOutUser();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#0F172A]"
                >
                  ออกจากระบบ
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void signInWithGoogle();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium"
                >
                  เข้าสู่ระบบ Google
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="เปิดเมนูนำทาง"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display text-base font-semibold text-[#0F172A] truncate">
              {navItems.find((n) => n.id === section)?.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user ? (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 rounded-lg bg-[#0284C7] text-white text-xs font-medium hover:bg-[#0369A1] whitespace-nowrap shrink-0"
              >
                เข้าสู่ระบบ Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('subscribe')}
                className="text-xs font-medium text-[#0C4A6E] hover:underline whitespace-nowrap shrink-0"
              >
                {profile?.displayName || user.displayName || user.email}
              </button>
            )}
          </div>
        </header>

        {authError && (
          <div className="mx-4 sm:mx-6 lg:mx-8 mt-4 p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sm text-[#0C4A6E] flex items-center justify-between gap-3">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="text-xs font-medium underline whitespace-nowrap"
            >
              ปิด
            </button>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1280px] w-full mx-auto">
          {section === 'overview' && (
            <OverviewView
              lessons={lessons}
              completedIds={completedIds}
              attempts={myAttempts}
              submissions={mySubmissions}
              isSignedIn={Boolean(user)}
              onSignIn={() => void signInWithGoogle()}
              onNavigate={handleNav}
              onOpenLesson={(id) => {
                setSelectedLessonId(id);
                setSection('lessons');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {section === 'lessons' && (
            <LessonsView
              lessons={lessons}
              completedIds={completedIds}
              selectedLessonId={selectedLessonId}
              onSelectLesson={setSelectedLessonId}
              onToggleComplete={handleToggleLessonComplete}
              isSignedIn={Boolean(user)}
              onSignIn={() => void signInWithGoogle()}
            />
          )}

          {section === 'lab' && (
            <NarrationLabView
              submissions={mySubmissions}
              isSignedIn={Boolean(user)}
              onSignIn={() => void signInWithGoogle()}
              onCreateSubmission={handleCreateSubmission}
              onDeleteSubmission={handleDeleteSubmission}
            />
          )}

          {section === 'quiz' && (
            <QuizView
              attempts={myAttempts}
              isSignedIn={Boolean(user)}
              onSignIn={() => void signInWithGoogle()}
              onSaveAttempt={handleSaveQuizAttempt}
            />
          )}

          {section === 'subscribe' && (
            <SubscribeView
              profile={profile}
              isSignedIn={Boolean(user)}
              onSignIn={() => void signInWithGoogle()}
              onSubscribe={handleSubscribe}
              onUpdateProfile={updateStudentInfo}
            />
          )}

          {section === 'admin' && isAdmin && (
            <AdminDashboardView
              lessons={lessons}
              allAttempts={allAttempts}
              allSubmissions={allSubmissions}
              subscribers={subscribers}
              allUsers={allUsers}
              settings={settings}
              adminUids={adminUids}
              currentUid={user?.uid || ''}
              onSeedLessons={handleSeedLessons}
              onSaveLesson={handleSaveLesson}
              onDeleteLesson={handleDeleteLesson}
              onGradeSubmission={handleGradeSubmission}
              onDeleteSubscriber={handleDeleteSubscriber}
              onSaveSettings={handleSaveSettings}
              onToggleAdminRole={handleToggleAdminRole}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} GRAPHIC LEARNING · สื่อการเรียนรู้การบรรยายและแปลความหมายกราฟิก</p>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => handleNav('lessons')} className="hover:text-[#0C4A6E]">
                บทเรียน
              </button>
              <button type="button" onClick={() => handleNav('lab')} className="hover:text-[#0C4A6E]">
                ห้องฝึก
              </button>
              <button type="button" onClick={() => handleNav('subscribe')} className="hover:text-[#0C4A6E]">
                QR Code
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WorkspaceApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
