import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  BookOpen, 
  MessageSquare, 
  Download, 
  Image as ImageIcon, 
  ArrowRight, 
  Church, 
  Cpu, 
  Trash2, 
  HelpCircle,
  Clock,
  ExternalLink,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export default function SmartServant() {
  const [activeTab, setActiveTab] = useState<'chat' | 'images'>('chat');
  
  // Chat States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'model',
      text: 'أهلاً بك يا خادم كنيستنا المبارك. أنا **الخادم اللاهوتي الذكي** 🤖، تم تدريبي برمجياً لأكون رفيقك في الخدمة وتحضير الدروس وتفسير كلمة الله.\n\nتعتمد ردودي كلياً على الآباء المفسرين الأرثوذكس:\n- 📘 **تفسير القمص أنطونيوس فكري** لعمق الشرح الآبائي الكنسي المبسط.\n- 📕 **تفسير القمص تادرس يعقوب ملطي** لربط الآيات بأقوال الآباء الأولين.\n- 🏫 المراجع الطقسية والتاريخية من **موقع سانت تكلا (st-takla.org)**.\n\nكيف يمكنني مساعدتك في خدمتك الروحية أو تفسير آية اليوم؟',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Image states
  const [imagePrompt, setImagePrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [generatedImageUrl, setGeneratedImageUrl] = useState('');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState('');

  // Preset quick questions to guide user
  const presetQuestions = [
    "فسر لي سفر التكوين والإصحاح الأول للقمص تادرس ملطي",
    "تفسير آية: 'لأن المصارعة ليست معنا مع دم ولحم...' (أفسس 6: 12)",
    "ما هي الرموز الروحية للثياب الكهنوتية الأرثوذكسية؟",
    "اشرح طقس صلاة البخور والقداس الإلهي للأطفال بأسلوب شيق"
  ];

  // Auto scroll in chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isChatLoading]);

  // Submit message to server API
  const handleSendMessage = async (msgText?: string) => {
    const textToSend = msgText || inputMessage;
    if (!textToSend.trim() || isChatLoading) return;

    // Clear input
    if (!msgText) setInputMessage('');

    // Add user message
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date()
    };
    
    setChatMessages(prev => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      // Build history payload for Gemini multi-turn chat
      const historyPayload = chatMessages
        .filter(m => m.id !== 'welcome-1') // Skip the welcome message
        .map(m => ({
          role: m.role,
          text: m.text
        }));

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload
        })
      });

      if (!response.ok) {
        throw new Error('فشل في الاتصال بخادم الذكاء الاصطناعي اللاهوتي.');
      }

      const data = await response.json();
      
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'model',
        text: data.text || 'لم يتم استلام رد، يرجى المحاولة مرة أخرى.',
        timestamp: new Date()
      };

      setChatMessages(prev => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `bot-err-${Date.now()}`,
        role: 'model',
        text: `⚠️ **حدث خطأ لم نتوقعه:** ${err.message || 'تعذر جلب التفسير الأرثوذكسي حالياً. يرجى تكرار المحاولة.'}`,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Generate image from server API
  const handleGenerateImage = async () => {
    if (!imagePrompt.trim() || isGeneratingImage) return;

    setIsGeneratingImage(true);
    setImageError('');
    setGeneratedImageUrl('');

    try {
      const response = await fetch('/api/ai/generate-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: imagePrompt,
          aspectRatio
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'فشل توليد ملامح الصورة الكنسية.');
      }

      const data = await response.json();
      if (!data.imageUrl) {
        throw new Error('الخادم لم يرجع ملف صورة صالح.');
      }

      setGeneratedImageUrl(data.imageUrl);
    } catch (err: any) {
      console.error(err);
      setImageError(err.message || 'تعدى الخادم طاقة المعالجة الحالية. الرجاء إعادة كتابة الوصف والمحاولة.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Helper to trigger direct downloading of base64 generated images
  const triggerDownload = () => {
    if (!generatedImageUrl) return;
    const link = document.createElement('a');
    link.href = generatedImageUrl;
    link.download = `st-servant-generate-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Clear chat logs
  const handleClearChat = () => {
    if (confirm('هل أنت متأكد من مسح جميع محادثات الدرس اللاهوتية السابقة؟')) {
      setChatMessages([
        {
          id: 'welcome-1',
          role: 'model',
          text: 'أهلاً بك يا خادم كنيستنا المبارك. أنا **الخادم اللاهوتي الذكي** 🤖، تم تدريبي برمجياً لأكون رفيقك في الخدمة وتحضير الدروس وتفسير كلمة الله.\n\nتعتمد ردودي كلياً على الآباء المفسرين الأرثوذكس:\n- 📘 **تفسير القمص أنطونيوس فكري** لعمق الشرح الآبائي الكنسي المبسط.\n- 📕 **تفسير القمص تادرس يعقوب ملطي** لربط الآيات بأقوال الآباء الأولين.\n- 🏫 المراجع الطقسية والتاريخية من **موقع سانت تكلا (st-takla.org)**.\n\nكيف يمكنني مساعدتك في خدمتك الروحية أو تفسير آية اليوم؟',
          timestamp: new Date()
        }
      ]);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in" dir="rtl">
      
      {/* Visual Header Grid Panel */}
      <div className="bg-gradient-to-l from-[#4A0E17] to-[#721C24] text-white p-6 rounded-3xl shadow-xl relative overflow-hidden border border-[#D4AF37]/20">
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-right">
            <span className="text-[10px] bg-red-800/60 border border-red-700 font-mono tracking-wider px-2.5 py-1 rounded-full text-[#D4AF37] uppercase font-bold inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3" /> الخادم اللاهوتي الذكي الذاتي
            </span>
            <h1 className="text-xl md:text-2xl font-bold font-sans mt-2">تطبيق الخادم الروحاني الذكي ⛪</h1>
            <p className="text-xs text-[#FAF6F0]/80 mt-1.5 max-w-xl font-serif leading-relaxed">
              مرشدك الذكي المدعوم بـ <strong className="text-[#D4AF37]">Gemini 3.5</strong> الموجه كلياً نحو المرجعية الأرثوذكسية المعتمدة (الأنبا تكلا والقمص أنطونيوس فكري والقمص تادرس ملطي) مضافاً إليه استوديو توليد صور الخدمة الفنية بدقة ممتازة.
            </p>
          </div>
          <div className="p-4 bg-white/10 rounded-2xl border border-white/5 flex items-center justify-center backdrop-blur-sm self-center">
            <Cpu className="w-10 h-10 text-[#D4AF37] animate-pulse" />
          </div>
        </div>
      </div>

      {/* Tabs Switcher Custom Layout */}
      <div className="grid grid-cols-2 bg-[#EBE3D5]/40 p-1.5 rounded-2xl border border-[#EBE3D5] max-w-md mx-auto">
        <button
          onClick={() => setActiveTab('images')}
          className={`flex items-center justify-center gap-2.5 py-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            activeTab === 'images' 
              ? 'bg-[#4A0E17] text-white shadow' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-[#EBE3D5]/20'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          <span>استوديو الصور (Imagen 4)</span>
        </button>
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex items-center justify-center gap-2.5 py-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            activeTab === 'chat' 
              ? 'bg-[#4A0E17] text-white shadow' 
              : 'text-gray-600 hover:text-gray-900 hover:bg-[#EBE3D5]/20'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>محرك الدردشة الأرثوذكسي</span>
        </button>
      </div>

      {/* Primary Tab Panels */}
      <div className="bg-white rounded-3xl border border-[#EBE3D5] shadow-lg overflow-hidden min-h-[500px] flex flex-col">
        {activeTab === 'chat' ? (
          /* ================= CHAT SCREEN LOGIC ================= */
          <div className="flex-1 flex flex-col h-[600px] md:h-[650px]">
            {/* Header of Chat panel stating referencing policies */}
            <div className="p-4 bg-gray-50 border-b border-[#EBE3D5] flex items-center justify-between flex-wrap gap-2 text-right">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[11px] font-bold text-gray-700">المراجع: تادرس ملطي • أنطونيوس فكري • St-Takla 📘</span>
              </div>
              <button
                type="button"
                onClick={handleClearChat}
                className="text-[10px] text-red-600 hover:text-white px-2.5 py-1.5 hover:bg-red-700 border border-red-100 rounded-lg font-bold transition flex items-center gap-1 hover:border-red-700 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> مسح السجل
              </button>
            </div>

            {/* Chat list views with messages bubble rendering */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-[#FAF6F0]/30 select-text">
              <AnimatePresence initial={false}>
                {chatMessages.map((msg, index) => {
                  const isUser = msg.role === 'user';
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${isUser ? 'justify-start' : 'justify-end'} text-right`}
                    >
                      <div className={`max-w-[85%] rounded-2xl p-4 shadow-sm text-xs leading-relaxed ${
                        isUser 
                          ? 'bg-[#4A0E17] text-[#FAF6F0] rounded-tr-none' 
                          : 'bg-white border border-[#EBE3D5] text-gray-800 rounded-tl-none'
                      }`}>
                        {/* Sender Label icon */}
                        <div className="flex items-center gap-1.5 mb-2 border-b pb-1 border-gray-400/20 text-[10px] opacity-75 font-sans justify-between">
                          <span className="font-bold">{isUser ? 'خادم مدارس الأحد ⛪' : 'الخادم اللاهوتي الذكي 🤖'}</span>
                          <span className="font-mono">{msg.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        
                        {/* Message body rendering */}
                        <div className="whitespace-pre-line prose max-w-none font-serif text-sm">
                          {msg.text}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {isChatLoading && (
                <div className="flex justify-end text-right">
                  <div className="bg-white border border-[#EBE3D5] rounded-2xl p-4 shadow-sm text-xs rounded-tl-none max-w-[80%] space-y-2">
                    <div className="flex items-center gap-1.5 mb-1.5 border-b pb-1 border-gray-400/20 text-[10px] text-gray-400">
                      <span className="font-bold">جاري البحث في اللاهوت والتفاسير... 📘</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500 py-1">
                      <div className="w-2 h-2 rounded-full bg-[#4A0E17] animate-bounce"></div>
                      <div className="w-2 h-2 rounded-full bg-[#4A0E17] animate-bounce delay-100"></div>
                      <div className="w-2 h-2 rounded-full bg-[#4A0E17] animate-bounce delay-200"></div>
                      <span className="text-[11px] font-sans mr-1">انتظر قليلاً، يقوم الخادم بالبحث والمراجعة الطقسية...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick guide prompts and Input form */}
            <div className="p-4 border-t border-[#EBE3D5] bg-gray-50 space-y-3">
              {/* Quick suggestions on start */}
              {chatMessages.length === 1 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] text-gray-400 font-bold block mb-1">💡 أسئلة مقترحة سريعة يمكن البدء بها:</span>
                  <div className="flex flex-wrap gap-1.5 justify-start">
                    {presetQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(q)}
                        className="text-[10px] text-[#4A0E17] hover:bg-[#4A0E17]/10 bg-white border border-[#EBE3D5] rounded-lg px-2.5 py-1.5 transition text-right font-bold cursor-pointer max-w-sm truncate"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Form Input area */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="اسألني عن آية، تفسير لاهوتي، أو تحضير موضوع روحي كنسي..."
                  className="flex-1 bg-white border border-[#EBE3D5] rounded-2xl p-3 px-4.5 text-xs outline-none focus:border-[#4A0E17] focus:ring-1 focus:ring-[#4A0E17] placeholder:text-gray-400"
                  disabled={isChatLoading}
                />
                <button
                  type="submit"
                  disabled={isChatLoading || !inputMessage.trim()}
                  className="bg-[#4A0E17] hover:bg-[#721C24] text-[#D4AF37] hover:text-white px-5 rounded-2xl transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer focus:outline-none"
                >
                  <span className="text-xs font-bold leading-none">إرسال</span>
                  <ArrowRight className="w-3.5 h-3.5 transform rotate-180" />
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* ================= IMAGE GENERATOR LOGIC ================= */
          <div className="p-6 md:p-8 space-y-8 max-w-4xl mx-auto w-full">
            <div className="space-y-2 text-right">
              <span className="text-xs text-red-800 font-bold bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full text-[#4A0E17] inline-flex items-center gap-1">
                🎨 مولد فني فائق الدقة (استوديو الرعاية)
              </span>
              <h2 className="text-base font-bold font-sans text-gray-800">توليد وسائل إيضاح، بورتريهات كنسية ومطبوعات مدارس الأحد</h2>
              <p className="text-xs text-slate-500">
                أدخل الوصف المناسب بدقة كاملة وسيولف لك الذكاء الاصطناعي لوحة كنسية توضيحية لاهوتية ذات قيمة عالية جداً لتضمينها بدروس المخدومين.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              {/* Form entries for generating */}
              <div className="space-y-5 bg-[#FAF6F0]/50 p-5 rounded-2xl border border-[#EBE3D5] text-right">
                {/* Visual prompt text area */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-700 block">وصف اللوحة المطلوبة (بالتفصيل الفني لنتيجة أفضل):</label>
                  <textarea
                    rows={4}
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                    placeholder="لوحة مسيحية روحية لراعي يحمل حمل صغير على منكبيه، طراز فني معبر بيثانتي أرثوذكسي، ملامح رحيمة وهادئة، تفاصيل فنية خلابة..."
                    className="w-full bg-white border border-[#EBE3D5] rounded-xl p-3 text-xs outline-none focus:border-[#4A0E17] focus:ring-1 focus:ring-[#4A0E17] placeholder:text-gray-400"
                    disabled={isGeneratingImage}
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] text-gray-400">يدعم اللغتين العربية والانجليزية بطلاقة تامة 🌐</span>
                  </div>
                </div>

                {/* Aspect ratio layout config */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-gray-700 block text-right">أبعاد اللوحة ونسبة العرض للارتفاع:</label>
                  <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                    {[
                      { value: '1:1', label: '1:1 مربع' },
                      { value: '4:3', label: '4:3 بطاقة' },
                      { value: '3:4', label: '3:4 بورتري' },
                      { value: '16:9', label: '16:9 عرضي' },
                      { value: '9:16', label: '9:16 طولي' }
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAspectRatio(opt.value)}
                        className={`text-[10px] font-bold py-2 rounded-lg border text-center transition cursor-pointer ${
                          aspectRatio === opt.value
                            ? 'bg-[#4A0E17] border-[#4A0E17] text-white'
                            : 'bg-white border-[#EBE3D5] text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submitting Button */}
                <button
                  onClick={handleGenerateImage}
                  disabled={isGeneratingImage || !imagePrompt.trim()}
                  className="w-full py-3 bg-[#4A0E17] hover:bg-[#721C24] text-[#D4AF37] hover:text-white rounded-xl text-xs font-bold transition shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isGeneratingImage ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-t-transparent border-current animate-spin" />
                      <span>جاري المعالجة الفنية للوحة... أرجوك انتظر دقيقة</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>توليد اللوحة الروحية الآن ✨</span>
                    </>
                  )}
                </button>

                {imageError && (
                  <div className="p-3 bg-red-50 border-r-4 border-red-500 text-red-700 text-[10px] rounded-lg">
                    {imageError}
                  </div>
                )}
              </div>

              {/* Output showcase screen */}
              <div className="border border-[#EBE3D5] rounded-3xl p-4 bg-[#FAF6F0]/20 flex flex-col items-center justify-center space-y-4 min-h-[350px] relative overflow-hidden">
                <AnimatePresence mode="wait">
                  {isGeneratingImage ? (
                    <motion.div
                      key="loader"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center justify-center text-center space-y-4 py-8"
                    >
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-[#4A0E17] animate-spin"></div>
                        <ImageIcon className="w-6 h-6 text-[#D4AF37] absolute inset-0 m-auto animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-[#4A0E17]">جاري بناء الخيوط الفنية للرسمية 🎨</span>
                        <p className="text-[10px] text-gray-400">يسخر الخادم خوارزميات Imagen 4 الفنية لفرز التفاصيل وتوليد أبهى مظهر</p>
                      </div>
                    </motion.div>
                  ) : generatedImageUrl ? (
                    <motion.div
                      key="result"
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-full space-y-4 text-center"
                    >
                      {/* Generatd preview Image box config with standard requirements */}
                      <div className="relative group bg-white border border-[#EBE3D5] rounded-2xl overflow-hidden shadow-md max-w-sm mx-auto">
                        <img
                          src={generatedImageUrl}
                          alt="Generated Spiritual Ecclesial Art"
                          className="w-full object-contain mx-auto transition-transform duration-300 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            onClick={triggerDownload}
                            className="p-3 bg-white text-gray-800 hover:bg-[#4A0E17] hover:text-[#D4AF37] rounded-full transition shadow-lg cursor-pointer font-bold"
                            title="تحميل بجودة عالية جاهزة للطبع"
                          >
                            <Download className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      {/* Download controls */}
                      <div className="space-y-2 max-w-sm mx-auto">
                        <button
                          onClick={triggerDownload}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>تحميل بجودة عالية جاهز للمطبعة 💾</span>
                        </button>
                        <span className="text-[9px] text-gray-400 block font-serif">عرض الصورة بنقرة زر يدوية لتفادي أمان المتصفحات</span>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="placeholder"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-12 space-y-3"
                    >
                      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto border border-gray-200 text-gray-400">
                        <ImageIcon className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-gray-700">شاشة استوديو الصور الرقمية</span>
                        <p className="text-[10px] text-gray-400 max-w-xs leading-normal">
                          لم يتم توليد أي لوحة بعد. اكتب وصف ملامح اللوحة في الصندوق الجانبي لمدارس الأحد ثم انقر على زر التوليد.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
