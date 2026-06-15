/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import ErrorBoundary from './components/ErrorBoundary';
import Auth from './screens/Auth';
import Dashboard from './screens/Dashboard';
import Attendance from './screens/Attendance';
import Meetings from './screens/Meetings';
import Chat from './screens/Chat';
import SmartServant from './screens/SmartServant';
import CloudLibrary from './screens/CloudLibrary';
import SocialFeed from './screens/SocialFeed';
import VoiceAssistant from './components/VoiceAssistant';
import { 
  LayoutDashboard, 
  Scan, 
  Calendar, 
  MessageSquare, 
  LogOut, 
  Menu, 
  X, 
  ShieldCheck, 
  HeartHandshake, 
  UserRound,
  Sparkles,
  Bell,
  HardDrive,
  Users
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ScreenID = 'dashboard' | 'attendance' | 'meetings' | 'chat' | 'smart_servant' | 'cloud_library' | 'social_feed';

function MainLayout() {
  const { 
    currentUser, 
    logout,
    activeToasts,
    dismissToast,
    notifyPrefs,
    setNotifyPrefs,
    notificationHistory,
    clearNotificationHistory,
    triggerNotification,
    isNightMode,
    toggleNightMode
  } = useApp();
  
  const [activeScreen, setActiveScreen] = useState<ScreenID>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  // If user is not authenticated, force Auth screen
  if (!currentUser) {
    return <Auth />;
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <Dashboard />;
      case 'attendance':
        return <Attendance onExit={() => setActiveScreen('dashboard')} />;
      case 'meetings':
        return <Meetings />;
      case 'chat':
        return <Chat />;
      case 'smart_servant':
        return <SmartServant />;
      case 'cloud_library':
        return <CloudLibrary />;
      case 'social_feed':
        return <SocialFeed />;
      default:
        return <Dashboard />;
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'الرئيسية والإحصائيات', icon: LayoutDashboard, role: 'member' },
    { id: 'social_feed', label: 'منصة التواصل المباشر 👥', icon: Users, role: 'member' },
    { id: 'smart_servant', label: 'الخادم اللاهوتي الذكي ✨', icon: Sparkles, role: 'member' },
    { id: 'cloud_library', label: 'المكتبة السحابية 📂', icon: HardDrive, role: 'member' },
    { id: 'attendance', label: 'غرفة الحضور والباركود', icon: Scan, role: 'member' },
    { id: 'meetings', label: 'الاجتماعات والخدمات', icon: Calendar, role: 'member' },
    { id: 'chat', label: 'محادثات الستوري اليومية', icon: MessageSquare, role: 'member' },
  ];

  // Filter navigation tabs depending on user privileges
  const visibleNavItems = navItems.filter(item => {
    if (item.role === 'servant' && currentUser.role === 'member') {
      return false; // Members cannot access attendance scanning console
    }
    return true;
  });

  return (
    <div className={`min-h-screen bg-[#FAF6F0] text-gray-800 flex flex-col md:flex-row text-right font-sans ${isNightMode ? 'night-mode' : ''}`} dir="rtl" id="app_root_layout">
      
      {/* Real-time Toast Notifications Container */}
      <div className="fixed top-4 left-4 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none" id="toasts_overlay_container">
        <AnimatePresence>
          {activeToasts && activeToasts.map((toast: any) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: -100, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -150, scale: 0.9 }}
              className="bg-white/95 backdrop-blur-md rounded-2xl p-4 border-r-4 border-[#D4AF37] shadow-xl pointer-events-auto flex gap-3 relative overflow-hidden"
              style={{ direction: 'rtl' }}
            >
              <div className="text-xl shrink-0">🔔</div>
              <div className="text-right space-y-1">
                <h4 className="font-bold text-[11px] text-[#4A0E17] leading-tight">{toast.title}</h4>
                <p className="text-[10px] text-gray-650 leading-relaxed font-sans">{toast.body}</p>
                <span className="text-[8px] text-gray-400 block font-mono">{new Date(toast.timestamp).toLocaleTimeString('ar-EG')}</span>
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="absolute top-2 left-2 text-gray-400 hover:text-gray-650 transition text-[9px] cursor-pointer"
              >
                ✕
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* 1. Mobile Header bar */}
      <header className="md:hidden bg-[#4A0E17] text-white p-4 flex items-center justify-between shadow-md shrink-0" id="mobile_header">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⛪</span>
          <h1 className="font-bold text-xs tracking-wide font-sans">إدارة الخدمات الكنسية</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNotificationsModal(true)}
            className="p-1.5 bg-white/10 hover:bg-white/25 rounded-lg text-white transition cursor-pointer relative"
            title="التنبيهات الفورية"
          >
            <Bell className="w-4 h-4 text-[#D4AF37]" />
            <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 bg-white/10 hover:bg-white/25 rounded-lg text-white transition focus:outline-none cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* 2. Responsive Sidebar */}
      <aside className={`
        fixed inset-y-0 right-0 z-40 w-64 bg-white border-l border-[#EBE3D5] shadow-xl flex flex-col justify-between transition-transform duration-300 transform
        md:relative md:translate-x-0 md:shadow-none
        ${mobileMenuOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'}
      `} id="sidebar_container">
        <div>
          {/* Brand Ecclesial Emblem */}
          <div className="p-6 border-b border-[#EBE3D5] bg-[#FAF6F0] text-center relative overflow-hidden">
            <div className="w-14 h-14 rounded-full bg-[#4A0E17] text-white flex items-center justify-center mx-auto shadow-md border border-[#D4AF37] mb-3">
              <span className="text-2xl">⛪</span>
            </div>
            <h2 className="font-bold text-xs text-[#4A0E17] tracking-wider font-sans">إدارة الخدمات الكنسية</h2>
            <p className="text-[9px] text-[#D4AF37] mt-1 font-serif">منظومة ذكية متكاملة لإدارة الخدمات</p>
          </div>

          {/* Nav links */}
          <nav className="p-4 space-y-1.5" id="nav_links_container">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav_btn_${item.id}`}
                  onClick={() => {
                    setActiveScreen(item.id as ScreenID);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-start gap-3 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
                    isActive 
                      ? 'bg-[#4A0E17] text-white shadow-md' 
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#D4AF37]' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* General Bell notifications options buttons */}
            <button
              onClick={() => setShowNotificationsModal(true)}
              id="sidebar_notifications_btn"
              className="w-full flex items-center justify-start gap-3 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 text-amber-800 bg-amber-50/50 hover:bg-amber-100/60 border border-amber-200/50 mt-4 cursor-pointer"
            >
              <Bell className="w-4 h-4 text-amber-600 animate-swing" />
              <span>إعدادات التطبيق والوضع الليلي ⚙️</span>
            </button>
          </nav>
        </div>

        {/* User Active Account Panel & Logout btn */}
        <div className="p-4 border-t border-[#EBE3D5] bg-[#FAF6F0]/60 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={currentUser.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'}
              alt={currentUser.name}
              className="w-9 h-9 rounded-full object-cover border border-[#EBE3D5]"
            />
            <div className="truncate text-right">
              <h4 className="font-bold text-[11px] text-gray-800 truncate">{currentUser.name}</h4>
              <span className={`text-[8px] px-2 py-0.5 rounded-full inline-block font-sans ${
                currentUser.role === 'admin' ? 'bg-red-50 text-red-700 border border-red-200' :
                currentUser.role === 'servant' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                'bg-slate-100 text-slate-700'
              }`}>
                {currentUser.role === 'admin' ? 'أب كاهن / أدمن' :
                 currentUser.role === 'servant' ? 'خادم الخدمة' : 'مخدوم شعب'}
              </span>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-white hover:bg-red-50 text-red-605 hover:text-red-700 border border-red-100 rounded-xl text-[10px] font-bold transition duration-150 shadow-sm cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            تسجيل خروج آمن
          </button>
          
          <div className="text-[8px] text-gray-450 text-center leading-relaxed font-sans pt-1 flex items-center justify-center gap-1 flex-wrap">
            <span>تصميم وتطوير م/فادي جابر</span>
            <svg className="w-3 h-3 text-blue-500 fill-current" viewBox="0 0 24 24" title="توثيق معتمد">
              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
          </div>
        </div>
      </aside>

      {/* 3. Dark Backdrop layer for mobile menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 z-30 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* 4. Core Screen Content wrapper */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
        {renderScreen()}
      </main>

      {/* Voice feedback & controller assistant */}
      <VoiceAssistant activeScreen={activeScreen} setActiveScreen={setActiveScreen} currentUser={currentUser} />

      {/* 5. Notifications Customizer Modal */}
      <AnimatePresence>
        {showNotificationsModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-lg w-full overflow-hidden text-right shadow-2xl border border-[#EBE3D5] flex flex-col max-h-[85vh]"
              id="notifications_panel_modal"
            >
              <div className="bg-[#4A0E17] text-white p-5 flex justify-between items-center bg-gradient-to-l from-[#4A0E17] to-[#8C2D38]">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#D4AF37]" />
                  <div>
                    <h3 className="font-bold text-xs md:text-sm">إعدادات التطبيق وبوابة التنبيهات وإدارة الاتصال ⚙️🔔</h3>
                    <p className="text-[9px] text-gray-200 mt-0.5">تحكم في مظهر التطبيق ونوعية الإشارات المتلقاة على هاتفك</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowNotificationsModal(false)}
                  className="text-white hover:text-white/80 transition text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 md:p-8 space-y-6 overflow-y-auto">
                {/* 🌓 NEW: Night Mode Toggler */}
                <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#EBE3D5] space-y-3">
                  <div className="flex justify-between items-center gap-4">
                    <div className="text-right">
                      <h4 className="font-bold text-xs text-[#4A0E17] flex items-center gap-1.5">🌓 تفعيل الوضع الليلي (مريح للعين)</h4>
                      <p className="text-[9px] text-gray-500 leading-relaxed font-sans">
                        تقليل الإجهاد البصري وتعديل ألوان الخلفيات والنصوص للتصفح الليلي المريح.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer select-none shrink-0 border border-amber-200/50 rounded-full p-0.5 bg-amber-50 bg-opacity-40">
                      <input 
                        type="checkbox" 
                        checked={isNightMode || false} 
                        onChange={toggleNightMode} 
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 rounded-full transition-all peer peer-checked:bg-amber-600 after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                    </label>
                  </div>
                </div>

                {/* Security Announcement banner: Human Interaction */}
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl space-y-2">
                  <span className="text-[10px] bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded-full font-bold inline-block">🔒 تأمين دخول ثنائي Inbound Human Interaction</span>
                  <p className="text-[10px] text-emerald-900 leading-relaxed">
                    تم بنجاح تفعيل بروتوكول المصادقة البشرية الكاملة Inbound Human Interaction لمنع روبوتات الزحف الإلكترونية وحماية خصوصية بيانات مخدومي الكنيسة.
                  </p>
                </div>

                {/* Permissions section */}
                <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#EBE3D5] space-y-3">
                  <h4 className="font-bold text-xs text-[#4A0E17]">🌐 إشعارات المتصفح والنظام المباشرة</h4>
                  <p className="text-[10px] text-gray-500 leading-relaxed font-sans">
                    قم بتمكين وصول الإشعارات لتلقي البلاغات الرسمية للاجتماعات وتثبيت تفاصيل رصد الحضور.
                  </p>
                  <button
                    onClick={async () => {
                      if ('Notification' in window) {
                        const perm = await Notification.requestPermission();
                        alert(perm === 'granted' ? 'تم منح الصلاحية بنجاح! 🔔' : 'بانتظار تفعيل إذن الإشعارات بالمتصفح.');
                      } else {
                        alert('هذا المتصفح لا يدعم التنبيهات الفورية.');
                      }
                    }}
                    className="py-2.5 px-4 bg-[#4A0E17] hover:bg-[#3d0b13] text-white text-[10px] font-bold rounded-xl transition cursor-pointer flex items-center gap-2"
                  >
                    🚀 طلب تفعيل الإشعارات الرسمية للمتصفح
                  </button>
                </div>

                {/* Role Customized Controls section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-2 border-b border-[#EBE3D5]">
                    <h4 className="font-bold text-xs text-slate-800">⚙️ ضبط وتخصيص التنبيهات الفورية بالتطبيق</h4>
                    <span className="text-[9px] bg-amber-50 text-amber-700 px-2.5 py-0.5 rounded-full border border-amber-200">
                      رتبتك الحالية: {currentUser.role === 'admin' ? 'أدمن' : currentUser.role === 'servant' ? 'خادم' : 'مخدوم شعب'}
                    </span>
                  </div>

                  {currentUser.role === 'member' ? (
                    /* Member Toggles */
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-850 block">🗓️ تنبيهات الاجتماعات الجديدة</span>
                          <span className="text-[9px] text-gray-500">عند جدولة اجتماع روحي أو خدمة جديدة لمجموعتك</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifyPrefs ? notifyPrefs.member_new_meetings : true}
                          onChange={(e) => setNotifyPrefs({ ...notifyPrefs, member_new_meetings: e.target.checked })}
                          className="w-4 h-4 accent-[#4A0E17] cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-850 block">💬 تنبيهات الدردشة العامة</span>
                          <span className="text-[9px] text-gray-500">رسائل الزملاء وأفراد العائلة بجروب الستوري الرئيسي</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifyPrefs ? notifyPrefs.member_general_chat : true}
                          onChange={(e) => setNotifyPrefs({ ...notifyPrefs, member_general_chat: e.target.checked })}
                          className="w-4 h-4 accent-[#4A0E17] cursor-pointer"
                        />
                      </div>
                    </div>
                  ) : (
                    /* Admin/Servant (Supervisory) Toggles */
                    <div className="space-y-3">
                      <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-850 block">🔬 رصد بصمة وجه جديدة</span>
                          <span className="text-[9px] text-gray-550">تنبيه فوري للمشرفين عند قيام خادم بتسجيل بصمة وجه لمخدوم</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifyPrefs ? notifyPrefs.admin_new_members : true}
                          onChange={(e) => setNotifyPrefs({ ...notifyPrefs, admin_new_members: e.target.checked })}
                          className="w-4 h-4 accent-[#4A0E17] cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-between items-center bg-gray-55/15 p-3 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-850 block">🎫 تقرير الحضور الفوري</span>
                          <span className="text-[9px] text-gray-550">تنبيهات مسح الباركود وبصمة الوجه بمحيط القاعات الكنسية</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifyPrefs ? notifyPrefs.admin_attendance : true}
                          onChange={(e) => setNotifyPrefs({ ...notifyPrefs, admin_attendance: e.target.checked })}
                          className="w-4 h-4 accent-[#4A0E17] cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-between items-center bg-gray-55/15 p-3 rounded-xl border border-gray-100">
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-850 block">⚠️ تعليقات وتنبيهات الخدام</span>
                          <span className="text-[9px] text-gray-555">رسائل الغرف السرية واعلانات التوجيه الكهنوتية العاجلة</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={notifyPrefs ? notifyPrefs.admin_chat_alerts : true}
                          onChange={(e) => setNotifyPrefs({ ...notifyPrefs, admin_chat_alerts: e.target.checked })}
                          className="w-4 h-4 accent-[#4A0E17] cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Notifications History Log */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center pb-1">
                    <h4 className="font-bold text-xs text-slate-800">📁 سجل التنبيهات الفورية المتلقاة مؤخراً</h4>
                    {notificationHistory && notificationHistory.length > 0 && (
                      <button
                        onClick={clearNotificationHistory}
                        className="text-[9px] text-red-600 hover:underline cursor-pointer"
                      >
                        مسح السجل المالي مؤقتاً
                      </button>
                    )}
                  </div>

                  <div className="max-h-48 bg-[#FAF6F0] rounded-2xl border border-[#EBE3D5] overflow-y-auto divide-y divide-[#EBE3D5] text-xs">
                    {!notificationHistory || notificationHistory.length === 0 ? (
                      <div className="p-8 text-center text-gray-400 text-[10px]">
                        لا توجد تنبيهات عاجلة مسجلة حتى الآن في السجل المحلي.
                      </div>
                    ) : (
                      notificationHistory.map((notif: any, i: number) => (
                        <div key={i} className="p-3 hover:bg-white transition flex justify-between items-start gap-2.5">
                          <div className="text-right">
                            <span className="font-bold text-slate-900 block leading-snug">{notif.title}</span>
                            <span className="text-[10px] text-gray-550 block mt-0.5 leading-relaxed">{notif.body}</span>
                            <span className="text-[8px] text-gray-400 block mt-1 font-mono">
                              {new Date(notif.timestamp).toLocaleTimeString('ar-EG')} - {new Date(notif.timestamp).toLocaleDateString('ar-EG')}
                            </span>
                          </div>
                          <span className="shrink-0 text-amber-600">🔔</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Simulation button for demo */}
                <button
                  onClick={() => {
                    if (currentUser.role === 'admin' || currentUser.role === 'servant') {
                      triggerNotification(
                        'إشعار تجريبي للمشرفين 🔬',
                        `هذا عرض حي لكيفية رصد البصمات والحضور الفوري للمخادع وقنوات الغرف.`,
                        'admin_attendance'
                      );
                    } else {
                      triggerNotification(
                        'عرض تجريبي للمخدم الكنسي 🕊️',
                        `هكذا سيصلك تنبيه الاجتماع أو اللقاء الكروي الفوري عند جدولته.`,
                        'member_new_meetings'
                      );
                    }
                  }}
                  className="w-full text-center py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 rounded-xl text-[10px] transition cursor-pointer"
                >
                  🔔 اختبار إرسال إشعار فوري حي (محاكاة التجربة بالتطبيق)
                </button>
              </div>

              <div className="bg-gray-50 p-4 border-t border-[#EBE3D5] flex justify-end">
                <button
                  onClick={() => setShowNotificationsModal(false)}
                  className="px-6 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  موافق وحفظ الاتصال
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainLayout />
      </AppProvider>
    </ErrorBoundary>
  );
}
