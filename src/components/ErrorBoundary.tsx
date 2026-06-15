import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    (this as any).setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  private handleClearCache = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      alert('✓ تم مسح الذاكرة المؤقتة وإعادة تهيئة التطبيق بنجاح لتجنب أي مشاكل تخزين وتصفير الأخطاء!');
      window.location.reload();
    } catch (e) {
      window.location.reload();
    }
  };

  public render() {
    if ((this as any).state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4 md:p-6" dir="rtl">
          <div className="bg-white max-w-md w-full rounded-3xl border border-[#EBE3D5] shadow-2xl overflow-hidden text-right">
            <div className="bg-[#4A0E17] p-6 text-white text-center relative">
              <div className="absolute top-0 left-0 bg-white/5 w-24 h-24 rounded-full blur-xl pointer-events-none"></div>
              <span className="text-4xl block mb-2">🩹</span>
              <h1 className="text-base font-extrabold text-[#D4AF37]">تم استعادة التطبيق بنجاح!</h1>
              <p className="text-[10px] text-[#FAF6F0]/80 mt-1">تجنبنا ظهور شاشة بيضاء بفضل نظام الحماية التلقائي للرعاية الكنسية</p>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#EBE3D5] text-right space-y-2">
                <span className="text-[10px] bg-amber-100 text-[#4A0E17] font-black px-2 py-0.5 rounded-md">تفاصيل المشكلة الفنية</span>
                <p className="text-[11px] font-mono font-bold text-gray-700 leading-relaxed overflow-x-auto break-words max-h-[80px]">
                  {(this as any).state.error?.toString() || 'حدث خطأ داخلي أثناء معالجة الواجهات البرمجية.'}
                </p>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed">
                لا تقلق! لم تفقد أي بيانات هامة. يمكنك النقر على الزر لإعادة تشغيل الواجهة بأمان، أو مسح الذاكرة المؤقتة للتطبيق وتجربة الدخول مجدداً لحل كامل للمشاكل الفنية وتنظيف الهوية.
              </p>

              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={this.handleReset}
                  className="w-full py-2.5 bg-[#4A0E17] hover:bg-[#3d0b13] text-white font-bold rounded-xl text-xs transition shadow-sm cursor-pointer"
                >
                  إعادة تشغيل التطبيق بأمان 🔄
                </button>
                <button
                  onClick={this.handleClearCache}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-220 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  مسح الذاكرة المؤقتة وإعادة التهيئة 🗑️
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
export default ErrorBoundary;
