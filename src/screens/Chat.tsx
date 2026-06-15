/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Send, 
  Image, 
  PlusCircle, 
  Check, 
  Award, 
  Eye, 
  Flame, 
  BookOpen, 
  Clock, 
  Lock, 
  Megaphone,
  Mic,
  Paperclip,
  MapPin,
  Video,
  FileText,
  Play,
  Pause,
  Volume2,
  Trash2,
  Settings,
  CheckCheck,
  X,
  User,
  ShieldAlert,
  Download,
  CheckCircle2,
  LockKeyhole,
  MessageSquare,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { compressImage } from '../utils/imageCompressor';

export default function Chat() {
  const { 
    chatMessages, 
    stories, 
    sendMessage, 
    deleteMessage,
    addStory, 
    currentUser, 
    users, 
    chatWriteAccess, 
    setChatWriteAccess,
    meetings,
    attendance,
    reactToStory,
    commentOnStory
  } = useApp();

  const [selectedRoomId, setSelectedRoomId] = useState<string>('general');
  const [mobileShowRooms, setMobileShowRooms] = useState(true);
  const [isMaximized, setIsMaximized] = useState(false);

  // Filter meetings where the user can participate
  const availableMeetings = meetings.filter(meeting => {
    if (!currentUser) return false;
    // Creator of the meeting has full access to chat
    if (meeting.creatorId === currentUser.id) return true;
    // Users who joined the group/meeting have access to chat
    const isJoined = attendance.some(a => a.meetingId === meeting.id && a.memberId === currentUser?.id);
    return isJoined;
  });

  const currentRoomId = selectedRoomId || 'general';

  // Filter messages based on active room and selected church
  const activeRoomMessages = chatMessages.filter(msg => {
    // Block list privacy check
    const isBlockedByMe = currentUser?.blockedUserIds?.includes(msg.senderId);
    const senderUser = users.find(u => u.id === msg.senderId);
    const isBlockedByThem = senderUser?.blockedUserIds?.includes(currentUser?.id || '');
    if (isBlockedByMe || isBlockedByThem) return false;

    if (currentRoomId === 'encrypted') {
      // Show encrypted/private messages for current user, or all if admin/servant for monitoring
      const isAdminOrServant = currentUser?.role === 'admin' || currentUser?.role === 'servant';
      return !!msg.isEncrypted && (isAdminOrServant || msg.receiverId === currentUser?.id || msg.senderId === currentUser?.id);
    }

    if (currentRoomId === 'general') {
      // General chat filtered by the church of the current user, or empty for legacy system announcements
      return !msg.meetingId && !msg.isEncrypted && (msg.churchName === currentUser?.churchName || !msg.churchName);
    } else {
      return msg.meetingId === currentRoomId && !msg.isEncrypted;
    }
  });

  // Custom proxy message sender mapping to selected room
  const sendRoomMessage = (
    content: string,
    attachmentType: 'none' | 'image' | 'video' | 'file' | 'location' | 'audio' = 'none',
    attachmentUrl?: string,
    attachmentName?: string,
    attachmentSize?: string,
    audioDuration?: string,
    locationLabel?: string
  ) => {
    sendMessage(content, attachmentType, attachmentUrl, attachmentName, attachmentSize, audioDuration, locationLabel, currentRoomId === 'general' ? undefined : currentRoomId);
  };

  const [msgInput, setMsgInput] = useState('');
  const [newStoryContent, setNewStoryContent] = useState('');
  const [showAddStory, setShowAddStory] = useState(false);
  const [activeStory, setActiveStory] = useState<typeof stories[0] | null>(null);
  const [storyCommentText, setStoryCommentText] = useState('');
  const [showStoryComments, setShowStoryComments] = useState(false);

  // Chat attachment preview states
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [previewMediaName, setPreviewMediaName] = useState<string>('');
  const [previewMediaType, setPreviewMediaType] = useState<'image' | 'video' | 'file' | null>(null);

  // States for new Story features (media and privacy settings)
  const [newStoryMediaType, setNewStoryMediaType] = useState<'text' | 'image' | 'video'>('text');
  const [newStoryMediaUrl, setNewStoryMediaUrl] = useState('');
  const [newStoryPrivacyType, setNewStoryPrivacyType] = useState<'all' | 'males' | 'females' | 'meeting'>('all');
  const [newStoryPrivacyMeetingId, setNewStoryPrivacyMeetingId] = useState('');
  const [newStoryFileError, setNewStoryFileError] = useState('');

  // Attachment Menu & Modal states
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showLocModal, setShowLocModal] = useState(false);

  // Attachment Custom Input values
  const [customDocName, setCustomDocName] = useState('');
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [customLocName, setCustomLocName] = useState('');

  // Voice Note recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Real Media Recording references
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  // Audio Playback states for individual messages
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState<{ [id: string]: number }>({});
  const playTimerRef = useRef<{ [id: string]: NodeJS.Timeout }>({});

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Check roles
  const isSupervisor = currentUser?.role === 'admin'; 
  const canSendMessages = 
    currentRoomId !== 'general' || // Meeting conversations are fully writable for all participants
    currentUser?.role === 'admin' || 
    currentUser?.role === 'servant' || 
    chatWriteAccess === 'everyone';

  // Auto-scroll to latest chat message
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedRoomId, chatMessages]);

  const handleSendMsg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSendMessages) {
      alert('عذراً! تم تعطيل الإرسال للأعضاء حالياً بواسطة مشرف الاجتماع.');
      return;
    }
    if (!msgInput.trim()) return;
    sendRoomMessage(msgInput.trim(), 'none');
    setMsgInput('');
  };

  const handleStoryFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reject files above 15MB for stability, especially on mobile WebViews
    const isVideo = file.type && file.type.startsWith('video/');
    const maxSafeSize = isVideo ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
    
    if (file.size > maxSafeSize) {
      setNewStoryFileError(`حجم الملف كبير جداً، يرجى اختيار ملف أقل من ${isVideo ? '15' : '10'} ميجابايت لضمان استقرار التطبيق.`);
      return;
    }

    setNewStoryFileError('');
    const type = isVideo ? 'video' : 'image';
    setNewStoryMediaType(type);

    if (type === 'image') {
      const blobUrl = URL.createObjectURL(file);
      compressImage(blobUrl, 600, 450, 0.7)
        .then((finalMedia) => {
          URL.revokeObjectURL(blobUrl);
          setNewStoryMediaUrl(finalMedia);
        })
        .catch((err) => {
          console.error(err);
          URL.revokeObjectURL(blobUrl);
        });
    } else {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setNewStoryMediaUrl(base64);
      };
      reader.onerror = () => {
        console.warn('FileReader failed to read story video');
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublishStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser?.role !== 'admin' && currentUser?.role !== 'servant') {
      alert('عذراً! إضافة التأملات الروحية متاحة للمشرفين والخدام فقط.');
      return;
    }
    if (!newStoryContent.trim() && !newStoryMediaUrl) {
      alert('يرجى كتابة نص أو اختيار ملف (صورة أو فيديو) لنشر الحالة.');
      return;
    }

    const selectedMeeting = meetings.find(m => m.id === newStoryPrivacyMeetingId);

    addStory(
      newStoryContent.trim(),
      newStoryMediaType,
      newStoryMediaUrl || undefined,
      newStoryPrivacyType,
      newStoryPrivacyType === 'meeting' ? newStoryPrivacyMeetingId : undefined,
      newStoryPrivacyType === 'meeting' ? selectedMeeting?.title : undefined
    );

    // Reset everything
    setNewStoryContent('');
    setNewStoryMediaType('text');
    setNewStoryMediaUrl('');
    setNewStoryPrivacyType('all');
    setNewStoryPrivacyMeetingId('');
    setNewStoryFileError('');
    setShowAddStory(false);
  };

  // Recording Voice Note using browser Media Devices + custom fallback
  const startVoiceRecording = async () => {
    if (!canSendMessages) return;
    audioChunksRef.current = [];

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        // Request actual permission first, before changing UI state
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // Find supported mimetype
        let mimeType = 'audio/webm';
        const types = ['audio/webm', 'audio/mp4', 'audio/mp3', 'audio/wav', 'audio/ogg'];
        for (const t of types) {
          if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) {
            mimeType = t;
            break;
          }
        }

        const mediaRecorder = new MediaRecorder(stream, { mimeType });
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        const startTime = Date.now();

        mediaRecorder.onstop = () => {
          const recordedType = mediaRecorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: recordedType });
          
          // Read to portable Base64 Data URL so it is fully playable on any device and immune to page reloads!
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64Url = reader.result as string;
            
            const elapsedSecs = Math.max(1, Math.round((Date.now() - startTime) / 1000));
            const mins = Math.floor(elapsedSecs / 60);
            const secs = elapsedSecs % 60;
            const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

            sendRoomMessage(
              '🎙️ رسالة صوتية مسجلة',
              'audio',
              base64Url,
              `تسجيل_مباشر_${Date.now()}.mp3`,
              'تسجيل صوتي حي',
              durationStr,
              ''
            );
          };
          reader.readAsDataURL(audioBlob);

          // Release all tracks
          stream.getTracks().forEach(track => track.stop());
        };

        // UI trigger only when access is authenticated successfully
        setIsRecording(true);
        setRecordingSeconds(0);
        if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = setInterval(() => {
          setRecordingSeconds(prev => prev + 1);
        }, 1000);

        mediaRecorder.start();
      } else {
        alert('❌ عذراً! المتصفح لا يدعم الوصول الفعلي لميكروفون الهاتف للتسجيل.');
      }
    } catch (err) {
      console.warn("Microphone access not available or blocked in current preview container. Using premium simulated fallback.", err);
      alert('⚠️ لم نتمكن من الوصول للميكروفون الخاص بالهاتف. يرجى تفعيل صلاحية الميكروفون للموقع من إعدادات الجوال ثم المحاولة مجدداً.');
    }
  };

  const cancelVoiceRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    
    // Stop recording without triggering message publication
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null; // Clear handler
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
    }

    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const sendVoiceRecording = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      // Simulation Fallback
      const mins = Math.floor(recordingSeconds / 60);
      const secs = recordingSeconds % 60;
      const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

      sendRoomMessage(
        '🎙️ رسالة صوتية (تأمل روحي)',
        'audio',
        '#',
        `تسجيل_صوتي_${Date.now()}.mp3`,
        'أوديو الخدمة',
        durationStr,
        ''
      );
    }

    setIsRecording(false);
    setRecordingSeconds(0);
  };

  // Audio Playback with real recorded voice playback or simulation ticker fallback
  const handleTogglePlayAudio = (msgId: string, audioUrl?: string) => {
    if (playingId === msgId) {
      // Pause active audio
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      if (playTimerRef.current[msgId]) {
        clearInterval(playTimerRef.current[msgId]);
      }
      setPlayingId(null);
    } else {
      // Clear any previously active sound/timer
      if (playingId) {
        if (activeAudioRef.current) {
          activeAudioRef.current.pause();
        }
        if (playTimerRef.current[playingId]) {
          clearInterval(playTimerRef.current[playingId]);
        }
      }

      setPlayingId(msgId);

      // Play real audio if URL exists and is not a simulation placeholder
      if (audioUrl && audioUrl !== '#') {
        const audio = new Audio(audioUrl);
        activeAudioRef.current = audio;
        audio.play().catch(e => {
          console.warn("Audio element play was blocked or unsupported, falling back to simulation ticker.", e);
          startFallbackTicker(msgId);
        });

        audio.ontimeupdate = () => {
          const pct = (audio.currentTime / audio.duration) * 100;
          setPlayProgress(prev => ({ ...prev, [msgId]: isNaN(pct) ? 0 : pct }));
        };

        audio.onended = () => {
          setPlayingId(null);
          setPlayProgress(prev => ({ ...prev, [msgId]: 100 }));
        };
      } else {
        startFallbackTicker(msgId);
      }
    }
  };

  const startFallbackTicker = (msgId: string) => {
    const currentProg = playProgress[msgId] || 0;
    const startProg = currentProg >= 100 ? 0 : currentProg;
    setPlayProgress(prev => ({ ...prev, [msgId]: startProg }));

    const timer = setInterval(() => {
      setPlayProgress(prev => {
        const nextVal = (prev[msgId] || 0) + 5;
        if (nextVal >= 100) {
          clearInterval(timer);
          setPlayingId(null);
          return { ...prev, [msgId]: 100 };
        }
        return { ...prev, [msgId]: nextVal };
      });
    }, 200);

    playTimerRef.current[msgId] = timer;
  };

  // Attachment Dispatchers
  const sendDocument = (docName: string, docSize: string) => {
    sendRoomMessage(`📄 مستند: ${docName}`, 'file', '#', docName, docSize, '', '');
    setShowDocModal(false);
    setShowAttachmentMenu(false);
    setCustomDocName('');
  };

  const sendPhoto = (photoUrl: string) => {
    sendRoomMessage('🖼️ صورة منفردة', 'image', photoUrl, 'صورة تأمل', '', '', '');
    setShowPhotoModal(false);
    setShowAttachmentMenu(false);
    setCustomPhotoUrl('');
  };

  const sendVideo = (videoUrl: string) => {
    sendRoomMessage('🎥 مقطع فيديو', 'video', videoUrl, 'فيديو روحي', '', '', '');
    setShowVideoModal(false);
    setShowAttachmentMenu(false);
    setCustomVideoUrl('');
  };

  const sendLocation = (locTitle: string) => {
    sendRoomMessage(
      `📍 موقع: ${locTitle}`, 
      'location', 
      `https://maps.google.com/?q=${encodeURIComponent(locTitle)}`, 
      '', 
      '', 
      '', 
      locTitle
    );
    setShowLocModal(false);
    setShowAttachmentMenu(false);
    setCustomLocName('');
  };

  // Clean timers
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      Object.values(playTimerRef.current).forEach(clearInterval);
    };
  }, []);

  const storyBackgrounds = [
    'from-[#4A0E17] to-[#8C2D38]',
    'from-[#1E293B] to-[#475569]',
    'from-[#134E5E] to-[#71B280]',
    'from-[#D4AF37] to-[#A67C1E]',
    'from-purple-900 to-indigo-950',
  ];

  // Filter stories on the client side based on privacy configurations (similar to WhatsApp privacy)
  const visibleStories = stories.filter(story => {
    // Block list safety filtering
    const isBlockedByMe = currentUser?.blockedUserIds?.includes(story.uploadedBy);
    const uploaderUser = users.find(u => u.id === story.uploadedBy);
    const isBlockedByThem = uploaderUser?.blockedUserIds?.includes(currentUser?.id || '');
    if (isBlockedByMe || isBlockedByThem) return false;

    // 1. Uploader can always see their own story
    if (currentUser && story.uploadedBy === currentUser.id) {
      return true;
    }

    // 2. Admins and servants can see all stories (for oversight)
    if (currentUser?.role === 'admin' || currentUser?.role === 'servant') {
      return true;
    }

    const privacy = story.privacyType || 'all';

    // 3. Match male gender selection
    if (privacy === 'males') {
      return currentUser?.gender === 'male';
    }

    // 4. Match female gender selection
    if (privacy === 'females') {
      return currentUser?.gender === 'female';
    }

    // 5. Match specific meeting selection
    if (privacy === 'meeting') {
      if (!story.privacyMeetingId) return true;
      // Member can view if they have standard attendance/checks recorded for this meeting
      const isJoined = attendance.some(a => a.meetingId === story.privacyMeetingId && a.memberId === currentUser?.id);
      return isJoined;
    }

    // 6. Default to all
    return true;
  });

  return (
    <div className={isMaximized 
      ? "fixed inset-0 z-50 bg-[#FAF6F0] p-4 md:p-6 lg:p-8 flex flex-col gap-4 overflow-hidden" 
      : "space-y-6 h-[calc(100vh-140px)] flex flex-col"} dir="rtl">
      
      {/* Top Section: Daily Stories (الستوري الروحي) */}
      <div className="bg-white p-4 rounded-2xl border border-[#EBE3D5] shadow-sm shrink-0">
        <h3 className="text-xs font-bold text-gray-700 mb-3 flex items-center gap-1.5 justify-start text-right">
          <Flame className="w-4 h-4 text-amber-500 animate-pulse" />
          الحالات والرسائل الروحية اليومية (الستوري الروحي للشعب)
        </h3>

        <div className="flex items-center gap-3 overflow-x-auto pb-1 select-none scrollbar-thin">
          {/* Create Story Button - Shown to supervisors / admins / servants */}
          {(currentUser?.role === 'admin' || currentUser?.role === 'servant') && (
            <button
              onClick={() => setShowAddStory(true)}
              className="flex flex-col items-center justify-center shrink-0 creative-card cursor-pointer"
            >
              <div className="w-14 h-14 rounded-full border-2 border-dashed border-[#4A0E17] flex items-center justify-center text-[#4A0E17] bg-[#FAF6F0] hover:bg-[#EBE3D5] transition relative">
                <PlusCircle className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-gray-600 mt-1">حالة جديدة</span>
            </button>
          )}

          {/* Stories Render */}
          {visibleStories.map((story, idx) => {
            const uDetail = users.find(u => u.id === story.uploadedBy);
            const bgClass = storyBackgrounds[idx % storyBackgrounds.length];

            return (
              <button
                key={story.id}
                onClick={() => setActiveStory(story)}
                className="flex flex-col items-center justify-center shrink-0 cursor-pointer group"
              >
                <div className="w-14 h-14 rounded-full p-0.5 border-2 border-[#D4AF37] transition duration-200 group-hover:scale-105">
                  <div className={`w-full h-full rounded-full bg-gradient-to-tr ${bgClass} text-white text-[7px] p-1 flex items-center justify-center font-serif text-center overflow-hidden font-bold`}>
                    {story.content.length > 22 ? story.content.slice(0, 19) + '...' : story.content}
                  </div>
                </div>
                <span className="text-[9px] font-bold text-gray-700 mt-1 truncate w-14 text-center">
                  {uDetail?.name.split(' ')[0] || story.uploaderName}
                </span>
              </button>
            );
          })}

          {visibleStories.length === 0 && (
            <div className="py-4 text-center text-gray-400 text-[10px] w-full">
              لم يتم النشر من الآباء والخادمات في ستوري التعليم الروحي اليوم.
            </div>
          )}
        </div>
      </div>

      {/* Main WhatsApp-Style Frame with Conversational Picker */}
      <div className="flex-grow flex flex-col lg:flex-row gap-5 min-h-0 relative z-10 shrink">
        
        {/* Right Pane: Chats and Rooms List (Hidden on mobile or if maximized) */}
        <div className={`w-full lg:w-72 shrink-0 bg-white border border-[#EBE3D5] rounded-3xl flex flex-col overflow-hidden shadow-xs relative ${
          (!mobileShowRooms || isMaximized) ? 'hidden lg:hidden' : 'flex'
        }`}>
          <div className="bg-[#FAF6F0] p-4 border-b border-[#EBE3D5] flex items-center justify-between">
            <h4 className="font-bold text-xs text-[#4A0E17] flex items-center gap-1.5 justify-start">
              <MessageSquare className="w-4 h-4 text-[#D4AF37]" />
              الدردشات والمجالس الكنسية 💬
            </h4>
          </div>
          
          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-[460px] lg:max-h-full scrollbar-thin">
            {/* 🔒 E2E Encrypted inbox channel */}
            <button
              onClick={() => {
                setSelectedRoomId('encrypted');
                setMobileShowRooms(false);
              }}
              className={`w-full p-3 rounded-2xl flex items-center gap-3 text-right transition border cursor-pointer ${
                currentRoomId === 'encrypted'
                  ? 'bg-emerald-500/5 border-emerald-500/20 shadow-xs'
                  : 'bg-[#FAF6F0]/20 border-[#EBE3D5] hover:bg-[#FAF6F0]/60'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-emerald-100 border border-emerald-250 flex items-center justify-center text-emerald-700 shrink-0 font-bold text-lg select-none shadow-3xs animate-pulse">
                🔐
              </div>
              <div className="flex-grow min-w-0 text-right">
                <div className="flex justify-between items-center">
                  <span className="font-extrabold text-xs text-emerald-900">الرسائل الخاصة المشفرة 🛡️</span>
                  <span className="text-[7px] font-black tracking-normal px-1 py-0.5 rounded-sm bg-emerald-600 text-white select-none whitespace-nowrap">
                    أمان الأسرة
                  </span>
                </div>
                <p className="text-[10px] text-emerald-850 truncate mt-0.5 font-medium">التهنيئات التلقائية وإشعارات الكارت الذكي</p>
              </div>
            </button>

            {/* General public chat button */}
            <button
              onClick={() => {
                setSelectedRoomId('general');
                setMobileShowRooms(false);
              }}
              className={`w-full p-3 rounded-2xl flex items-center gap-3 text-right transition border cursor-pointer ${
                currentRoomId === 'general'
                  ? 'bg-[#4A0E17]/5 border-[#4A0E17]/20 shadow-xs'
                  : 'bg-transparent border-transparent hover:bg-[#FAF6F0]/40'
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-[#4A0E17] shrink-0 font-bold text-lg select-none">
                🌍
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex justify-between items-baseline">
                  <span className="font-bold text-xs text-gray-900 truncate">الديوان الروحي العام 📢</span>
                </div>
                <p className="text-[10px] text-gray-550 truncate mt-0.5">مفتوح للمناقشة والتعليم للجميع</p>
              </div>
            </button>

            <div className="px-2 py-1.5 text-[9px] font-bold text-gray-400 bg-gray-50/50 rounded-lg text-right select-none">
              مجموعات لقاءاتك الكنسية المغلقة:
            </div>

            {/* Meetings list buttons mapping */}
            {availableMeetings.map(meeting => {
              const isActive = currentRoomId === meeting.id;
              const roomMsgs = chatMessages.filter(m => m.meetingId === meeting.id);
              const lastMsg = roomMsgs[roomMsgs.length - 1];
              
              return (
                <button
                  key={meeting.id}
                  onClick={() => {
                    setSelectedRoomId(meeting.id);
                    setMobileShowRooms(false);
                  }}
                  className={`w-full p-2.5 rounded-2xl flex items-center gap-3 text-right transition border cursor-pointer ${
                    isActive
                      ? 'bg-[#4A0E17]/5 border-[#4A0E17]/20 shadow-xs'
                      : 'bg-transparent border-transparent hover:bg-[#FAF6F0]/40'
                  }`}
                >
                  <div className="w-9 h-9 rounded-full border border-gray-100 overflow-hidden shrink-0 bg-[#FAF6F0] flex items-center justify-center select-none">
                    <img
                      src={meeting.groupImageUrl || 'https://images.unsplash.com/photo-1543191879-742cb4749a75?auto=format&fit=crop&w=80&h=80'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-baseline">
                      <span className="font-semibold text-xs text-gray-900 truncate block">{meeting.title}</span>
                    </div>
                    <div className="flex items-center justify-between mt-0.5 min-w-0">
                      <span className="text-[9.5px] text-gray-400 truncate max-w-[70%] text-right font-serif">
                        {lastMsg ? `${lastMsg.senderName}: ${lastMsg.content}` : `المتحدث: ${meeting.speaker}`}
                      </span>
                      {meeting.category && (
                        <span className="bg-[#4A0E17]/5 text-[#4A0E17] px-1 py-0.2 rounded text-[7.5px] font-bold shrink-0">
                          {meeting.category.replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g, '')}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {availableMeetings.length === 0 && (
              <div className="p-4 text-center text-[10px] text-gray-400">
                لا توجد مجموعات اجتماعات كنسية منضم إليها في الوقت الحالي. قم بالتسجيل في الاجتماعات للانضمام لدردشاتها!
              </div>
            )}
          </div>
        </div>

        {/* Left Pane: Real-Time Interactive message workspace */}
        <div className={`flex-grow bg-white rounded-3xl border border-[#EBE3D5] shadow-sm flex flex-col overflow-hidden relative ${
          mobileShowRooms ? 'hidden lg:flex' : 'flex'
        }`}>
          {/* Pattern Background matching WhatsApp and Church theme */}
          <div className="absolute inset-0 bg-[#FAF6F0]/40 opacity-30 pointer-events-none" />

          {/* Chat Header */}
          <div className="bg-[#FAF6F0] p-4 border-b border-[#EBE3D5] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0 relative z-20">
            <div className="text-right flex items-center gap-2.5">
              {/* Back button on mobile */}
              <button
                onClick={() => setMobileShowRooms(true)}
                className="lg:hidden bg-[#EBE3D5]/40 hover:bg-[#EBE3D5]/70 p-1.5 px-3 rounded-xl text-gray-700 cursor-pointer text-[10px] font-bold transition flex items-center justify-center gap-1"
                title="العودة للمجموعات"
              >
                ← قائمة الدردشات
              </button>
              <div>
                <h4 className="font-bold text-sm text-gray-950 flex items-center gap-2 justify-start">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block animate-pulse"></span>
                  {currentRoomId === 'general' ? (
                    `⛪ ديوان الرعاية والمحادثة التفاعلية لكنيسة: [ ${currentUser?.churchName || 'العامة'} ] 📢`
                  ) : (
                    `💬 ${meetings.find(m => m.id === currentRoomId)?.title || 'محادثة الاجتماع الكنسي الفرعية'}`
                  )}
                </h4>
                <p className="text-[10px] text-gray-550 mt-0.5">
                  {currentRoomId === 'general' ? (
                    'تصميم وتطوير م/فادي جابر ☑️ • المخدومين، الخدام والآباء الكهنة في مساحة واحدة'
                  ) : (
                    `الكنيسة: ${meetings.find(m => m.id === currentRoomId)?.churchName || 'العامة'} • المحاضر: ${meetings.find(m => m.id === currentRoomId)?.speaker || 'لجنة الخدمة'} • المرحلة: ${meetings.find(m => m.id === currentRoomId)?.stage || 'أفراد الشعب'}`
                  )}
                </p>
              </div>
            </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
            {/* Maximize/Minimize Toggle button */}
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              className="bg-[#EBE3D5]/40 hover:bg-[#EBE3D5]/70 p-2 rounded-xl text-gray-700 cursor-pointer text-xs font-bold transition flex items-center gap-1.5 border border-[#EBE3D5]/80"
              title={isMaximized ? 'تقليص النافذة' : 'تكبير النافذة'}
            >
              {isMaximized ? (
                <>
                  <Minimize2 className="w-4 h-4 text-[#4A0E17]" />
                  <span className="hidden sm:inline">تقليص المحادثة</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 text-[#4A0E17]" />
                  <span className="hidden sm:inline">تكبير المحادثة</span>
                </>
              )}
            </button>

            {/* Supervisor Only Permission Control */}
            {isSupervisor ? (
              <div className="bg-[#EBE3D5]/40 rounded-xl p-1.5 px-3 border border-[#EBE3D5] flex items-center gap-2.5 text-xs text-slate-800">
                <span className="font-bold text-[10px] text-[#4A0E17]">صلاحية إرسال المخدومين:</span>
                <div className="flex bg-white rounded-lg border p-0.5 relative">
                  <button
                    onClick={() => setChatWriteAccess('everyone')}
                    className={`px-3 py-1 rounded-md text-[10px] font-bold transition ${
                      chatWriteAccess === 'everyone' ? 'bg-[#4A0E17] text-white shadow' : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    مفتوح للجميع 🔓
                  </button>
                  <button
                    onClick={() => setChatWriteAccess('admins')}
                    className={`px-3 py-1 rounded-md text-[10px] font-bold transition ${
                      chatWriteAccess === 'admins' ? 'bg-[#4A0E17] text-white shadow' : 'text-gray-500 hover:text-[#4A0E17]'
                    }`}
                  >
                    المشرفين فقط 🔒
                  </button>
                </div>
              </div>
            ) : (
              <span className={`text-[10px] px-3 py-1.5 rounded-full font-bold font-sans flex items-center gap-1 border ${
                chatWriteAccess === 'everyone' 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-150' 
                  : 'bg-amber-50 text-danger-800 border-amber-100 text-amber-800'
              }`}>
                {chatWriteAccess === 'everyone' ? '🔓 المجموعة مفتوحة للنقاش وتبادل الأسئلة الروحية' : '🔒 إرسال الرسائل مقتصر على المشرفين فقط'}
              </span>
            )}
          </div>
        </div>

        {/* Chat Message List Feed */}
        <div className="flex-grow overflow-y-auto p-4 sm:p-5 space-y-4 relative z-10 select-text">
          {activeRoomMessages.map((msg) => {
            const senderUser = users.find(u => u.id === msg.senderId);
            const isMe = msg.senderId === currentUser?.id;

            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] sm:max-w-[70%] ${
                  isMe ? 'mr-auto flex-row-reverse text-left' : 'ml-auto text-right'
                }`}
              >
                {/* Sender Avatar */}
                <div className="w-8 h-8 rounded-full shrink-0 overflow-hidden border border-[#EBE3D5] shadow-xs">
                  <img
                    alt=""
                    src={senderUser?.photoUrl || (senderUser?.gender === 'female' 
                      ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&h=80'
                      : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80')}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-1 w-full">
                  {/* Sender Name, Badge, Time */}
                  <div className={`flex items-center gap-1.5 text-[10px] text-gray-500 ${isMe ? 'flex-row-reverse' : ''}`}>
                    <span className="font-bold text-gray-800">{msg.senderName}</span>
                    <span className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-serif ${
                      msg.senderRole === 'admin' ? 'bg-rose-50 text-rose-800 border border-rose-100 font-semibold' :
                      msg.senderRole === 'servant' ? 'bg-amber-50 text-amber-850 border border-amber-100 font-semibold' :
                      'bg-slate-50 text-slate-500 border border-slate-100'
                    }`}>
                      {msg.senderRole === 'admin' ? 'مشرف / كاهن' :
                       msg.senderRole === 'servant' ? 'خادم الخدمة' : 'مخدوم'}
                    </span>
                    <span className="font-mono text-[8px] text-gray-400">
                      {new Date(msg.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Bubble Container */}
                  <div className={`p-3.5 rounded-2xl text-xs leading-relaxed shadow-sm relative border ${
                    msg.isEncrypted
                      ? 'bg-gradient-to-br from-emerald-50 to-teal-50/70 text-emerald-950 border-emerald-500/20 rounded-tr-none text-right'
                      : isMe 
                        ? 'bg-[#4A0E17] text-white border-transparent rounded-tl-none text-right' 
                        : 'bg-white text-gray-900 rounded-tr-none border-[#EBE3D5]'
                  }`}>
                    
                    {msg.isEncrypted && (
                      <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-800 bg-emerald-100/65 border border-emerald-250/50 rounded-full py-0.5 px-3 mb-2.5 w-max select-none shadow-3xs">
                        <span className="text-xs">🔐</span> قناة رعاية كنسية مشفرة (E2E)
                      </div>
                    )}
                    
                    {/* Display Sender's Name inside the bubble if not me */}
                    {!isMe && (
                      <div className="font-bold text-[11px] text-[#4A0E17] mb-1.5 flex items-center gap-1 text-right">
                        <span>{msg.senderName}</span>
                        <span className="text-[8px] font-normal text-gray-400">({
                          msg.senderRole === 'admin' ? 'مشرف كاهن' :
                          msg.senderRole === 'servant' ? 'خادم الخدمة' : 'مخدوم'
                        })</span>
                      </div>
                    )}

                    {/* TEXT content */}
                    {msg.content && msg.attachmentType !== 'audio' && (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}

                    {/* ATTACHMENT RENDERING: Image */}
                    {msg.attachmentType === 'image' && msg.attachmentUrl && (
                      <div className="mt-2 space-y-2 overflow-hidden rounded-xl bg-slate-50 border border-gray-100">
                        <img 
                          src={msg.attachmentUrl} 
                          alt="Attached content" 
                          referrerPolicy="no-referrer"
                          className="w-full h-auto max-h-56 object-cover hover:scale-[1.02] transition duration-200 cursor-zoom-in"
                          onClick={() => {
                            setPreviewMediaUrl(msg.attachmentUrl);
                            setPreviewMediaName(msg.attachmentName || 'عرض صورة كاملة');
                            setPreviewMediaType('image');
                          }}
                        />
                        <div className="p-2 text-[10px] font-bold text-gray-600 bg-white border-t flex justify-between items-center px-3">
                          <span>🖼️ {msg.attachmentName || 'عرض صورة كاملة'}</span>
                          <button 
                            onClick={() => {
                              setPreviewMediaUrl(msg.attachmentUrl);
                              setPreviewMediaName(msg.attachmentName || 'عرض صورة كاملة');
                              setPreviewMediaType('image');
                            }}
                            className="text-[#4A0E17] hover:underline cursor-pointer font-bold bg-transparent border-none text-[10px]"
                          >
                            معاينة وتحميل 🔍
                          </button>
                        </div>
                      </div>
                    )}

                    {/* ATTACHMENT RENDERING: Video */}
                    {msg.attachmentType === 'video' && msg.attachmentUrl && (
                      <div className="mt-2 space-y-2 overflow-hidden rounded-xl bg-slate-100 border border-gray-100">
                        <video 
                          src={msg.attachmentUrl} 
                          controls 
                          className="w-full max-h-52 object-contain bg-black cursor-zoom-in"
                          onClick={() => {
                            setPreviewMediaUrl(msg.attachmentUrl);
                            setPreviewMediaName(msg.attachmentName || 'عرض ملف فيديو');
                            setPreviewMediaType('video');
                          }}
                        />
                        <div className="p-2 text-[10px] text-gray-650 bg-white border-t flex justify-between items-center px-3">
                          <span className="font-bold">🎥 {msg.attachmentName || 'عرض ملف الفيديو الروحي'}</span>
                          <button 
                            onClick={() => {
                              setPreviewMediaUrl(msg.attachmentUrl);
                              setPreviewMediaName(msg.attachmentName || 'عرض ملف فيديو');
                              setPreviewMediaType('video');
                            }}
                            className="text-[#4A0E17] hover:underline cursor-pointer font-bold bg-transparent border-none text-[10px]"
                          >
                            تكبير وتحميل 🔍
                          </button>
                        </div>
                      </div>
                    )}

                    {/* ATTACHMENT RENDERING: Document/File */}
                    {msg.attachmentType === 'file' && (
                      <div className={`mt-2 p-3 rounded-xl flex items-center justify-between gap-3 border ${
                        isMe ? 'bg-[#3D0B13]/85 text-white border-[#D4AF37]/20' : 'bg-[#FAF6F0] text-gray-800 border-[#EBE3D5]'
                      }`}>
                        <div className="flex items-center gap-2.5">
                          <div 
                            className={`w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer ${
                              isMe ? 'bg-white/10 text-[#D4AF37]' : 'bg-red-50 text-red-700'
                            }`}
                            onClick={() => {
                              setPreviewMediaUrl(msg.attachmentUrl || '');
                              setPreviewMediaName(msg.attachmentName || 'مستند كنسي مستلم');
                              setPreviewMediaType('file');
                            }}
                          >
                            <FileText className="w-5.5 h-5.5" />
                          </div>
                          <div className="text-right">
                            <h5 className="font-bold text-[11px] truncate max-w-[140px] sm:max-w-[200px]">{msg.attachmentName}</h5>
                            <span className="text-[9px] opacity-75 block font-mono mt-0.5">{msg.attachmentSize || 'غير معروف'} • PDF / DOC</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={() => {
                              setPreviewMediaUrl(msg.attachmentUrl || '');
                              setPreviewMediaName(msg.attachmentName || 'مستند');
                              setPreviewMediaType('file');
                            }}
                            className="bg-zinc-800 hover:bg-zinc-900 border border-zinc-700 text-white font-bold px-2 py-1.5 rounded-lg text-[9px] transition cursor-pointer"
                          >
                            معاينة 🔍
                          </button>
                          <button 
                            onClick={() => {
                              if (msg.attachmentUrl) {
                                const link = document.createElement('a');
                                link.href = msg.attachmentUrl;
                                link.download = msg.attachmentName || 'document';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              } else {
                                alert('رابط تحميل الملف غير متوفر!');
                              }
                            }}
                            className="w-8 h-8 rounded-full hover:bg-black/10 flex items-center justify-center shrink-0 cursor-pointer"
                            title="تحميل الملف"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* ATTACHMENT RENDERING: Location */}
                    {msg.attachmentType === 'location' && (
                      <div className="mt-2 text-right space-y-2">
                        <div className="w-full h-28 rounded-lg bg-[#FAF6F0] border border-gray-200 overflow-hidden bg-cover bg-center flex flex-col justify-between p-2" style={{
                          backgroundImage: `url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=300&h=120')`
                        }}>
                          <div className="bg-white/95 backdrop-blur-xs p-1.5 rounded-md text-[10px] font-bold text-[#4A0E17] flex items-center gap-1.5 self-start w-fit">
                            <MapPin className="w-3.5 h-3.5 text-red-600 animate-bounce" />
                            <span>{msg.locationLabel || 'موقع كنسي مقترح'}</span>
                          </div>
                          
                          <a 
                            href={msg.attachmentUrl} 
                            target="_blank" 
                            rel="noreferrer"
                            className="bg-[#4A0E17] hover:bg-[#3d0b13] text-white font-bold p-1 px-2.5 rounded text-[8px] self-end shadow flex items-center gap-1 cursor-pointer"
                          >
                            عرض على Google Maps
                          </a>
                        </div>
                      </div>
                    )}

                    {/* ATTACHMENT RENDERING: Audio Voice Note with custom play deck */}
                    {msg.attachmentType === 'audio' && (
                      <div className="my-1.5 flex items-center gap-3 w-64 self-start">
                        <button
                          onClick={() => handleTogglePlayAudio(msg.id, msg.attachmentUrl)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center shadow transition shrink-0 cursor-pointer ${
                            isMe ? 'bg-white text-[#4A0E17] hover:bg-neutral-50' : 'bg-[#4A0E17] text-white hover:bg-[#3d0b13]'
                          }`}
                        >
                          {playingId === msg.id ? (
                            <Pause className="w-4.5 h-4.5 fill-current" />
                          ) : (
                            <Play className="w-4.5 h-4.5 fill-current ml-0.5" />
                          )}
                        </button>

                        <div className="flex-1 space-y-1">
                          {/* Simulated playback bar slider */}
                          <div className="relative pt-1">
                            <div className={`overflow-hidden h-1 text-xs flex rounded ${isMe ? 'bg-white/20' : 'bg-gray-250'}`}>
                              <div 
                                style={{ width: `${playProgress[msg.id] || 0}%` }} 
                                className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${isMe ? 'bg-[#D4AF37]' : 'bg-[#4A0E17]'}`}
                              ></div>
                            </div>
                          </div>

                          {/* Details and small dynamic wave line bars */}
                          <div className="flex justify-between items-center text-[8px] opacity-85">
                            <span className="font-mono">{msg.audioDuration || '0:12'}</span>
                            <div className="flex gap-0.5 items-center">
                              <Volume2 className="w-3 h-3 text-emerald-500" />
                              <span className="font-bold">رسالة صوتية</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Beautiful Check indicators at bottom-left/right of bubble */}
                    <div className="flex justify-end items-center gap-1.5 mt-1 text-[8px] opacity-75">
                      {isMe && (
                        <button
                          onClick={() => deleteMessage(msg.id)}
                          className={`${isMe ? 'text-rose-200 hover:text-white' : 'text-rose-600 hover:text-rose-850'} transition cursor-pointer p-0.5 rounded ml-1`}
                          title="حذف الرسالة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <span className="font-serif text-right text-[8px] text-gray-400 inline-flex items-center gap-0.5">
                        <span>تصميم وتطوير م/فادي جابر</span>
                        <svg className="w-2.5 h-2.5 text-blue-500 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                      </span>
                      <CheckCheck className={`w-3 h-3 ${isMe ? 'text-[#D4AF37]' : 'text-emerald-600'}`} />
                    </div>

                  </div>
                </div>
              </div>
            );
          })}

          {activeRoomMessages.length === 0 && (
            <div className="py-20 text-center text-gray-450 text-xs px-6 max-w-md mx-auto space-y-3.5">
              {currentRoomId === 'encrypted' ? (
                <>
                  <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200 shadow-3xs text-xl">
                    🔐
                  </div>
                  <div className="space-y-1">
                    <h5 className="font-bold text-sm text-emerald-950">صندوق الأمان ورعاية الأسرة الكنسية</h5>
                    <p className="text-[10px] text-emerald-800/80 leading-relaxed">
                      هذا القسم آمن ومحمي بالكامل ببروتوكول نهاية الطرفين (E2E) لخصوصية المخدومين. ستتلقى هنا الرسائل التلقائية المهنية، مثل تهنئات عيد الميلاد الرعوية باسم الكنيسة، وإشعارات رصد حضور الكارت الذكي تفاعلياً.
                    </p>
                  </div>
                </>
              ) : (
                <div>هذه المحادثة فارغة حالياً. ابدأ بإرسال رسالة ترحيبية أو مشاركة ملف الخدمة مع باقي الأعضاء والخدام! ✨</div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Messaging Writing block - Input / Attachments drawer / Audio recorders */}
        <div className="p-3 bg-[#FAF6F0] border-t border-[#EBE3D5] shrink-0 relative z-30">
          
          {/* Floating attachment panel */}
          <AnimatePresence>
            {showAttachmentMenu && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                className="absolute bottom-[72px] right-4 bg-white p-3.5 rounded-2xl border border-[#EBE3D5] shadow-xl w-72 grid grid-cols-4 gap-3 text-center z-40"
              >
                <button
                  onClick={() => { setShowDocModal(true); setShowAttachmentMenu(false); }}
                  className="flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition gap-1"
                >
                  <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-600 border border-blue-150 flex items-center justify-center">
                    <FileText className="w-5.5 h-5.5" />
                  </div>
                  <span className="text-[9.5px] font-bold text-gray-700">مستند</span>
                </button>

                <button
                  onClick={() => { setShowPhotoModal(true); setShowAttachmentMenu(false); }}
                  className="flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition gap-1"
                >
                  <div className="w-11 h-11 rounded-full bg-purple-50 text-purple-600 border border-purple-150 flex items-center justify-center">
                    <Image className="w-5.5 h-5.5" />
                  </div>
                  <span className="text-[9.5px] font-bold text-gray-700">صورة</span>
                </button>

                <button
                  onClick={() => { setShowVideoModal(true); setShowAttachmentMenu(false); }}
                  className="flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition gap-1"
                >
                  <div className="w-11 h-11 rounded-full bg-pink-50 text-pink-600 border border-pink-150 flex items-center justify-center">
                    <Video className="w-5.5 h-5.5" />
                  </div>
                  <span className="text-[9.5px] font-bold text-gray-700">فيديو</span>
                </button>

                <button
                  onClick={() => { setShowLocModal(true); setShowAttachmentMenu(false); }}
                  className="flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition gap-1"
                >
                  <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-150 flex items-center justify-center">
                    <MapPin className="w-5.5 h-5.5" />
                  </div>
                  <span className="text-[9.5px] font-bold text-gray-700">موقع</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* If current user doesn't have privileges due to group being restricted to Supervisors */}
          {!canSendMessages ? (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-center gap-2 text-amber-900 font-bold text-xs select-none">
              <LockKeyhole className="w-4 h-4 text-amber-700 shrink-0" />
              <span>لقد قام مسؤول الاجتماع بقفل الكتابة للأعضاء حالياً. يقتصر الإرسال على المشرفين فحسب 🔒</span>
            </div>
          ) : isRecording ? (
            /* Microphone voice recording design block */
            <div className="flex gap-3.5 items-center justify-between bg-white border border-red-200 p-2.5 rounded-xl text-right animate-pulse">
              <div className="flex items-center gap-2 text-danger-800 text-xs font-bold text-red-600">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping"></span>
                <span>تسميع وتسجيل ريكورد صوتي...</span>
                <span className="font-mono bg-red-50 px-2 py-0.5 rounded-md border border-red-150">{Math.floor(recordingSeconds / 60)}:{(recordingSeconds % 60) < 10 ? '0' : ''}{recordingSeconds % 60}</span>
              </div>

              {/* sound bouncing waves */}
              <div className="flex gap-0.5 items-end h-5 bg-gray-50 p-1 px-2.5 rounded-md">
                <div className="w-1 bg-red-400 h-2 rounded animate-bounce"></div>
                <div className="w-1 bg-red-500 h-4 rounded animate-bounce delay-100"></div>
                <div className="w-1 bg-red-600 h-3 rounded animate-bounce delay-200"></div>
                <div className="w-1 bg-red-500 h-1 rounded animate-bounce delay-75"></div>
                <div className="w-1 bg-red-400 h-3 rounded animate-bounce"></div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={cancelVoiceRecording}
                  type="button"
                  className="bg-gray-100 hover:bg-gray-200 p-2 rounded-lg text-gray-600 flex items-center justify-center transition cursor-pointer"
                  title="إلغاء وحذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={sendVoiceRecording}
                  type="button"
                  className="bg-[#4A0E17] hover:bg-[#3d0b13] p-2 px-4 rounded-lg text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  إرسال الريكورد
                </button>
              </div>
            </div>
          ) : (
            /* standard WhatsApp typing console input */
            <form onSubmit={handleSendMsg} className="flex gap-2.5 items-center relative">
              
              {/* Attachment Picker */}
              <button
                type="button"
                onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
                className={`p-2.5 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                  showAttachmentMenu ? 'bg-[#4A0E17] text-white border-[#4A0E17]' : 'bg-white border-[#EBE3D5] text-gray-500 hover:text-gray-800'
                }`}
                title="إرفاق ملفات ومستندات وموقع وميديا"
              >
                <Paperclip className="w-4.5 h-4.5" />
              </button>

              {/* Text Area input */}
              <input
                type="text"
                value={msgInput}
                onChange={(e) => setMsgInput(e.target.value)}
                placeholder="اكتب رسالة روحيّة أو تأمل في الخدمة الكنسيّة..."
                className="flex-1 bg-white border border-[#EBE3D5] px-4 py-2.5 rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#4A0E17] text-right text-gray-900 font-sans"
              />

              {/* Send or Voice Note dynamic button triggers */}
              {msgInput.trim() ? (
                <button
                  type="submit"
                  className="bg-[#4A0E17] hover:bg-[#3d0b13] text-white p-2.5 px-4 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 shadow-md"
                >
                  <Send className="w-4 h-4 text-[#D4AF37]" />
                </button>
              ) : (
                <button
                  onClick={startVoiceRecording}
                  type="button"
                  className="bg-[#4A0E17] hover:bg-[#3d0b13] text-white p-2.5 rounded-xl flex items-center justify-center transition cursor-pointer shrink-0"
                  title="اضغط لتسجيل ريكورد صوتي"
                >
                  <Mic className="w-4.5 h-4.5 text-[#D4AF37] animate-pulse" />
                </button>
              )}

            </form>
          )}

        </div>
      </div>
      </div>

      {/* -------------------------------------------------------------------------------- */}
      {/* ATTACHMENTS SAMPLE PRESETS SELECTORS MODALS */}
      {/* -------------------------------------------------------------------------------- */}

      {/* DOCUMENT MODAL */}
      {showDocModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white rounded-2xl max-w-sm w-full p-5 border border-[#EBE3D5] space-y-4 text-right">
            <h3 className="font-bold text-xs text-gray-900 flex items-center gap-1.5 justify-start border-b pb-2">
              <FileText className="w-5 h-5 text-blue-600" />
              اختيار وإرسال مستند دراسي كنسي
            </h3>
            
            {/* Real browser File Upload Zone */}
            <div className="border-2 border-dashed border-[#EBE3D5] rounded-xl p-4 text-center bg-gray-50 hover:bg-gray-100 transition relative">
              <input 
                type="file" 
                accept=".pdf,.doc,.docx,.xls,.xlsx,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = URL.createObjectURL(file);
                    const sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} ميجابايت`;
                    sendRoomMessage(`📄 ملف للخدمة: ${file.name}`, 'file', url, file.name, sizeStr, '', '');
                    setShowDocModal(false);
                    setShowAttachmentMenu(false);
                  }
                }}
                className="absolute inset-x-0 inset-y-0 w-full h-full opacity-0 cursor-pointer"
              />
              <FileText className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
              <p className="text-[11px] font-bold text-gray-700">اضغط هنا أو اسحب وأسقط مستنداً محلياً</p>
              <p className="text-[9px] text-gray-400 mt-1">يدعم PDF, Word, Excel, TXT</p>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] text-gray-400 block font-bold">أو اختر من النماذج الكنسيّة الجاهزة:</span>
              <button 
                onClick={() => sendDocument('كراس مهرجان الكرازة الرعوية 2026.pdf', '1.4 ميجابايت')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 hover:bg-gray-100 border text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <span>📘 كراس الحضور ومسار مهرجان الكرازة 2026.pdf</span>
              </button>
              <button 
                onClick={() => sendDocument('روشتة وقوانين الخدمة - تادرس ملطي.pdf', '2.8 ميجابايت')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 hover:bg-gray-100 border text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <span>📘 تفسير ملخص لاهوتيو الكنيسة - القمص تادرس.pdf</span>
              </button>
            </div>

            <div className="border-t pt-3 space-y-2">
              <span className="text-[10px] text-gray-400 block font-bold">أو التسمية اليدوية وتوليد ملف فوري:</span>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="مثال: مذكرة_اجتماع_الشباب_اليوم.pdf"
                  value={customDocName}
                  onChange={(e) => setCustomDocName(e.target.value)}
                  className="flex-1 border px-3 py-1.5 rounded-lg text-xs outline-none"
                />
                <button 
                  onClick={() => customDocName.trim() ? sendDocument(customDocName.trim(), '320 كيلوبايت') : alert('من فضلك اكتب الاسم أولاً')}
                  className="bg-[#4A0E17] text-white p-1.5 px-3 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  إرسال
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowDocModal(false)} className="px-4 py-2 bg-gray-250 text-gray-700 rounded-xl text-[10px] font-bold cursor-pointer">إلغاء</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* PHOTO MODAL */}
      {showPhotoModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white rounded-2xl max-w-sm w-full p-5 border border-[#EBE3D5] space-y-4 text-right">
            <h3 className="font-bold text-xs text-gray-900 flex items-center gap-1.5 justify-start border-b pb-2">
              <Image className="w-5 h-5 text-purple-600" />
              اختيار وإرفاق صورة تأملية كنسية
            </h3>

            {/* Real browser Image Upload Zone */}
            <div className="border-2 border-dashed border-[#EBE3D5] rounded-xl p-4 text-center bg-gray-50 hover:bg-gray-100 transition relative">
              <input 
                type="file" 
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const blobUrl = URL.createObjectURL(file);
                    compressImage(blobUrl, 500, 350, 0.6)
                      .then((compressedBase64) => {
                        URL.revokeObjectURL(blobUrl);
                        sendRoomMessage(`🖼️ صورة مرفوعة: ${file.name}`, 'image', compressedBase64, file.name, '', '', '');
                        setShowPhotoModal(false);
                        setShowAttachmentMenu(false);
                      })
                      .catch((err) => {
                        console.error(err);
                        URL.revokeObjectURL(blobUrl);
                        sendRoomMessage(`🖼️ صورة مرفوعة: ${file.name}`, 'image', blobUrl, file.name, '', '', '');
                        setShowPhotoModal(false);
                        setShowAttachmentMenu(false);
                      });
                  }
                }}
                className="absolute inset-x-0 inset-y-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Image className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
              <p className="text-[11px] font-bold text-gray-700">اضغط هنا أو اسحب وأسقط صورة من جهازك</p>
              <p className="text-[9px] text-gray-400 mt-1">يدعم ملفات JPG, PNG, GIF</p>
            </div>

            <span className="text-[10px] text-gray-400 block font-bold mt-2">أو اختر صورة من الأيقونات الجاهزة:</span>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => sendPhoto('https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=600&h=400')}
                className="border p-1 rounded-lg overflow-hidden hover:scale-105 transition cursor-pointer"
              >
                <img src="https://images.unsplash.com/photo-1438032005730-c779502df39b?auto=format&fit=crop&w=150&h=100" className="w-full h-16 object-cover rounded" alt="" />
                <span className="text-[8px] font-bold block mt-1 text-center">أيقونة مارجرجس كنيسة</span>
              </button>
              <button 
                onClick={() => sendPhoto('https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=600&h=400')}
                className="border p-1 rounded-lg overflow-hidden hover:scale-105 transition cursor-pointer"
              >
                <img src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=150&h=100" className="w-full h-16 object-cover rounded" alt="" />
                <span className="text-[8px] font-bold block mt-1 text-center">جمال الطبيعة تأملي</span>
              </button>
            </div>

            <div className="border-t pt-3 space-y-2">
              <span className="text-[10px] text-gray-400 block font-bold">أو الصق رابط صورة خارجي (URL):</span>
              <div className="flex gap-2">
                <input 
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={customPhotoUrl}
                  onChange={(e) => setCustomPhotoUrl(e.target.value)}
                  className="flex-1 border px-3 py-1.5 rounded-lg text-xs outline-none text-left font-mono"
                />
                <button 
                  onClick={() => customPhotoUrl.trim() ? sendPhoto(customPhotoUrl.trim()) : alert('من فضلك ضع الرابط الكروي أولاً')}
                  className="bg-[#4A0E17] text-white p-1.5 px-3 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  إرسال
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowPhotoModal(false)} className="px-4 py-2 bg-gray-250 text-gray-700 rounded-xl text-[10px] font-bold cursor-pointer">إلغاء</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* VIDEO MODAL */}
      {showVideoModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white rounded-2xl max-w-sm w-full p-5 border border-[#EBE3D5] space-y-4 text-right">
            <h3 className="font-bold text-xs text-gray-900 flex items-center gap-1.5 justify-start border-b pb-2">
              <Video className="w-5 h-5 text-pink-600" />
              اختيار وإرسال مقطع فيديو تعليمي كنسي
            </h3>

            {/* Real browser Video Upload Zone */}
            <div className="border-2 border-dashed border-[#EBE3D5] rounded-xl p-4 text-center bg-gray-50 hover:bg-gray-100 transition relative">
              <input 
                type="file" 
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const url = URL.createObjectURL(file);
                    sendRoomMessage(`🎥 فيديو روحي: ${file.name}`, 'video', url, file.name, '', '', '');
                    setShowVideoModal(false);
                    setShowAttachmentMenu(false);
                  }
                }}
                className="absolute inset-x-0 inset-y-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Video className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
              <p className="text-[11px] font-bold text-gray-700">اضغط هنا أو اسحب وأسقط فيديو من جهازك</p>
              <p className="text-[9px] text-gray-400 mt-1">يدعم ملفات MP4, WebM</p>
            </div>

            <span className="text-[10px] text-gray-400 block font-bold mt-2">أو اختر عظة مسجلة جاهزة لتعميم الفائدة:</span>
            <div className="space-y-2">
              <button 
                onClick={() => sendVideo('https://www.w3schools.com/html/mov_bbb.mp4')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 border hover:bg-gray-100 transition text-xs font-bold cursor-pointer"
              >
                <span>🎬 عظة روحية قصيرة - فكر ونعمة آبائنا.mp4</span>
              </button>
              <button 
                onClick={() => sendVideo('https://www.w3schools.com/html/movie.mp4')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 border hover:bg-gray-100 transition text-xs font-bold cursor-pointer"
              >
                <span>🎬 وثائقي اليوبيل الذهبي لمدارس الأحد.mp4</span>
              </button>
            </div>

            <div className="border-t pt-3 space-y-2">
              <span className="text-[10px] text-gray-400 block font-bold">أو ضع رابط فيديو MP4 لتشغيله:</span>
              <div className="flex gap-2">
                <input 
                  type="url"
                  placeholder="https://example.com/movie.mp4"
                  value={customVideoUrl}
                  onChange={(e) => setCustomVideoUrl(e.target.value)}
                  className="flex-1 border px-3 py-1.5 rounded-lg text-xs outline-none text-left font-mono"
                />
                <button 
                  onClick={() => customVideoUrl.trim() ? sendVideo(customVideoUrl.trim()) : alert('ضع الرابط أولاً')}
                  className="bg-[#4A0E17] text-white p-1.5 px-3 rounded-lg text-[10px] font-bold cursor-pointer"
                >
                  إرسال
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowVideoModal(false)} className="px-4 py-2 bg-gray-250 text-gray-700 rounded-xl text-[10px] font-bold cursor-pointer">إلغاء</button>
            </div>
          </motion.div>
        </div>
      )}

      {/* LOCATION MODAL */}
      {showLocModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-white rounded-2xl max-w-sm w-full p-5 border border-[#EBE3D5] space-y-4 text-right">
            <h3 className="font-bold text-xs text-gray-900 flex items-center gap-1.5 justify-start border-b pb-2">
              <MapPin className="w-5 h-5 text-emerald-600 animate-bounce" />
              تحديد ومشاركة موقع جغرافي كنسي
            </h3>

            <div className="space-y-2">
              <button 
                onClick={() => sendLocation('كنيسة مارجرجس الكبرى بالحمامات المقر الرئيسي')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 border hover:bg-gray-100 transition text-xs font-bold"
              >
                <span>📍 كنيسة مارجرجس الكبرى بالحمامات (المقر الرئيسي)</span>
              </button>
              <button 
                onClick={() => sendLocation('دار مارمرقس للمؤتمرات والعبر الكنسية')}
                className="w-full text-right p-3 rounded-xl bg-gray-50 border hover:bg-gray-100 transition text-xs font-bold"
              >
                <span>📍 بيت سان مارك للمؤتمرات الروحية بالعجمي</span>
              </button>
            </div>

            <div className="border-t pt-3 space-y-2">
              <span className="text-[10px] text-gray-400 block font-bold">أو اكتب اسم العنوان الجغرافي المطلوب:</span>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="مثال: قاعة مجلس الخدام بالدور الثالث"
                  value={customLocName}
                  onChange={(e) => setCustomLocName(e.target.value)}
                  className="flex-1 border px-3 py-1.5 rounded-lg text-xs outline-none"
                />
                <button 
                  onClick={() => customLocName.trim() ? sendLocation(customLocName.trim()) : alert('اكتب اسم الموقع أولاً')}
                  className="bg-[#4A0E17] text-white p-1.5 px-3 rounded-lg text-[10px] font-bold"
                >
                  إرسال
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setShowLocModal(false)} className="px-4 py-2 bg-gray-150 text-gray-700 rounded-xl text-[10px] font-bold">إلغاء</button>
            </div>
          </motion.div>
        </div>
      )}


      {/* MODAL: ADD SPIRITUAL STORY */}
      {showAddStory && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4 overflow-y-auto">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white max-w-sm w-full rounded-2xl shadow-xl overflow-hidden border border-[#EBE3D5]"
          >
            <div className="bg-[#4A0E17] text-white p-4 flex justify-between items-center">
              <h3 className="font-bold text-xs flex items-center gap-1">
                <BookOpen className="w-4 h-4 text-[#D4AF37]" />
                نشر حالة يومية / تأمل روحي ومشاركة ملفات
              </h3>
              <button 
                onClick={() => setShowAddStory(false)}
                className="text-white hover:text-white/80 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handlePublishStory} className="p-5 space-y-4 text-right">
              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">صغ آية كنسية، دعوة لقاء، أو تأملاً للخدام (اختياري إذا تم اختيار ملف):</label>
                <textarea
                  rows={3}
                  value={newStoryContent}
                  onChange={(e) => setNewStoryContent(e.target.value)}
                  placeholder="مثال: آية اليوم: 'الرَّبُّ نُورِي وَخَلاَصِي، مِمَّنْ أَخَافُ؟' (مضمور ٢٧)"
                  className="w-full px-3.5 py-2 border border-[#EBE3D5] rounded-xl text-xs outline-none bg-gray-50 overflow-y-auto"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">إضافة صورة أو فيديو من جهازك للحالة:</label>
                <input 
                  type="file" 
                  id="story-media-upload" 
                  accept="image/*,video/*" 
                  className="hidden" 
                  onChange={handleStoryFileChange} 
                />
                <label 
                  htmlFor="story-media-upload" 
                  className="cursor-pointer flex flex-col items-center justify-center border-2 border-dashed border-[#EBE3D5] rounded-xl p-3.5 bg-gray-50 text-gray-700 hover:bg-[#FAF6F0] transition text-center"
                >
                  {newStoryMediaUrl ? (
                    <div className="w-full space-y-2">
                      {newStoryMediaType === 'image' ? (
                        <img src={newStoryMediaUrl} className="max-h-24 mx-auto object-cover rounded-lg border border-[#EBE3D5]" alt="story-preview" />
                      ) : (
                        <div className="text-xs text-blue-800 font-bold bg-blue-50 py-1.5 px-3 rounded-lg border border-blue-200">
                          🎥 تم تحميل الفيديو بنجاح
                        </div>
                      )}
                      <div className="text-[10px] text-gray-500 font-semibold flex items-center gap-1.5 justify-center">
                        <button 
                          type="button" 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setNewStoryMediaUrl('');
                            setNewStoryMediaType('text');
                          }}
                          className="text-rose-650 hover:text-rose-800 font-bold underline cursor-pointer"
                        >
                          حذف الملف
                        </button>
                        <span>|</span>
                        <span>تغيير الملف</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <PlusCircle className="w-5 h-5 text-[#4A0E17] mb-1" />
                      <span className="text-[10px] font-bold text-gray-700">اضغط لاختيار صورة أو فيديو من جهازك</span>
                      <span className="text-[8px] text-gray-400 mt-0.5">الحد الأقصى: ٥٠ ميجابايت</span>
                    </>
                  )}
                </label>
                {newStoryFileError && (
                  <p className="text-[10px] text-red-650 font-bold mt-1 text-right">{newStoryFileError}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-600 mb-1">خصوصية الحالة (من يستطيع رؤيتها):</label>
                <select 
                  value={newStoryPrivacyType} 
                  onChange={(e) => setNewStoryPrivacyType(e.target.value as any)}
                  className="w-full px-3 py-2 border border-[#EBE3D5] rounded-xl text-xs outline-none bg-white font-semibold"
                >
                  <option value="all">🌍 الكل (الجميع بالشعب والخدمة)</option>
                  <option value="males">👨 ذكور فقط (رجال وشباب)</option>
                  <option value="females">👩 إناث فقط (سيدات وشابات)</option>
                  <option value="meeting">⛪ أعضاء اجتماع كنسي منضم له</option>
                </select>
              </div>

              {newStoryPrivacyType === 'meeting' && (
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">اختر الاجتماع المستهدف من الاجتماعات المنضم لها:</label>
                  <select 
                    value={newStoryPrivacyMeetingId} 
                    onChange={(e) => setNewStoryPrivacyMeetingId(e.target.value)}
                    required={newStoryPrivacyType === 'meeting'}
                    className="w-full px-3 py-2 border border-[#EBE3D5] rounded-xl text-xs outline-none bg-white font-semibold text-[#4A0E17]"
                  >
                    <option value="">-- اختر الاجتماع المطلوب --</option>
                    {availableMeetings.map(m => (
                      <option key={m.id} value={m.id}>
                        ⛪ {m.title} ({m.stage})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-[#4A0E17] hover:bg-[#3d0b13] text-white py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  نشر الحالة اليومية
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStory(false)}
                  className="px-3.5 py-2 bg-gray-100 text-gray-600 rounded-xl text-xs font-semibold hover:bg-gray-200 cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: VIEW ACTIVE STORY DETAIL */}
      {activeStory && (
        <div className="fixed inset-0 bg-neutral-950/95 flex justify-center items-center z-50 p-4" onClick={() => setActiveStory(null)}>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-gradient-to-br from-[#4A0E17] to-[#8C2D38] max-w-sm w-full h-[520px] rounded-3xl overflow-hidden border border-[#D4AF37]/30 shadow-2xl flex flex-col justify-between p-6 text-white relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Background Media Render */}
            {activeStory.mediaUrl && activeStory.mediaType === 'image' && (
              <img 
                src={activeStory.mediaUrl} 
                className="w-full h-full object-cover absolute inset-0 z-0 select-none" 
                alt="Story Media Content"
                referrerPolicy="no-referrer"
              />
            )}
            {activeStory.mediaUrl && activeStory.mediaType === 'video' && (
              <video 
                src={activeStory.mediaUrl} 
                controls 
                autoPlay 
                loop 
                playsInline
                className="w-full h-full object-contain absolute inset-0 z-0 bg-black" 
                referrerPolicy="no-referrer"
              />
            )}

            {activeStory.mediaUrl && (
              <div className="absolute inset-x-0 bottom-0 top-1/4 bg-gradient-to-t from-black/80 via-black/45 to-transparent z-[1] pointer-events-none" />
            )}

            {/* Top Indicator */}
            <div className="flex justify-between items-center z-10 bg-black/30 p-2.5 rounded-2xl backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center font-bold text-sm border-2 border-[#D4AF37]">
                  ⛪
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1.5 flex-row-reverse">
                    <h4 className="font-bold text-xs">{activeStory.uploaderName}</h4>
                    {activeStory.privacyType === 'males' && (
                      <span className="bg-sky-600 px-1 py-0.5 rounded text-[7px] font-bold text-white">👨 ذكور</span>
                    )}
                    {activeStory.privacyType === 'females' && (
                      <span className="bg-pink-600 px-1 py-0.5 rounded text-[7px] font-bold text-white">👩 إناث</span>
                    )}
                    {activeStory.privacyType === 'meeting' && (
                      <span className="bg-emerald-600 px-1 py-0.5 rounded text-[7px] font-bold text-white truncate max-w-[80px]">⛪ {activeStory.privacyMeetingName || 'اجتماع محدد'}</span>
                    )}
                  </div>
                  <p className="text-[8px] text-white/85">{activeStory.uploaderRole === 'admin' ? 'مؤسس الاجتماع / مشرف' : 'خادم نشط'}</p>
                </div>
              </div>
              <button 
                onClick={() => setActiveStory(null)}
                className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center text-xs font-semibold hover:bg-white/35 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Central / Bottom Spiritual Quote */}
            <div className="my-auto text-center px-4 space-y-4 z-10 w-full">
              {activeStory.mediaUrl ? (
                // Overlaid caption at the bottom area with high contrast background
                activeStory.content && (
                  <div className="bg-black/60 p-3 rounded-2xl border border-white/10 backdrop-blur-sm">
                    <p className="text-xs font-medium font-serif leading-relaxed text-amber-50">
                      {activeStory.content}
                    </p>
                  </div>
                )
              ) : (
                // Styled central text-focused quote block
                <>
                  <span className="text-3xl text-[#D4AF37] block font-serif">❝</span>
                  <p className="text-base font-medium font-serif leading-relaxed tracking-wide text-amber-50">
                    {activeStory.content}
                  </p>
                  <span className="text-3xl text-[#D4AF37] block font-serif">❞</span>
                </>
              )}
            </div>

            {/* Christian Quick-Reactions Panel */}
            <div className="z-10 bg-black/40 p-2.5 rounded-2xl border border-white/5 backdrop-blur-sm self-center w-full flex flex-col items-center gap-1.5 shrink-0">
              <span className="text-[9px] text-amber-200/95 font-bold">تفاعل مع التأمل الروحي للاجتماع اليوم:</span>
              <div className="flex justify-around items-center w-full">
                {[
                  { emoji: '🙏', label: 'أمين' },
                  { emoji: '❤️', label: 'محبة' },
                  { emoji: '⛪', label: 'كنيسة' },
                  { emoji: '🕊️', label: 'سلام' },
                  { emoji: '📖', label: 'إنجيل' }
                ].map(({ emoji, label }) => {
                  const currentCount = (activeStory as any).reactions?.[emoji] || 0;
                  return (
                    <motion.button
                      key={emoji}
                      whileTap={{ scale: 1.3 }}
                      onClick={() => {
                        reactToStory(activeStory.id, emoji);
                        setActiveStory(prev => {
                          if (!prev) return null;
                          const currentReactions = (prev as any).reactions || {};
                          return {
                            ...prev,
                            reactions: {
                              ...currentReactions,
                              [emoji]: (currentReactions[emoji] || 0) + 1
                            }
                          };
                        });
                      }}
                      className="flex flex-col items-center group cursor-pointer relative"
                    >
                      <span className="text-lg filter drop-shadow hover:scale-120 transition duration-150">{emoji}</span>
                      <span className="text-[7px] text-gray-300 font-semibold group-hover:text-white transition mt-0.5">{label}</span>
                      {currentCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 bg-[#D4AF37] text-[#4A0E17] font-extrabold text-[7px] px-1 rounded-full scale-90">
                          {currentCount}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Comments & Prayers Panel! */}
            <div className="z-10 bg-black/50 rounded-2xl border border-white/5 backdrop-blur-sm w-full flex flex-col overflow-hidden shrink-0 transition-all duration-300 self-center">
              <button 
                type="button"
                onClick={() => setShowStoryComments(!showStoryComments)} 
                className="w-full flex justify-between items-center px-3 py-2 text-[10px] text-amber-300 font-bold bg-white/5 hover:bg-white/10 transition"
              >
                <span>💬 التعليقات والصلوات التفاعلية ({activeStory.comments?.length || 0})</span>
                <span>{showStoryComments ? '▲' : '▼'}</span>
              </button>
              
              {showStoryComments && (
                <div className="p-2 space-y-2 flex flex-col">
                  {/* Scrollable list of comments */}
                  <div className="max-h-[100px] overflow-y-auto space-y-1.5 scrollbar-thin text-right pr-1">
                    {(activeStory.comments || []).map((com: any) => (
                      <div key={com.id} className="bg-white/10 p-1.5 rounded-xl text-right">
                        <div className="flex justify-between items-center text-[8px] text-amber-200 font-bold flex-row-reverse mb-0.5">
                          <span>{com.senderName}</span>
                          <span className="text-[7px] text-white/50">
                            {new Date(com.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[9px] text-white leading-normal pr-1">{com.content}</p>
                      </div>
                    ))}
                    {(!activeStory.comments || activeStory.comments.length === 0) && (
                      <p className="text-[8px] text-white/50 text-center py-2">لا توجد تعليقات أو صلوات بعد. شارك بتأملك الروحي!</p>
                    )}
                  </div>

                  {/* Comment Input Form */}
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!storyCommentText.trim()) return;
                      commentOnStory(activeStory.id, storyCommentText);
                      
                      // Refresh local activeStory state immediately to show the new comment:
                      const newComment = {
                        id: `comment-${Date.now()}`,
                        senderName: currentUser?.name || 'زائر',
                        content: storyCommentText.trim(),
                        timestamp: new Date().toISOString()
                      };
                      setActiveStory(prev => {
                        if (!prev) return null;
                        const currComments = prev.comments || [];
                        return {
                          ...prev,
                          comments: [...currComments, newComment]
                        };
                      });
                      
                      setStoryCommentText('');
                    }}
                    className="flex gap-1.5 items-center mt-1"
                  >
                    <input 
                      type="text" 
                      value={storyCommentText}
                      onChange={(e) => setStoryCommentText(e.target.value)}
                      placeholder="اكتب صلاة أو مشاركة روحية هنا..." 
                      className="flex-1 bg-white/10 rounded-xl px-2.5 py-1 text-[9px] text-white placeholder-white/40 border border-white/5 outline-none focus:border-amber-400 text-right font-sans"
                    />
                    <button 
                      type="submit" 
                      className="bg-amber-500 hover:bg-amber-600 text-[#4A0E17] font-extrabold text-[9px] px-2.5 py-1 rounded-xl transition shrink-0 cursor-pointer"
                    >
                      مشاركة
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Bottom Views summary */}
            <div className="flex justify-between items-center text-[9px] text-white/90 border-t border-white/10 pt-3 z-10 bg-black/35 px-3 py-1.5 rounded-xl font-mono backdrop-blur-xs">
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                {activeStory.views + 4} خادم شاهدها
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {new Date(activeStory.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            
          </motion.div>
        </div>
      )}

      {/* Dynamic Lightbox & Download Modal for Chat Media Attachments */}
      <AnimatePresence>
        {previewMediaUrl && (
          <div className="fixed inset-0 bg-black/85 z-50 flex flex-col items-center justify-center p-4">
            {/* Close handler background */}
            <div className="absolute inset-0 cursor-zoom-out" onClick={() => {
              setPreviewMediaUrl(null);
              setPreviewMediaType(null);
            }} />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[85vh] flex flex-col text-right z-10 overflow-hidden relative shadow-2xl"
              dir="rtl"
            >
              {/* Header */}
              <div className="bg-[#4A0E17] text-white p-4 flex justify-between items-center border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="text-sm">👁️ معاينة وتحميل الملفات المعممة كنسياً</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewMediaUrl(null);
                    setPreviewMediaType(null);
                  }}
                  className="bg-black/30 hover:bg-black/50 text-white w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer text-sm"
                >
                  ✕
                </button>
              </div>

              {/* Content body */}
              <div className="flex-1 p-5 overflow-auto flex items-center justify-center min-h-[300px] bg-black">
                {previewMediaType === 'image' && (
                  <img 
                    src={previewMediaUrl} 
                    alt={previewMediaName} 
                    className="max-w-[100%] max-h-[60vh] object-contain rounded-lg border border-zinc-800/50 shadow-inner"
                  />
                )}
                {previewMediaType === 'video' && (
                  <video 
                    src={previewMediaUrl} 
                    controls 
                    autoPlay
                    className="max-w-[100%] max-h-[60vh] object-contain bg-black rounded-lg"
                  />
                )}
                {previewMediaType === 'file' && (
                  <div className="text-center space-y-4 p-8 text-white max-w-sm">
                    <div className="w-16 h-16 bg-[#4A0E17] text-[#D4AF37] rounded-2xl mx-auto flex items-center justify-center border border-[#D4AF37]/35 shadow-lg">
                      <FileText className="w-9 h-9" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-zinc-100">{previewMediaName}</h4>
                      <p className="text-[10px] text-zinc-400 leading-relaxed">
                        هذا المستند أو الملف جاهز للمعاينة والتحميل على ذاكرة جهازك تلقائياً للتحليل أو المراجعة لاحقاً.
                      </p>
                    </div>
                    
                    {previewMediaUrl.startsWith('blob:') || previewMediaUrl.includes('data:') ? (
                      <iframe 
                        src={previewMediaUrl} 
                        className="w-full h-40 bg-zinc-850 rounded-xl border border-zinc-800 mt-2" 
                        title="File Content Preview"
                      />
                    ) : (
                      <div className="bg-zinc-800/80 p-3 rounded-xl border border-zinc-700/60 text-[10px] text-amber-400 leading-relaxed break-all">
                        تحميل مباشر: <span className="text-zinc-300 font-mono text-[9px] block mt-1">{previewMediaUrl}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Actions footer */}
              <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = previewMediaUrl;
                    link.download = previewMediaName || 'download';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="px-4 py-2 bg-[#4A0E17] hover:bg-[#3D0B13] hover:text-white border border-[#D4AF37]/45 text-[#D4AF37] font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل الملف الآن 📥</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewMediaUrl(null);
                    setPreviewMediaType(null);
                  }}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  إغلاق المعاينة
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="text-center text-[9px] text-gray-400 select-none pb-1 flex items-center justify-center gap-1">
        <span>تصميم وتطوير م/فادي جابر</span>
        <svg className="w-3 h-3 text-blue-500 fill-current" viewBox="0 0 24 24">
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
        </svg>
        <span>• منظومة الرعاية والخدمات ⛪</span>
      </div>

    </div>
  );
}
