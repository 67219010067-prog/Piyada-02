import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application error boundary caught:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      let friendlyText = 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง';
      if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendlyText = 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ หรือกรุณาเข้าสู่ระบบใหม่อีกครั้ง';
      } else if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyText = 'โควตาการใช้งานฐานข้อมูลวันนี้เต็มแล้ว กรุณารอรีเซ็ตในวันถัดไป';
      }

      return (
        <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#0F172A] mb-2">
              ระบบพบข้อผิดพลาด
            </h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              {friendlyText}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] text-white text-sm font-medium hover:bg-[#0369A1] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              โหลดหน้าจออีกครั้ง
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
