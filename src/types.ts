export type UserRole = 'student' | 'admin';

export type LessonCategory = 'narration' | 'color' | 'typography' | 'composition';
export type SandboxType = 'none' | 'color' | 'typography' | 'grid' | 'interpretation';
export type QuizType = 'pretest' | 'posttest' | 'unit1' | 'unit2' | 'unit3' | 'unit4';

export type NavSection =
  | 'overview'
  | 'lessons'
  | 'lab'
  | 'quiz'
  | 'subscribe'
  | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  studentCode?: string;
  classroom?: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonProgress {
  lessonId: string;
  userId: string;
  completed: boolean;
  completedAt?: unknown;
}

export interface Lesson {
  lessonId: string;
  unitNumber: number;
  title: string;
  summary: string;
  content: string;
  category: LessonCategory;
  durationMinutes: number;
  imageUrl: string;
  keyPoints: string[];
  sandboxType: SandboxType;
  published: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  unit: LessonCategory;
}

export interface QuizDefinition {
  type: QuizType;
  title: string;
  shortLabel: string;
  description: string;
  durationMinutes: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id?: string;
  userId: string;
  userName: string;
  userEmail: string;
  quizType: QuizType;
  quizTitle: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  answers: number[];
  createdAt?: { seconds?: number; toDate?: () => Date } | Date | null;
}

export interface GraphicSpecimen {
  id: string;
  title: string;
  category: LessonCategory;
  context: string;
  imageUrl?: string;
  svgType?: 'poster-energy' | 'infographic-water' | 'layout-campus';
  promptHint: string;
  rubricChecklist: string[];
}

export interface Submission {
  id?: string;
  userId: string;
  userName: string;
  userEmail: string;
  specimenId: string;
  specimenTitle: string;
  visualElements: string;
  focalAndColor: string;
  meaningMessage: string;
  status: 'submitted' | 'reviewed';
  score?: number;
  feedback?: string;
  reviewedBy?: string;
  createdAt?: { seconds?: number; toDate?: () => Date } | Date | null;
  updatedAt?: { seconds?: number; toDate?: () => Date } | Date | null;
}

export interface Subscriber {
  id?: string;
  fullName: string;
  email: string;
  level: string;
  source: 'form' | 'qr';
  createdAt?: { seconds?: number; toDate?: () => Date } | Date | null;
}

export interface IntegrationSettings {
  appsScriptUrl: string;
  googleSheetUrl: string;
  autoSync: boolean;
  updatedAt?: unknown;
}
