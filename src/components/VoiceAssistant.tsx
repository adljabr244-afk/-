import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, CornerDownLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceAssistantProps {
  activeScreen: string;
  setActiveScreen: (screen: any) => void;
  currentUser: any;
}

export default function VoiceAssistant({ activeScreen, setActiveScreen, currentUser }: VoiceAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState('');
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
    }
  }, []);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      // Cancel trailing speaking
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ar-EG';
      utterance.rate = 1.0;
      utterance.pitch = 1.1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleCommand = (cmd: string) => {
    const text = cmd.trim().toLowerCase();
    setTranscript(cmd);

    if (
      text.includes('الرئيسية') || 
      text.includes('لوحة') || 
      text.includes('الإحصائيات') || 
      text.includes('الرئسية') ||
      text.includes('لوحه')
    ) {
      setActiveScreen('dashboard');
      setFeedback('تم الانتقال إلى لوحة التحكم الرئيسية والإحصائيات!');
      speak('تم فتح لوحة التحكم الرئيسية');
    } else if (
      text.includes('الذكي') || 
      text.includes('اللاهوتي') || 
      text.includes('ذكاء') || 
      text.includes('اصطناعي') ||
      text.includes('خادم ذكي')
    ) {
      setActiveScreen('smart_servant');
      setFeedback('تم فتح الخادم اللاهوتي الذكي بنجاح!');
      speak('جاري فتح الخادم اللاهوتي الذكي لأسئلتك');
    } else if (
      text.includes('المكتبة') || 
      text.includes('الملفات') || 
      text.includes('السحابة') || 
      text.includes('سحابية')
    ) {
      setActiveScreen('cloud_library');
      setFeedback('تم الانتقال إلى المكتبة السحابية الكنسية!');
      speak('تم فتح المكتبة السحابية الكنسية لمشاركة الملفات');
    } else if (
      text.includes('حضور') || 
      text.includes('غياب') || 
      text.includes('تحضير') || 
      text.includes('غيابات') ||
      text.includes('رصد')
    ) {
      if (currentUser?.role === 'member') {
        setFeedback('عذراً، شاشة رصد وتحضير المخدومين مخصصة للخدام والآباء الكهنة فقط!');
        speak('صلاحيات حسابك لا تسمح بفتح شاشة تحضير مخدومي الكنيسة');
      } else {
        setActiveScreen('attendance');
        setFeedback('تم الانتقال إلى غرفة الحضور والتحضير!');
        speak('تم فتح غرفة حضور وتحضير المخدومين');
      }
    } else if (
      text.includes('اجتماع') || 
      text.includes('خدمات') || 
      text.includes('اجتماعات') || 
      text.includes('قداس') ||
      text.includes('قداسات')
    ) {
      setActiveScreen('meetings');
      setFeedback('تم فتح جدول خدمات القداسات والاجتماعات الكنسية!');
      speak('تم فتح جدول الاجتماعات والخدمات');
    } else if (
      text.includes('دردشة') || 
      text.includes('محادثة') || 
      text.includes('الستوري') || 
      text.includes('استوري') || 
      text.includes('شات') ||
      text.includes('الحالات')
    ) {
      setActiveScreen('chat');
      setFeedback('تم الانتقال إلى محادثات الستوري اليومية!');
      speak('تم فتح غرفة المحادثات والستوري اليومي');
    } else if (
      text.includes('تواصل') || 
      text.includes('اجتماعي') || 
      text.includes('فيس') || 
      text.includes('فيسبوك') || 
      text.includes('منشورات') || 
      text.includes('بوستات')
    ) {
      setActiveScreen('social_feed');
      setFeedback('تم الانتقال إلى منصة التواصل الاجتماعي الكنسية!');
      speak('تم فتح فيسبوك الكنيسة القبطية للتواصل الاجتماعي');
    } else if (
      text.includes('مجموعات') || 
      text.includes('جروبات') || 
      text.includes('مجموعة') || 
      text.includes('جروب')
    ) {
      setActiveScreen('social_feed');
      setFeedback('تم فتح المجموعات الكنسية والمجتمعات التعليمية!');
      speak('جار تصفح المجموعات الكنسية المفتوحة والمغلقة');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-trigger-social-groups'));
      }, 400);
    } else if (
      text.includes('بحث') || 
      text.includes('ابحث') || 
      text.includes('متابعة') || 
      text.includes('متابعه')
    ) {
      setActiveScreen('social_feed');
      setFeedback('تم فتح محرك البحث الاجتماعي الكنسي لمتابعة الأعضاء!');
      speak('تم فتح محرك البحث، تفضل بالبحث ومتابعة الخدام والمخدومين ثنائياً');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-trigger-social-search'));
      }, 400);
    } else if (
      text.includes('غلاف') || 
      text.includes('صورة الغلاف') || 
      text.includes('كفر')
    ) {
      setActiveScreen('social_feed');
      setFeedback('تم الانتقال لملفك الشخصي لتعديل صورة الغلاف الكنسية!');
      speak('تم فتح ملفك الشخصي، يمكنك الآن رفع أو تعديل صورة الغلاف بسهولة');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-trigger-social-cover'));
      }, 400);
    } else if (
      text.includes('مسنجر') || 
      text.includes('رسول') || 
      text.includes('مراسلة') || 
      text.includes('مكالمه') || 
      text.includes('مكالمة') || 
      text.includes('اتصال')
    ) {
      setActiveScreen('social_feed');
      setFeedback('تم فتح مراسلات ومكالمات مسنجر الكنسي الآمن المشفر ثنائياً!');
      speak('تم فتح مراسلات مسنجر الكنسي ثنائي التشفير');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('voice-trigger-social-messenger'));
      }, 400);
    } else if (
      text.includes('افتح الكاميرا') || 
      text.includes('كاميرا') || 
      text.includes('افتح كاميرا') || 
      text.includes('مسح الباركود') || 
      text.includes('مسح باركود')
    ) {
      if (currentUser?.role === 'member') {
        setFeedback('عذراً، كاميرا رصد الباركود مخصصة للخدام فقط!');
        speak('عذراً، كاميرا رصد الباركود مخصصة للخدام فقط');
      } else {
        setActiveScreen('attendance');
        setFeedback('تم فتح شاشة تحضير الباركود وتشغيل كاميرا المسح تلقائياً!');
        speak('تم تشغيل كاميرا مسح الرموز الشريطية');
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('voice-trigger-barcode-scanner'));
        }, 300);
      }
    } else if (
      text.includes('بصمة الوجه') || 
      text.includes('بصمه الوجه') || 
      text.includes('وجه') || 
      text.includes('مسح الوجه') || 
      text.includes('الوجه')
    ) {
      if (currentUser?.role === 'member') {
        setFeedback('عذراً، الرصد البيومتري للوجه مخصص للخدام فقط!');
        speak('عذراً، الرصد البيومتري للوجه مخصص للخدام فقط');
      } else {
        setActiveScreen('attendance');
        setFeedback('تم تشغيل كاميرا الرصد البيومتري لملامح الوجه تلقائياً!');
        speak('تم تشغيل كاميرا الرصد البيومتري للوجه');
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('voice-trigger-face-scanner'));
        }, 300);
      }
    } else {
      setFeedback(`سمعت "${cmd}"، وهو أمر غير مدعوم حالياً. انطق مثل: "الرئيسية"، "حضور"، "الستوري"، "افتح الكاميرا" أو "الذكي"!`);
      speak('أمر غير معروف، يرجى المحاولة مرة أخرى');
    }
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-EG';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript('');
      setFeedback('جاري الاستماع... تكلّم الآن بصوت واضح 🎙️');
    };

    recognition.onresult = (event: any) => {
      const liveCmd = event.results[0][0].transcript;
      handleCommand(liveCmd);
    };

    recognition.onerror = (event: any) => {
      console.error(event);
      setFeedback('تعذر التعرف الصوتي، يرجى الاقتراب من المكواة والميكروفون والإعادة.');
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  };

  if (!supported) return null;

  return (
    <div className="fixed bottom-6 left-6 z-50 flex items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 50 }}
            className="bg-white/95 backdrop-blur-md rounded-3xl border border-[#D4AF37]/40 shadow-2xl p-5 w-72 text-right text-gray-800 flex flex-col gap-4 ml-4 font-sans relative overflow-hidden"
            style={{ direction: 'rtl' }}
          >
            {/* Top design line with premium details */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-l from-[#4A0E17] to-[#D4AF37]" />

            <div className="flex justify-between items-center border-b border-gray-100 pb-3 mt-1.5">
              <div className="flex items-center gap-1.5 flex-row-reverse">
                <Sparkles className="w-4 h-4 text-[#D4AF37] animate-pulse" />
                <h4 className="font-bold text-[11px] text-[#4A0E17] font-sans">مساعد التحكم الصوتي الذكي</h4>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-[#4A0E17]/10 transition text-[9px] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              {/* Commands quick tutorial */}
              <div className="bg-[#FAF6F0] p-3 rounded-2xl border border-[#EBE3D5] text-[9px] leading-relaxed">
                <span className="font-bold text-[#4A0E17] block mb-1">الأوامر الصوتية المدعومة للخدمة:</span>
                <ul className="space-y-1 list-disc list-inside text-gray-600">
                  <li><strong className="text-gray-850">"فيسبوك الكنيسة"</strong> - الانتقال للمنصة الاجتماعية</li>
                  <li><strong className="text-gray-850">"المجموعات الكنسية"</strong> - تصفح المدارس والشمامسة</li>
                  <li><strong className="text-gray-850">"بحث اجتماعي"</strong> - البحث عن خادم ومتابعته</li>
                  <li><strong className="text-gray-850">"مسنجر الكنيسة"</strong> - محادثات ومكالمات مشفرة 🔒</li>
                  <li><strong className="text-gray-850">"تعديل الغلاف"</strong> - تغيير غلاف ملفك الشخصي</li>
                  <li><strong className="text-gray-850">"اللاهوتي الذكي"</strong> - طرح أسئلة عقائدية أو روحية</li>
                  <li><strong className="text-gray-850">"افتح الكاميرا"</strong> - تشغيل كاميرا الباركود مباشرة</li>
                </ul>
              </div>

              {/* Status display element inside controller panel */}
              <div className="bg-neutral-900 text-white p-3 rounded-2xl min-h-[70px] flex flex-col justify-between font-sans">
                {isListening ? (
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-[10px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>جاري رصد صوتك الآن...</span>
                  </div>
                ) : (
                  <span className="text-[8px] text-gray-400">انقر على الميكروفون بالأسفل وتكلم...</span>
                )}

                {transcript && (
                  <p className="text-[10px] text-amber-200 mt-1 font-sans font-bold leading-tight flex items-start gap-1 flex-row-reverse justify-end">
                    <CornerDownLeft className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                    <span>سمعت: "{transcript}"</span>
                  </p>
                )}

                {feedback && (
                  <p className="text-[9px] text-white/95 font-semibold mt-1 font-sans leading-relaxed border-t border-white/10 pt-1 border-dashed text-right">
                    ✍️ {feedback}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2 justify-center mt-1">
              <button
                onClick={startListening}
                disabled={isListening}
                className={`w-full flex items-center justify-center gap-1 px-4 py-2 text-[10px] font-bold rounded-2xl transition duration-155 cursor-pointer ${
                  isListening
                    ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                    : 'bg-[#4A0E17] hover:bg-[#8C2D38] text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>ابدأ الاستماع</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 rounded-full bg-gradient-to-r from-[#4A0E17] to-[#8C2D38] text-white shadow-2xl border border-[#D4AF37] flex items-center justify-center cursor-pointer relative group"
        title="مساعد كنسي بالتحكم الصوتي اليومي لقنوات وأنشطة الكنيسة"
      >
        <Mic className="w-5 h-5 text-[#D4AF37]" />
        {isListening && (
          <span className="absolute -inset-1.5 rounded-full border-2 border-emerald-500 animate-ping opacity-60" />
        )}
      </motion.button>
    </div>
  );
}
