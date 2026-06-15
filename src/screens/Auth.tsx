/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GenderType, UserRole, CHURCH_OPTIONS } from '../types';
import { 
  LogIn, 
  UserPlus, 
  Shield, 
  CheckCircle, 
  Share2, 
  Link, 
  Copy, 
  Fingerprint, 
  Smile, 
  Users,
  Lock,
  Key,
  ShieldCheck,
  Eye,
  EyeOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Auth() {
  const { login, users, addUser, updateUser } = useApp();
  const [email, setEmail] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Inbound Human Interaction parameters
  const [sliderValue, setSliderValue] = useState(0);

  // Form states for signup
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<GenderType>('male');
  const [role, setRole] = useState<UserRole>('member');
  const [churchGroup, setChurchGroup] = useState('أسرة الجامعيين');
  const [churchName, setChurchName] = useState('كنيسة مارجرجس الروماني الكنيسة');

  // Simulated sharing modal
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);







  // Security option presets chosen during registration
  const [enablePasswordLock, setEnablePasswordLock] = useState(false);
  const [enableFingerprintLock, setEnableFingerprintLock] = useState(false);
  
  // Registration Inputs for Password & Passcode PIN
  const [regPassword, setRegPassword] = useState('');
  const [regPasscode, setRegPasscode] = useState(''); // 4 digits PIN
  const [showRegPassword, setShowRegPassword] = useState(false);
  
  // Registration Interactive Biometric Fingerprint states
  const [isFingerprintEnrolling, setIsFingerprintEnrolling] = useState(false);
  const [fingerprintEnrollProgress, setFingerprintEnrollProgress] = useState(0);
  const [enrolledFingerprintPattern, setEnrolledFingerprintPattern] = useState<string | undefined>(undefined);
  
  // Challenge states (triggered when matched user has password/passcode/fingerprint lock set)
  const [challengerUser, setChallengerUser] = useState<any | null>(null);
  const [challengeMethod, setChallengeMethod] = useState<'password' | 'passcode' | 'fingerprint'>('password');
  const [challengePasswordInput, setChallengePasswordInput] = useState('');
  const [challengePasscodeInput, setChallengePasscodeInput] = useState(''); // 4-digit PIN built via screen pad or keyboard
  const [showChallengePassword, setShowChallengePassword] = useState(false);
  
  // Challenge scanning biometric fingerprint states
  const [isFingerprintVerifying, setIsFingerprintVerifying] = useState(false);
  const [fingerprintVerifyProgress, setFingerprintVerifyProgress] = useState(0);

  // Enroll fingerprint simulation loop
  React.useEffect(() => {
    let interval: any;
    if (isFingerprintEnrolling) {
      interval = setInterval(() => {
        setFingerprintEnrollProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsFingerprintEnrolling(false);
            const token = `FP-SECURE-${name ? name.slice(0, 3).toUpperCase() : 'USER'}-${Math.floor(1000 + Math.random() * 8999)}`;
            setEnrolledFingerprintPattern(token);
            return 100;
          }
          return prev + 5; // Takes about 1 second to complete scanning
        });
      }, 50);
    } else {
      if (fingerprintEnrollProgress < 100) {
        setFingerprintEnrollProgress(0);
      }
    }
    return () => clearInterval(interval);
  }, [isFingerprintEnrolling, name]);

  // Find currently matched user live on input text change
  const trimmedEmail = email.trim().toLowerCase();
  const autoMatchedUser = trimmedEmail ? users.find(u => 
    u.email.trim().toLowerCase() === trimmedEmail || 
    u.phone.trim() === trimmedEmail || 
    u.phone.trim().replace(/[\s-]/g, '') === trimmedEmail.replace(/[\s-]/g, '') ||
    u.name.trim().toLowerCase() === trimmedEmail ||
    u.barcode.trim().toLowerCase() === trimmedEmail
  ) : null;

  // Track the ID of matched user to clear credentials if they switch accounts on the screen
  const [lastMatchedUserId, setLastMatchedUserId] = useState<string | null>(null);

  React.useEffect(() => {
    const matchedId = autoMatchedUser ? autoMatchedUser.id : null;
    if (matchedId !== lastMatchedUserId) {
      setLastMatchedUserId(matchedId);
      setChallengePasswordInput('');
      setChallengePasscodeInput('');
      setError('');
    }
  }, [autoMatchedUser, lastMatchedUserId]);

  // Verify fingerprint simulation loop for login challenge
  React.useEffect(() => {
    let interval: any;
    if (isFingerprintVerifying) {
      interval = setInterval(() => {
        setFingerprintVerifyProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsFingerprintVerifying(false);
            // Succeed authentication on the live matched user!
            if (autoMatchedUser) {
              setSuccess(`تم التحقق البيومتري من البصمة الرقمية للفاعل بنجاح! أهلاً بك [${autoMatchedUser.name}] ✅`);
              setTimeout(() => {
                login(autoMatchedUser.email || autoMatchedUser.phone);
                setChallengePasswordInput('');
                setChallengePasscodeInput('');
                setFingerprintVerifyProgress(0);
                setSuccess('');
              }, 1200);
            }
            return 100;
          }
          return prev + 10; // Rapid verify under 500ms
        });
      }, 40);
    } else {
      if (fingerprintVerifyProgress < 100) {
        setFingerprintVerifyProgress(0);
      }
    }
    return () => clearInterval(interval);
  }, [isFingerprintVerifying, autoMatchedUser]);

  // Auto-verify challenge passcode when it reaches 4 digits
  React.useEffect(() => {
    if (challengePasscodeInput.length === 4 && autoMatchedUser) {
      if (challengePasscodeInput === autoMatchedUser.passcode) {
        setSuccess(`تم التحقق من كود الـ PIN بنجاح! مرحباً بك [${autoMatchedUser.name}] ✨`);
        setTimeout(() => {
          login(autoMatchedUser.email || autoMatchedUser.phone);
          setChallengePasswordInput('');
          setChallengePasscodeInput('');
          setSuccess('');
        }, 1200);
      } else {
        setError('❌ كود PIN المكتوب غير صحيح! يرجى إدخال الكود مجدداً.');
        setChallengePasscodeInput('');
      }
    }
  }, [challengePasscodeInput, autoMatchedUser]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!autoMatchedUser) {
      setError('هذا رقم الموبايل أو البريد الإلكتروني غير مسجل بعد! الرجاء إنشاء حساب كنسي جديد للبدء.');
      return;
    }

    // Guard 1: Verify Password lock if set by the matched user
    if (autoMatchedUser.password) {
      if (!challengePasswordInput || challengePasswordInput.trim() !== autoMatchedUser.password.trim()) {
        setError('❌ كلمة المرور المكتوبة غير صحيحة أو غير صالحة لمطابقة الحساب!');
        return;
      }
    }

    // Guard 2: Verify PIN passcode lock if set by the matched user
    if (autoMatchedUser.passcode) {
      if (!challengePasscodeInput || challengePasscodeInput !== autoMatchedUser.passcode) {
        setError('❌ كود PIN المكتوب غير صحيح أو غير متطابق لمطابقة الحساب!');
        return;
      }
    }

    // Guard 3: Verify Fingerprint lock if set and no other fields successfully entered
    if (autoMatchedUser.fingerprintPattern && !autoMatchedUser.password && !autoMatchedUser.passcode) {
      setError('🔒 يرجى الضغط مستمراً على مستشعر بصمة الإصبع لمصادقة الولوج البيومتري لحسابك أولاً.');
      return;
    }

    setSuccess(`تم التحقق بنجاح وتطابق البيانات الحيوية والسرية بالكامل! أهلاً بك [${autoMatchedUser.name}] ⛪🔐`);
    setTimeout(() => {
      login(autoMatchedUser.email || autoMatchedUser.phone);
      setChallengePasswordInput('');
      setChallengePasscodeInput('');
      setSuccess('');
    }, 1200);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName || !trimmedPhone) {
      setError('من فضلك املأ الاسم الكامل ورقم الموبايل!');
      return;
    }

    // Custom Security validations
    if (enablePasswordLock && (!regPassword.trim() || !regPasscode.trim())) {
      setError('من فضلك أدخل الرقم السري وكود الـ PIN المكون من 4 أرقام لتنشيط الحماية الخاصة بك!');
      return;
    }
    if (enablePasswordLock && regPasscode.trim().length !== 4) {
      setError('كود PIN المكتوب يجب أن يتكون من 4 أرقام بالضبط!');
      return;
    }
    if (enableFingerprintLock && !enrolledFingerprintPattern) {
      setError('من فضلك ضع إصبعك واضغط مع الاستمرار على مستشعر البصمة أولاً لإتمام التسجيل البيومتري الخاص بك! 👆');
      return;
    }

    let finalEmail = email.trim().toLowerCase();
    if (!finalEmail) {
      finalEmail = `${trimmedPhone}@church.org`;
    }

    // Check if email or phone already exists
    const exists = users.find(u => 
      u.email.trim().toLowerCase() === finalEmail || 
      u.phone.trim() === trimmedPhone ||
      u.phone.replace(/[\s-]/g, '') === trimmedPhone.replace(/[\s-]/g, '')
    );

    if (exists) {
      // Restore flow - update detail and log them in
      const updatedUser = {
        ...exists,
        name: trimmedName,
        email: finalEmail,
        phone: trimmedPhone,
        gender,
        churchGroup,
        churchName,
        password: enablePasswordLock ? regPassword.trim() : exists.password,
        passcode: enablePasswordLock ? regPasscode.trim() : exists.passcode,
        fingerprintPattern: enableFingerprintLock ? enrolledFingerprintPattern : exists.fingerprintPattern,
        photoUrl: exists.photoUrl || (gender === 'male' 
          ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'
          : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150')
      };

      updateUser(updatedUser);
      setSuccess(`أهلاً بك مجدداً! تم التعرف على حسابك الكنسي المسجل باسم [${exists.name}]. تم مزامنة وتحديث بياناتك بنجاح وتأمين خيارات حمايتك الحيوية واستعادة كافة محادثاتك ومنشوراتك السابقة بأمان! ✨`);
      
      setTimeout(() => {
        login(finalEmail || trimmedPhone);
        setIsRegister(false);
        setSuccess('');
        setEnablePasswordLock(false);
        setEnableFingerprintLock(false);
        setRegPassword('');
        setRegPasscode('');
        setEnrolledFingerprintPattern(undefined);
      }, 2000);
      return;
    }

    // Register a new user
    const newUser = addUser({
      name: trimmedName,
      email: finalEmail,
      phone: trimmedPhone,
      role: 'member', // Default automatically handled in AppContext
      gender,
      churchGroup,
      churchName,
      password: enablePasswordLock ? regPassword.trim() : undefined,
      passcode: enablePasswordLock ? regPasscode.trim() : undefined,
      fingerprintPattern: enableFingerprintLock ? enrolledFingerprintPattern : undefined,
      photoUrl: gender === 'male' 
        ? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'
        : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150'
    });

    setSuccess(`تم تسجيل عضويتك الكنسية الجديدة بنجاح! الباركود المخصص لعضويتك هو: [ ${newUser.barcode} ]. جاري تسجيل دخولك تلقائياً وبأمان...`);
    setEmail(finalEmail);
    
    setTimeout(() => {
      login(newUser.email || newUser.phone);
      setIsRegister(false);
      setSuccess('');
      setEnablePasswordLock(false);
      setEnableFingerprintLock(false);
      setRegPassword('');
      setRegPasscode('');
      setEnrolledFingerprintPattern(undefined);
    }, 2000);
  };



  const copySharableLink = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-center items-center p-4 md:p-8 text-right relative overflow-hidden" dir="rtl">
      
      {/* Visual background decorations for Material Design 3 feel */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#4A0E17]/5 rounded-full filter blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#D4AF37]/5 rounded-full filter blur-3xl pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg w-full bg-white rounded-3xl shadow-2xl border border-[#EBE3D5] overflow-hidden z-10"
      >
        {/* Header Ribbon with Ecclesial cross/logo */}
        <div className="bg-[#4A0E17] p-8 text-center text-white relative">
          
          <motion.div 
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="w-16 h-16 bg-[#FAF6F0] text-[#4A0E17] rounded-full mx-auto flex items-center justify-center shadow-lg border-2 border-[#D4AF37] mb-3"
          >
            <span className="text-3xl font-bold">⛪</span>
          </motion.div>
          <h1 className="text-xl md:text-2xl font-bold font-sans tracking-wide text-[#FAF6F0]">منظومة الرعاية والخدمات الكنسية</h1>
          <p className="text-[11px] text-[#EBE3D5] mt-1 font-mono tracking-wider max-w-sm mx-auto">
            منظومة متكاملة لإدارة الحضور والتنبيهات والاجتماعات متوافقة كلياً مع الويب، Android، و iOS
          </p>
        </div>

        <div className="p-6 md:p-8">
          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 p-3 bg-red-50 border-r-4 border-red-500 text-red-700 text-xs rounded-xl">
              ⚠️ {error}
            </motion.div>
          )}

          {success && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 p-3 bg-emerald-50 border-r-4 border-emerald-500 text-emerald-700 text-xs rounded-xl">
              <CheckCircle className="inline-block w-4 h-4 ml-2 align-middle text-emerald-600" />
              {success}
            </motion.div>
          )}

          {!isRegister ? (
            /* Integrated Live Security Login Form */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 text-right w-full">رقم الموبايل أو البريد الإلكتروني للخدمة</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="رقم الموبايل (مثال: 01xxxxxxxxx) أو البريد الإلكتروني"
                    className="w-full px-4 py-3 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] focus:border-transparent text-right outline-none font-sans text-sm"
                  />
                </div>
              </div>

              {/* Dynamic Live Matching Account Info & Verification */}
              {autoMatchedUser ? (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="space-y-4"
                >
                  <div className="bg-[#4A0E17]/5 border border-[#4A0E17]/10 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-right">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-[#4A0E17] text-[#D4AF37] flex items-center justify-center font-bold text-sm border-2 border-[#D4AF37] shadow-xs shrink-0">
                        <span>⛪</span>
                      </div>
                      <div>
                        <span className="block text-[11px] font-black text-gray-800 leading-none">🔓 تم العثور على عضويتك الكنسية!</span>
                        <span className="block text-[10.5px] text-gray-600 font-bold mt-1">المستخدم: {autoMatchedUser.name}</span>
                        <span className="block text-[8px] text-[#4A0E17] font-semibold font-mono mt-0.5">
                          ({autoMatchedUser.role === 'admin' ? 'مشرف كنسي' : autoMatchedUser.role === 'servant' ? 'خادم معتمد' : 'مخدوم/عضو'}) • {autoMatchedUser.churchGroup || 'اجتماعات عامة'}
                        </span>
                      </div>
                    </div>
                    <div className="text-left text-[9px] text-emerald-700 font-bold shrink-0 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                      نشط وآمن ✓
                    </div>
                  </div>

                  {/* Security challenge options */}
                  {(autoMatchedUser.password || autoMatchedUser.passcode || autoMatchedUser.fingerprintPattern) ? (
                    <div className="bg-gray-50/70 border border-gray-150 p-4 rounded-2xl space-y-4">
                      <div className="flex items-center justify-between border-b border-gray-200/50 pb-2 mb-2">
                        <span className="text-[10px] font-extrabold text-gray-500">مطلوب التحقق الإلزامي لضمان كامل الأمان المتبادل</span>
                        <Shield className="w-3.5 h-3.5 text-[#4A0E17]" />
                      </div>

                      {/* Password input section if user has password set up */}
                      {autoMatchedUser.password && (
                        <div className="space-y-1.5">
                          <label className="block text-[10.5px] font-extrabold text-gray-700 text-right">أدخل كلمة المرور لتأكيد الهوية الكنسية 🔑</label>
                          <div className="relative">
                            <input
                              type={showChallengePassword ? "text" : "password"}
                              value={challengePasswordInput}
                              onChange={(e) => setChallengePasswordInput(e.target.value)}
                              placeholder="اكتب كلمة مرور حسابك للتحقق..."
                              className="w-full px-4 py-2.5 bg-white border border-[#EBE3D5] rounded-xl outline-none text-right text-xs"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowChallengePassword(!showChallengePassword)}
                              className="absolute left-3 top-2.5 text-gray-400 hover:text-gray-600 transition"
                            >
                              {showChallengePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Passcode PIN input section if user has passcode set up */}
                      {autoMatchedUser.passcode && (
                        <div className="space-y-2 text-center bg-white p-3 rounded-xl border border-gray-105">
                          <label className="block text-[10.5px] font-extrabold text-gray-700 text-right">أدخل كود الـ PIN السري المكون من 4 أرقام:</label>
                          <div className="flex justify-center gap-3 py-1">
                            {[...Array(4)].map((_, i) => (
                              <div 
                                key={i} 
                                className={`w-3 h-3 rounded-full border-2 border-[#4A0E17]/60 transition-all duration-150 ${i < challengePasscodeInput.length ? 'bg-[#D4AF37] scale-110 shadow-md' : 'bg-white'}`}
                              />
                            ))}
                          </div>
                          <span className="block text-[11px] font-black tracking-widest text-[#4A0E17] font-mono h-4 leading-none">
                            {challengePasscodeInput ? '• '.repeat(challengePasscodeInput.length) : 'أدخل الكود'}
                          </span>
                          <div className="grid grid-cols-3 gap-1.5 max-w-[170px] mx-auto pt-1">
                            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                              <button
                                key={digit}
                                type="button"
                                onClick={() => {
                                  if (challengePasscodeInput.length < 4) {
                                    setChallengePasscodeInput(prev => prev + digit);
                                  }
                                }}
                                className="bg-gray-50/60 hover:bg-gray-150 text-gray-800 border border-gray-100 font-bold p-1 text-xs rounded-lg active:scale-95 transition cursor-pointer"
                              >
                                {digit}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setChallengePasscodeInput('')}
                              className="bg-red-50 hover:bg-red-100 text-red-700 font-bold p-1 text-[9px] rounded-lg active:scale-95 transition cursor-pointer"
                            >
                              تصفير
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (challengePasscodeInput.length < 4) {
                                  setChallengePasscodeInput(prev => prev + '0');
                                }
                              }}
                              className="bg-gray-50/60 hover:bg-gray-150 text-gray-800 border border-gray-100 font-bold p-1 text-xs rounded-lg active:scale-95 transition cursor-pointer"
                            >
                              0
                            </button>
                            <button
                              type="button"
                              onClick={() => setChallengePasscodeInput(prev => prev.slice(0, -1))}
                              className="bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold p-1 text-[9px] rounded-lg active:scale-95 transition cursor-pointer"
                            >
                              ⌫
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Fingerprint input section if user has fingerprintPattern set up */}
                      {autoMatchedUser.fingerprintPattern && (
                        <div className="flex flex-col items-center justify-center space-y-2 py-2 bg-white p-3 rounded-xl border border-gray-100">
                          <span className="block text-[10.5px] font-extrabold text-gray-700">المطابقة البيومترية عبر البصمة الرقمية 👆</span>
                          <div className="relative w-16 h-16 flex items-center justify-center select-none">
                            {isFingerprintVerifying && (
                              <motion.div 
                                animate={{ scale: [1, 1.4, 1] }}
                                transition={{ repeat: Infinity, duration: 1.2 }}
                                className="absolute inset-0 rounded-full bg-red-500/10 border border-red-500/20"
                              />
                            )}
                            <button
                              type="button"
                              onMouseDown={() => {
                                setFingerprintVerifyProgress(0);
                                setIsFingerprintVerifying(true);
                              }}
                              onMouseUp={() => setIsFingerprintVerifying(false)}
                              onMouseLeave={() => setIsFingerprintVerifying(false)}
                              onTouchStart={(e) => {
                                e.preventDefault();
                                setFingerprintVerifyProgress(0);
                                setIsFingerprintVerifying(true);
                              }}
                              onTouchEnd={() => setIsFingerprintVerifying(false)}
                              className={`relative z-10 w-11 h-11 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-xs ${
                                isFingerprintVerifying 
                                  ? 'bg-[#4A0E17] text-amber-300 border-2 border-amber-500 scale-95 shadow-inner'
                                  : 'bg-gray-100 hover:bg-gray-150 text-[#4A0E17] border border-gray-200'
                              }`}
                            >
                              <Fingerprint className={`w-5 h-5 ${isFingerprintVerifying ? 'animate-pulse' : ''}`} />
                            </button>
                            <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none">
                              <circle cx="32" cy="32" r="28" stroke="#f3f4f6" strokeWidth="2.5" fill="transparent" />
                              <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="#d4af37"
                                strokeWidth="3"
                                fill="transparent"
                                strokeDasharray={2 * Math.PI * 28}
                                strokeDashoffset={2 * Math.PI * 28 * (1 - fingerprintVerifyProgress / 100)}
                                className="transition-all duration-75"
                              />
                            </svg>
                          </div>
                          <div className="text-center">
                            {isFingerprintVerifying ? (
                              <span className="text-[9px] text-[#4A0E17] font-semibold animate-pulse">جاري فحص سمات البصمة... {fingerprintVerifyProgress}%</span>
                            ) : (
                              <span className="text-[9px] text-gray-500 font-bold animate-pulse font-sans">اضغط مطولاً على مستشعر البصمة للمطابقة الفورية</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-100 text-amber-900 text-[10px] p-3 rounded-xl leading-relaxed text-right font-bold space-y-1">
                      <p>⚠️ حسابك غير مؤمن بكلمة مرور أو بصمة حتى الآن لحماية خصوصيتك الكاملة.</p>
                      <p className="text-[9px] text-gray-500 font-normal">بعد تسجيل الدخول المباشر، يرجى الدخول لإعدادات صفحتك وتعيين حماية لتفادي دخول الآخرين لحسابك.</p>
                    </div>
                  )}
                </motion.div>
              ) : trimmedEmail ? (
                <motion.div 
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  className="bg-amber-50 border border-amber-100 text-amber-900 text-[10px] p-2.5 rounded-xl text-right font-bold"
                >
                  ⚠️ رقم الهاتف أو البريد الإلكتروني المكتب لا يطابق أي حساب مسجل لدينا حالياً. يمكنك النقر على الرابط بالأسفل لتسجيل عضوية جديدة فوراً.
                </motion.div>
              ) : null}

              <button
                type="submit"
                className="w-full bg-[#4A0E17] hover:bg-[#3d0b13] text-white py-3.5 rounded-xl font-bold text-xs transition duration-200 flex items-center justify-center shadow-md cursor-pointer hover:shadow-lg"
              >
                <LogIn className="w-4 h-4 ml-2" />
                تسجيل الدخول الآمن
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                  }}
                  className="text-xs text-[#4A0E17] hover:underline font-bold"
                >
                  ليس لديك حساب؟ قم بإنشاء حساب كنسي جديد
                </button>
              </div>
            </form>
          ) : (
            /* Register Form */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">

              {/* Show restoration notice if user is already in our records */}
              {email && users.some(u => u.email.trim().toLowerCase() === email.trim().toLowerCase()) && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-2xl text-[9.5px] leading-relaxed text-amber-900 font-bold">
                  ⚠️ الحساب [{email}] مسجل لدينا بالفعل! عند الضغط على "إنشاء عضوية كنسية جديدة"، سنقوم بتحديث بياناتك واستعادة كامل محادثاتك ومنشوراتك والبيانات التاريخية السابقة المرتبطة بك فوراً دون أي فقدان.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">الاسم الكامل (ثلاثي كما بالهوية)</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: شنودة رفعت جرجس"
                    className="w-full px-4 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">البريد الإلكتروني (اختياري)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-4 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] text-left outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">رقم هاتف الواتساب</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="w-full px-4 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] text-left outline-none text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">النوع (الفرز الإحصائي)</label>
                  <select
                    value={gender}
                    onChange={(e: any) => setGender(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] outline-none text-xs"
                  >
                    <option value="male">ذكر ♂</option>
                    <option value="female">أنثى ♀</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">اسم الكنيسة التابع لها</label>
                  <select
                    value={churchName}
                    onChange={(e) => setChurchName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] outline-none text-xs"
                  >
                    {CHURCH_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">اسم المجموعة / العائلة الكنسية التابع لها</label>
                  <select
                    value={churchGroup}
                    onChange={(e) => setChurchGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50/70 border border-[#EBE3D5] rounded-xl focus:ring-2 focus:ring-[#4A0E17] outline-none text-xs"
                  >
                    <option value="أسرة الجامعيين">أسرة الجامعيين</option>
                    <option value="أسرة إعدادي وثانوي">أسرة إعدادي وثانوي</option>
                    <option value="أسرة ابتدائي بنين">أسرة ابتدائي بنين</option>
                    <option value="أسرة الثانوي بنات">أسرة الثانوي بنات</option>
                  </select>
                </div>

                {/* 🔒 خيارات الأمان وإعداد قفل الحساب البيومتري والـ PIN */}
                <div className="col-span-2 bg-[#4A0E17]/5 border border-[#4A0E17]/10 p-4 rounded-2xl space-y-3 text-right">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#4A0E17]" />
                    <h3 className="font-extrabold text-xs text-gray-900">أنظمة الحماية والأمان الشخصية (اختياري)</h3>
                  </div>
                  <p className="text-[10px] text-gray-500 leading-normal">
                    يمكنك تأمين بياناتك وعضويتك الكنسية ضد قراءة أي شخص آخر لها. اختر تفضيلات الحماية المناسبة لك:
                  </p>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* Checkbox A: Password & PIN */}
                    <label className="flex items-start gap-2 p-2 px-3 bg-white border border-[#EBE3D5] rounded-xl cursor-pointer hover:bg-gray-50 transition">
                      <input 
                        type="checkbox" 
                        checked={enablePasswordLock} 
                        onChange={(e) => setEnablePasswordLock(e.target.checked)}
                        className="mt-1 h-3.5 w-3.5 rounded border-gray-300 text-[#4A0E17] focus:ring-[#4A0E17]"
                      />
                      <div className="text-right">
                        <span className="block text-[11px] font-bold text-gray-800">تنشيط كلمة مرور و PIN 🔑</span>
                        <span className="block text-[8.5px] text-gray-400 mt-0.5">الدخول برقم سري أو الكود القصير</span>
                      </div>
                    </label>

                    {/* Checkbox B: Fingerprint Scanner */}
                    <label className="flex items-start gap-2 p-2 px-3 bg-white border border-[#EBE3D5] rounded-xl cursor-pointer hover:bg-gray-50 transition">
                      <input 
                        type="checkbox" 
                        checked={enableFingerprintLock} 
                        onChange={(e) => setEnableFingerprintLock(e.target.checked)}
                        className="mt-1 h-3.5 w-3.5 rounded border-gray-300 text-[#4A0E17] focus:ring-[#4A0E17]"
                      />
                      <div className="text-right">
                        <span className="block text-[11px] font-bold text-gray-800">بصمة الإصبع الحيوية 👆</span>
                        <span className="block text-[8.5px] text-gray-400 mt-0.5">المطابقة باللمس على الشاشة</span>
                      </div>
                    </label>
                  </div>

                  {/* Render Password & PIN Inputs if enablePasswordLock is active */}
                  <AnimatePresence>
                    {enablePasswordLock && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-200/50 overflow-hidden space-y-0.5"
                      >
                        <div>
                          <label className="block text-[10px] font-bold text-gray-750 mb-1">كلمة المرور الخاصة بك</label>
                          <div className="relative">
                            <input
                              type={showRegPassword ? "text" : "password"}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="أدخل كلمة مرور قوية"
                              className="w-full px-3 py-2 bg-white border border-[#EBE3D5] rounded-xl outline-none text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword(!showRegPassword)}
                              className="absolute left-2.5 top-2 text-gray-400 hover:text-gray-600 transition"
                            >
                              {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-750 mb-1">كود الـ PIN القصير (4 أرقام بالضبط)</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={4}
                              value={regPasscode}
                              onChange={(e) => setRegPasscode(e.target.value.replace(/\D/g, ''))}
                              placeholder="مثال: 1952"
                              className="w-full px-3 py-2 bg-white border border-[#EBE3D5] rounded-xl outline-none text-center font-mono font-bold tracking-widest text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const pin = Math.floor(1000 + Math.random() * 9000).toString();
                                setRegPasscode(pin);
                              }}
                              className="px-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9px] font-bold rounded-xl border border-amber-200 cursor-pointer"
                            >
                              توليد عشوائي
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Render Fingerprint Enroll scanner if enableFingerprintLock is active */}
                  <AnimatePresence>
                    {enableFingerprintLock && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="pt-2 border-t border-gray-200/50 overflow-hidden text-center space-y-2"
                      >
                        <span className="block text-[10px] font-bold text-gray-700">مستشعر تسجيل وتشفير البصمة الحيوية الرقمي:</span>
                        
                        <div className="flex flex-col items-center justify-center py-2 bg-white border border-gray-100 rounded-2xl p-4 gap-3">
                          
                          {/* Fingerprint Scanner Circle Button */}
                          <div className="relative w-24 h-24 flex items-center justify-center select-none">
                            {isFingerprintEnrolling && (
                              <motion.div 
                                animate={{ scale: [1, 1.4, 1] }}
                                transition={{ repeat: Infinity, duration: 1.2 }}
                                className="absolute inset-0 rounded-full bg-red-500/10 border border-red-500/20"
                              />
                            )}

                            <button
                              type="button"
                              onMouseDown={() => {
                                setFingerprintEnrollProgress(0);
                                setEnrolledFingerprintPattern(undefined);
                                setIsFingerprintEnrolling(true);
                              }}
                              onMouseUp={() => setIsFingerprintEnrolling(false)}
                              onMouseLeave={() => setIsFingerprintEnrolling(false)}
                              onTouchStart={(e) => {
                                e.preventDefault();
                                setFingerprintEnrollProgress(0);
                                setEnrolledFingerprintPattern(undefined);
                                setIsFingerprintEnrolling(true);
                              }}
                              onTouchEnd={() => setIsFingerprintEnrolling(false)}
                              className={`relative z-10 w-16 h-16 rounded-full flex flex-col items-center justify-center transition-all duration-300 shadow-md cursor-pointer ${
                                enrolledFingerprintPattern 
                                  ? 'bg-emerald-600 border-4 border-emerald-400 text-white' 
                                  : isFingerprintEnrolling 
                                  ? 'bg-[#4A0E17] text-amber-350 border-2 border-amber-500 scale-95 shadow-inner'
                                  : 'bg-gray-100 hover:bg-gray-150 text-[#4A0E17]'
                              }`}
                            >
                              <Fingerprint className={`w-8 h-8 ${isFingerprintEnrolling ? 'animate-pulse' : ''}`} />
                            </button>

                            {/* Circular progress SVG */}
                            <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none">
                              <circle
                                cx="48"
                                cy="48"
                                r="42"
                                stroke="#f3f4f6"
                                strokeWidth="3"
                                fill="transparent"
                              />
                              <circle
                                cx="48"
                                cy="48"
                                r="42"
                                stroke={enrolledFingerprintPattern ? "#10b981" : "#4a0e17"}
                                strokeWidth="4"
                                fill="transparent"
                                strokeDasharray={2 * Math.PI * 42}
                                strokeDashoffset={2 * Math.PI * 42 * (1 - (enrolledFingerprintPattern ? 100 : fingerprintEnrollProgress) / 100)}
                                className="transition-all duration-75"
                              />
                            </svg>
                          </div>

                          {/* Scanner feedback message */}
                          <div className="text-center">
                            {enrolledFingerprintPattern ? (
                              <div className="space-y-1">
                                <span className="block text-[11px] font-bold text-emerald-700">✓ تم مسح وتسجيل بصمتك الحيوية بنجاح!</span>
                                <span className="block text-[8px] font-mono text-gray-400 truncate max-w-[200px]">{enrolledFingerprintPattern}</span>
                              </div>
                            ) : isFingerprintEnrolling ? (
                              <span className="block text-[10px] text-[#4A0E17] font-semibold animate-pulse">
                                جاري المسح الضوئي المستمر... {fingerprintEnrollProgress}%
                              </span>
                            ) : (
                              <span className="block text-[9.5px] text-gray-500">
                                👆 ضع إصبعك على المستشعر وقم بالضغط المتواصل لإجراء المسح الضوئي الكامل
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>


              </div>

              <button
                type="submit"
                className="w-full bg-[#4A0E17] hover:bg-[#3d0b13] text-white py-3 rounded-xl font-bold text-xs transition duration-200 flex items-center justify-center shadow-md cursor-pointer mt-2"
              >
                <UserPlus className="w-4 h-4 ml-2" />
                إنشاء عضوية كنسية جديدة
              </button>

              <div className="text-center mt-2">
                <button
                  type="button"
                  onClick={() => setIsRegister(false)}
                  className="text-xs text-[#4A0E17] hover:underline"
                >
                  لديك حساب بالفعل؟ عد لصفحة تسجيل الدخول
                </button>
              </div>
            </form>
          )}

          {/* Share Invitation Link Card (As requested: زر "رابط تسجيل المخدومين" لمشاركته على الجروبات) */}
          <div className="mt-6 pt-5 border-t border-[#EBE3D5] flex flex-col items-center">
            <button
              onClick={() => setShowShareModal(true)}
              className="w-full py-2.5 px-4 bg-amber-50 hover:bg-amber-100/70 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <Share2 className="w-4 h-4 text-[#D4AF37]" />
              الحصول على رابط دعوة تسجيل المخدومين لمشاركته
            </button>
          </div>
        </div>
      </motion.div>

      {/* Share Invitation Modal */}
      <AnimatePresence>
        {showShareModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white p-6 rounded-3xl max-w-sm w-full text-center border border-[#EBE3D5]"
            >
              <Smile className="w-12 h-12 text-[#4A0E17] mx-auto mb-3" />
              <h3 className="font-bold text-sm text-gray-950 mb-1">مشاركة رابط التسجيل</h3>
              <p className="text-[11px] text-gray-650 leading-relaxed mb-4">
                انسخ هذا الرابط ومشاركتة على جروب الواتساب أو التلجرام الكنسي لمساعدة المخدومين في إدخال وحفظ بياناتهم بمفردهم:
              </p>
              
              <div className="bg-[#FAF6F0] p-2 rounded-xl flex items-center justify-between border border-[#EBE3D5] mb-4 gap-2">
                <span className="text-[10px] font-mono text-gray-600 truncate">https://church-care.app/join?team={encodeURIComponent(churchName)}</span>
                <button
                  onClick={copySharableLink}
                  className="p-1 px-3 bg-[#4A0E17] hover:bg-[#3d0b13] text-white text-[10px] font-bold rounded-lg transition"
                >
                  {copied ? 'تم نسخ الرابط!' : 'نسخ'}
                </button>
              </div>

              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => setShowShareModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-850 rounded-lg text-[11px] font-bold"
                >
                  إغلاق النافذة
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>




    </div>
  );
}
