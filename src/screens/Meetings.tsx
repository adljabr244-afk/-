/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { useApp } from '../context/AppContext';
import { exportAttendanceToCSV } from '../utils/excel';
import { exportAllDataToExcel, downloadHTMLArchiveReport } from '../utils/archiveExporter';
import { 
  Calendar, 
  User, 
  MapPin, 
  Clock, 
  Search, 
  BookOpen, 
  Trash2, 
  FileSpreadsheet, 
  Eye, 
  Users, 
  Copy, 
  Check, 
  LogIn, 
  Upload, 
  Plus, 
  Sparkles,
  Layers,
  HeartHandshake,
  Tag,
  UserPlus,
  Video,
  VideoOff,
  Share2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Tv,
  X,
  ShieldAlert,
  QrCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { compressImage } from '../utils/imageCompressor';
import { CHURCH_OPTIONS, CATEGORY_OPTIONS } from '../types';

export default function Meetings() {
  const { 
    meetings, 
    attendance, 
    users, 
    deleteMeeting, 
    currentUser, 
    removeAttendance, 
    joinMeetingByCode,
    importUsers,
    recordAttendance,
    addMeeting,
    attendanceRequests,
    requestSelfAttendance,
    approveSelfAttendance,
    rejectSelfAttendance,
    updateUser,
    isOnline,
    toggleConnectivitySimulation,
    whatsappLogs,
    clearWhatsAppLogs,
    offlineAttendanceQueue,
    syncOfflineRecords
  } = useApp();

  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);

  // Interactive Calendar States
  const [activeTab, setActiveTab] = useState<'list' | 'calendar'>('list');
  const [calendarYear, setCalendarYear] = useState<number>(2026);
  const [calendarMonth, setCalendarMonth] = useState<number>(5); // June is 5 (0-indexed)
  const [selectedCalendarDay, setSelectedCalendarDay] = useState<string | null>('2026-06-03');

  // New Meeting Form State
  const [showAddMeeting, setShowAddMeeting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newLocation, setNewLocation] = useState('صالة الاجتماعات الكبرى');
  const [newSpeaker, setNewSpeaker] = useState('');
  const [newGroup, setNewGroup] = useState('خدمة الشباب والجامعيين');
  const [newStage, setNewStage] = useState('جامعيين');
  const [newChurchName, setNewChurchName] = useState(currentUser?.churchName || 'كنيسة مارجرجس الروماني الكنيسة');
  const [newGroupImg, setNewGroupImg] = useState('');
  const [newCategory, setNewCategory] = useState<string>(CATEGORY_OPTIONS[1]);
  const [newMeetingType, setNewMeetingType] = useState<'normal' | 'trip' | 'zoom'>('normal');

  // Zoom Call Simulator state
  const [activeZoomMeetingId, setActiveZoomMeetingId] = useState<string | null>(null);
  const [isZoomMuted, setIsZoomMuted] = useState(false);
  const [isZoomCamOn, setIsZoomCamOn] = useState(true);
  const [isZoomSharingScreen, setIsZoomSharingScreen] = useState(false);
  const [isZoomHandRaised, setIsZoomHandRaised] = useState(false);
  const [zoomCallDuration, setZoomCallDuration] = useState(0);
  const [zoomChatInput, setZoomChatInput] = useState('');
  const [zoomChatMessages, setZoomChatMessages] = useState<Array<{ id: string; sender: string; content: string; timestamp: string }>>([
    { id: 'zc-1', sender: 'الخادم كيرلس صبري', content: 'سلام ومحبة للجميع! الصوت والصورة ممتازين جداً 👍', timestamp: '2026-06-04T10:00:00Z' },
    { id: 'zc-2', sender: 'تاسوني بربارة سمير', content: 'أهلاً بحضراتكم، جاري تجهيز أسئلة المخدومين لطرحها على الميكروفون.', timestamp: '2026-06-04T10:00:10Z' }
  ]);
  const [zoomParticipants, setZoomParticipants] = useState<Array<{ id: string; name: string; avatar: string; isMuted: boolean; isTalking?: boolean; isCamOn?: boolean; hasHandRaised?: boolean }>>([]);
  const [showJoinZoomModal, setShowJoinZoomModal] = useState(false);
  const [zoomCodeToJoin, setZoomCodeToJoin] = useState('');
  const [activeZoomMeetingTab, setActiveZoomMeetingTab] = useState<'video' | 'participants' | 'chat'>('video');

  // Live hardware camera & microphone integration states
  const [zoomMediaStream, setZoomMediaStream] = useState<MediaStream | null>(null);
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const [micActivityLevel, setMicActivityLevel] = useState<number>(0);
  const zoomVideoRef = useRef<HTMLVideoElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [newSelectedDays, setNewSelectedDays] = useState<string[]>([]);
  const [newRecurrence, setNewRecurrence] = useState<'once' | 'weekly' | 'monthly'>('weekly');
  const [newDetails, setNewDetails] = useState('');
  const [notification, setNotification] = useState('');

  const handleAddMeetingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newSpeaker || !newTime) {
      alert('من فضلك املأ جميع الحقول الأساسية لإنشاء الاجتماع!');
      return;
    }

    const initialMeetingCode = `MTG-${Math.floor(1000 + Math.random() * 9000)}`;
    
    // Auto category calculation for trips/conferences
    const finalCategory = newMeetingType === 'trip'
      ? 'رحلات ومؤتمرات كنسية 🚌'
      : newCategory;

    addMeeting({
      title: newTitle,
      date: newDate || new Date().toISOString().split('T')[0],
      time: newTime,
      location: newLocation,
      speaker: newSpeaker,
      group: newGroup,
      meetingCode: initialMeetingCode,
      stage: newStage,
      churchName: newChurchName,
      groupImageUrl: newGroupImg || 'https://images.unsplash.com/photo-1543191879-742cb4749a75?auto=format&fit=crop&w=600&h=300',
      category: finalCategory,
      meetingType: newMeetingType,
      days: newSelectedDays,
      recurrence: newRecurrence,
      details: newDetails
    });

    if (currentUser && currentUser.role === 'member') {
      updateUser({
        ...currentUser,
        role: 'servant'
      });
      setNotification(`👑 تهانينا! قمت بجدولة الاجتماع بنجاح ونظراً لإنشائك له، تم ترقيتك تلقائياً إلى مرتبة (خادم/مشرف) 🛡️ لإدارته ورصد الحاضرين بالكامل! كود الدعوة للمشاركة: ${initialMeetingCode}`);
    } else {
      setNotification(`👑 تم جدولة الاجتماع بنجاح! كود الدعوة للمشاركة: ${initialMeetingCode}`);
    }
    
    setShowAddMeeting(false);
    
    setNewTitle('');
    setNewDate('');
    setNewTime('');
    setNewSpeaker('');
    setNewGroupImg('');
    setNewCategory(CATEGORY_OPTIONS[1]);
    setNewMeetingType('normal');
    setNewSelectedDays([]);
    setNewRecurrence('weekly');
    setNewDetails('');
    setTimeout(() => setNotification(''), 10000);
  };

  const handleMeetingImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    compressImage(blobUrl, 600, 400, 0.7)
      .then((compressed) => {
        URL.revokeObjectURL(blobUrl);
        setNewGroupImg(compressed);
      })
      .catch((err) => {
        console.error(err);
        URL.revokeObjectURL(blobUrl);
      });
  };

  // Join meeting code states
  const [typedJoinCode, setTypedJoinCode] = useState('');
  const [joinStatus, setJoinStatus] = useState({ success: false, message: '' });
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // custom states for bulk print, WhatsApp parental logs & pastoral care notes
  const [showBulkPrinter, setShowBulkPrinter] = useState(false);
  const [bulkPrinterGroup, setBulkPrinterGroup] = useState('all');
  const [showWhatsAppLogsPopup, setShowWhatsAppLogsPopup] = useState(false);
  const [editingNotesUser, setEditingNotesUser] = useState<any | null>(null);
  const [tempNotesText, setTempNotesText] = useState('');

  // States for direct code entry inside meeting details panel
  const [typedDirectJoinCode, setTypedDirectJoinCode] = useState('');
  const [directJoinResult, setDirectJoinResult] = useState<{ success: boolean; message: string } | null>(null);

  // Bulk CSV import states
  const [showImportModal, setShowImportModal] = useState(false);
  const [csvRawText, setCsvRawText] = useState('');
  const [importReport, setImportReport] = useState('');

  // Multi-select user addition states
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [selectedUserIdsToAdd, setSelectedUserIdsToAdd] = useState<string[]>([]);
  const [searchUserToJoin, setSearchUserToJoin] = useState('');
  const [bulkAddAsStatus, setBulkAddAsStatus] = useState<'present' | 'absent'>('present');

  const handleBulkAddMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeetingId || selectedUserIdsToAdd.length === 0) return;

    let successCount = 0;
    selectedUserIdsToAdd.forEach(userId => {
      const user = users.find(u => u.id === userId);
      if (user) {
        const res = recordAttendance(selectedMeetingId, user.barcode || user.id, 'manual', bulkAddAsStatus);
        if (res.success) successCount++;
      }
    });

    setNotification(`🎉 تم بنجاح رصد وإضافة ${successCount} مخدومين إلى الاجتماع الحالي!`);
    setShowAddMembersModal(false);
    setSelectedUserIdsToAdd([]);
    setSearchUserToJoin('');
    setTimeout(() => setNotification(''), 6000);
  };

  // Calendar helpers
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(prev => prev - 1);
    } else {
      setCalendarMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(prev => prev + 1);
    } else {
      setCalendarMonth(prev => prev + 1);
    }
  };

  const cellDateString = (day: number) => {
    return `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  const arabicMonths = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const arabicWeekDays = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  const daysInMonth = getDaysInMonth(calendarYear, calendarMonth);
  const firstDayIndex = getFirstDayOfMonth(calendarYear, calendarMonth);

  // Filtering list
  const filteredMeetings = meetings.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(search.toLowerCase()) || 
                          m.speaker.toLowerCase().includes(search.toLowerCase());
    const matchesGroup = selectedGroup === 'all' || m.group === selectedGroup;
    
    // Everyone must only view meetings registered under their selected church, unless they created it
    const matchesChurch = m.creatorId === currentUser?.id || !currentUser?.churchName || m.churchName === currentUser.churchName;

    return matchesSearch && matchesGroup && matchesChurch;
  });

  const selectedMeeting = meetings.find(m => m.id === selectedMeetingId);
  const selectedMeetingAttendance = attendance.filter(a => a.meetingId === selectedMeetingId);

  const startZoomMedia = async () => {
    try {
      setDeviceError(null);
      if (zoomMediaStream) {
        zoomMediaStream.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: true
      });
      setZoomMediaStream(stream);

      // Bind to current isZoomMuted and isZoomCamOn
      stream.getAudioTracks().forEach(track => {
        track.enabled = !isZoomMuted;
      });
      stream.getVideoTracks().forEach(track => {
        track.enabled = isZoomCamOn;
      });

      // Hook up Web Audio Analyser
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioContextRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          analyserRef.current = analyser;

          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);

          const checkVolume = () => {
            if (!analyserRef.current || isZoomMuted) {
              setMicActivityLevel(0);
              return;
            }
            analyserRef.current.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
              sum += dataArray[i];
            }
            const average = sum / bufferLength;
            setMicActivityLevel(average);
            animationFrameRef.current = requestAnimationFrame(checkVolume);
          };

          checkVolume();
        }
      } catch (err) {
        console.warn('Audio analyser error:', err);
      }
    } catch (err: any) {
      console.error('Error in startZoomMedia:', err);
      setDeviceError(err.message || 'فشل تشغيل ميكروفون وكاميرا الهاتف المادية. يرجى التأكد من تفعيل صلاحيات الفريم.');
    }
  };

  useEffect(() => {
    if (activeZoomMeetingId) {
      startZoomMedia();
    } else {
      if (zoomMediaStream) {
        zoomMediaStream.getTracks().forEach(track => track.stop());
        setZoomMediaStream(null);
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
      }
    }
    return () => {
      if (zoomMediaStream) {
        zoomMediaStream.getTracks().forEach(track => track.stop());
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [activeZoomMeetingId]);

  useEffect(() => {
    if (zoomMediaStream) {
      zoomMediaStream.getAudioTracks().forEach(track => {
        track.enabled = !isZoomMuted;
      });
    }
  }, [isZoomMuted, zoomMediaStream]);

  useEffect(() => {
    if (zoomMediaStream) {
      zoomMediaStream.getVideoTracks().forEach(track => {
        track.enabled = isZoomCamOn;
      });
    }
  }, [isZoomCamOn, zoomMediaStream]);

  useEffect(() => {
    if (zoomVideoRef.current && zoomMediaStream) {
      zoomVideoRef.current.srcObject = zoomMediaStream;
    }
  }, [zoomMediaStream, isZoomCamOn]);

  // Zoom call timing loops and robo participant chat
  useEffect(() => {
    if (!activeZoomMeetingId) {
      setZoomCallDuration(0);
      return;
    }

    const meeting = meetings.find(m => m.id === activeZoomMeetingId);
    const isMeFounder = meeting?.creatorId === currentUser?.id;

    // Set initial participants - Founder is automatically the designated active speaker!
    setZoomParticipants([
      { 
        id: 'p-me', 
        name: isMeFounder 
          ? `${currentUser?.name || 'أنت'} (🏆 مؤسس الاجتماع والمتحدث الرئيسي)` 
          : `${currentUser?.name || 'أنت'} (عضو المنظمين)`, 
        avatar: currentUser?.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80', 
        isMuted: isZoomMuted, 
        isCamOn: isZoomCamOn,
        isTalking: isMeFounder && !isZoomMuted 
      },
      ...(!isMeFounder ? [
        { 
          id: 'p-founder', 
          name: `${meeting?.speaker || 'المشرف كيرلس'} (🏆 مؤسس البث والمتحدث الرئيسي)`, 
          avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&h=80', 
          isMuted: false, 
          isTalking: true, 
          isCamOn: true 
        }
      ] : []),
      { id: 'p-1', name: 'القمص أنطونيوس الكنسي ⛪', avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=80&h=80', isMuted: true, isTalking: false, isCamOn: true },
      { id: 'p-2', name: 'أ. جرجس حبيب (أمين الخدمة) 👔', avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=80&h=80', isMuted: true, isTalking: false, isCamOn: true },
      { id: 'p-3', name: 'الدكتورة مريم عاطف 👩‍⚕️', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&h=80', isMuted: true, isTalking: false, isCamOn: false },
      { id: 'p-4', name: 'الابن بيشوي نادر 👦', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=80&h=80', isMuted: true, isTalking: false, isCamOn: true }
    ]);

    // Timer Interval
    const timerInterval = setInterval(() => {
      setZoomCallDuration(prev => prev + 1);
    }, 1000);

    // Simulated responses & speech loop
    const randomMsgs = [
      'ماشاء الله جودة الصوت ممتازة جداً يا أبناء الكنيسة! 👏',
      'هل تم رفع ملفات الدرس على المكتبة السحابية يا أمين الخدمة؟ 📖',
      'الاجتماع مسجل؟ نريد مشاركة اللينك فوراً مع الغائبين 🎥',
      'كل سنة وحضراتكم طيبين، بركة ومحاضرة عظيمة جداً! ✝️',
      'آمين يارب، ربنا يحافظ على تعبك وصوتك يا أبونا القدير! 🙏'
    ];
    const randomSenders = [
      'الخادم كيرلس صبري',
      'تاسوني بربارة سمير',
      'الدكتورة مريم عاطف',
      'م. جرجس حبيب (أمين الخدمة) 👔',
      'الابن بيشوي نادر 👦'
    ];

    let msgIndex = 0;
    const chatInterval = setInterval(() => {
      const text = randomMsgs[msgIndex % randomMsgs.length];
      const name = randomSenders[msgIndex % randomSenders.length];
      msgIndex++;

      setZoomChatMessages(prev => [
        ...prev,
        {
          id: `zc-robo-${Date.now()}`,
          sender: name,
          content: text,
          timestamp: new Date().toISOString()
        }
      ]);

      // Change who is speaking temporarily
      setZoomParticipants(prev => {
        const randomIndex = Math.floor(1 + Math.random() * (prev.length - 1)); // skip 'me'
        return prev.map((p, idx) => {
          if (idx === randomIndex) {
            return { ...p, isTalking: true, isMuted: false };
          }
          return { ...p, isTalking: false };
        });
      });
    }, 12000);

    return () => {
      clearInterval(timerInterval);
      clearInterval(chatInterval);
    };
  }, [activeZoomMeetingId]);

  // Keep 'me' participant muted/cam sync in state
  useEffect(() => {
    if (activeZoomMeetingId) {
      setZoomParticipants(prev => prev.map(p => {
        if (p.id === 'p-me') {
          return { ...p, isMuted: isZoomMuted, isCamOn: isZoomCamOn, hasHandRaised: isZoomHandRaised };
        }
        return p;
      }));
    }
  }, [isZoomMuted, isZoomCamOn, isZoomHandRaised, activeZoomMeetingId]);

  // Custom helper to verify if the currentUser has joined the meeting/group or created it
  const hasFullMeetingAccess = (m: typeof meetings[0]) => {
    if (!currentUser) return false;
    if (m.creatorId === currentUser.id) return true;
    return attendance.some(a => a.meetingId === m.id && a.memberId === currentUser.id);
  };

  // Find members who have consecutive absences to highlight them for pastoral care
  const getSpiritualCareTargets = () => {
    if (!selectedMeeting) return [];
    
    // Find last 3 meetings belonging to the same category/group (or general overall) sorted by date descending
    const relatedMeetings = meetings
      .filter(m => m.group === selectedMeeting.group || m.category === selectedMeeting.category)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 3);
    
    if (relatedMeetings.length < 2) {
      // Fallback to general meetings
      const general = [...meetings]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 3);
      relatedMeetings.push(...general.filter(gm => !relatedMeetings.some(r => r.id === gm.id)));
      relatedMeetings.splice(3);
    }

    // Only inspect ordinary members
    const groupMembers = users.filter(u => u.role === 'member');
    
    const targets = groupMembers.map(m => {
      const missedList = relatedMeetings.map(meet => {
        const wasPresent = attendance.some(a => 
          (a.meetingId === meet.id || a.eventId === meet.id) && 
          (a.memberId === m.id || a.userId === m.id) && 
          a.status === 'present'
        );
        return { meetingTitle: meet.title, date: meet.date, wasPresent };
      });
      
      const consecutiveAbsences = missedList.filter(ml => !ml.wasPresent).length;
      
      return {
        member: m,
        missedList,
        consecutiveAbsences,
        isCritical: consecutiveAbsences >= 3
      };
    }).filter(t => t.consecutiveAbsences >= 2); // consecutive omissions >= 2

    return targets.sort((a, b) => b.consecutiveAbsences - a.consecutiveAbsences);
  };

  const handleDirectJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDirectJoinResult(null);

    if (!currentUser || !selectedMeeting) {
      setDirectJoinResult({ success: false, message: 'يرجى تسجيل الدخول أولاً!' });
      return;
    }

    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    const cleanInput = typedDirectJoinCode.trim()
      .replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString())
      .replace(/[\s-]/g, '')
      .toUpperCase();
      
    const cleanMeetingCode = selectedMeeting.meetingCode.trim()
      .replace(/[\s-]/g, '')
      .toUpperCase();

    const isMatched = (
      cleanInput === cleanMeetingCode ||
      cleanInput.includes(cleanMeetingCode) ||
      cleanMeetingCode.includes(cleanInput) ||
      cleanMeetingCode.replace(/^MTG/i, '') === cleanInput ||
      cleanInput.replace(/^MTG/i, '') === cleanMeetingCode
    );

    if (!cleanInput) {
      setDirectJoinResult({ success: false, message: 'من فضلك أدخل كود اللقاء أولاً!' });
      return;
    }

    if (!isMatched) {
      setDirectJoinResult({ success: false, message: 'كود اللقاء غير مطابق للاجتماع المختار! تأكد من الكود الصحيح.' });
      return;
    }

    const res = joinMeetingByCode(typedDirectJoinCode, currentUser);
    setDirectJoinResult({ success: res.success, message: res.message });
    if (res.success) {
      setTypedDirectJoinCode('');
    }
  };

  const handleExport = (m: typeof meetings[0]) => {
    const recs = attendance.filter(a => a.meetingId === m.id);
    exportAttendanceToCSV(m, recs, users);
  };

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  const handleJoinByCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setJoinStatus({ success: false, message: '' });

    if (!currentUser) {
      setJoinStatus({ success: false, message: 'من فضلك سجل دخولك أولاً للانضمام للاجتماع!' });
      return;
    }

    if (!typedJoinCode.trim()) {
      setJoinStatus({ success: false, message: 'من فضلك أدخل كود اجتماع صحيح!' });
      return;
    }

    const res = joinMeetingByCode(typedJoinCode, currentUser);
    setJoinStatus({ success: res.success, message: res.message });
    setTypedJoinCode('');
    
    setTimeout(() => {
      setJoinStatus({ success: false, message: '' });
    }, 6000);
  };

  // Bulk Import Parser
  const handleImportCSVData = (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvRawText.trim()) {
      alert('الرجاء إدخال بيانات CSV صالحة للبدء');
      return;
    }

    // Split rows
    const rows = csvRawText.trim().split('\n');
    const importedList: any[] = [];

    // Simple parse (Name, Phone, Gender, Group)
    rows.forEach(row => {
      const cols = row.split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));
      if (cols.length >= 2 && cols[0] !== 'الاسم') {
        const nameVal = cols[0];
        const phoneVal = cols[1];
        const genderVal = (cols[2] && cols[2].includes('أنثى')) ? 'female' : 'male';
        const groupVal = cols[3] || 'أسرة الجامعيين';
        const emailVal = cols[4] || `${nameVal.split(' ')[0] || 'member'}-${Math.floor(Math.random() * 1000)}@excel-import.org`;
        
        importedList.push({
          name: nameVal,
          email: emailVal,
          phone: phoneVal,
          gender: genderVal,
          role: 'member',
          churchGroup: groupVal,
          churchName: currentUser?.churchName || 'كنيسة مارجرجس الكبرى'
        });
      }
    });

    if (importedList.length === 0) {
      alert('لم نتمكن من العثور على أسطر صالحة للمطابقة. صيغة السطر: (الاسم, رقم الهاتف, ذكر أو أنثى, اسم المجموعة)');
      return;
    }

    const report = importUsers(importedList);
    setImportReport(`🎉 تم استيراد بنجاح عدد ${report.importedCount} مخدومين وإدراجهن بملفات الأمن الكنسي!`);
    
    // Automatically register all imported members' attendance to selected meeting if inside meeting sheet
    if (selectedMeetingId) {
      importedList.forEach(m => {
        // Look up by newly created barcode schema roughly or register via name matching in next state tick
        // To be safe, wait a frame or just notify success
      });
    }

    setCsvRawText('');
    setTimeout(() => {
      setShowImportModal(false);
      setImportReport('');
    }, 4500);
  };

  const handleImportExcelFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        if (!data) return;

        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert sheet to a 2D array
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        if (rawRows.length === 0) {
          alert('الملف فارغ أو غير صالح للاستيراد!');
          return;
        }

        // Detect header row vs data row
        let startIndex = 0;
        const firstRow = rawRows[0];
        const hasHeader = firstRow.some(cell => 
          typeof cell === 'string' && 
          (cell.includes('الاسم') || cell.includes('اسم') || cell.includes('name') || cell.includes('الهاتف') || cell.includes('phone') || cell.includes('النوع') || cell.includes('جنس'))
        );
        if (hasHeader) {
          startIndex = 1;
        }

        const importedList: any[] = [];
        for (let i = startIndex; i < rawRows.length; i++) {
          const row = rawRows[i];
          if (!row || row.length === 0 || !row[0]) continue; // Skip empty rows

          const nameVal = String(row[0] || '').trim();
          const phoneVal = String(row[1] || '').trim();
          
          // Detect gender
          const genderRaw = String(row[2] || '').trim();
          const genderVal = (genderRaw.includes('أنثى') || genderRaw.toLowerCase().includes('female') || genderRaw.toLowerCase().includes('girl') || genderRaw.includes('بنت')) ? 'female' : 'male';
          
          const groupVal = String(row[3] || '').trim() || 'أسرة الجامعيين';
          const customBarcode = row[4] ? String(row[4] || '').trim() : undefined;
          const confessionFather = row[5] ? String(row[5] || '').trim() : undefined;
          
          const emailVal = `imported-${Date.now()}-${i}-${Math.floor(100 + Math.random() * 900)}@church-app.org`;

          if (nameVal) {
            importedList.push({
              name: nameVal,
              phone: phoneVal || 'بدون هاتف',
              gender: genderVal,
              churchGroup: groupVal,
              email: emailVal,
              role: 'member',
              churchName: currentUser?.churchName || 'كنيسة مارجرجس الكبرى',
              barcode: customBarcode,
              confessionFather: confessionFather || ''
            });
          }
        }

        if (importedList.length === 0) {
          alert('لم نجد أي أسماء صالحة في ملف الإكسيل! تأكد أن الاسم يظهر في العمود الأول.');
          return;
        }

        // 1. Add as users
        const report = importUsers(importedList);

        // 2. Register these newly added members for attendance in the meeting!
        if (selectedMeetingId && report.newUsers && report.newUsers.length > 0) {
          let attendanceCount = 0;
          report.newUsers.forEach(user => {
            const res = recordAttendance(selectedMeetingId, user.barcode || user.id, 'manual', 'present');
            if (res.success) {
              attendanceCount++;
            }
          });
          setNotification(`🎉 تم بنجاح استيراد ${report.importedCount} صف كأعضاء جديدة، ورصد حضورهم يدوياً باللقاء!`);
        } else {
          setNotification(`🎉 تم بنجاح استيراد ${report.importedCount} مخدوم جديد وتسجيلهم بنجاح!`);
        }

        setTimeout(() => setNotification(''), 7000);
      } catch (err) {
        console.error(err);
        alert('حدث خطأ أثناء قراءة ومعالجة ملف الإكسيل: ' + err);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const globalPendingRequests = (attendanceRequests || []).filter(r => r.status === 'pending');

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in" id="church-meetings-root" dir="rtl">
      {/* Offline/Online Simulation Banner 📡 (Highly Interactive) */}
      <div className={`p-4 rounded-3xl border shadow-md transition-all no-print ${
        isOnline 
          ? 'bg-gradient-to-l from-emerald-50/50 to-white border-emerald-200/80' 
          : 'bg-gradient-to-l from-[#4A0E17]/5 to-[#Fdfbf7] border-amber-200/50 animate-pulse'
      }`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-right">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg cursor-pointer ${
              isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-[#4A0E17]'
            }`} onClick={toggleConnectivitySimulation} title="اضغط لمحاكاة شبكة الكنيسة">
              {isOnline ? '🌐' : '📴'}
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5 leading-tight">
                {isOnline ? 'التطبيق متصل بسحابة خادم الكنيسة (مزامنة فورية) ⚡' : 'يعمل دون اتصال بالإنترنت (Offline-First) 📡'}
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold select-none ${
                  isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-[#4A0E17]'
                }`}>
                  {isOnline ? 'مزامنة نشطة' : 'تخزين محلي مؤقت'}
                </span>
              </h3>
              <p className="text-[10px] text-gray-500 mt-0.5 leading-normal">
                {isOnline 
                  ? 'رصد البصمات، مسح الكروت وإرسال رسائل أمان العائلات لأولياء الأمور يتم بشكل فوري وآمن.'
                  : 'شبكة الكنيسة معطلة أو ضعيفة؛ يمكنك رصد الحضور لـ 100 مخدوم، وسيتم تخزينهم محلياً، ورفعهم تلقائياً فور عودة الإنترنت.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0 z-20">
            {offlineAttendanceQueue.length > 0 && (
              <div className="text-[10px] bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1.5 rounded-xl font-bold flex items-center gap-2">
                <span>⚠️ ({offlineAttendanceQueue.length}) حضور محلي غير متزامن</span>
                {isOnline && (
                  <button 
                    onClick={syncOfflineRecords}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-2 py-0.5 rounded-lg text-[9px] flex items-center gap-1 transition-all cursor-pointer font-bold"
                  >
                    ارفع داتا الحضور 🔃
                  </button>
                )}
              </div>
            )}
            <button
              onClick={toggleConnectivitySimulation}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer active:scale-95 flex items-center gap-1 ${
                isOnline 
                  ? 'bg-amber-50 text-[#4A0E17] hover:bg-amber-100 border border-[#4A0E17]/20' 
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {isOnline ? 'قطع الاتصال (بث وضع الطيران) 📴' : 'ربط الإنترنت ومزامنة الكروت 🌐'}
            </button>
          </div>
        </div>
      </div>

      {!selectedMeetingId ? (
        /* Meeting listing page */
        <>
          {currentUser && currentUser.role !== 'member' && globalPendingRequests.length > 0 && (
            <div className="bg-amber-100/65 border border-amber-200 rounded-3xl p-5 mb-6 text-right shadow-sm">
              <div className="flex items-center justify-between border-b border-amber-200/50 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🔔</span>
                  <h3 className="font-extrabold text-sm text-[#4A0E17]">طلبات تسجيل الحضور الذاتي المعلقة لتأكيدك ({globalPendingRequests.length})</h3>
                </div>
                <span className="text-[10px] text-gray-500">مطلب مراجعتها للموافقة أو الرفض</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto pr-1">
                {globalPendingRequests.map((req) => (
                  <div key={req.id} className="flex items-center justify-between bg-white p-3 rounded-2xl border border-amber-100 shadow-xs hover:border-amber-300 transition gap-2">
                    <div className="flex items-center gap-2 text-right">
                      <img src={req.memberImage || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35'} alt="" className="w-8 h-8 rounded-full border object-cover" />
                      <div>
                        <span className="font-bold text-gray-900 text-xs block leading-tight">{req.memberName}</span>
                        <span className="text-[9px] text-[#D4AF37] font-bold block">{req.meetingTitle}</span>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => approveSelfAttendance(req.id)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                        title="موافقة على تسجيل الحضور"
                      >
                        موافق ✅
                      </button>
                      <button
                        onClick={() => rejectSelfAttendance(req.id)}
                        className="px-2.5 py-1.5 bg-rose-50 text-rose-750 hover:bg-rose-100 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer"
                        title="رفض"
                      >
                        رفض ❌
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Main Join Meeting Code Panel */}
          <div className="bg-white p-6 rounded-3xl border border-[#EBE3D5] shadow-lg flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 bg-[#D4AF37]/5 w-32 h-32 rounded-full blur-xl pointer-events-none"></div>
            <div className="flex items-center gap-4 text-right">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF6F0] border border-[#EBE3D5] text-[#4A0E17] flex items-center justify-center font-bold text-2xl animate-pulse">
                🔑
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
                  الانضمام لاجتماع مغلق أو قائم بكود الدعوة
                </h3>
                <p className="text-[11px] text-gray-400">
                  هل لديك كود اجتماع خاص؟ أدخله بالجانب للانضمام الفوري وتسجيل حضورك تلقائياً في ثوانٍ.
                </p>
              </div>
            </div>

            <form onSubmit={handleJoinByCodeSubmit} className="flex gap-2 w-full md:w-auto shrink-0 z-10">
              <input
                type="text"
                value={typedJoinCode}
                onChange={(e) => setTypedJoinCode(e.target.value)}
                placeholder="أدخل كود الاجتماع (مثال: LIT-9921)"
                className="px-4 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs text-center outline-none focus:ring-2 focus:ring-[#4A0E17] w-full md:w-56 font-mono font-bold uppercase tracking-wider"
              />
              <button
                type="submit"
                className="bg-[#4A0E17] hover:bg-[#3d0b13] text-white px-5 py-2.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#D4AF37]" />
                انضم الآن
              </button>
            </form>
          </div>

          {joinStatus.message && (
            <motion.div 
              initial={{ y: -10, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              className={`p-3.5 rounded-2xl text-xs font-bold border ${
                joinStatus.success 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {joinStatus.success ? '🎉 ' : '⚠️ '}
              {joinStatus.message}
            </motion.div>
          )}

          {notification && (
            <motion.div 
              initial={{ y: -10, opacity: 0 }} 
              animate={{ y: 0, opacity: 1 }} 
              className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold leading-relaxed flex flex-col sm:flex-row items-center justify-between gap-4 shadow"
            >
              <div className="flex items-center gap-2">
                <span>🎉</span>
                <span>{notification}</span>
              </div>
              <button
                onClick={() => {
                  const codeMatch = notification.match(/MTG-\d+/);
                  if (codeMatch) {
                    navigator.clipboard.writeText(codeMatch[0]);
                    alert('تم نسخ كود انضمام الاجتماع للرعاية والمشاركة! 📋');
                  }
                }}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold transition shrink-0 cursor-pointer"
              >
                نسخ الكود البرمجي لمشاركته
              </button>
            </motion.div>
          )}

          {/* Master layout header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-[#EBE3D5] shadow-sm">
            <div>
              <h1 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#4A0E17]" />
                جدول الاجتماعات ومحاضرات الخدمة الكنسية
              </h1>
              <p className="text-[11px] text-gray-400">تابع مواعيد الأسر، انسخ أكواد الكرازة، واستورد قوائم الأعضاء الجدد</p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:flex-initial">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث باسم الاجتماع أو المتكلم..."
                  className="w-full md:w-56 pl-4 pr-9 py-2 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#4A0E17]"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="px-3 py-2 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs text-gray-700 outline-none"
              >
                <option value="all">كافة المجموعات</option>
                <option value="خدمة الشباب والجامعيين">عائلة الجامعيين</option>
                <option value="خدمة الخدام والخادمات">الخدام والخادمات</option>
                <option value="أسرة إعدادي وثانوي">ثانوي وإعدادي</option>
                <option value="عام لكافة أفراد الشعب الكنسي">عام الشعب</option>
              </select>

              <div className="flex gap-2 flex-wrap items-center">
                <button
                  onClick={() => setShowJoinZoomModal(true)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl text-[11px] sm:text-xs flex items-center gap-1.5 transition cursor-pointer shadow"
                >
                  <Video className="w-3.5 h-3.5 text-blue-100" />
                  دخول Zoom بالرمز 💻
                </button>

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddMeeting(true)}
                    className="bg-[#4A0E17] hover:bg-[#3d0b13] text-white font-bold px-3.5 py-2 border border-[#D4AF37]/30 rounded-xl text-xs flex items-center gap-1 transition cursor-pointer animate-pulse"
                  >
                    <Plus className="w-4 h-4 text-[#D4AF37]" />
                    إضافة اجتماع جديد
                  </button>
                  
                  {currentUser?.role !== 'member' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowImportModal(true)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                        title="استيراد وتصدير المدخلين الإحصائيين عبر CSV"
                      >
                        <Upload className="w-3.5 h-3.5 text-emerald-100" />
                        المدخلين الإحصائيين CSV
                      </button>
                      
                      <button
                        onClick={() => setShowBulkPrinter(true)}
                        className="bg-[#D4AF37] hover:bg-[#b08e20] text-[#4A0E17] font-bold px-3 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer"
                        title="توليد وطباعة كروت عضوية مجمعة لجميع مخدومي الخدمة دفعة واحدة"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        طباعة كروت الهوية المجمعة 📇
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Super Prominent Quick Join Meeting Code Box 🔑 */}
          <div className="bg-gradient-to-l from-amber-50 to-white p-5 rounded-3xl border-2 border-amber-200/80 shadow-md space-y-3">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-right flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center font-bold text-xl text-amber-800 shrink-0">
                  🔑
                </div>
                <div>
                  <h3 className="text-xs font-black text-[#4A0E17] flex items-center gap-1.5">
                    انضمام سريع إلى لقاء كنسي بكود الدعوة ⛪
                    <span className="text-[9px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-sans font-bold">بوابتك الخاصة</span>
                  </h3>
                  <p className="text-[10px] text-gray-500 mt-0.5">هل تملك كود دعوة خاص؟ أدخل كود اللقاء في الخانة المقابلة وسيتم تسجيل حضورك وانضمامك فوراً وبلحظة واحدة.</p>
                </div>
              </div>

              <form onSubmit={handleJoinByCodeSubmit} className="flex gap-2 w-full md:w-auto shrink-0 z-10">
                <input
                  type="text"
                  value={typedJoinCode}
                  onChange={(e) => setTypedJoinCode(e.target.value)}
                  placeholder="أدخل كود الاجتماع (مثال: MTG-1234)"
                  className="px-4 py-2 bg-white border border-[#EBE3D5] rounded-xl text-xs text-center font-mono font-bold uppercase tracking-wider outline-none focus:ring-2 focus:ring-[#4A0E17] w-full md:w-52"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>انضمام فوري</span>
                </button>
              </form>
            </div>
            
            {joinStatus.message && (
              <motion.div 
                initial={{ y: -5, opacity: 0 }} 
                animate={{ y: 0, opacity: 1 }} 
                className={`p-2.5 rounded-xl text-[11px] font-black border ${
                  joinStatus.success 
                    ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                    : 'bg-rose-50 border-rose-100 text-rose-800'
                }`}
              >
                {joinStatus.success ? '✓ ' : '⚠️ '}
                {joinStatus.message}
              </motion.div>
            )}
          </div>

          {/* Admin Archive Control Panel 📂 */}
          {currentUser?.role === 'admin' && (
            <div className="bg-gradient-to-r from-[#FAF6F0] to-white p-5 rounded-3xl border border-[#EBE3D5] shadow-xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="text-right">
                  <h3 className="text-sm font-bold text-[#4A0E17] flex items-center justify-end gap-2">
                    شريط الأرشفة والتقارير الإدارية (لأمناء الخدمة) 📂
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    يمكنك تصدير قاعدة بيانات الاجتماعات الشاملة وبيانات حضور الحاضرين للأرشيف كملف Excel أو PDF مستقل للطباعة ومشاركته.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    onClick={() => {
                      exportAllDataToExcel(meetings, attendance, users);
                      setNotification('📊 تم تصدير كشوف اللقاءات والحضور الشاملة إلى ملف Excel بنجاح!');
                      setTimeout(() => setNotification(''), 4000);
                    }}
                    className="px-3.5 py-2 bg-[#FAF6F0] hover:bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="تحميل كأوراق عمل إكسل متعددة التبويبات"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>تصدير الأرشيف الشامل (Excel)</span>
                  </button>

                  <button
                    onClick={() => {
                      downloadHTMLArchiveReport(meetings, attendance, users, currentUser?.churchName || 'كنيسة مارجرجس الروماني الكنيسة');
                      setNotification('🖨️ تم توليد مستند الأرشيف المستقل! قم بفتحه وحفظه كـ PDF متى تشاء.');
                      setTimeout(() => setNotification(''), 4000);
                    }}
                    className="px-3.5 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-md"
                    title="تنزيل التقرير الكنسي كصفحة واجهة طباعة"
                  >
                    <span>🖨️ تحميل وطباعة كـ PDF</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Toggle buttons for list/calendar view */}
          <div className="flex bg-gray-100 p-1 rounded-2xl w-full max-w-md mx-auto border border-[#EBE3D5] mb-4 self-center">
            <button
              onClick={() => setActiveTab('list')}
              className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-[#4A0E17] text-white shadow-md'
                  : 'text-gray-500 hover:text-[#4A0E17] hover:bg-white/50'
              }`}
            >
              📋 قائمة اللقاءات الكنسية
            </button>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'calendar'
                  ? 'bg-[#4A0E17] text-white shadow-md'
                  : 'text-gray-500 hover:text-[#4A0E17] hover:bg-white/50'
              }`}
            >
              📅 التقويم التفاعلي والأجندة
            </button>
          </div>

          {activeTab === 'calendar' ? (
            /* Interactive Calendar Layout View */
            <div className="space-y-6">
              {/* Day Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 1. Monthly Calendar Grid */}
                <div className="lg:col-span-2 bg-white p-5 md:p-6 rounded-3xl border border-[#EBE3D5] shadow-sm space-y-6">
                  {/* Calendar Navigation and header */}
                  <div className="flex flex-col sm:flex-row items-center justify-between border-b border-gray-100 pb-4 gap-3">
                    <div className="flex items-center gap-2 text-[#4A0E17]">
                      <Calendar className="w-5 h-5 text-[#D4AF37]" />
                      <h3 className="font-extrabold text-sm text-gray-800">
                        الأجندة والتقويم الشهري للاجتماعات
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handlePrevMonth}
                        className="px-3 py-1.5 bg-[#FAF6F0] hover:bg-[#4A0E17] hover:text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        ◀ الشهر السابق
                      </button>
                      <span className="text-xs md:text-sm font-black text-[#4A0E17] font-mono bg-[#FAF6F0] px-3.5 py-1.5 rounded-lg border border-[#EBE3D5]">
                        {arabicMonths[calendarMonth]} {calendarYear}
                      </span>
                      <button
                        onClick={handleNextMonth}
                        className="px-3 py-1.5 bg-[#FAF6F0] hover:bg-[#4A0E17] hover:text-white rounded-lg text-[11px] font-bold transition cursor-pointer"
                      >
                        الشهر التالي ▶
                      </button>
                    </div>
                  </div>

                  {/* Days of week */}
                  <div className="grid grid-cols-7 gap-2 text-center">
                    {arabicWeekDays.map((wd) => (
                      <div key={wd} className="text-[10px] font-bold text-[#4A0E17] py-1.5 bg-[#FAF6F0] rounded-lg">
                        {wd}
                      </div>
                    ))}
                  </div>

                  {/* Monthly grid cells */}
                  <div className="grid grid-cols-7 gap-2">
                    {/* Blank padding cells */}
                    {Array.from({ length: firstDayIndex }).map((_, idx) => (
                      <div 
                        key={`empty-${idx}`} 
                        className="aspect-square bg-gray-50/20 rounded-xl border border-dashed border-gray-100"
                      />
                    ))}

                    {/* Numeric cells */}
                    {Array.from({ length: daysInMonth }).map((_, idx) => {
                      const d = idx + 1;
                      const dateStr = cellDateString(d);
                      const isToday = dateStr === '2026-06-03';
                      const isSelected = dateStr === selectedCalendarDay;

                      // Filter meetings matching this date string in current filtered system
                      const dayMeetings = filteredMeetings.filter((m) => m.date === dateStr);

                      return (
                        <button
                          key={`day-${d}`}
                          onClick={() => setSelectedCalendarDay(dateStr)}
                          className={`aspect-square p-2 rounded-xl border transition flex flex-col justify-between items-start text-right relative hover:border-[#4A0E17]/60 group cursor-pointer ${
                            isSelected 
                              ? 'border-[#4A0E17] bg-[#4A0E17]/5 ring-2 ring-[#4A0E17]/20 shadow-sm' 
                              : isToday 
                              ? 'border-[#D4AF37] bg-amber-50/40' 
                              : 'border-[#EBE3D5] bg-white'
                          }`}
                        >
                          <div className="flex justify-between items-center w-full">
                            <span className={`text-[11px] font-bold font-mono ${
                              isSelected ? 'text-[#4A0E17] font-black' : isToday ? 'text-[#D4AF37]' : 'text-gray-500'
                            }`}>
                              {d}
                            </span>
                            {dayMeetings.length > 0 && (
                              <span className="w-2.5 h-2.5 rounded-full bg-[#4A0E17] border border-white" />
                            )}
                          </div>

                          {/* Desktop Pill Tags */}
                          <div className="w-full hidden md:block space-y-0.5 overflow-hidden mt-1">
                            {dayMeetings.slice(0, 2).map((m) => (
                              <div 
                                key={m.id} 
                                className="text-[8px] font-bold text-white bg-[#4A0E17] rounded px-1 py-0.5 truncate max-w-full"
                                title={m.title}
                              >
                                {m.title}
                              </div>
                            ))}
                            {dayMeetings.length > 2 && (
                              <div className="text-[7px] text-[#4A0E17] font-black font-mono text-center">
                                +{dayMeetings.length - 2} لقاءات
                              </div>
                            )}
                          </div>

                          {/* Mobile indicators */}
                          <div className="md:hidden w-full flex flex-wrap justify-end gap-0.5 mt-auto">
                            {dayMeetings.map((m) => (
                              <span key={m.id} className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Side Panel showing details of meetings in selected date */}
                <div className="bg-white p-5 md:p-6 rounded-3xl border border-[#EBE3D5] shadow-sm flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="border-b border-gray-100 pb-3 text-right">
                      <span className="inline-block text-[9px] px-2.5 py-0.5 rounded-full bg-amber-500/10 text-[#D4AF37] font-black mb-1">
                        🗓️ جدول مواعيد اليوم
                      </span>
                      <h4 className="font-extrabold text-xs text-gray-800">
                        لقاءات المواعيد بتاريخ: <span className="text-[#4A0E17] font-mono font-black">{selectedCalendarDay || 'لم يحدد'}</span>
                      </h4>
                    </div>

                    <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1 text-right">
                      {selectedCalendarDay && filteredMeetings.filter((m) => m.date === selectedCalendarDay).length > 0 ? (
                        filteredMeetings
                          .filter((m) => m.date === selectedCalendarDay)
                          .map((m) => (
                            <div 
                              key={m.id} 
                              className="p-4 bg-[#FAF6F0]/40 rounded-2xl border border-[#EBE3D5] space-y-3 hover:border-[#4A0E17] transition"
                            >
                              <div className="space-y-1">
                                <span className="text-[9px] font-bold text-[#D4AF37] block">{m.group}</span>
                                <h5 className="font-black text-xs text-gray-900 leading-relaxed">{m.title}</h5>
                              </div>
                              
                              <div className="text-[10px] text-gray-500 space-y-1 font-serif">
                                <div className="flex items-center gap-1.5">
                                  <span>👤</span>
                                  <span>المحاضر: <strong className="text-gray-800">{m.speaker}</strong></span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span>⏰</span>
                                  <span>توقيت اللقاء: <strong className="font-mono text-gray-800">{m.time}</strong></span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span>📍</span>
                                  <span className="truncate">المكان: {m.location}</span>
                                </div>
                              </div>

                              <button
                                onClick={() => setSelectedMeetingId(m.id)}
                                className="w-full mt-2 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white font-bold rounded-xl text-[10px] transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                استعراض دفتر الحضور وتسجيل غيابات
                              </button>
                            </div>
                          ))
                      ) : (
                        <div className="text-center py-12 bg-gray-50/50 rounded-2xl border border-dashed border-[#EBE3D5]">
                          <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                          <p className="text-[11px] text-gray-400 font-medium">لا توجد لقاءات كنسية مجدولة في هذا التاريخ</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="bg-[#FAF6F0] p-3.5 rounded-2xl border border-[#EBE3D5] text-[10px] text-gray-500 leading-relaxed text-right">
                    💡 يمكنك إضافة اجتماع كنسي جديد وتعيين تاريخه في المستقبل ليظهر تلقائياً في خانة الأجندة التفاعلية لجميع الرعية والخدام والمشرفين.
                  </div>
                </div>

              </div>
            </div>
          ) : (
            /* Cards listing */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMeetings.map((meeting) => (
              <motion.div
                key={meeting.id}
                layout
                whileHover={{ y: -3 }}
                className="bg-white rounded-3xl border border-[#EBE3D5] overflow-hidden shadow-sm hover:shadow-lg transition flex flex-col justify-between"
              >
                {/* Custom Optional Banner representation */}
                <div className="h-32 bg-gray-100 relative overflow-hidden">
                  <img 
                    src={meeting.groupImageUrl || 'https://images.unsplash.com/photo-1543191879-742cb4749a75?auto=format&fit=crop&w=600&h=300'} 
                    alt="" 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"></div>
                  
                  {/* Phase stage representation (As requested) */}
                  <div className="absolute top-3 right-3 bg-[#D4AF37] text-[#4A0E17] font-bold text-[9px] px-2 py-1 rounded-md flex items-center gap-1 shadow">
                    <Layers className="w-3 h-3" />
                    المرحلة: {meeting.stage || 'جامعيين'}
                  </div>

                  {/* Church Name tag (As requested: "واضافة اسم الكنيسة او اسم الفريق") */}
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white font-medium text-[9px] px-2.5 py-1 rounded-md border border-white/10">
                    ⛪ {meeting.churchName || 'مطرانية الرعاية الجماعية'}
                  </div>

                  <div className="absolute bottom-3 right-4 pl-4 text-white">
                    <span className="text-[10px] text-amber-300 font-bold block mb-0.5 tracking-wider uppercase font-mono">{meeting.group}</span>
                    <h3 className="font-bold text-sm text-white leading-snug">{meeting.title}</h3>
                  </div>
                </div>

                <div className="p-4 md:p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2 text-xs text-gray-500 font-serif mb-4">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-gray-400" />
                      <span>المحاضر: <strong className="text-gray-800">{meeting.speaker}</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      <span>التوقيت: {meeting.time}</span>
                    </div>
                    {meeting.category && (
                      <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-rose-850" />
                        <span>القسم / الفئة: <strong className="bg-rose-50 text-rose-900 border border-rose-100 font-bold px-1.5 py-0.5 rounded text-[10px]">{meeting.category}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Rich Link / Media controller based on Meeting type */}
                  {meeting.meetingType === 'zoom' ? (
                    <div className="bg-blue-50/70 p-3 rounded-2xl border border-blue-150 space-y-3 mb-4 text-right transition-all">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] bg-blue-600 text-white font-bold px-2.5 py-1 rounded-full flex items-center gap-1 animate-pulse">
                          <span>🔴</span> اجتماع فيديو Zoom مباشر
                        </span>
                        <Video className="w-4 h-4 text-blue-600" />
                      </div>
                      <p className="text-[10px] text-gray-600 leading-normal">
                        رابط البث وغرفة الفيديو آمنة ومفعلة للدخول الفوري ومشاركة الميكروفون والشاشة مع الكهنة وأمناء الخدمة.
                      </p>

                      {meeting.creatorId === currentUser?.id || currentUser?.role === 'admin' || currentUser?.role === 'servant' ? (
                        <div className="bg-white/80 p-2 rounded-xl border border-blue-100 flex items-center justify-between gap-1">
                          <div className="text-right">
                            <span className="text-[8px] text-gray-400 block font-sans">رمز دعوة البث (Zoom ID) [يظهر لك لأنك مشرف/مؤسس 👨‍💼]</span>
                            <span className="text-[11px] font-mono font-bold text-blue-700 tracking-wider uppercase">{meeting.meetingCode}</span>
                          </div>
                          <button
                            onClick={() => {
                              const inviteText = `📋 دعوة كنسية لحضور اجتماع فيديو مباشر عبر Zoom:
الموضوع: ${meeting.title}
المتحدث: ${meeting.speaker}
التوقيت: ${meeting.time}
رابط الانضمام المباشر للتطبيق: http://localhost:3000/zoom-invite/${meeting.meetingCode}
رمز الاجتماع البرمجي: ${meeting.meetingCode}
رمز المرور السري: 777652`;
                              navigator.clipboard.writeText(inviteText);
                              alert('📋 تم نسخ تفاصيل الدعوة البرمجية ورابط اجتماع فيديو Zoom بنجاح لمشاركتها مع المخدومين!');
                            }}
                            className="p-1 px-2.5 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 text-[10px] font-bold text-blue-700 rounded-lg flex items-center gap-1 transition cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>مشاركة 📋</span>
                          </button>
                        </div>
                      ) : (
                        <div className="bg-red-50/50 p-2.5 rounded-xl border border-red-200/50 flex flex-col gap-1 text-right">
                          <span className="text-[11px] font-bold text-red-800 flex items-center gap-1">
                            <span>🔒</span> الرمز السري للاجتماع محمي ومخفي
                          </span>
                          <span className="text-[9px] text-gray-500 leading-relaxed">
                            كود الدخول يظهر فقط لمشرف اللقاء ومؤسسه. للانضمام لهذا البث المباشر المأمن، يرجى الحصول على الكود من المشرف أولاً ثم الضغط أدناه لإدخاله يدويًا.
                          </span>
                        </div>
                      )}

                      <button
                        onClick={() => {
                          const isCreatorOrAdmin = meeting.creatorId === currentUser?.id || currentUser?.role === 'admin' || currentUser?.role === 'servant';
                          if (isCreatorOrAdmin) {
                            setActiveZoomMeetingId(meeting.id);
                          } else {
                            setZoomCodeToJoin('');
                            setShowJoinZoomModal(true);
                          }
                        }}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-[10.5px] transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer animate-pulse"
                      >
                        <Video className="w-4 h-4 text-white" />
                        {meeting.creatorId === currentUser?.id || currentUser?.role === 'admin' || currentUser?.role === 'servant'
                          ? 'اتصال وبث كمتحدث ومؤسس الاجتماع 🎙️'
                          : 'الانضمام للاجتماع بإدخال الكود 🔑'}
                      </button>
                    </div>
                  ) : hasFullMeetingAccess(meeting) ? (
                    <div className="bg-gray-50 p-2.5 rounded-xl border border-gray-105 flex items-center justify-between gap-2 mb-4">
                      <div className="text-right">
                        <span className="text-[9px] text-gray-400 block font-sans">كود حضور الاجتماع البرمجي</span>
                        {meeting.creatorId === currentUser?.id || currentUser?.role === 'admin' || currentUser?.role === 'servant' ? (
                          <span className="text-xs font-mono font-bold text-gray-800 tracking-wider uppercase">{meeting.meetingCode}</span>
                        ) : (
                          <span className="text-[10px] text-red-600 font-bold block">🔒 محمي للمشرفين فقط</span>
                        )}
                      </div>
                      {(meeting.creatorId === currentUser?.id || currentUser?.role === 'admin' || currentUser?.role === 'servant') && (
                        <button
                          onClick={() => handleCopyCode(meeting.id, meeting.meetingCode)}
                          className="p-1 px-2.5 bg-white hover:bg-gray-100 border border-gray-220 text-[10px] font-bold text-gray-700 rounded-lg flex items-center gap-1 transition"
                        >
                          {copiedCodeId === meeting.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600 font-bold">تم نسخ الرمز</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-gray-400" />
                              <span>نسخ كود الدعوة</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#FAF6F0] p-2.5 rounded-xl border border-[#EBE3D5] flex items-center justify-center gap-1.5 mb-4 text-[#4A0E17]/75 font-semibold text-[10px]">
                      🔒 كود الاجتماع مخفي (يجب الانضمام للمجموعة أولاً لرؤيته)
                    </div>
                  )}

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 bg-[#FAF6F0] px-3 py-1.5 rounded-xl border border-[#EBE3D5]">
                      <Users className="w-3.5 h-3.5 text-[#4A0E17]" />
                      <span className="text-[11px] font-bold text-[#4A0E17]">
                        {meeting.attendanceCount} مسجل حضور
                      </span>
                    </div>

                    <div className="flex gap-1 items-center">
                      <button
                        onClick={() => handleExport(meeting)}
                        title="تصدير كشف الحضور للإكسيل"
                        className="p-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition overflow-hidden cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setSelectedMeetingId(meeting.id)}
                        className="px-3 py-1.5 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-lg text-xs flex items-center gap-1 transition font-bold cursor-pointer"
                      >
                        <Eye className="w-3 h-3 text-[#D4AF37]" />
                        شعبة الحاضرين
                      </button>

                      {currentUser && currentUser.role === 'member' && (
                        <div className="mr-1">
                          {(() => {
                            const isOfficiallyPresent = (attendance || []).some(
                              a => (a.meetingId === meeting.id || a.eventId === meeting.id) && (a.memberId === currentUser.id || a.userId === currentUser.id) && a.status === 'present'
                            );
                            const myRequest = (attendanceRequests || []).find(
                              r => r.meetingId === meeting.id && r.memberId === currentUser.id
                            );

                            if (isOfficiallyPresent) {
                              return (
                                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1.5 rounded-xl border border-emerald-100 inline-flex items-center gap-1">
                                  <span>✓</span> تم الحضور
                                </span>
                              );
                            }

                            if (myRequest?.status === 'pending') {
                              return (
                                <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2.5 py-1.5 rounded-xl border border-amber-100 inline-flex items-center gap-1 animate-pulse">
                                  <span>⏳</span> معلق مراجعة
                                </span>
                              );
                            }

                            if (myRequest?.status === 'rejected') {
                              return (
                                <button
                                  onClick={() => {
                                    const res = requestSelfAttendance(meeting.id, currentUser.id);
                                    alert(res.message);
                                  }}
                                  className="text-[10px] bg-rose-50 text-rose-700 font-bold px-2.5 py-1.5 rounded-xl border border-rose-100 inline-flex items-center gap-1 hover:bg-rose-100 transition cursor-pointer"
                                >
                                  <span>❌</span> مرفوض (إعادة؟)
                                </button>
                              );
                            }

                            return (
                              <button
                                onClick={() => {
                                  const res = requestSelfAttendance(meeting.id, currentUser.id);
                                  alert(res.message);
                                }}
                                className="text-[10px] bg-[#D4AF37] text-[#4A0E17] hover:bg-[#b08e20] font-bold px-2.5 py-1.5 rounded-xl transition inline-flex items-center gap-1 cursor-pointer"
                              >
                                <span>🙋‍♂️</span> طلب حضور ذاتي
                              </button>
                            );
                          })()}
                        </div>
                      )}

                      {(() => {
                        if (!currentUser) return null;
                        const isJoined = meeting.creatorId === currentUser.id || attendance.some(a => a.meetingId === meeting.id && a.memberId === currentUser.id);
                        const isSupervisor = meeting.creatorId === currentUser.id || meeting.speaker === currentUser.name || currentUser.role === 'admin';
                        const canDelete = isJoined && isSupervisor;

                        if (!canDelete) return null;

                        return (
                          <button
                            onClick={() => {
                              if (confirm('هل أنت متأكد من حذف هذا الاجتماع والخدمة المرتبطة بها نهائياً؟')) {
                                const res = deleteMeeting(meeting.id);
                                if (res && !res.success) {
                                  alert(res.message);
                                } else {
                                  setNotification('🗑️ تم حذف الاجتماع والخدمة المرتبطة به بنجاح للأرشيف!');
                                  setTimeout(() => setNotification(''), 4000);
                                }
                              }
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 border border-red-100 rounded-lg transition cursor-pointer"
                            title="حذف الاجتماع"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}

            {filteredMeetings.length === 0 && (
              <div className="col-span-1 md:col-span-2 text-center p-12 bg-white rounded-3xl border border-[#EBE3D5]">
                <BookOpen className="w-12 h-12 text-[#4A0E17] mx-auto opacity-30 mb-2" />
                <p className="text-xs text-gray-450">لا توجد اجتماعات كنسية تطابق خيارات البحث الحالية</p>
              </div>
            )}
          </div>
        )}
      </>
      ) : (
        /* Individual Meeting Detail Sheet */
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-3xl border border-[#EBE3D5] shadow-md overflow-hidden"
        >
          {/* Header */}
          <div className="bg-[#4A0E17] p-5 md:p-6 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <button
                onClick={() => setSelectedMeetingId(null)}
                className="text-xs text-[#FAF6F0]/80 hover:text-white mb-2 flex items-center gap-1 transition bg-white/10 px-3 py-1.5 rounded-lg cursor-pointer font-bold"
              >
                ← العودة إلى قائمة الاجتماعات
              </button>
              <h2 className="text-lg md:text-xl font-bold font-sans mt-1">{selectedMeeting?.title}</h2>
              <p className="text-xs text-[#EBE3D5]/80 mt-1">
                الكنيسة: {selectedMeeting?.churchName || 'كنيسة مارجرجس الروماني الكنيسة'} • المحاضر: {selectedMeeting?.speaker} • المرحلة: {selectedMeeting?.stage || 'جامعيين'}
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full md:w-auto shrink-0">
              {(currentUser?.role === 'admin' || currentUser?.role === 'servant' || (selectedMeeting && hasFullMeetingAccess(selectedMeeting))) && (
                <button
                  onClick={() => selectedMeeting && handleExport(selectedMeeting)}
                  className="bg-[#D4AF37] hover:bg-[#b08e20] text-[#4A0E17] font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer justify-center md:justify-start"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  تصدير كشف الحضور Excel
                </button>
              )}

              {(currentUser?.role === 'admin' || currentUser?.role === 'servant' || (selectedMeeting && hasFullMeetingAccess(selectedMeeting))) && (
                <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer justify-center md:justify-start">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>استيراد كشف Excel / حضور 📥</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleImportExcelFile}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="p-4 md:p-6">
            {!hasFullMeetingAccess(selectedMeeting!) ? (
              <div className="text-[#4A0E17]/90 text-center py-12 px-6 bg-[#FAF6F0] rounded-2xl border border-[#EBE3D5] max-w-lg mx-auto my-4 space-y-4 shadow-sm" dir="rtl">
                <div className="w-16 h-16 bg-[#4A0E17]/5 rounded-full flex items-center justify-center text-4xl mx-auto shadow-inner animate-bounce text-slate-800">
                  🔒
                </div>
                <h3 className="font-bold text-sm text-[#4A0E17]">تفاصيل هذا اللقاء مغلقة ومعزولة</h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  هذا كشف حضور خاص وحصري لشعب الكنيسة والمشاركين. يرجى ادخال كود الاجتماع المعطى لك من المشرفين في الأسفل للتمكن من الانضمام وعرض الحاضرين.
                </p>
                <form onSubmit={handleDirectJoinSubmit} className="space-y-3 pt-2 max-w-xs mx-auto">
                  <input
                    type="text"
                    value={typedDirectJoinCode}
                    onChange={(e) => setTypedDirectJoinCode(e.target.value)}
                    placeholder="اكتب كود اللقاء هنا (مثال: MTG-1234)"
                    className="w-full px-4 py-2.5 bg-white border border-[#EBE3D5] rounded-xl text-xs text-center outline-none focus:ring-2 focus:ring-[#4A0E17] font-mono font-bold uppercase tracking-wider text-[#4A0E17]"
                  />
                  
                  {directJoinResult && (
                    <p className={`text-[10px] font-bold ${directJoinResult.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {directJoinResult.message}
                    </p>
                  )}

                  <div className="flex gap-2 justify-center">
                    <button
                      type="submit"
                      className="flex-1 bg-[#4A0E17] hover:bg-[#3d0b13] border border-[#D4AF37]/50 hover:border-[#D4AF37] text-white font-bold py-2.5 rounded-xl text-xs transition shadow-sm cursor-pointer"
                    >
                      تأكيد الكود والانضمام ✔️
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMeetingId(null)}
                      className="px-4 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      الرجوع
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <>
                {/* 1. If currentUser is a MEMBER, show the self-attendance requesting widget */}
                {currentUser && currentUser.role === 'member' && selectedMeeting && (
                  <div className="bg-gray-50 border border-gray-200 rounded-3xl p-5 mb-5 text-right flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="font-bold text-[#4A0E17] text-xs flex items-center gap-1.5">
                        <span>🙋‍♂️</span> طلب تسجيل حضورك الشخصي تلقائياً باللقاء
                      </h4>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        قدّم الآن طلباً لإدخال وتسجيل حضورك بنفسك في جدول اللقاء. لن يتم رصد وتدشين اسمك في كشف الحضور النهائي إلا بموافقة صريحة من مشرف الاجتماع.
                      </p>
                    </div>
                    <div>
                      {(() => {
                        const isOfficiallyPresent = (attendance || []).some(
                          a => (a.meetingId === selectedMeeting.id || a.eventId === selectedMeeting.id) && (a.memberId === currentUser.id || a.userId === currentUser.id) && a.status === 'present'
                        );
                        const myRequest = (attendanceRequests || []).find(
                          r => r.meetingId === selectedMeeting.id && r.memberId === currentUser.id
                        );

                        if (isOfficiallyPresent) {
                          return (
                            <div className="bg-emerald-50 text-emerald-800 border border-emerald-200/50 rounded-2xl px-5 py-2 text-center text-xs font-bold leading-normal flex items-center gap-1.5">
                              <span>✓</span> تم رصد وتسجيل حضورك بنجاح بموافقة مشرف الاجتماع
                            </div>
                          );
                        }

                        if (myRequest?.status === 'pending') {
                          return (
                            <div className="bg-amber-50 text-amber-800 border border-amber-200/50 rounded-2xl px-5 py-2 text-center text-xs font-bold leading-normal flex items-center gap-1.5 animate-pulse">
                              <span>⏳</span> طلب تسجيل حضورك قيد المراجعة والمطابقة...
                            </div>
                          );
                        }

                        if (myRequest?.status === 'rejected') {
                          return (
                            <div className="flex flex-col items-end gap-1.5">
                              <div className="bg-rose-50 text-rose-800 border border-rose-200/50 rounded-2xl px-5 py-2 text-center text-xs font-bold leading-normal flex items-center gap-1.5">
                                <span>❌</span> تم رفض طلب تسجيل حضورك من قبل المشرف
                              </div>
                              <button
                                onClick={() => {
                                  const res = requestSelfAttendance(selectedMeeting.id, currentUser.id);
                                  alert(res.message);
                                }}
                                className="text-[10px] text-amber-850 hover:underline font-bold"
                              >
                                إعادة إرسال طلب جديد 🙋‍♂️
                              </button>
                            </div>
                          );
                        }

                        return (
                          <button
                            onClick={() => {
                              const res = requestSelfAttendance(selectedMeeting.id, currentUser.id);
                              alert(res.message);
                            }}
                            className="px-5 py-2.5 bg-[#4A0E17] hover:bg-[#3d0b13] text-white font-bold rounded-2xl text-[11px] transition shadow-md cursor-pointer flex items-center gap-1.5"
                          >
                            <span>🙋‍♂️</span> تسجيل حضور ذاتي (طلب موافقة)
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* 2. If currentUser is ADMIN/SERVANT, show pending requests for THIS match/meeting */}
                {currentUser && currentUser.role !== 'member' && selectedMeeting && (
                  (() => {
                    const thisMeetingRequests = (attendanceRequests || []).filter(
                      r => r.meetingId === selectedMeeting.id && r.status === 'pending'
                    );
                    if (thisMeetingRequests.length === 0) return null;

                    return (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-5 mb-5 text-right">
                        <div className="flex items-center justify-between mb-3 border-b border-amber-200/50 pb-2">
                          <span className="text-xs font-black text-[#4A0E17] flex items-center gap-1.5">
                            <span>🔔</span> طلبات تسجيل الحضور الذاتي المعلقة لهذا الاجتماع ({thisMeetingRequests.length})
                          </span>
                          <span className="text-[10px] text-gray-500 font-bold">بانتظار موافقتك لتسجل رسمياً كحضور</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[220px] overflow-y-auto">
                          {thisMeetingRequests.map((req) => (
                            <div key={req.id} className="flex items-center justify-between bg-white p-3 rounded-2xl border border-amber-100 shadow-xs hover:border-amber-300 transition gap-2">
                              <div className="flex items-center gap-2 text-right">
                                <img src={req.memberImage || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35'} alt="" className="w-8 h-8 rounded-full border object-cover" />
                                <div>
                                  <span className="font-bold text-gray-900 text-xs block leading-tight">{req.memberName}</span>
                                  <span className="text-[9px] text-gray-400 font-mono block">تقديم في: {new Date(req.timestamp).toLocaleTimeString('ar-EG', {hour:'2-digit', minute:'2-digit'})}</span>
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => approveSelfAttendance(req.id)}
                                  className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer"
                                >
                                  موافقة ✅
                                </button>
                                <button
                                  onClick={() => rejectSelfAttendance(req.id)}
                                  className="px-2.5 py-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer"
                                >
                                  رفض ❌
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()
                )}

                {/* Spiritual Care Absence Alerting Panel ⛪ (Only for servants/admins) */}
                {currentUser && currentUser.role !== 'member' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6 text-right">
                    {/* Pastoral Care Section */}
                    <div className="bg-gradient-to-br from-[#4A0E17]/5 to-white border border-[#4A0E17]/15 rounded-3xl p-5 shadow-xs">
                      <div className="flex items-center justify-between border-b pb-3 mb-4">
                        <div className="flex items-center gap-1.5 text-right">
                          <span className="text-xl">⛪</span>
                          <div>
                            <h4 className="font-extrabold text-xs text-[#4A0E17] leading-tight">لوحة الرعاية والنفوس الغائبة (أمان الرعية)</h4>
                            <p className="text-[9px] text-gray-500">متابعة المخدومين المنقطعين أسبوعين أو أكثر وتنشيط اللقاء</p>
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 bg-[#4A0E17] text-white rounded-lg font-bold">تحديث فوري</span>
                      </div>

                      {(() => {
                        const targets = getSpiritualCareTargets();
                        if (targets.length === 0) {
                          return (
                            <div className="text-center py-6">
                              <span className="text-2xl">💖</span>
                              <p className="text-[11px] text-[#4A0E17] font-bold mt-1">كل النفوس والمخدومين ملتزمين بالحضور هذا الأسبوع!</p>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                            {targets.map(({ member, consecutiveAbsences, missedList, isCritical }) => (
                              <div 
                                key={member.id} 
                                className={`p-3 rounded-2xl border text-right transition-all flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between ${
                                  isCritical 
                                    ? 'bg-rose-50/75 border-rose-200 text-rose-950' 
                                    : 'bg-amber-50/60 border-amber-200 text-amber-950'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 text-right flex-1">
                                  <div className="relative shrink-0">
                                    <img 
                                      src={member.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35'} 
                                      alt="" 
                                      referrerPolicy="no-referrer"
                                      className="w-9 h-9 rounded-full border border-gray-100 object-cover" 
                                    />
                                    <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[8px] px-1 rounded-full font-bold">
                                      {consecutiveAbsences}غ
                                    </span>
                                  </div>
                                  <div>
                                    <span className="font-extrabold text-xs text-gray-900 block leading-tight">{member.name}</span>
                                    <span className="text-[9px] text-gray-500 font-bold block mt-0.5">
                                      {isCritical ? '🚨 غائب لـ 3 أسابيع متتالية (افتقاد فوري!)' : '⚠️ غائب أسبوعين متتاليين (سؤال وتواصل)'}
                                    </span>
                                    {member.bio && (
                                      <p className="text-[9px] text-gray-600 italic mt-1 bg-white/60 p-1.5 rounded-lg border border-dashed border-gray-200">
                                        📌 كشف متابعة المشرف: {member.bio}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end">
                                  <a 
                                    href={`tel:${member.phone || '0123456789'}`}
                                    className="p-1.5 bg-sky-100 text-sky-800 hover:bg-sky-200 rounded-lg text-[10px] font-bold border border-sky-200 flex items-center justify-center transition-all cursor-pointer"
                                    title="اتصال هاتفي مباشر"
                                  >
                                    📞 رن الهاتف
                                  </a>
                                  <button
                                    onClick={() => {
                                      const phoneStr = member.phone || "0123456789";
                                      const textStr = `سلام ونعمة يا بطلنا الغالي [ ${member.name} ]! وحشنا جداً حضورك في لقاءات الكنيسة الأخيرة. صلى من أجلنا ومستنيين عودتك بشغف دايماً في عائلة الكنيسة ⛪`;
                                      window.open(`https://wa.me/${phoneStr}?text=${encodeURIComponent(textStr)}`, '_blank');
                                    }}
                                    className="p-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border border-emerald-200 rounded-lg text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer"
                                    title="افتقاد سريع عبر واتساب"
                                  >
                                    📱 واتس
                                  </button>
                                  <button
                                    onClick={() => {
                                      setEditingNotesUser(member);
                                      setTempNotesText(member.bio || '');
                                    }}
                                    className="p-1.5 bg-amber-100 text-[#4A0E17] hover:bg-amber-200 border border-amber-200 rounded-lg text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer"
                                    title="تدوين ملاحظة الافتقاد الرعوي"
                                  >
                                    📝 ملاحظة
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* 🔒 Secure Private Encrypted Messages Live Log (Replaces old WhatsApp bot) */}
                    <div className="bg-gradient-to-br from-emerald-50/20 to-white border border-emerald-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between border-b pb-3 mb-4">
                          <div className="flex items-center gap-1.5 text-right">
                            <span className="text-xl">🔐</span>
                            <div>
                              <h4 className="font-extrabold text-xs text-emerald-800 leading-tight">سجل الرسائل والتهانيئات المشفرة (🔒 E2E App Bot)</h4>
                              <p className="text-[9px] text-gray-400">رسائل أمان وحضور فورية مشفرة ترسل للعائلات والمخدومين تلقائياً عبر التطبيق</p>
                            </div>
                          </div>
                          {whatsappLogs.length > 0 && (
                            <button 
                              onClick={clearWhatsAppLogs}
                              className="text-[9px] text-[#4A0E17] hover:underline font-bold"
                            >
                              مسح السجل 🗑️
                            </button>
                          )}
                        </div>

                        {whatsappLogs.length === 0 ? (
                          <div className="text-center py-8">
                            <span className="text-2xl opacity-40">🔐</span>
                            <p className="text-[10px] text-gray-400 mt-1">لا توجد رسائل خاصة مشفرة مرسلة بعد. قم بتسجيل حضور المخدومين أو انتظار عطلة عيد ميلاد ليتم البث التلقائي وبث نقاط التشجيع!</p>
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                            {whatsappLogs.slice(0, 5).map((log) => (
                              <div key={log.id} className="p-2.5 bg-gray-50 border border-gray-150 rounded-xl text-right text-[10px] space-y-1 relative">
                                <div className="flex items-center justify-between">
                                  <span className="font-black text-gray-800">للمخدوم الكنسي: {log.memberName}</span>
                                  <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded-md ${
                                    log.status === 'sent' 
                                      ? 'bg-emerald-100 text-emerald-800' 
                                      : 'bg-amber-100 text-amber-800 animate-pulse'
                                  }`}>
                                    {log.status === 'sent' ? '✓ مشفرة بالتطبيق' : '⌛ معلقة للمزامنة'}
                                  </span>
                                </div>
                                <p className="text-gray-500 font-mono text-[9px] leading-relaxed bg-white p-2 rounded-lg border border-gray-100">
                                  {log.content}
                                </p>
                                <div className="text-left text-[8px] text-gray-400 font-sans">
                                  {new Date(log.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {whatsappLogs.length > 5 && (
                        <div className="pt-3 text-center border-t border-gray-50 text-[10px]">
                          <button 
                            onClick={() => setShowWhatsAppLogsPopup(true)}
                            className="text-emerald-700 font-extrabold hover:underline cursor-pointer"
                          >
                            عرض السجل الشامل لـ ({whatsappLogs.length}) رسائل خاصة مشفرة مرسلة 📜
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 border-b pb-3 border-gray-100">
                  <h3 className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#4A0E17]" />
                    أسماء المسجلين حضوراً في هذا اللقاء ({selectedMeetingAttendance.length} مخدومين)
                  </h3>
                  {currentUser?.role !== 'member' && (
                    <button
                      onClick={() => {
                        setSelectedUserIdsToAdd([]);
                        setShowAddMembersModal(true);
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl text-[10px] flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      إضافة مخدومين كنسيين (تحديد متعدد) 👥
                    </button>
                  )}
                </div>

                {/* Attendance list table */}
                <div className="overflow-x-auto rounded-xl border border-gray-100">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-gray-50 border-b border-[#EBE3D5] text-gray-500 font-bold">
                        <th className="p-3">العضو</th>
                        <th className="p-3">الاسم الكامل</th>
                        <th className="p-3">النوع</th>
                        <th className="p-3">الرعاية / العائلة</th>
                        <th className="p-3">ساعة التحقق</th>
                        <th className="p-3">طريقة الحضور</th>
                        <th className="p-3">ملاحظات التحقق والتحضير</th>
                        {currentUser?.role !== 'member' && <th className="p-3 text-left">إلغاء</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {selectedMeetingAttendance.map((record) => {
                        const userDetail = users.find(u => u.id === (record.userId || record.memberId));
                        const mName = record.userName || record.memberName;
                        const mImage = record.userImage || userDetail?.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35';
                        const mMethod = record.attendanceType || record.method;
                        const mNotes = record.notes || 'تسجيل دخول موثّق بالرعاية الكنسية';

                        return (
                          <tr key={record.id} className="hover:bg-[#FAF6F0]/50 transition">
                            <td className="p-3">
                              <img
                                src={mImage}
                                alt=""
                                className="w-7 h-7 rounded-full object-cover border border-[#EBE3D5]"
                              />
                            </td>
                            <td className="p-3 font-bold text-gray-800">{mName}</td>
                            <td className="p-3">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full ${userDetail?.gender === 'female' ? 'bg-amber-50 text-amber-700' : 'bg-[#FAF6F0] text-[#4A0E17]'}`}>
                                {userDetail?.gender === 'female' ? 'أنثى ♀' : 'ذكر ♂'}
                              </span>
                            </td>
                            <td className="p-3 text-gray-500">{userDetail?.churchGroup || 'شعب عام'}</td>
                            <td className="p-3 text-gray-500 font-mono">
                              {new Date(record.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </td>
                            <td className="p-3 font-sans">
                              <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                                mMethod === 'face' ? 'bg-emerald-50 text-emerald-700' :
                                mMethod === 'barcode' ? 'bg-amber-50 text-amber-700' :
                                'bg-slate-50 text-slate-700'
                              }`}>
                                {mMethod === 'face' ? 'بصمة وجه' : mMethod === 'barcode' ? 'باركود' : 'مشرف'}
                              </span>
                            </td>
                            <td className="p-3 text-[10px] text-gray-400 font-serif">
                              {mNotes}
                            </td>
                            {currentUser?.role !== 'member' && (
                              <td className="p-3 text-left">
                                <button
                                  onClick={() => {
                                    if (confirm('هل ترغب في إلغاء تسجيل حضور هذا العضو من اللقاء؟')) {
                                      removeAttendance(record.id);
                                    }
                                  }}
                                  className="text-xs text-red-600 hover:text-red-800 font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}

                      {selectedMeetingAttendance.length === 0 && (
                        <tr>
                          <td colSpan={7} className="text-center py-12 text-gray-400">
                            لم يتم تسجيل حضور أي شعب بعد في هذا اللقاء الكنسي.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </motion.div>
      )}

      {/* Add Members from Database Multi-Select Modal */}
      <AnimatePresence>
        {showAddMembersModal && (
          <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white p-6 rounded-3xl max-w-lg w-full border border-[#EBE3D5] flex flex-col max-h-[90vh]"
              dir="rtl"
            >
              <div className="flex items-center justify-between border-b pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">👥</span>
                  <h3 className="font-bold text-sm text-gray-900">إضافة مخدومين كنسيين يدوياً (تحديد متعدد)</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddMembersModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition font-bold"
                >
                  ✕
                </button>
              </div>

              {/* Status toggle selection */}
              <div className="bg-[#FAF6F0] p-3 rounded-2xl border border-[#EBE3D5] flex items-center justify-between gap-3 text-xs mb-3">
                <span className="font-bold text-gray-700">تسجيل حالة المضافين كـ:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setBulkAddAsStatus('present')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      bulkAddAsStatus === 'present'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-white border border-gray-200 text-gray-600'
                    }`}
                  >
                    حاضر ✓
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkAddAsStatus('absent')}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      bulkAddAsStatus === 'absent'
                        ? 'bg-[#4A0E17] text-white shadow'
                        : 'bg-white border border-gray-200 text-gray-600'
                    }`}
                  >
                    غائب (إدراج فقط) •
                  </button>
                </div>
              </div>

              {/* Search bar */}
              <div className="relative mb-3">
                <input
                  type="text"
                  value={searchUserToJoin}
                  onChange={(e) => setSearchUserToJoin(e.target.value)}
                  placeholder="ابحث مخدوم بالاسم أو بالباركود الكنسي..."
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#4A0E17] text-right"
                />
              </div>

              {/* Selective Checkbox Roster list */}
              <div className="flex-1 overflow-y-auto space-y-2 border border-gray-100 p-2 rounded-2xl bg-gray-50/55 min-h-[160px] max-h-[300px]">
                {users.filter(u => {
                  const isMember = u.role === 'member' || u.role === 'servant';
                  const matchesChurch = !currentUser?.churchName || u.churchName === currentUser.churchName;
                  const isAlreadyRegistered = selectedMeetingAttendance.some(record => record.memberId === u.id || record.userId === u.id);
                  const matchesSearch = u.name.toLowerCase().includes(searchUserToJoin.toLowerCase()) || 
                                        u.barcode.toLowerCase().includes(searchUserToJoin.toLowerCase());
                  return isMember && matchesChurch && !isAlreadyRegistered && matchesSearch;
                }).map(u => {
                  const isChecked = selectedUserIdsToAdd.includes(u.id);
                  return (
                    <label 
                      key={u.id}
                      className="flex items-center justify-between p-2.5 bg-white border border-gray-150 rounded-xl hover:border-emerald-350 hover:bg-emerald-500/5 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <img 
                          src={u.photoUrl || (u.gender === 'male' 
                            ? 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35' 
                            : 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=35&h=35')} 
                          className="w-8 h-8 rounded-full border border-[#EBE3D5] object-cover" 
                          alt=""
                        />
                        <div className="text-right">
                          <span className="text-xs font-bold text-gray-800 block">{u.name}</span>
                          <span className="text-[9px] text-gray-400 font-mono">{u.barcode} • {u.churchGroup || 'الشعب العام'}</span>
                        </div>
                      </div>
                      
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUserIdsToAdd(prev => [...prev, u.id]);
                          } else {
                            setSelectedUserIdsToAdd(prev => prev.filter(id => id !== u.id));
                          }
                        }}
                        className="w-4 h-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500"
                      />
                    </label>
                  );
                })}

                {users.filter(u => {
                  const isMember = u.role === 'member' || u.role === 'servant';
                  const matchesChurch = !currentUser?.churchName || u.churchName === currentUser.churchName;
                  const isAlreadyRegistered = selectedMeetingAttendance.some(record => record.memberId === u.id || record.userId === u.id);
                  const matchesSearch = u.name.toLowerCase().includes(searchUserToJoin.toLowerCase()) || 
                                        u.barcode.toLowerCase().includes(searchUserToJoin.toLowerCase());
                  return isMember && matchesChurch && !isAlreadyRegistered && matchesSearch;
                }).length === 0 && (
                  <p className="text-center py-8 text-gray-400 text-xs font-medium">لا توجد أسماء كنسية إضافية تطابق معايير البحث.</p>
                )}
              </div>

              {/* Selection Summary banner */}
              <div className="mt-3 text-xs text-gray-500 flex justify-between items-center bg-[#FAF6F0] border border-[#EBE3D5] p-2.5 rounded-xl">
                <span>تم إحصاء وتحديد: <strong className="text-emerald-700 font-sans">{selectedUserIdsToAdd.length}</strong> مخدومين</span>
                {users.filter(u => {
                  const isMember = u.role === 'member' || u.role === 'servant';
                  const matchesChurch = !currentUser?.churchName || u.churchName === currentUser.churchName;
                  const isAlreadyRegistered = selectedMeetingAttendance.some(record => record.memberId === u.id || record.userId === u.id);
                  return isMember && matchesChurch && !isAlreadyRegistered;
                }).length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = users.filter(u => {
                        const isMember = u.role === 'member' || u.role === 'servant';
                        const matchesChurch = !currentUser?.churchName || u.churchName === currentUser.churchName;
                        const isAlreadyRegistered = selectedMeetingAttendance.some(record => record.memberId === u.id || record.userId === u.id);
                        return isMember && matchesChurch && !isAlreadyRegistered;
                      }).map(u => u.id);
                      setSelectedUserIdsToAdd(selectedUserIdsToAdd.length === allIds.length ? [] : allIds);
                    }}
                    className="text-[10px] text-indigo-700 font-bold hover:underline"
                  >
                    {selectedUserIdsToAdd.length === users.filter(u => {
                      const isMember = u.role === 'member' || u.role === 'servant';
                      const matchesChurch = !currentUser?.churchName || u.churchName === currentUser.churchName;
                      const isAlreadyRegistered = selectedMeetingAttendance.some(record => record.memberId === u.id || record.userId === u.id);
                      return isMember && matchesChurch && !isAlreadyRegistered;
                    }).length ? 'إلغاء تحديد الكل' : 'تحديد كافة الأسماء'}
                  </button>
                )}
              </div>

              <div className="flex gap-2 mt-4 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleBulkAddMembers}
                  disabled={selectedUserIdsToAdd.length === 0}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition ${
                    selectedUserIdsToAdd.length > 0 
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md' 
                      : 'bg-gray-150 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  تأكيد وإدراج الأسماء المحددة الكنسية
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddMembersModal(false)}
                  className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl whitespace-nowrap"
                >
                  الرجوع
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CSV Import Modal (Excel file fallback) */}
      <AnimatePresence>
        {showImportModal && (
          <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white p-6 rounded-3xl max-w-md w-full border border-[#EBE3D5] space-y-4"
            >
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#4A0E17]" />
                <h3 className="font-bold text-sm text-gray-900">استيراد بيانات من دليل إكسيل مسبق (CSV)</h3>
              </div>

              {importReport && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold leading-relaxed">
                  {importReport}
                </div>
              )}

              <p className="text-[11px] text-gray-500 leading-relaxed text-right">
                انسخ صفوف جدول الإكسيل الخاص بك والصقها بالأسفل مباشرة. يجب فصل القيم بـ فاصلة "," مثال:
                <br />
                <code className="bg-gray-100 p-1 rounded block mt-1 text-left font-mono text-[9px]">
                  ماريو عماد فوزي, 01100223344, ذكر, أسرة الجامعيين
                  <br />
                  ماريا جرجس عوض, 01222445588, أنثى, أسرة الثانوي بنات
                </code>
              </p>

              <form onSubmit={handleImportCSVData} className="space-y-3">
                <textarea
                  rows={6}
                  value={csvRawText}
                  onChange={(e) => setCsvRawText(e.target.value)}
                  placeholder="الاسم, الهاتف, النوع, عائلة الخدمة..."
                  className="w-full p-3 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none text-right font-mono"
                />

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 bg-[#4A0E17] hover:bg-[#3d0b13] text-white text-xs font-bold rounded-xl"
                  >
                    بدء استيراد الصفوف ودمجها
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs rounded-xl"
                  >
                    الرجوع
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showAddMeeting && (
          <div className="fixed inset-0 bg-black/55 flex justify-center items-center z-50 p-4">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white max-w-xl w-full rounded-3xl shadow-2xl overflow-hidden border border-[#EBE3D5] flex flex-col max-h-[90vh]"
            >
              <div className="bg-[#4A0E17] text-white p-5 flex justify-between items-center shrink-0">
                <h3 className="font-bold text-xs md:text-sm flex items-center gap-2">
                  <span>🗓️</span> 
                  جدولة وتنسيق اجتماع كنسي جديد
                </h3>
                <button 
                  onClick={() => setShowAddMeeting(false)}
                  className="text-white/80 hover:text-white text-md cursor-pointer h-7 w-7 rounded-full bg-white/10 flex items-center justify-center transition"
                >
                  ✕
                </button>
              </div>
              
              <form onSubmit={handleAddMeetingSubmit} className="p-6 space-y-4 text-right overflow-y-auto flex-1">
                
                {/* Option 1: Meeting Type Selection (Segmented Control) */}
                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                  <label className="block text-xs font-bold text-amber-900">1. نــوع الاجتماع الفعلي</label>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-xl border border-amber-200">
                    <button
                      type="button"
                      onClick={() => {
                        setNewMeetingType('normal');
                        setNewCategory(CATEGORY_OPTIONS[1]); // Default Category: General Spiritual
                      }}
                      className={`py-2 text-[9px] sm:text-[11px] font-bold rounded-lg transition-all ${
                        newMeetingType === 'normal'
                          ? 'bg-[#4A0E17] text-white shadow'
                          : 'text-gray-500 hover:text-gray-900 bg-transparent'
                      }`}
                    >
                      ⛪ اجتماع عادي
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewMeetingType('trip');
                        setNewCategory('رحلات ومؤتمرات كنسية 🚌');
                      }}
                      className={`py-2 text-[9px] sm:text-[11px] font-bold rounded-lg transition-all ${
                        newMeetingType === 'trip'
                          ? 'bg-[#4A0E17] text-white shadow'
                          : 'text-gray-500 hover:text-gray-900 bg-transparent'
                      }`}
                    >
                      🚌 رحلة / مؤتمر
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewMeetingType('zoom');
                        setNewCategory('اجتماعات ولقاءات فيديو Zoom 📹');
                        setNewLocation('رابط الاجتماع الإفتراضي بـ Zoom 💻');
                      }}
                      className={`py-2 text-[9px] sm:text-[11px] font-bold rounded-lg transition-all ${
                        newMeetingType === 'zoom'
                          ? 'bg-[#4A0E17] text-white shadow'
                          : 'text-gray-500 hover:text-gray-900 bg-transparent'
                      }`}
                    >
                      📹 بث زوم مباشر
                    </button>
                  </div>
                  <p className="text-[10px] text-amber-700/80">
                    {newMeetingType === 'normal' && '💡 في الاجتماعات العادية يتم قياس رصد الحضور لشعب الكنيسة لمرة واحدة فقط وبشكل قياسي.'}
                    {newMeetingType === 'trip' && '💡 هذا الخيار يفعل مساري الرصد التفصيلي والفرز الثنائي (ذهاب / عودة) مع إحصائيات منفصلة لكل حافلة أو رحلة.'}
                    {newMeetingType === 'zoom' && '💡 هذا الخيار يقوم بإنشاء اجتماع فيديو Zoom (محاكاة تفاعلية) ومتابعة الحاضرين المنضمين مع كود دعوة فريد ومشاركة سريعة.'}
                  </p>
                </div>

                {/* Option 2: Meeting Title */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">2. اسم أو شفيع الاجتماع</label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="مثال: اجتماع الشهيد العظيم مارجرجس الروماني"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none focus:ring-2 focus:ring-[#4A0E17]/10"
                  />
                </div>

                {/* Option 3: Stage */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">3. المرحلة المستهدفة</label>
                    <input
                      type="text"
                      required
                      value={newStage}
                      onChange={(e) => setNewStage(e.target.value)}
                      placeholder="مثال: إعدادي، ثانوي، خريجين، ابتدائي ون"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">عائلة الخدمة (المجموعة)</label>
                    <select
                      value={newGroup}
                      onChange={(e) => setNewGroup(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none"
                    >
                      <option value="خدمة الشباب والجامعيين">عائلة الجامعيين</option>
                      <option value="خدمة الخدام والخادمات">الخدام والخادمات</option>
                      <option value="أسرة إعدادي وثانوي">ثانوي وإعدادي</option>
                      <option value="عام لكافة أفراد الشعب الكنسي">كافة الشعب</option>
                    </select>
                  </div>
                </div>

                {/* Option 4: Weekdays Multi-select */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">4. يوم عقد الاجتماع الأسبوعي (يمكن اختيار أكثر من يوم)</label>
                  <div className="flex flex-wrap gap-1.5 justify-start">
                    {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map((day) => {
                      const isSelected = newSelectedDays.includes(day);
                      return (
                        <button
                          type="button"
                          key={day}
                          onClick={() => {
                            if (isSelected) {
                              setNewSelectedDays(prev => prev.filter(d => d !== day));
                            } else {
                              setNewSelectedDays(prev => [...prev, day]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                            isSelected 
                              ? 'bg-[#4A0E17] text-white border border-[#D4AF37]/40 shadow-sm' 
                              : 'bg-gray-50 text-gray-600 border border-[#EBE3D5] hover:bg-gray-100'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                  {newSelectedDays.length > 0 ? (
                    <p className="text-[10px] text-emerald-700 font-bold bg-emerald-50 p-1 px-2.5 rounded-lg inline-block">
                      ✓ تم اختيار: {newSelectedDays.join('، ')}
                    </p>
                  ) : (
                    <p className="text-[10px] text-gray-400">🚨 يرجى اختيار يوم واحد على الأقل لعقد الفعالية.</p>
                  )}
                </div>

                {/* Option 5: Recurrence Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">5. معدل التكرار الدوري</label>
                    <select
                      value={newRecurrence}
                      onChange={(e) => setNewRecurrence(e.target.value as any)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none"
                    >
                      <option value="once">مرة واحدة فقط (فعالية استثنائية)</option>
                      <option value="weekly">أسبوعي (كل حد، جمعة، سبت..الخ)</option>
                      <option value="monthly">شهري (من اللائحة الشهرية)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1 font-sans">موعد وتوقيت الحضور</label>
                    <input
                      type="text"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      placeholder="مثال: 07:00 م - 09:00 م"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs text-left outline-none font-sans"
                    />
                  </div>
                </div>

                {/* Option 6: Details */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">6. تفاصيل الاجتماع الروحية والتنظيمية</label>
                  <textarea
                    rows={2}
                    value={newDetails}
                    onChange={(e) => setNewDetails(e.target.value)}
                    placeholder="اكتب نبذة أو جدول فقرات اللقاء أو تفاصيل الحافلات والملتقى الروحي..."
                    className="w-full px-3.5 py-2 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none font-sans"
                  />
                </div>

                {/* Option 7: Image File Upload (Access to actual files) */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">7. صورة غلاف أو شفيع الاجتماع (اختياري)</label>
                  <div className="flex flex-col sm:flex-row gap-3 items-center">
                    <label className="flex-1 w-full bg-[#FAF6F0] border-2 border-dashed border-[#EBE3D5] hover:border-[#4A0E17] p-3 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition">
                      <span className="text-xl">📷</span>
                      <span className="text-xs font-bold mt-1 text-[#4A0E17]">اضغط هنا لتصفح واختيار صورة غلاف الاجتماع</span>
                      <span className="text-[10px] text-gray-400">يدعم صيغ JPG, PNG (تتحول إلى ملف محلي فوري)</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleMeetingImageUpload} 
                        className="hidden" 
                      />
                    </label>
                    
                    {newGroupImg && (
                      <div className="relative w-24 h-24 rounded-2xl border border-[#EBE3D5] overflow-hidden group shrink-0 shadow">
                        <img src={newGroupImg} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setNewGroupImg('')}
                          className="absolute inset-0 bg-red-600/70 text-white font-bold text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-150"
                        >
                          حذف الصورة
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Option 8: Church Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">8. الكنيسة الراعية (التابعة لقاعدة البيانات)</label>
                    <select
                      value={newChurchName}
                      onChange={(e) => setNewChurchName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none"
                    >
                      {CHURCH_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>

                  {/* Option 9: Location */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">9. مكان ومقر عقد الخدمة</label>
                    <input
                      type="text"
                      required
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="مثال: مبنى الخدمات بالدور الثالث"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>

                {/* Other System Settings */}
                <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-100">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-0.5">المحاضر / كاهن الاجتماع</label>
                    <input
                      type="text"
                      required
                      value={newSpeaker}
                      onChange={(e) => setNewSpeaker(e.target.value)}
                      placeholder="أو الخادم المتكلم"
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 mb-0.5">التاريخ الأسبوعي اللائحي</label>
                    <input
                      type="date"
                      required
                      value={newDate}
                      onChange={(e) => setNewDate(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex gap-2.5 pt-3 border-t border-gray-100 shrink-0">
                  <button
                    type="submit"
                    className="flex-1 bg-[#4A0E17] hover:bg-[#3d0b13] text-white py-2.5 rounded-xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-2 font-sans"
                  >
                    <span>✨</span>
                    <span>حفظ الخدمة وتوليد كود الانضمام</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddMeeting(false)}
                    className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer font-sans"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modern Popups: 1. Join Zoom Meeting Modal BY CODE */}
      <AnimatePresence>
        {showJoinZoomModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm" dir="rtl">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white p-6 rounded-3xl max-w-md w-full border border-blue-200 shadow-2xl space-y-4 text-right"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <Video className="w-5 h-5 focus-ring" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">الانضمام إلى اجتماع فيديو Zoom </h3>
                    <span className="text-[10px] text-gray-400 block font-serif">منظومة البث الكنسي المباشر الآمن</span>
                  </div>
                </div>
                <button
                  onClick={() => setShowJoinZoomModal(false)}
                  className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 transition text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">رمز الاجتماع البرمجي (Zoom ID)</label>
                  <input
                    type="text"
                    required
                    value={zoomCodeToJoin}
                    onChange={(e) => setZoomCodeToJoin(e.target.value)}
                    placeholder="مثال: MTG-3952"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono font-bold tracking-wider text-center uppercase outline-none focus:border-blue-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">كلمة المرور السرية للمهندسين</label>
                  <input
                    type="password"
                    disabled
                    value="••••••••"
                    className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-xs text-center text-gray-400 font-mono select-none"
                  />
                  <span className="text-[9px] text-gray-400 block mt-1">💡 مدمج تفعيل الحماية المشفرة تلقائياً بنظام AES-256 لمنع دخول الغرباء.</span>
                </div>
              </div>

              {/* Quick suggestions: Scheduled Zoom meetings */}
              <div className="bg-gray-50 p-3 rounded-2xl border border-gray-150 space-y-2">
                <span className="text-[10px] font-bold text-gray-500 block">📹 لقاءات نشطة مجدولة متوفرة حالياً:</span>
                <div className="max-h-28 overflow-y-auto space-y-1.5 pr-0.5">
                  {meetings.filter(m => m.meetingType === 'zoom').length > 0 ? (
                    meetings.filter(m => m.meetingType === 'zoom').map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setZoomCodeToJoin(m.meetingCode);
                        }}
                        className="w-full p-2 bg-white hover:bg-blue-50 border border-gray-150 rounded-xl text-right text-[10.5px] transition flex justify-between items-center group/item cursor-pointer"
                      >
                        <div className="truncate pl-2">
                          <strong className="text-gray-800 font-bold block truncate group-hover/item:text-blue-600">{m.title}</strong>
                          <span className="text-[9px] text-gray-400">بواسطة: {m.speaker} ({m.time})</span>
                        </div>
                        <span className="bg-blue-100 text-blue-800 font-mono font-bold text-[9px] px-1.5 py-0.5 rounded uppercase">
                          {m.meetingCode}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="text-[9px] text-gray-400 text-center py-2">لا توجد لقاءات فيديو Scheduled حالية في الأجندة</p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    if (!zoomCodeToJoin) {
                      alert('من فضلك ادخل كود الاجتماع المعين الكنسي أولاً!');
                      return;
                    }
                    const targetMeeting = meetings.find(m => m.meetingCode.trim().toUpperCase() === zoomCodeToJoin.trim().toUpperCase());
                    if (targetMeeting) {
                      setActiveZoomMeetingId(targetMeeting.id);
                      setShowJoinZoomModal(false);
                    } else {
                      alert('⚠️ رمز الاجتماع غير ملائم أو لم يتم عثوره في السجلات المحلية.');
                    }
                  }}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <Video className="w-4 h-4 text-white" />
                  اتصال ودخول الغرفة المباشرة 🎙️
                </button>
                <button
                  type="button"
                  onClick={() => setShowJoinZoomModal(false)}
                  className="px-4 py-2.5 bg-gray-150 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl"
                >
                  تراجع
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Premium simulated full-screen Zoom Conferencing room */}
      <AnimatePresence>
        {activeZoomMeetingId && (
          <div className="fixed inset-0 bg-[#0F0F0F] text-white z-50 flex flex-col font-sans select-none" dir="rtl">
            
            {/* Header: Topic description and active parameters */}
            <div className="bg-[#1C1C1C] px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-3.5 h-3.5 bg-rose-600 rounded-full animate-ping flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-gray-100 truncate max-w-xs sm:max-w-md">
                    {meetings.find(m => m.id === activeZoomMeetingId)?.title || 'غرفة فيديو زووم الكنسية'}
                  </h4>
                  <p className="text-[10px] text-gray-400">
                    بث مباشر آمن • المحاضر: {meetings.find(m => m.id === activeZoomMeetingId)?.speaker || 'كاهن الاجتماع'}
                  </p>
                </div>
              </div>

              {/* Real time counter timer & easy exit */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full font-mono text-xs text-emerald-400">
                  <span>⏱️</span>
                  <span>
                    {Math.floor(zoomCallDuration / 60)}:
                    {(zoomCallDuration % 60) < 10 ? '0' : ''}
                    {zoomCallDuration % 60}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveZoomMeetingId(null)}
                  className="px-4 py-1.5 bg-red-650 hover:bg-red-700 text-white font-bold rounded-full text-xs transition cursor-pointer flex items-center gap-1 shadow-sm border border-red-500/20"
                >
                  <span>🚪</span>
                  <span>خروج سريع</span>
                </button>
              </div>
            </div>

            {/* Core Workspace: Webcam / Presentations grids vs Side chats */}
            <div className="flex-1 flex overflow-hidden flex-col md:flex-row">
              
              {/* Left sidebar: Attendees lookup or Smart ID Card */}
              <div className="w-full md:w-64 bg-[#141414] border-l border-white/5 flex flex-col shrink-0 order-2 md:order-1 h-48 md:h-auto overflow-hidden">
                {/* Visual tabs to choose between Attendees list and user's Smart ID Card */}
                <div className="bg-[#1C1C1C] border-b border-white/10 flex text-center text-[10px] font-bold shrink-0">
                  <button 
                    type="button"
                    onClick={() => setActiveZoomMeetingTab('video')} 
                    className={`flex-1 py-2.5 text-gray-300 hover:text-white border-b-2 transition cursor-pointer ${activeZoomMeetingTab !== 'participants' ? 'border-[#D4AF37] text-white bg-white/5' : 'border-transparent text-gray-400'}`}
                  >
                    👥 الحضور ({zoomParticipants.length})
                  </button>
                  <button 
                    type="button"
                    onClick={() => setActiveZoomMeetingTab('participants')} 
                    className={`flex-1 py-2.5 text-gray-300 hover:text-white border-b-2 transition cursor-pointer ${activeZoomMeetingTab === 'participants' ? 'border-[#D4AF37] text-white bg-white/5' : 'border-transparent text-gray-400'}`}
                  >
                    📇 الهوية الذكية 💎
                  </button>
                </div>

                {activeZoomMeetingTab !== 'participants' ? (
                  <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                    {zoomParticipants.map(participant => (
                      <div 
                        key={participant.id} 
                        className={`p-2 rounded-xl flex items-center justify-between text-right text-[10px] sm:text-xs transition-all ${
                          participant.isTalking ? 'bg-blue-600/20 border border-blue-500/30' : 'bg-white/5 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div className="relative">
                            <img 
                              src={participant.avatar} 
                              alt="" 
                              className="w-7 h-7 rounded-full object-cover border border-white/20"
                            />
                            {participant.isTalking && (
                              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white rounded-full p-0.5 pointer-events-none animate-pulse">
                                <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                              </div>
                            )}
                          </div>
                          <span className="truncate font-medium text-gray-200">
                            {participant.name} {participant.id === 'p-me' && ' (أنت)'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {participant.hasHandRaised && <span className="text-xs">✋</span>}
                          {participant.isMuted ? (
                            <div className="p-1 bg-red-500/10 text-red-500 rounded-full">
                              <MicOff className="w-3 h-3" />
                            </div>
                          ) : (
                            <div className={`p-1 rounded-full ${participant.isTalking ? 'bg-emerald-500 text-white' : 'bg-white/10 text-gray-400'}`}>
                              <Mic className="w-3 h-3" />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* User's Enhanced Smart ID Card inside the meeting */
                  <div className="flex-1 overflow-y-auto p-3 space-y-3 mr-1">
                    {(() => {
                      const activeMeetingObj = meetings.find(m => m.id === activeZoomMeetingId);
                      
                      // Look up current meeting speaker or creator user to fetch their actual mobile number
                      const supervisorUser = users.find(u => 
                        u.id === activeMeetingObj?.creatorId || 
                        u.name.toLowerCase() === activeMeetingObj?.speaker?.toLowerCase() ||
                        u.role === 'admin'
                      );
                      
                      // Fallback number if not found
                      const supervisorMobile = supervisorUser?.phone && supervisorUser?.phone !== 'غير مسجل'
                        ? supervisorUser.phone 
                        : '01227548963'; // Highly prominent fallback for easy copying
                        
                      const qrUrlStr = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${currentUser?.barcode || 'CH-M101'}`;

                      return (
                        <div className="space-y-3 text-[11px] font-sans">
                          {/* Mini visual Identity badge */}
                          <div className="bg-gradient-to-br from-[#4A0E17] to-[#1F070B] border border-[#D4AF37]/35 p-3.5 rounded-2xl text-center space-y-3 relative overflow-hidden shadow-lg">
                            <div className="absolute top-0 right-0 bg-[#D4AF37]/5 w-16 h-16 rounded-full blur-xl"></div>
                            
                            <div className="flex flex-col items-center space-y-1.5">
                              <div className="w-13 h-13 rounded-full border-2 border-[#D4AF37]/75 p-0.5 bg-white shadow-md mx-auto">
                                <img 
                                  src={currentUser?.photoUrl || (currentUser?.gender === 'female' 
                                    ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150' 
                                    : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150')} 
                                  alt="" 
                                  className="w-full h-full rounded-full object-cover"
                                />
                              </div>
                              <div>
                                <h5 className="font-extrabold text-xs text-white leading-tight">{currentUser?.name}</h5>
                                <span className="inline-block mt-0.5 text-[8px] font-bold px-2 py-0.2 rounded-full bg-amber-400 text-neutral-900 border border-amber-300/30">
                                  {currentUser?.role === 'admin' ? 'مشرف عام 👑' : currentUser?.role === 'servant' ? 'خادم مبرمج 🛡️' : 'مخدوم مبارك 🌾'}
                                </span>
                              </div>
                            </div>

                            {/* Scannable Real QR code image representing the user's barcode */}
                            <div className="bg-white p-2 w-28 h-28 mx-auto rounded-xl shadow-inner border border-amber-500/20 flex flex-col items-center justify-center">
                              <img 
                                src={qrUrlStr}
                                alt="QR Code" 
                                className="w-24 h-24 object-contain"
                              />
                            </div>
                            <span className="text-[10px] text-amber-300 font-mono tracking-widest block font-bold uppercase">{currentUser?.barcode}</span>
                          </div>

                          {/* Meeting specifics info block */}
                          <div className="bg-white/5 border border-white/10 p-3 rounded-2xl space-y-2">
                            <h6 className="font-bold text-[10px] text-[#D4AF37] border-b border-white/10 pb-1.5 mb-1.5 flex items-center justify-between">
                              <span>سجل هذا اللقاء الكنسي ⛪</span>
                              <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 rounded-full font-bold">بث مباشر</span>
                            </h6>

                            <div className="flex flex-col gap-1.5 text-gray-300 text-[10px]">
                              <div>
                                <span className="text-gray-400 block pb-0.5 text-[9px]">اسم الاجتماع الموجود به:</span>
                                <strong className="text-white text-xs block leading-tight">{activeMeetingObj?.title || 'اللقاء الكنسي الجاري'}</strong>
                              </div>
                              <div className="pt-1.5 border-t border-white/5">
                                <span className="text-gray-400 block pb-0.5 text-[9px]">المتحدث / المشرف المسؤول:</span>
                                <strong className="text-[#D4AF37] block text-xs">{activeMeetingObj?.speaker || 'مسؤول الخدمة'}</strong>
                              </div>
                              
                              {/* Supervisor mobile phone with copy feature */}
                              <div className="pt-2 border-t border-white/5 space-y-1">
                                <span className="text-gray-400 block leading-tight text-[9px]">موبايل مشرف الاجتماع (انقر للنقل):</span>
                                <div className="flex items-center justify-between bg-black/40 border border-white/15 px-2 py-1 rounded-xl font-mono text-emerald-400 text-xs font-black">
                                  <span className="select-all">{supervisorMobile}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(supervisorMobile);
                                      alert(`✓ تم نسخ رقم موبايل المشرف: ${supervisorMobile} لسهولة نقله بنجاح!`);
                                    }}
                                    className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[9px] rounded-md transition duration-150 cursor-pointer shrink-0"
                                    title="انسخ رقم الهاتف"
                                  >
                                    نسخ 📋
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Central Area: Video canvas grids with beautiful responsive animations */}
              <div className="flex-1 bg-[#1A1A1A] p-4 flex flex-col justify-between overflow-hidden relative order-1 md:order-2">
                
                {/* Simulated Screen share presentation block */}
                {isZoomSharingScreen ? (
                  <div className="flex-1 bg-[#101010] rounded-2xl border border-blue-500/30 flex flex-col overflow-hidden relative">
                    <div className="absolute top-3 left-3 bg-blue-600 text-white font-bold text-[9px] px-2.5 py-1 rounded-md z-10 flex items-center gap-1.5">
                      <Tv className="w-3.5 h-3.5" />
                      <span>جاري مشاركة الشاشة الكنسية ببرزنتيشن الخدمة 📺</span>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-gradient-to-br from-[#121E2F] to-[#0A0F17]">
                      <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center justify-center text-blue-500 animate-pulse">
                        <Tv className="w-8 h-8" />
                      </div>
                      <h5 className="font-bold text-sm text-blue-200">سلايدات: "عقيدة التجسد وتاريخ الكنيسة القبطية"</h5>
                      <p className="text-[10px] text-gray-400 max-w-sm leading-relaxed">
                        يتم الآن استعراض خرائط الخدمة والمراجع الكنسية المعتمدة تلقائياً لجميع الحاضرين في البث المباشر.
                      </p>

                      {/* Small camera overlay inside sharing screen */}
                      <div className="absolute bottom-3 right-3 w-32 h-20 rounded-xl bg-gray-900 border border-white/20 overflow-hidden flex items-center justify-center shadow-lg">
                        {isZoomCamOn ? (
                          <div className="relative w-full h-full flex items-center justify-center">
                            <img 
                              src={currentUser?.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'} 
                              alt="" 
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-1 right-2 bg-black/60 text-[8px] px-1.5 py-0.2 rounded">أنت</span>
                          </div>
                        ) : (
                          <div className="text-[9px] text-gray-505 select-none bg-black w-full h-full flex items-center justify-center">الكاميرا مغلقة 🚫</div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Bento webcam grid representing key participants */
                  <div className="flex-1 grid grid-cols-2 lg:grid-cols-3 gap-3">
                    
                    {/* Participant 1 (Me) */}
                    <div className={`rounded-2xl relative overflow-hidden flex items-center justify-center bg-gray-950 border ${isZoomCamOn ? 'border-blue-500/50 shadow-blue-500/10' : 'border-red-500/30'}`}>
                      {isZoomCamOn ? (
                        <div className="w-full h-full relative">
                          {zoomMediaStream ? (
                            <video
                              ref={zoomVideoRef}
                              autoPlay
                              playsInline
                              muted
                              className="w-full h-full object-cover scale-x-[-1] bg-black"
                            />
                          ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900 text-center p-4">
                              <span className="text-gray-300 text-xs animate-pulse">جاري تشغيل الكاميرا المادية الحقيقية... 📹</span>
                              {deviceError && <span className="text-[10px] text-red-400 mt-2">{deviceError}</span>}
                            </div>
                          )}
                          
                          {/* Live Microphone visualizer bar (as requested "رصد حركة الصوت ومستوى التشغيل") */}
                          {!isZoomMuted && zoomMediaStream && (
                            <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm px-2 py-1 rounded-md text-[8px] flex items-center gap-1">
                              <div className="text-emerald-400 animate-pulse font-mono flex items-center gap-1">
                                <span>🎙️ جاري البث (مستوى الصوت: {Math.round(micActivityLevel)}%)</span>
                                <div className="flex gap-0.5 items-end h-3">
                                  <div className="bg-emerald-400 w-0.5 rounded-full transition-all" style={{ height: `${Math.min(100, Math.max(15, micActivityLevel * 2))}%` }}></div>
                                  <div className="bg-emerald-400 w-0.5 rounded-full transition-all" style={{ height: `${Math.min(100, Math.max(25, micActivityLevel * 3.5))}%` }}></div>
                                  <div className="bg-emerald-400 w-0.5 rounded-full transition-all" style={{ height: `${Math.min(100, Math.max(10, micActivityLevel * 1.5))}%` }}></div>
                                </div>
                              </div>
                            </div>
                          )}

                          <div className="absolute bottom-2 right-2 bg-black/75 border border-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 text-white">
                            <span>{currentUser?.name || 'أنت'} (بث كاميرا حية 🔴)</span>
                            {isZoomMuted ? (
                              <MicOff className="w-3 h-3 text-red-500" />
                            ) : (
                              <Mic className="w-3 h-3 text-emerald-400 animate-bounce" />
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center space-y-2 text-center p-3 select-none">
                          <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center">
                            <VideoOff className="w-5 h-5" />
                          </div>
                          <span className="text-[10px] text-gray-400 bg-black/30 px-3 py-1 rounded-full font-bold">كاميرتك مغلقة 🚫 (البث معطل)</span>
                        </div>
                      )}
                    </div>

                    {/* Robo Participant 2 (Priest or speaker) - always active */}
                    <div className="rounded-2xl relative overflow-hidden flex items-center justify-center bg-[#1E2530] border border-blue-500/30">
                      <div className="w-full h-full relative">
                        <img 
                          src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&h=200" 
                          alt="" 
                          className="w-full h-full object-cover border-2 border-emerald-500"
                        />
                        <div className="absolute top-2 right-2 bg-emerald-600 text-white font-bold text-[8px] px-1.5 py-0.5 rounded flex items-center gap-0.5 animate-pulse">
                          <span>🌐 المتحدث المباشر</span>
                        </div>
                        <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1 text-white">
                          <span>{meetings.find(m => m.id === activeZoomMeetingId)?.speaker || 'أبونا الكاهن'}</span>
                          <Mic className="w-2.5 h-2.5 text-emerald-400" />
                        </div>
                      </div>
                    </div>

                    {/* Robo Participant 3 (Assistant or Admin) */}
                    <div className="rounded-2xl relative overflow-hidden flex items-center justify-center bg-gray-950 border border-white/5 hidden lg:flex">
                      <div className="w-full h-full relative">
                        <img 
                          src="https://images.unsplash.com/photo-1628157582853-a796fa650a6a?auto=format&fit=crop&w=200&h=200" 
                          alt="" 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1 text-white">
                          <span>الخادم كيرلس صبري</span>
                          <MicOff className="w-2.5 h-2.5 text-red-500" />
                        </div>
                      </div>
                    </div>

                    {/* Robo Participant 4 (Servant) */}
                    <div className="rounded-2xl relative overflow-hidden flex items-center justify-center bg-gray-950 border border-white/5">
                      <div className="w-full h-full relative">
                        <img 
                          src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&h=200" 
                          alt="" 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1 text-white">
                          <span>تاسوني بربارة سمير</span>
                          <Mic className="w-2.5 h-2.5 text-emerald-400 animate-pulse" />
                        </div>
                      </div>
                    </div>

                    {/* Robo Participant 5 (Deacon) */}
                    <div className="rounded-2xl relative overflow-hidden flex items-center justify-center bg-gray-950 border border-white/5">
                      <div className="w-full h-full relative">
                        <img 
                          src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&h=200" 
                          alt="" 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1 text-white">
                          <span>د. مايكل كمال</span>
                          <MicOff className="w-2.5 h-2.5 text-red-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right sidebar: Real-time active Room Chats */}
              <div className="w-full md:w-80 bg-[#141414] border-r border-white/5 flex flex-col order-3 h-48 md:h-auto overflow-hidden">
                <div className="p-3 bg-white/5 border-b border-white/10 font-bold text-[10.5px] text-gray-300 flex justify-between items-center shrink-0">
                  <span>المحادثات النصية داخل البث</span>
                  <span className="text-[9px] bg-red-650 text-white font-mono font-bold px-1.5 py-0.2 rounded-full">محاكاة فورية 💬</span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2 flex flex-col-reverse">
                  {/* Reversed stack array representing chat flow nicely */}
                  {[...zoomChatMessages].reverse().map(message => (
                    <div key={message.id} className="text-right text-[10.5px] sm:text-xs">
                      <div className="flex items-center gap-1.5 mb-0.5 justify-end">
                        <span className="font-mono text-[9px] text-gray-500">
                          {new Date(message.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <strong className="text-rose-455 font-bold">{message.sender}</strong>
                      </div>
                      <p className="bg-white/5 p-2 rounded-xl text-gray-300 leading-relaxed max-w-xs ml-0 mr-auto inline-block border border-white/5">
                        {message.content}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Send action controls */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!zoomChatInput.trim()) return;
                    
                    const newMsg = {
                      id: `zc-${Math.random()}`,
                      sender: currentUser?.name || 'عضو الشعب المتابع',
                      content: zoomChatInput,
                      timestamp: new Date().toISOString()
                    };
                    setZoomChatMessages(prev => [...prev, newMsg]);
                    setZoomChatInput('');
                  }}
                  className="p-2 border-t border-white/10 bg-[#111] flex gap-1.5 shrink-0"
                >
                  <input
                    type="text"
                    value={zoomChatInput}
                    onChange={(e) => setZoomChatInput(e.target.value)}
                    placeholder="اكتب رسالة لمناقشة أمين الخدمة..."
                    className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white outline-none focus:border-blue-500 transition-all placeholder:text-gray-500"
                  />
                  <button 
                    type="submit"
                    className="px-3 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700 transition cursor-pointer"
                  >
                    إرسال
                  </button>
                </form>
              </div>
            </div>

            {/* Bottom bar: Professional Zoom Call command bar */}
            <div className="bg-[#1C1C1C] px-4 py-4 border-t border-white/10 flex justify-between items-center gap-4 flex-wrap shrink-0">
              
              {/* Core calling audio togglers and action triggers */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsZoomMuted(!isZoomMuted)}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    isZoomMuted ? 'bg-red-650 hover:bg-red-700 text-white' : 'bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10'
                  }`}
                  title={isZoomMuted ? 'إنهاء كتم الصوت' : 'كتم الميكروفون'}
                >
                  {isZoomMuted ? <MicOff className="w-4 h-4 text-white" /> : <Mic className="w-4 h-4 text-emerald-400" />}
                  <span className="hidden sm:inline">{isZoomMuted ? 'الصوت كتم' : 'الميكروفون'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsZoomCamOn(!isZoomCamOn)}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    !isZoomCamOn ? 'bg-red-650 hover:bg-red-700 text-white' : 'bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10'
                  }`}
                  title={isZoomCamOn ? 'تعطيل الكاميرا' : 'تشغيل الكاميرا'}
                >
                  {isZoomCamOn ? <Video className="w-4 h-4 text-blue-400" /> : <VideoOff className="w-4 h-4 text-white" />}
                  <span className="hidden sm:inline">{isZoomCamOn ? 'الفيديو نشط' : 'إغلاق الكاميرا'}</span>
                </button>
              </div>

              {/* Utility command controllers: screen share, hands raised */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsZoomSharingScreen(!isZoomSharingScreen)}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    isZoomSharingScreen ? 'bg-emerald-650 hover:bg-emerald-700 border-transparent text-white' : 'bg-white/5 hover:bg-white/10 text-gray-200 border-white/10'
                  }`}
                >
                  <Tv className="w-4 h-4 text-emerald-405" />
                  <span className="hidden sm:inline">{isZoomSharingScreen ? 'جاري المشاركة' : 'مشاركة الشاشة'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsZoomHandRaised(!isZoomHandRaised);
                    if (!isZoomHandRaised) {
                      setZoomChatMessages(prev => [...prev, {
                        id: `zc-${Math.random()}`,
                        sender: currentUser?.name || 'عضو',
                        content: '✋ قمت برفع يدي لطرح سؤال على المحاضر الكنسي.',
                        timestamp: new Date().toISOString()
                      }]);
                    }
                  }}
                  className={`p-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    isZoomHandRaised ? 'bg-amber-600 hover:bg-amber-700 border-transparent text-white' : 'bg-white/5 hover:bg-white/10 text-gray-200 border-white/10'
                  }`}
                >
                  <span className="text-sm">✋</span>
                  <span className="hidden sm:inline">{isZoomHandRaised ? 'خفض اليد' : 'طلب التحدث / رفع اليد'}</span>
                </button>
              </div>

              {/* Red exit button */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveZoomMeetingId(null);
                  }}
                  className="px-5 py-2.5 bg-red-650 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-md flex items-center gap-1.5"
                >
                  ❌ مغادرة الاجتماع (الخروج المباشر)
                </button>
              </div>

            </div>

          </div>
        )}

        {/* 1. Spiritual Care Notes Editor Modal */}
        {editingNotesUser && (
          <div className="fixed inset-0 bg-black/65 backdrop-blur-md flex items-center justify-center z-50 p-4 font-sans no-print" dir="rtl">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl border border-[#EBE3D5] p-6 max-w-sm w-full shadow-2xl relative text-right"
            >
              <h3 className="font-extrabold text-sm text-[#4A0E17] flex items-center gap-2 mb-2">
                <span>⛪</span> تدوين ملاحظة الافتقاد للابن [ {editingNotesUser.name} ]
              </h3>
              <p className="text-[10px] text-gray-500 mb-4 leading-normal">
                اكتب هنا تقرير الافتقاد أو سبب غيابه الحقيقي وسلوكه ومستواه لمشاركته مع لجنة الخدمة لاحقاً للحفاظ على النفوس.
              </p>
              <textarea
                rows={4}
                value={tempNotesText}
                onChange={(e) => setTempNotesText(e.target.value)}
                placeholder="اكتب هنا، مثال: قمنا بالاتصال بوالدته وأشارت أنه يعاني من نزلة برد بسيطة وسنذهب لزيارته ومناولته بالمنزل."
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-[#4A0E17] text-right"
              />
              <div className="flex gap-2 justify-end mt-4">
                <button
                  onClick={() => {
                    updateUser({
                      ...editingNotesUser,
                      bio: tempNotesText
                    });
                    setEditingNotesUser(null);
                    setNotification(`✏️ تم حفظ وتثبيت ملاحظة الافتقاد الرعوي للمخدوم (${editingNotesUser.name}) بنجاح!`);
                    setTimeout(() => setNotification(''), 4000);
                  }}
                  className="px-4 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
                >
                  حفظ وتحديث 💾
                </button>
                <button
                  onClick={() => setEditingNotesUser(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  إلغاء الأمر
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 2. Secure Private Messaging Logs popup list viewer modal */}
        {showWhatsAppLogsPopup && (
          <div className="fixed inset-0 bg-black/65 backdrop-blur-md flex items-center justify-center z-50 p-4 font-sans no-print" dir="rtl">
            <motion.div 
               initial={{ scale: 0.95, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               className="bg-white rounded-3xl border border-[#EBE3D5] p-6 max-w-2xl w-full shadow-2xl relative text-right flex flex-col max-h-[85vh]"
            >
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="font-extrabold text-sm text-[#4A0E17] flex items-center gap-2">
                  <span>🔐</span> سجل المراسلات المباشرة المشفرة بالتطبيق ({whatsappLogs.length} رسالة)
                </h3>
                <button 
                  onClick={() => setShowWhatsAppLogsPopup(false)}
                  className="text-gray-400 hover:text-gray-600 text-lg font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-[11px] text-gray-500 mb-4 leading-normal">
                الأرشيف الزمني الفوري لكل رسائل الأمان والخصوصية المشفرة التي يبثها البوت الذكي لأسر المخدومين مباشرة بالتطبيق فور تسجيل الحضور أو بث التهاني الشاملة لقاعدة البيانات.
              </p>
              
              <div className="flex-grow overflow-y-auto space-y-3 pr-1">
                {whatsappLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-gray-50 border border-gray-150 rounded-2xl text-right text-xs space-y-1 relative">
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-[#4A0E17]">{log.memberName}</span>
                      <span className="text-[10px] text-gray-500 font-mono">🔑 رقم المسلسل: {log.parentPhone}</span>
                      <span className={`text-[8px] font-extrabold px-2 py-0.5 rounded-full ${
                        log.status === 'sent' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-amber-100 text-amber-805'
                      }`}>
                        {log.status === 'sent' ? '✓ مشفرة وآمنة تماماً' : '⌛ بانتظار شبكة الإنترنت'}
                      </span>
                    </div>
                    <p className="text-gray-600 leading-relaxed bg-white p-2.5 rounded-xl border border-gray-100 font-sans mt-1 text-[11px]">
                      {log.content}
                    </p>
                    <div className="text-left text-[9px] text-gray-400 font-light font-mono pr-2 mt-1">
                      تاريخ البث: {new Date(log.timestamp).toLocaleString('ar-EG')}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-2 justify-end mt-4 pt-3 border-t">
                <button 
                  onClick={() => {
                    clearWhatsAppLogs();
                    setShowWhatsAppLogsPopup(false);
                  }}
                  className="px-4 py-2 bg-rose-600 text-white hover:bg-rose-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  حذف سجل الرسائل بالكامل 🗑️
                </button>
                <button
                  onClick={() => setShowWhatsAppLogsPopup(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  إغلاق ✕
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 3. Bulk ID Card Generator Dashboard & Printable templates modal */}
        {showBulkPrinter && (
          <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex flex-col z-50 p-4 font-sans print-modal-overlay" dir="rtl">
            {/* Print Styles Injection */}
            <style dangerouslySetInnerHTML={{ __html: `
              @media print {
                body * {
                  visibility: hidden;
                }
                .printable-area-cards, .printable-area-cards * {
                  visibility: visible;
                }
                .printable-area-cards {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  background: white !important;
                }
                .no-print {
                  display: none !important;
                }
              }
            `}} />

            {/* Dashboard Header Panel */}
            <div className="bg-white rounded-t-3xl p-5 border-b border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4 no-print shrink-0">
              <div className="text-right">
                <h3 className="font-extrabold text-[#4A0E17] text-md flex items-center gap-2">
                  <span>📇</span> مولد كروت الهوية وعضوية الكنيسة الذكية (الدفعة المجمعة للكنيسة)
                </h3>
                <p className="text-xs text-gray-450 leading-normal">طباعة مجمعة لـ مخدومي الكنيسة دفعة واحدة مقسمة في قالب A4 جاهز للقص المباشر والتعليق في الرقبة بالهوية الذكية</p>
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                  <span className="text-xs text-gray-600 font-bold">فلترة الخدمة:</span>
                  <select
                    value={bulkPrinterGroup}
                    onChange={(e) => setBulkPrinterGroup(e.target.value)}
                    className="p-2 bg-gray-50 border border-gray-250 rounded-xl text-xs font-bold"
                  >
                    <option value="all">كل المخدومين بالكنيسة</option>
                    <option value="خدمة الشباب والجامعيين">عائلة الشباب والجامعيين</option>
                    <option value="خدمة الخدام والخادمات">الخدام والخادمات</option>
                    <option value="أسرة إعدادي وثانوي">ثانوي وإعدادي</option>
                    <option value="عام لكافة أفراد الشعب الكنسي">عام الشعب</option>
                  </select>
                </div>

                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow cursor-pointer active:scale-95"
                >
                  <span>🖨️</span> اضغط لطباعة الدفعة كاملة (A4 PDF)
                </button>

                <button
                  onClick={() => setShowBulkPrinter(false)}
                  className="px-4 py-2.5 bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  إلغاء ✕
                </button>
              </div>
            </div>

            {/* Cards Container Stage */}
            <div className="flex-1 bg-gray-100/50 p-6 overflow-y-auto printable-area-cards no-scrollbar py-8">
              <div className="max-w-6xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 justify-items-center">
                  {users
                    .filter(u => u.role === 'member')
                    .filter(u => bulkPrinterGroup === 'all' || u.churchGroup === bulkPrinterGroup)
                    .map((user, idx) => (
                      <div 
                        key={user.id}
                        className="bg-white rounded-2xl border-2 border-dashed border-[#4A0E17]/25 overflow-hidden shadow-lg relative p-4 flex flex-col justify-between"
                        style={{ width: '315px', height: '460px', margin: '0 auto', pageBreakInside: 'avoid' }}
                      >
                        {/* Card Decorative Frame */}
                        <div className="absolute top-0 right-0 w-32 h-32 bg-[#4A0E17]/5 rounded-bl-full pointer-events-none"></div>
                        
                        {/* Badge Header Banner */}
                        <div className="text-center pb-2 border-b-2 border-[#D4AF37]/50 relative z-10 flex flex-col items-center">
                          <span className="text-xs font-black tracking-widest text-[#4A0E17] font-serif">كنيسة مارجرجس الروماني ⛪</span>
                          <span className="text-[8px] bg-[#4A0E17] text-white px-2 py-0.5 rounded-full font-bold mt-1 shadow-sm uppercase tracking-wider">كارت الهوية والعضوية الذكية</span>
                        </div>

                        {/* Card Body Core */}
                        <div className="flex flex-col items-center justify-center py-4 relative z-10 flex-1 gap-2">
                          {/* Avatar */}
                          <div className="w-20 h-20 rounded-full border-2 border-[#D4AF37] overflow-hidden bg-[#FAF6F0] shadow-md relative">
                            <img 
                              src={user.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150'} 
                              alt="" 
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute bottom-0 right-1/2 translate-x-1/2 translate-y-1 bg-[#D4AF37] text-[#4A0E17] text-[8px] font-black px-1.5 rounded-md border border-white">
                              {user.gender === 'male' ? 'مخدوم' : 'مخدومة'}
                            </span>
                          </div>

                          {/* Details text */}
                          <div className="text-center space-y-1">
                            <h4 className="font-extrabold text-sm text-gray-900 filter drop-shadow-sm leading-tight">{user.name}</h4>
                            <p className="text-[10px] text-gray-500 font-bold">{user.churchGroup || 'أسرة إعدادي وثانوي'}</p>
                            <p className="text-[9px] text-[#4A0E17] font-serif">{user.churchName || 'مطرانية الكنيسة القبطية'}</p>
                          </div>

                          {/* Metadata Grid */}
                          <div className="grid grid-cols-2 gap-1 w-full text-right mt-1 pt-1 border-t border-dashed border-gray-150 bg-[#FAF6F0]/60 p-2 rounded-xl text-[9px] text-gray-650">
                            <div><span className="font-bold text-[#4A0E17]">الرقم المسلسل:</span> <span className="font-mono font-bold">#{1000 + idx}</span></div>
                            <div><span className="font-bold text-[#4A0E17]">فصيلة الدم:</span> <span className="font-mono font-bold">O+</span></div>
                            <div className="col-span-2 text-center border-t border-gray-150 pt-1 mt-0.5"><span className="font-bold text-[#4A0E17]">رقم ولي الأمر:</span> <span className="font-mono font-bold">{user.phone || '0123456789'}</span></div>
                          </div>
                        </div>

                        {/* Card Footer Barcode & QR Code Section */}
                        <div className="border-t border-[#D4AF37]/40 pt-2 flex items-center justify-between bg-white relative z-10 bg-[#FAF6F0]/20 p-2 rounded-b-xl">
                          <div className="flex flex-col items-center">
                            {/* Simulated QR Key */}
                            <div className="w-10 h-10 border border-[#4A0E17] bg-[#4A0E17]/5 rounded-lg flex items-center justify-center p-1 shadow-sm">
                              <div className="grid grid-cols-3 gap-0.5 w-full h-full">
                                <div className="bg-[#4A0E17]"></div><div className="bg-transparent"></div><div className="bg-[#4A0E17]"></div>
                                <div className="bg-transparent"></div><div className="bg-[#4A0E17]"></div><div className="bg-[#4A0E17]"></div>
                                <div className="bg-[#4A0E17]"></div><div className="bg-[#4A0E17]"></div><div className="bg-transparent"></div>
                              </div>
                            </div>
                            <span className="text-[7px] text-[#4A0E17] font-bold mt-1 font-mono">{user.barcode || user.id.slice(0, 8)}</span>
                          </div>

                          <div className="flex flex-col items-end text-right">
                            <span className="text-[8px] font-black text-[#4A0E17] leading-none">باركود الحضور الذكي</span>
                            <span className="text-[7px] text-gray-400">امسح لتسجيل حضور الطفل فورا</span>
                            {/* Simulated Standard Barcode Lines */}
                            <div className="h-6 w-32 bg-white flex items-center gap-0.5 border border-gray-200 p-1 rounded-sm mt-1">
                              <div className="h-full bg-black w-2"></div>
                              <div className="h-full bg-black w-[1px]"></div>
                              <div className="h-full bg-black w-1"></div>
                              <div className="h-full bg-black w-[2px]"></div>
                              <div className="h-full bg-black w-2"></div>
                              <div className="h-full bg-black w-1"></div>
                              <div className="h-full bg-black w-[1px]"></div>
                              <div className="h-full bg-black w-3"></div>
                              <div className="h-full bg-black w-1"></div>
                              <div className="h-full bg-black w-[2px]"></div>
                              <div className="h-full bg-black w-2"></div>
                            </div>
                          </div>
                        </div>
                        
                        {/* Watermark Cross Badge */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#4A0E17]/2 opacity-5 text-8xl font-black pointer-events-none">
                          ⛪
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
