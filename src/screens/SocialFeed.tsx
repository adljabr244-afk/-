/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { SocialPost, SocialComment, User, ChurchSocialGroup } from '../types';
import { safeLocalStorageSetItem, safeLocalStorageGetItem, safeLocalStorageRemoveItem } from '../utils/safeLocalStorage';

const localStorage = {
  getItem: safeLocalStorageGetItem,
  setItem: safeLocalStorageSetItem,
  removeItem: safeLocalStorageRemoveItem,
  clear: () => { try { window.localStorage.clear(); } catch(e) {} }
};
import { 
  Heart, 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  Globe, 
  Users, 
  Image, 
  Video, 
  Trash2, 
  Edit3, 
  UserPlus, 
  UserCheck, 
  Check, 
  MoreHorizontal, 
  Send, 
  Camera, 
  User as UserIcon,
  Wifi,
  WifiOff,
  Briefcase,
  Church,
  PenTool,
  Bookmark,
  CheckCircle2,
  Flame,
  Download,
  Lock,
  Unlock,
  Settings,
  X,
  Sparkles,
  Eye,
  Maximize,
  Ban,
  Fingerprint,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { compressImage } from '../utils/imageCompressor';
import { processFeaturesFromImageElement } from '../utils/faceBiometrics';

const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '😡'];

export default function SocialFeed() {
  const { 
    currentUser, 
    users, 
    isOnline,
    socialPosts, 
    followingUsers, 
    addSocialPost, 
    editSocialPost, 
    deleteSocialPost, 
    toggleLikePost, 
    reactToPost, 
    addCommentToPost, 
    editCommentOnPost, 
    deleteCommentFromPost, 
    sharePost, 
    toggleFollowUser, 
    isFollowing,
    updateUser,
    toggleBlockUser,
    triggerNotification,
    sendMessage,
    chatMessages,
    socialGroups,
    addSocialGroup,
    joinSocialGroup,
    leaveSocialGroup,
    approveJoinRequest,
    rejectJoinRequest,
    reactToChatMessage,
    meetings,
    attendanceRecords,
    recordAttendance
  } = useApp();

  // Active social tabs: 'feed' or 'profile' or 'groups'
  const [activeTab, setActiveTab] = useState<'feed' | 'profile' | 'groups'>('feed');
  
  // Browsed user profile: if null, view current user profile
  const [browsedUser, setBrowsedUser] = useState<User | null>(null);

  // Search overlay toggle
  const [searchFocused, setSearchFocused] = useState(false);

  // Form states for creating a new post
  const [postContent, setPostContent] = useState('');
  const [postPrivacy, setPostPrivacy] = useState<'public' | 'followers'>('public');
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'video'>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [showAddPostMediaModal, setShowAddPostMediaModal] = useState(false);

  // Editing post state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostContent, setEditingPostContent] = useState('');
  const [editingPostPrivacy, setEditingPostPrivacy] = useState<'public' | 'followers'>('public');

  // Edit profile states
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profileBio, setProfileBio] = useState(currentUser?.bio || '');
  const [profileChurch, setProfileChurch] = useState(currentUser?.churchName || '');
  const [profileGroup, setProfileGroup] = useState(currentUser?.churchGroup || '');
  const [profileTalent, setProfileTalent] = useState(currentUser?.talent || '');
  const [profileConfession, setProfileConfession] = useState(currentUser?.confessionFather || '');
  
  // Custom cover photo and avatar selection
  const [userProfilePhoto, setUserProfilePhoto] = useState(
    currentUser?.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150'
  );
  const [userCoverPhoto, setUserCoverPhoto] = useState(
    localStorage.getItem('church_user_cover') || 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&h=400'
  );

  // Comments inputs states
  const [commentsInputs, setCommentsInputs] = useState<Record<string, string>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');

  // Reactions Popover state
  const [hoveredPostId, setHoveredPostId] = useState<string | null>(null);

  // File readers for profile upload simulation
  const coverInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const postMediaInputRef = useRef<HTMLInputElement>(null);

  const activeProfileUser = browsedUser || currentUser;

  // 1. Fullscreen media visualizer state
  const [fullscreenMedia, setFullscreenMedia] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const [isSavingMedia, setIsSavingMedia] = useState(false);
  const [mediaSaveProgress, setMediaSaveProgress] = useState(0);

  // 2. Direct Messages (DM) states
  const [activeDmUser, setActiveDmUser] = useState<User | null>(null);
  const [dmInput, setDmInput] = useState('');
  
  // Custom interactive calls and Messenger details
  const [activeVoiceCall, setActiveVoiceCall] = useState<User | null>(null);
  const [activeVideoCall, setActiveVideoCall] = useState<User | null>(null);
  const [callStatus, setCallStatus] = useState<'dialing' | 'connected' | 'ended'>('dialing');
  const [callTimer, setCallTimer] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  
  // Custom Groups states
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupCover, setNewGroupCover] = useState('');
  const [newGroupPrivacy, setNewGroupPrivacy] = useState<'public' | 'private'>('public');
  const [activeGroup, setActiveGroup] = useState<ChurchSocialGroup | null>(null);

  // Hidden attachment upload selector for Groups Cover and Group posts
  const groupCoverFileInputRef = useRef<HTMLInputElement>(null);
  const groupPostMediaInputRef = useRef<HTMLInputElement>(null);
  const [groupMediaUrl, setGroupMediaUrl] = useState('');
  const [groupMediaType, setGroupMediaType] = useState<'none' | 'image' | 'video'>('none');
  
  // User Search and suggestions state
  const [searchUserQuery, setSearchUserQuery] = useState('');

  // Hidden attachment upload selector for Messenger
  const messengerFileInputRef = useRef<HTMLInputElement>(null);

  // Sound effects simulation
  const playSimulatedBeep = () => {
    if ('speechSynthesis' in window) {
      // Just a small notification alert
      const utterance = new SpeechSynthesisUtterance("ترن");
      utterance.lang = "ar-EG";
      utterance.rate = 2.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Timer effect for simulated active call durations
  useEffect(() => {
    let interval: any;
    if (callStatus === 'connected' && (activeVoiceCall || activeVideoCall)) {
      interval = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    } else {
      setCallTimer(0);
    }
    return () => clearInterval(interval);
  }, [callStatus, activeVoiceCall, activeVideoCall]);

  // Hook up voice commands received from VoiceAssistant component
  useEffect(() => {
    const handleVoiceGroups = () => {
      setActiveTab('groups');
      setActiveGroup(null);
      triggerNotification('الأوامر الصوتية 🎙️', 'مرحباً غالي! تم الانتقال تلقائياً لشاشة المجموعات والجروبات الكنسية.', 'member_story_views');
    };

    const handleVoiceSearch = () => {
      setActiveTab('feed');
      setSearchFocused(true);
      const searchBox = document.getElementById('sidebar-search-input');
      if (searchBox) searchBox.focus();
      triggerNotification('الأوامر الصوتية 🎙️', 'تم تشغيل محرك البحث الاجتماعي ثنائي الأطراف.', 'member_story_views');
    };

    const handleVoiceCover = () => {
      setBrowsedUser(null);
      setActiveTab('profile');
      triggerNotification('الأوامر الصوتية 🎙️', 'مرحباً غالي! جاري تحميل ملفك الشخصي لتتمكن من تعديل صورة غلاف صفحتك.', 'member_story_views');
      setTimeout(() => {
        const coverEditBtn = document.getElementById('cover-edit-trigger');
        if (coverEditBtn) coverEditBtn.click();
      }, 500);
    };

    const handleVoiceMessenger = () => {
      setActiveTab('feed');
      // Set priest (u-3) as active message target if no one selected
      const fallbackUser = users.find(u => u.role === 'admin' || u.id === 'u-3') || users[0];
      setActiveDmUser(fallbackUser);
      triggerNotification('الأوامر الصوتية 🎙️', `تم فتح مراسلتك المشفرة مع الخادم: ${fallbackUser.name}`, 'member_story_views');
    };

    window.addEventListener('voice-trigger-social-groups', handleVoiceGroups);
    window.addEventListener('voice-trigger-social-search', handleVoiceSearch);
    window.addEventListener('voice-trigger-social-cover', handleVoiceCover);
    window.addEventListener('voice-trigger-social-messenger', handleVoiceMessenger);

    return () => {
      window.removeEventListener('voice-trigger-social-groups', handleVoiceGroups);
      window.removeEventListener('voice-trigger-social-search', handleVoiceSearch);
      window.removeEventListener('voice-trigger-social-cover', handleVoiceCover);
      window.removeEventListener('voice-trigger-social-messenger', handleVoiceMessenger);
    };
  }, [users]);



  // 3. Profile privacy selection state for editing profile
  const [profilePrivacy, setProfilePrivacy] = useState<'public' | 'followers' | 'private'>(currentUser?.profilePrivacy || 'public');

  // 4. Followers lists view toggles
  const [showFollowersListModal, setShowFollowersListModal] = useState<'followers' | 'following' | null>(null);

  // 5. Verification check helper (Admin / Servant verified role badge)
  const isUserVerified = (uIdOrUser: string | User) => {
    const usr = typeof uIdOrUser === 'string' ? users.find(x => x.id === uIdOrUser) : uIdOrUser;
    return usr?.role === 'admin' || usr?.role === 'servant';
  };

  // 6. Profile privacy check helper
  const canViewProfileFields = (userToCheck: User) => {
    if (userToCheck.id === currentUser.id) return true;
    const priv = userToCheck.profilePrivacy || 'public';
    if (priv === 'public') return true;
    if (priv === 'followers') return followingUsers.includes(userToCheck.id);
    return false; // private
  };

  // 7. Calculate followers lists dynamically
  const getFollowersOfUser = (userToQuery: User) => {
    if (userToQuery.id === currentUser.id) {
      // Seed users + anyone other simulating reciprocal follow back
      const seedIds = ['u-4', 'u-5'];
      return users.filter(usr => seedIds.includes(usr.id) && usr.id !== currentUser.id);
    } else {
      const isMeFollowing = followingUsers.includes(userToQuery.id);
      return users.filter(usr => {
        if (usr.id === currentUser.id) return isMeFollowing;
        return usr.id === 'u-5' || (usr.churchGroup === userToQuery.churchGroup && usr.id !== userToQuery.id);
      });
    }
  };

  const getFollowingOfUser = (userToQuery: User) => {
    if (userToQuery.id === currentUser.id) {
      return users.filter(usr => followingUsers.includes(usr.id));
    } else {
      return users.filter(usr => usr.id === 'u-4' || (usr.churchName === userToQuery.churchName && usr.id !== userToQuery.id && usr.id !== currentUser.id));
    }
  };

  // 8. Handle simulated media download saving
  const handleSaveMedia = () => {
    if (!fullscreenMedia) return;
    setIsSavingMedia(true);
    setMediaSaveProgress(0);
    
    const interval = setInterval(() => {
      setMediaSaveProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 20;
      });
    }, 200);

    setTimeout(() => {
      try {
        const a = document.createElement('a');
        a.href = fullscreenMedia.url;
        a.download = fullscreenMedia.type === 'video' ? 'church_attachment.mp4' : 'church_image_hq.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (err) {
        console.warn('Canvas direct download was blocked, simulating storage save:', err);
      }
      setIsSavingMedia(false);
      triggerNotification('تم الحفظ بنجاح! 💾', 'تم حفظ صورة/فيديو المنشور بنجاح إلى ملفات معرض جهازك الذكي (الاستوديو).', 'member_story_views');
    }, 1200);
  };

  // 9. Send Direct Message (Private message)
  const handleSendDm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmInput.trim() || !activeDmUser) return;
    sendMessage(dmInput, 'none', undefined, undefined, undefined, undefined, undefined, undefined, activeDmUser.id);
    setDmInput('');
  };

  if (!currentUser) return null;

  // Handle media file upload as base64 URLs
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'cover' | 'avatar' | 'post') => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      if (type !== 'post' && (!file.type || !file.type.startsWith('image/'))) {
        alert('من فضلك اختر ملف صورة صالح فقط! 🖼️');
        return;
      }

      const fileType = file.type || '';
      if (fileType.startsWith('image/')) {
        const blobUrl = URL.createObjectURL(file);
        const maxWidth = type === 'cover' ? 800 : type === 'avatar' ? 150 : 700;
        const maxHeight = type === 'cover' ? 450 : type === 'avatar' ? 150 : 500;
        const quality = type === 'cover' ? 0.75 : type === 'avatar' ? 0.7 : 0.7;

        compressImage(blobUrl, maxWidth, maxHeight, quality)
          .then((compressed) => {
            URL.revokeObjectURL(blobUrl);
            if (type === 'cover') {
              setUserCoverPhoto(compressed);
              try {
                localStorage.setItem('church_user_cover', compressed);
              } catch (err) {
                console.warn('Could not save cover to local storage:', err);
              }
              updateUser({
                ...currentUser,
                coverUrl: compressed
              });
              triggerNotification('تم تحديث صورة الغلاف 🎨', 'تم رفع وحفظ صورة غلاف ملفك الشخصي الفيس-بوكي الجديد بنجاح.', 'member_story_views');
            } else if (type === 'avatar') {
              setUserProfilePhoto(compressed);
              processFeaturesFromImageElement(compressed).then((biometricResult) => {
                const updatedUser = { 
                  ...currentUser, 
                  photoUrl: compressed,
                  faceDescriptor: biometricResult.serialized,
                  faceBioUrl: compressed
                };
                updateUser(updatedUser);
              }).catch(() => {
                const updatedUser = { 
                  ...currentUser, 
                  photoUrl: compressed
                };
                updateUser(updatedUser);
              });
              triggerNotification('تحديث الصورة الشخصية 👤', 'تم تحديث صورتك الشخصية وتصفية وتحليل السمات البيومترية لتأمين الحضور بنجاح الكنيسة.', 'member_story_views');
            } else if (type === 'post') {
              setMediaUrl(compressed);
              setMediaType('image');
              triggerNotification('تم إرفاق الملف المنشور 📎', 'الملف جاهز الآن للنشر كجزء من منشورك الجديد.', 'member_story_views');
            }
          })
          .catch((err) => {
            console.error('Image compression failed:', err);
            URL.revokeObjectURL(blobUrl);
          });
      } else {
        // Safe check size for videos or other documents up to 15MB to prevent memory/app crash on mobile
        if (file.size > 15 * 1024 * 1024) {
          alert('حجم الملف كبير جداً! يرجى اختيار فيديو أو ملف أقل من 15 ميجابايت لضمان استقرار الأداء وسرعة التحميل.');
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result as string;
          if (base64) {
            setMediaUrl(base64);
            setMediaType('video');
            triggerNotification('تم إرفاق الملف المنشور 📎', 'الملف جاهز الآن للنشر كجزء من منشورك الجديد.', 'member_story_views');
          }
        };
        reader.onerror = () => {
          console.warn('FileReader failed to read resource data');
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.error('Failure trigger photo upload wrapper inside SocialFeed:', err);
    }
  };

  // Handle group cover upload from phone files
  const handleGroupCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type || !file.type.startsWith('image/')) {
        alert('من فضلك اختر ملف صورة صالح فقط لغلاف المجموعة! 🖼️');
        return;
      }
      const blobUrl = URL.createObjectURL(file);
      compressImage(blobUrl, 800, 400, 0.7)
        .then((compressed) => {
          URL.revokeObjectURL(blobUrl);
          setNewGroupCover(compressed);
          triggerNotification('تم تجهيز غلاف المجموعة 🎨', 'تم تحميل وصياغة صورة غلاف المجموعة بنجاح.', 'member_story_views');
        })
        .catch((err) => {
          console.error(err);
          URL.revokeObjectURL(blobUrl);
        });
    } catch (err) {
      console.error('Group cover upload failed:', err);
    }
  };

  // Handle media file upload for group posts
  const handleGroupPostFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      const fileType = file.type || '';
      if (fileType.startsWith('image/')) {
        const blobUrl = URL.createObjectURL(file);
        compressImage(blobUrl, 750, 500, 0.75)
          .then((compressed) => {
            URL.revokeObjectURL(blobUrl);
            setGroupMediaUrl(compressed);
            setGroupMediaType('image');
            triggerNotification('تم إرفاق مرفق للمجموعة 📎', 'المرفق جاهز الآن للنشر كجزء من مشاركتك بالمجموعة.', 'member_story_views');
          })
          .catch((err) => {
            console.error(err);
            URL.revokeObjectURL(blobUrl);
          });
      } else {
        if (file.size > 15 * 1024 * 1024) {
          alert('حجم الملف كبير جداً! يرجى اختيار ملف أقل من 15 ميجابايت لضمان سرعة التحميل واستقرار الأداء.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = reader.result as string;
          if (base64) {
            setGroupMediaUrl(base64);
            setGroupMediaType('video');
            triggerNotification('تم إرفاق مرفق للمجموعة 📎', 'المرفق جاهز الآن للنشر كجزء من مشاركتك بالمجموعة.', 'member_story_views');
          }
        };
        reader.onerror = () => {
          console.warn('FileReader failed to read resource data');
        };
        reader.readAsDataURL(file);
      }
    } catch (err) {
      console.error('Group post file upload failed:', err);
    }
  };

  const handleSaveProfile = () => {
    const updated = {
      ...currentUser,
      name: profileName,
      bio: profileBio,
      churchName: profileChurch,
      churchGroup: profileGroup,
      talent: profileTalent,
      confessionFather: profileConfession,
      photoUrl: userProfilePhoto,
      profilePrivacy: profilePrivacy
    };
    updateUser(updated);
    setIsEditingProfile(false);
    triggerNotification('حفظ الملف الشخصي 💾', 'تم حفظ وتحديث بيانات ملفك الشخصي وإعدادات الخصوصية بالكامل.', 'member_story_views');
  };

  const handleCreatePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim() && !mediaUrl) return;

    addSocialPost(postContent, mediaType, mediaUrl || undefined, postPrivacy);
    
    // Clear inputs
    setPostContent('');
    setMediaType('none');
    setMediaUrl('');
    setShowAddPostMediaModal(false);
  };

  const handleSavePostEdit = (postId: string) => {
    editSocialPost(postId, editingPostContent, undefined, undefined, editingPostPrivacy);
    setEditingPostId(null);
    setEditingPostContent('');
  };

  const handleCommentSubmit = (postId: string) => {
    const text = commentsInputs[postId];
    if (!text || !text.trim()) return;

    addCommentToPost(postId, text);
    setCommentsInputs(prev => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="bg-[#FAF6F0] min-h-screen text-right" dir="rtl">
      
      {/* 1. Real-time Connection Simulation Header */}
      <div className={`py-3 px-6 text-white text-xs font-bold shadow-md transition-colors duration-500 flex justify-between items-center ${
        isOnline ? 'bg-gradient-to-r from-emerald-600 to-teal-700' : 'bg-gradient-to-r from-gray-650 to-slate-800'
      }`}>
        <div className="flex items-center gap-2">
          {isOnline ? <Wifi className="w-4 h-4 text-emerald-300 animate-pulse" /> : <WifiOff className="w-4 h-4 text-amber-400" />}
          <span>
            {isOnline ? 'البوابات السحابية متصلة فورياً (Cloud Engine Online) ⚡🌐' : 'وضع المحاكاة دون اتصال بالإنترنت (Offline Storage Active) 📴'}
          </span>
        </div>
        <div className="text-[10px] font-mono opacity-90">
          {isOnline ? 'كامل ميزات فيسبوك نشطة مع المزامنة' : 'حفظ وسجل حضور ومنشورات محلي آمن'}
        </div>
      </div>

      {/* Facebook-style Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#EBE3D5] shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          
          {/* Right Section: Logo & Quick Search */}
          <div className="flex items-center gap-3">
            <div 
              onClick={() => { setActiveTab('feed'); setBrowsedUser(null); }}
              className="flex items-center gap-2 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4A0E17] to-[#721c24] flex items-center justify-center text-white shadow-md transform group-hover:scale-105 transition-all">
                <Church className="w-5 h-5 text-amber-400" />
              </div>
              <span className="hidden sm:block font-serif font-black text-[#4A0E17] text-sm tracking-tight">تواصل الرعية الكنسي</span>
            </div>
          </div>

          {/* Center Section: Navigation Tabs (Facebook Style) */}
          <div className="flex items-center h-full gap-1 md:gap-4">
            <button
              onClick={() => { setActiveTab('feed'); setBrowsedUser(null); }}
              className={`relative px-4 h-full flex items-center justify-center transition-all ${
                activeTab === 'feed' ? 'text-[#4A0E17]' : 'text-gray-400 hover:text-gray-600'
              }`}
              title="الرئيسية والمنشورات"
            >
              <div className="flex flex-col items-center justify-center gap-1">
                <Home className="w-5 h-5" />
                <span className="text-[10px] hidden md:block font-bold">الآراء والآباء</span>
              </div>
              {activeTab === 'feed' && (
                <motion.div layoutId="fb-nav-active" className="absolute bottom-0 inset-x-2 h-1 bg-[#4A0E17] rounded-t-full" />
              )}
            </button>

            <button
              onClick={() => { setActiveTab('groups'); }}
              className={`relative px-4 h-full flex items-center justify-center transition-all ${
                activeTab === 'groups' ? 'text-[#4A0E17]' : 'text-gray-400 hover:text-gray-600'
              }`}
              title="الشبكات والمكاتب الكنسية"
            >
              <div className="flex flex-col items-center justify-center gap-1">
                <Users className="w-5 h-5" />
                <span className="text-[10px] hidden md:block font-bold">الشبكات الكنسية</span>
              </div>
              {activeTab === 'groups' && (
                <motion.div layoutId="fb-nav-active" className="absolute bottom-0 inset-x-2 h-1 bg-[#4A0E17] rounded-t-full" />
              )}
            </button>

            <button
              onClick={() => { setActiveTab('profile'); setBrowsedUser(null); }}
              className={`relative px-4 h-full flex items-center justify-center transition-all ${
                activeTab === 'profile' && !browsedUser ? 'text-[#4A0E17]' : 'text-gray-400 hover:text-gray-600'
              }`}
              title="ملفي وتفاصيل عضويتي"
            >
              <div className="flex flex-col items-center justify-center gap-1">
                <UserIcon className="w-5 h-5" />
                <span className="text-[10px] hidden md:block font-bold">ملفي الكنسي</span>
              </div>
              {activeTab === 'profile' && !browsedUser && (
                <motion.div layoutId="fb-nav-active" className="absolute bottom-0 inset-x-2 h-1 bg-[#4A0E17] rounded-t-full" />
              )}
            </button>
          </div>

          {/* Left Section: User Quick Info & Verification */}
          <div className="flex items-center gap-2">
            <span className="hidden lg:inline text-xs font-bold text-gray-500">مرحباً، {currentUser.name.split(' ')[0]}</span>
            
            <div 
              onClick={() => { setActiveTab('profile'); setBrowsedUser(null); }}
              className="relative w-8 h-8 rounded-full border-2 border-emerald-500 cursor-pointer overflow-hidden transform hover:scale-105 transition"
            >
              <img 
                src={currentUser?.faceBioUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150'} 
                alt={currentUser.name} 
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Profile Cover Header (When Profile Tab is active) */}
      {activeTab === 'profile' && (
        <div className="bg-white border-b border-[#EBE3D5] pb-6 mb-6">
          <div className="max-w-4xl mx-auto px-4">
            
            {/* Facebook styled cover */}
            <div className="relative h-48 md:h-80 w-full rounded-b-2xl overflow-hidden bg-slate-900 shadow-inner group">
              <img 
                src={activeProfileUser.id === currentUser.id ? userCoverPhoto : (activeProfileUser.coverUrl || 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&h=400')} 
                alt="Profile Cover" 
                className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
              />
              
              {activeProfileUser.id === currentUser.id && (
                <>
                  <button 
                    id="cover-edit-trigger"
                    onClick={() => coverInputRef.current?.click()}
                    className="absolute bottom-4 left-4 px-3 py-2 bg-black/60 hover:bg-black/80 text-white rounded-lg text-[10px] md:text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-lg"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    تحديث صورة غلاف الفيس-بوك
                  </button>
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={coverInputRef} 
                    onChange={(e) => handleFileUpload(e, 'cover')} 
                    className="hidden"
                  />
                </>
              )}
            </div>

            {/* Profile Avatar and Basic Info Overlapping Row */}
            <div className="flex flex-col md:flex-row items-center md:items-end justify-between -mt-16 md:-mt-24 px-6 gap-4 relative z-10">
              
              <div className="flex flex-col md:flex-row items-center md:items-end gap-4 text-center md:text-right">
                
                {/* Profile Pic Avatar circle */}
                <div className="relative w-32 h-32 md:w-36 md:h-36 rounded-full border-4 border-white bg-gray-150 overflow-hidden shadow-xl group">
                  <img 
                    src={activeProfileUser.id === currentUser.id ? userProfilePhoto : (activeProfileUser.photoUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150')} 
                    alt={activeProfileUser.name} 
                    className="w-full h-full object-cover"
                  />
                  {activeProfileUser.id === currentUser.id && (
                    <>
                      <button 
                        onClick={() => avatarInputRef.current?.click()}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex flex-col justify-center items-center text-white text-[10px] font-bold cursor-pointer"
                      >
                        <Camera className="w-5 h-5 mb-1 text-[#D4AF37]" />
                        تعديل الصورة
                      </button>
                      <input 
                        type="file" 
                        accept="image/*" 
                        ref={avatarInputRef} 
                        onChange={(e) => handleFileUpload(e, 'avatar')} 
                        className="hidden"
                      />
                    </>
                  )}
                </div>

                {/* Profile details beside avatar */}
                <div className="space-y-1 mb-2">
                  <div className="flex flex-wrap items-center gap-2 justify-center md:justify-start">
                    <h1 className="text-xl md:text-2xl font-black text-gray-900">{activeProfileUser.name}</h1>
                    <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-bold ${
                      activeProfileUser.role === 'admin' ? 'bg-red-50 text-red-700 border border-red-100' :
                      activeProfileUser.role === 'servant' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {activeProfileUser.role === 'admin' ? 'أب كاهن / أدمن' :
                       activeProfileUser.role === 'servant' ? 'خادم الخدمة' : 'مخدوم شعب'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 max-w-md">{activeProfileUser.bio || 'لا توجد سيرة ذاتية في ملف الفيس-بوك الكنسي بعد.'}</p>
                </div>

              </div>

              {/* Profile Main interaction Buttons */}
              <div className="flex items-center gap-2 pb-2">
                {activeProfileUser.id === currentUser.id ? (
                  <button 
                    onClick={() => {
                      setProfileName(currentUser.name);
                      setProfileBio(currentUser.bio || '');
                      setProfileChurch(currentUser.churchName || '');
                      setProfileGroup(currentUser.churchGroup || '');
                      setProfileTalent(currentUser.talent || '');
                      setProfileConfession(currentUser.confessionFather || '');
                      setIsEditingProfile(true);
                    }}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 text-gray-500" />
                    تعديل الملف الشخصي الكنسي
                  </button>
                ) : (
                  <button 
                    onClick={() => toggleFollowUser(activeProfileUser.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                      isFollowing(activeProfileUser.id)
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                        : 'bg-[#4A0E17] text-white hover:bg-[#3d0b13]'
                    }`}
                  >
                    {isFollowing(activeProfileUser.id) ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        تمت المتابعة
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        متابعة
                      </>
                    )}
                  </button>
                )}
                {activeProfileUser.id !== currentUser.id && (
                  <div className="flex gap-2">
                    <button 
                      onClick={() => toggleBlockUser(activeProfileUser.id)}
                      className={`px-4 py-2 border rounded-xl text-xs font-bold transition cursor-pointer ${
                        currentUser.blockedUserIds?.includes(activeProfileUser.id)
                          ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      🚫 {currentUser.blockedUserIds?.includes(activeProfileUser.id) ? 'إلغاء حظر الحساب' : 'حظر الحساب'}
                    </button>
                    <button 
                      onClick={() => setBrowsedUser(null)}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-600 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      عودة لملفي
                    </button>
                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

      {/* 3. Screen Main Container */}
      <div className="max-w-5xl mx-auto px-4 py-3 pb-24 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* RIGHT SIDEBAR: Facebook navigation tabs and details card (Takes 4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Navigation selector */}
          <div className="bg-white rounded-3xl p-4 border border-[#EBE3D5] shadow-sm space-y-2">
            <h3 className="font-bold text-xs text-gray-400 px-2 uppercase tracking-wide">الرخص الاجتماعية</h3>
            <button 
              onClick={() => { setActiveTab('feed'); setBrowsedUser(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition ${
                activeTab === 'feed'
                  ? 'bg-gradient-to-l from-[#4A0E17] to-[#7A1D28] text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <PenTool className="w-4 h-4" />
              منشورات وستوريات التواصل الاجتماعي
            </button>
            <button 
              onClick={() => { setActiveTab('profile'); setBrowsedUser(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition ${
                activeTab === 'profile' && browsedUser === null
                  ? 'bg-gradient-to-l from-[#4A0E17] to-[#7A1D28] text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              الملف الشخصي الفيس-بوكي الكامل 👤
            </button>
            <button 
              onClick={() => { setActiveTab('groups'); setBrowsedUser(null); setActiveGroup(null); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition ${
                activeTab === 'groups'
                  ? 'bg-gradient-to-l from-[#4A0E17] to-[#7A1D28] text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Users className="w-4 h-4 text-[#D4AF37]" />
              المجموعات والشبكات الكنسية 👥
            </button>
          </div>

          {/* Social Stats / About Card */}
          <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] shadow-sm space-y-4">
            <h3 className="font-bold text-xs text-gray-900 border-b border-[#EBE3D5] pb-2 text-right">
              حول الملف الكنسي والاجتماعي
            </h3>
            
            <div className="space-y-3.5 text-xs text-gray-700">
              {/* Privacy indicators for ourselves */}
              {activeProfileUser.id === currentUser.id && (
                <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200/50 flex justify-between items-center text-[10px]">
                  <span className="text-amber-800 font-bold flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-700" />
                    خصوصية البيانات:
                  </span>
                  <span className="font-extrabold text-amber-900 bg-amber-200/50 px-2 py-0.5 rounded">
                    {activeProfileUser.profilePrivacy === 'private' ? '🔐 ملف سري' :
                     activeProfileUser.profilePrivacy === 'followers' ? '👥 للمتابعين' : '🌐 ملف عام'}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-center text-right">
                <span className="text-gray-400">الاسم والكنية:</span>
                <span className="font-bold text-slate-905 flex items-center gap-1">
                  {activeProfileUser.name}
                  {isUserVerified(activeProfileUser) && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 fill-blue-50" title="مشرف كنسي موثق 🛡️" />
                  )}
                </span>
              </div>
              
              <div className="flex justify-between items-center text-right">
                <span className="text-gray-400">الموبايل:</span>
                <span className="font-mono text-slate-905">
                  {canViewProfileFields(activeProfileUser) ? activeProfileUser.phone : '••••••• (محمي 🔐)'}
                </span>
              </div>
              
              <div className="flex justify-between items-center text-right">
                <span className="text-gray-400">المرتبة الكنسية:</span>
                <span className="font-bold text-slate-800">
                  {activeProfileUser.role === 'admin' ? 'مشرف عام / كاهن 🛡️' :
                   activeProfileUser.role === 'servant' ? 'خادم مدارس الأحد 📋' : 'ابن مخدوم ⛪'}
                </span>
              </div>
              
              {activeProfileUser.churchName && (
                <div className="flex justify-between items-center text-right">
                  <span className="text-gray-400 flex items-center gap-1"><Church className="w-3 h-3 text-amber-600" /> الكنيسة:</span>
                  <span className="font-bold text-amber-900 text-[11px] truncate max-w-[180px]">{activeProfileUser.churchName}</span>
                </div>
              )}
              
              {activeProfileUser.churchGroup && (
                <div className="flex justify-between items-center text-right">
                  <span className="text-gray-400 flex items-center gap-1"><Bookmark className="w-3 h-3 text-indigo-600" /> أسرة الخدمة:</span>
                  <span className="font-bold text-slate-800">{activeProfileUser.churchGroup}</span>
                </div>
              )}
              
              {activeProfileUser.talent && (
                <div className="flex justify-between items-center text-right">
                  <span className="text-gray-400 flex items-center gap-1"><Briefcase className="w-3 h-3 text-teal-600" /> الموهبة:</span>
                  <span className="font-bold text-slate-800">
                    {canViewProfileFields(activeProfileUser) ? activeProfileUser.talent : 'للمتابعين فقط 🔐'}
                  </span>
                </div>
              )}
              
              {activeProfileUser.confessionFather && (
                <div className="flex justify-between items-center text-right">
                  <span className="text-gray-400">أب الاعتراف:</span>
                  <span className="font-bold text-blue-800">
                    {canViewProfileFields(activeProfileUser) ? activeProfileUser.confessionFather : 'للمتابعين فقط 🔐'}
                  </span>
                </div>
              )}
            </div>

            {/* Simulated Contacts/Relationships Stats of User */}
            <div className="pt-4 border-t border-gray-100 flex justify-around text-center">
              <button 
                onClick={() => setShowFollowersListModal('followers')}
                className="hover:opacity-80 transition focus:outline-none flex-1 group"
                title="اضغط لعرض المتابعين الكنسيين"
              >
                <span className="block font-black text-sm text-[#4A0E17] group-hover:underline">
                  {getFollowersOfUser(activeProfileUser).length}
                </span>
                <span className="text-[10px] text-gray-400 group-hover:text-[#4A0E17]">المتابعون 👥</span>
              </button>
              <div className="w-px bg-gray-200 h-8 self-center" />
              <button 
                onClick={() => setShowFollowersListModal('following')}
                className="hover:opacity-80 transition focus:outline-none flex-1 group"
                title="اضغط لعرض جهات المتابعة الكنسية"
              >
                <span className="block font-black text-sm text-[#4A0E17] group-hover:underline">
                  {getFollowingOfUser(activeProfileUser).length}
                </span>
                <span className="text-[10px] text-gray-400 group-hover:text-[#4A0E17]">يتابع 👤</span>
              </button>
              <div className="w-px bg-gray-200 h-8 self-center" />
              <div className="flex-1">
                <span className="block font-black text-sm text-[#4A0E17]">
                  {socialPosts.filter(p => p.senderId === activeProfileUser.id).length}
                </span>
                <span className="text-[10px] text-gray-400">منشورات 📝</span>
              </div>
            </div>
          </div>

          {activeTab === 'groups' && (
            <>
              {/* Smart Interest-Based Recommendations */}
          <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] shadow-sm space-y-4">
            <h3 className="font-extrabold text-[#4A0E17] text-xs border-b border-[#EBE3D5] pb-2 text-right flex items-center gap-1">
              <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
              ترشيحات ذكية بناءً على موهبتك واهتمامك 💡
            </h3>
            
            <div className="space-y-3">
              {(() => {
                const recommendedUsers = users
                  .filter(u => u.id !== currentUser.id && !followingUsers.includes(u.id))
                  .map(u => {
                    let score = 0;
                    const reasons: string[] = [];
                    if (u.talent && currentUser.talent && u.talent.trim().toLowerCase() === currentUser.talent.trim().toLowerCase()) {
                      score += 3;
                      reasons.push(`نفس الموهبة: ${u.talent} 🎨`);
                    } else if (u.talent) {
                      score += 1;
                      reasons.push(`موهوب في: ${u.talent} ✨`);
                    }
                    if (u.churchGroup && u.churchGroup === currentUser.churchGroup) {
                      score += 2;
                      reasons.push(`نفس أسرة الخدمة: ${u.churchGroup} 🧸`);
                    }
                    if (u.churchName && u.churchName === currentUser.churchName) {
                      score += 1.5;
                      reasons.push(`يشارك في كنيستك ⛪`);
                    }
                    return { user: u, score, reasons };
                  })
                  .filter(item => item.score > 0)
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 3);

                if (recommendedUsers.length === 0) {
                  return (
                    <p className="text-[10px] text-gray-400 text-center py-2">
                      لا توجد ترشيحات مخصصة لموهبتك الحالية حالياً.
                    </p>
                  );
                }

                return recommendedUsers.map(({ user: u, reasons }) => (
                  <div key={u.id} className="p-2.5 bg-gradient-to-br from-amber-50/50 to-orange-50/50 rounded-2xl border border-amber-900/5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <button 
                        onClick={() => { setBrowsedUser(u); setActiveTab('profile'); }}
                        className="flex items-center gap-2 text-right hover:opacity-80"
                      >
                        <img 
                          src={u.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                          alt={u.name} 
                          className="w-8 h-8 rounded-full object-cover border border-amber-200"
                        />
                        <div className="text-right">
                          <span className="block text-xs font-bold text-gray-800 truncate max-w-[100px] flex items-center gap-1">
                            {u.name}
                            {isUserVerified(u) && <CheckCircle2 className="w-3 h-3 text-blue-500 fill-blue-50 inline" />}
                          </span>
                          <span className="block text-[8px] text-gray-400 truncate max-w-[90px]">{u.churchGroup || 'أسرة الخدمة'}</span>
                        </div>
                      </button>
                      <button
                        onClick={() => toggleFollowUser(u.id)}
                        className="px-2 py-1 bg-[#4A0E17] text-white hover:bg-[#3d0b13] rounded-lg text-[9px] font-bold"
                      >
                        متابعة
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {reasons.slice(0, 2).map((reason, idx) => (
                        <span key={idx} className="text-[8px] bg-white/85 text-amber-800 border border-amber-100 px-1 py-0.5 rounded">
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Social Active Members Board */}
          <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] shadow-sm space-y-4">
            <h3 className="font-extrabold text-xs text-gray-900 border-b border-[#EBE3D5] pb-2 text-right flex items-center gap-1">
              <Flame className="w-4 h-4 text-red-550 animate-bounce" />
              أعضاء التواصل الأكثر مــشاركة وتفاعلاً 🔥
            </h3>
            
            <div className="space-y-2.5">
              {(() => {
                const activeMembers = [...users]
                  .map(u => {
                    const postCount = socialPosts.filter(p => p.senderId === u.id).length;
                    let commentCount = 0;
                    socialPosts.forEach(p => {
                      commentCount += p.comments.filter(c => c.senderId === u.id).length;
                    });
                    const points = (postCount * 5) + (commentCount * 2) + (u.role === 'admin' ? 7 : 3);
                    return { user: u, points };
                  })
                  .sort((a, b) => b.points - a.points)
                  .slice(0, 3);

                return activeMembers.map(({ user: u, points }, idx) => (
                  <div key={u.id} className="flex items-center justify-between py-1 border-b border-gray-50 last:border-0">
                    <button 
                      onClick={() => { setBrowsedUser(u); setActiveTab('profile'); }}
                      className="flex items-center gap-2 text-right hover:opacity-85"
                    >
                      <div className="text-xs font-black text-amber-600 font-mono w-4">#{idx+1}</div>
                      <img 
                        src={u.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                        alt={u.name} 
                        className="w-7 h-7 rounded-full object-cover border border-amber-200"
                      />
                      <div className="text-right">
                        <span className="block text-xs font-bold text-gray-800 truncate max-w-[100px] flex items-center gap-1">
                          {u.name}
                          {isUserVerified(u) && <CheckCircle2 className="w-3 h-3 text-blue-500 fill-blue-50 inline" />}
                        </span>
                      </div>
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-extrabold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                        <Flame className="w-2.5 h-2.5" />
                        نقطة {points}
                      </span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Social Friends Suggestions list */}
          <div className={`bg-white rounded-3xl p-5 border shadow-sm space-y-4 transition-all duration-350 ${
            searchFocused ? 'border-[#4A0E17] ring-2 ring-[#4A0E17]/5 shadow-md' : 'border-[#EBE3D5]'
          }`}>
            <div className="flex justify-between items-center border-b border-[#EBE3D5] pb-2">
              <h3 className="font-bold text-xs text-gray-900">
                أعضاء ومتابعو التواصل الكنسي 👥
              </h3>
              {searchUserQuery && (
                <span className="text-[9px] px-1.5 py-0.5 bg-neutral-150 text-neutral-600 rounded-md font-bold">
                  تصفية البحث نشطة
                </span>
              )}
            </div>

            {/* Bilingual Search Input bar */}
            <div className="relative">
              <input
                id="sidebar-search-input"
                type="text"
                placeholder="البحث بالاسم الكامل أو الكنيسة الملحقة... 🔍"
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                className="w-full px-3 py-2 text-[11px] bg-[#FAF6F0] border border-[#EBE3D5] rounded-xl text-right transition duration-150 outline-none focus:bg-white focus:border-[#4A0E17]"
              />
              {searchUserQuery && (
                <button
                  onClick={() => setSearchUserQuery('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-[10px] bg-gray-150 rounded-full w-4 h-4 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="divide-y divide-gray-50 max-h-60 overflow-y-auto pr-1">
              {(() => {
                const filtered = users
                  .filter(u => u.id !== currentUser.id)
                  .filter(u => {
                    if (!searchUserQuery.trim()) return true;
                    const q = searchUserQuery.toLowerCase().trim();
                    return (
                      u.name.toLowerCase().includes(q) ||
                      (u.churchName || '').toLowerCase().includes(q)
                    );
                  });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-6 text-gray-400 text-[10px]">
                      لا توجد نتائج بحث مطابقة 🕊️
                    </div>
                  );
                }

                return filtered.map(u => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-1">
                    <button 
                      onClick={() => { setBrowsedUser(u); setActiveTab('profile'); }}
                      className="flex items-center gap-2 hover:opacity-80 text-right cursor-pointer min-w-0"
                    >
                      <img 
                        src={u.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                        alt={u.name} 
                        className="w-8 h-8 rounded-full object-cover border border-gray-150 shrink-0"
                      />
                      <div className="text-right min-w-0">
                        <span className="block text-xs font-bold text-gray-800 truncate max-w-[100px] flex items-center gap-0.5">
                          {u.name}
                          {isUserVerified(u) && (
                            <CheckCircle2 className="w-2.5 h-2.5 text-blue-500 fill-blue-50 shrink-0" title="مشرف كنسي موثق 🛡️" />
                          )}
                        </span>
                        <span className="block text-[8px] text-gray-400 truncate max-w-[100px]">{u.churchName || 'محب الخدمة الكنسية'}</span>
                      </div>
                    </button>
                    
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Messenger launch button icon */}
                      <button
                        onClick={() => {
                          setActiveDmUser(u);
                          triggerNotification('مسنجر الكنيسة 🔒', `فتح المراسلة المشفرة مع الخادم: ${u.name}`);
                        }}
                        className="p-1 px-1.5 rounded-lg bg-[#4A0E17]/5 text-[#4A0E17] hover:bg-[#4A0E17]/15 transition cursor-pointer text-[9px] font-bold"
                        title="أرسل رسالة مشفرة"
                      >
                        رسالة
                      </button>

                      <button
                        onClick={() => toggleFollowUser(u.id)}
                        className={`px-2 py-1 rounded-lg text-[9px] font-bold transition cursor-pointer flex items-center gap-0.5 ${
                          isFollowing(u.id)
                            ? 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                            : 'bg-[#4A0E17]/10 text-[#4A0E17] hover:bg-[#4A0E17]/20 font-black'
                        }`}
                      >
                        {isFollowing(u.id) ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-600" />
                            متابع
                          </>
                        ) : (
                          'متابعة'
                        )}
                      </button>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
          </>
        )}

        </div>

        {/* LEFT / CENTER COLUMN: Write Post block and feed cards list (Takes 8 cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* Edit Profile Modal Dialog */}
          {isEditingProfile && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-3xl p-6 border-2 border-amber-500/20 shadow-xl space-y-4"
            >
              <h2 className="font-extrabold text-[#4A0E17] text-md block border-b pb-2">تعديل ملفك الشخصي الفيس-بوكي الكامل 👤</h2>
              
              {/* Profile Photo upload inside Edit Profile */}
              <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#EBE3D5] space-y-3">
                <label className="block text-xs font-bold text-[#4A0E17] mb-1">الصورة الشخصية الرسمية (رفع من الجهاز) 🖼️</label>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-16 h-16 rounded-full overflow-hidden border border-amber-300 shrink-0">
                    <img 
                      src={userProfilePhoto || currentUser.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                      alt="Profile Avatar" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload(e, 'avatar')}
                      className="w-full text-xs text-gray-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#4A0E17]/10 file:text-[#4A0E17] hover:file:bg-[#4A0E17]/20 cursor-pointer"
                    />
                    <p className="text-[10px] text-gray-400">سيتم تصفية وتحسين وتحليل ملامح هذه الصورة تلقائياً لبناء بصمة ملامح الوجه المطلوبة لتسجيل الحضور وسرعة رصد الغياب.</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">الاسم الكامل:</label>
                  <input 
                    type="text" 
                    value={profileName} 
                    onChange={e => setProfileName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">السيرة الذاتية (Bio):</label>
                  <input 
                    type="text" 
                    value={profileBio} 
                    onChange={e => setProfileBio(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">الكنيسة الملحقة:</label>
                  <input 
                    type="text" 
                    value={profileChurch} 
                    onChange={e => setProfileChurch(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">أسرة الخدمة والمجموعة الكنسية:</label>
                  <input 
                    type="text" 
                    value={profileGroup} 
                    onChange={e => setProfileGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">أب الاعتراف الحبيب:</label>
                  <input 
                    type="text" 
                    value={profileConfession} 
                    onChange={e => setProfileConfession(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">الموهبة الكنسية:</label>
                  <input 
                    type="text" 
                    value={profileTalent} 
                    onChange={e => setProfileTalent(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border rounded-xl text-xs" 
                  />
                </div>
                <div className="md:col-span-2 bg-[#F5EBE6] p-3.5 rounded-2xl border border-amber-900/10 space-y-1">
                  <label className="block text-[11px] font-extrabold text-[#4A0E17] mb-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    مستوى خصوصية ظهور بيانات ملفك الشخصي:
                  </label>
                  <select
                    value={profilePrivacy}
                    onChange={e => setProfilePrivacy(e.target.value as 'public' | 'followers' | 'private')}
                    className="w-full px-3 py-2 bg-white border border-[#EBE3D5] rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#4A0E17]"
                  >
                    <option value="public">العامة (ظهور كافة البيانات والاتصال للجميع) 🌐</option>
                    <option value="followers">المتابعون فقط (رؤية الهاتف والموهبة للأعضاء الذين أتابعهم فقط) 👥</option>
                    <option value="private">خاص تماماً وسري (إخفاء البيانات الهامة والاتصال تماثلياً) 🔐</option>
                  </select>
                  <p className="text-[10px] text-gray-400 mt-1">تتحكم الخصوصية في رؤية (أب الاعتراف، الموبايل، البريد، والموهبة) من قبل الأعضاء الآخرين.</p>
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button 
                  onClick={handleSaveProfile}
                  className="px-4 py-2 bg-[#4A0E17] text-white rounded-xl text-xs font-bold hover:bg-[#3d0b13] cursor-pointer"
                >
                  حفظ التعديلات الاجتماعية 👍
                </button>
                <button 
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs hover:bg-gray-200 cursor-pointer"
                >
                  إلغاء التعديل
                </button>
              </div>
            </motion.div>
          )}
          
          {activeTab === 'groups' ? (
            <div className="space-y-6 font-sans text-right" dir="rtl">
              {/* Group Creating Modal */}
              {showCreateGroupModal && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-3xl p-5 border-2 border-[#D4AF37]/30 shadow-xl space-y-4"
                >
                  <div className="flex justify-between items-center border-b pb-2">
                    <h3 className="font-extrabold text-gray-900 text-sm">تأسيس مجموعة فيسبوك كنسية جديدة 👥✨</h3>
                    <button 
                      onClick={() => setShowCreateGroupModal(false)}
                      className="text-gray-400 hover:text-gray-600 text-[11px]"
                    >
                      ✕ إغلاق
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">اسم المجموعة الكنسية:</label>
                      <input 
                        type="text"
                        placeholder="مثال: رابطة شمامسة كنيسة العذراء..."
                        value={newGroupName}
                        onChange={e => setNewGroupName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#FAF6F0] border rounded-xl text-xs text-right outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 mb-1">نوع الخصوصية:</label>
                      <select 
                        value={newGroupPrivacy}
                        onChange={e => setNewGroupPrivacy(e.target.value as 'public' | 'private')}
                        className="w-full px-3 py-2 bg-[#FAF6F0] border rounded-xl text-xs outline-none"
                      >
                        <option value="public">عامة 🌐 (يستطيع الجميع الانضمام ورؤية المحتوى)</option>
                        <option value="private">خاصة ومغلقة 🔒 (يحتاج العضو لموافقة المسؤول للانضمام)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">صورة غلاف المجموعة الكنسية 🖼️:</label>
                    <div className="flex gap-2 items-center">
                      <input 
                        type="text"
                        placeholder="رابط الصورة الكفر أو اختر ملفاً من الهاتف..."
                        value={newGroupCover}
                        onChange={e => setNewGroupCover(e.target.value)}
                        className="flex-1 px-3 py-2 bg-[#FAF6F0] border rounded-xl text-xs text-right outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => groupCoverFileInputRef.current?.click()}
                        className="px-3 py-2 bg-[#4A0E17]/10 hover:bg-[#4A0E17]/25 text-[#4A0E17] rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                        title="تحميل غلاف من الهاتف"
                      >
                        <Image className="w-3.5 h-3.5" />
                        <span>تحميل من الهاتف 📱</span>
                      </button>
                    </div>
                    <input 
                      type="file" 
                      accept="image/*" 
                      ref={groupCoverFileInputRef} 
                      onChange={handleGroupCoverUpload} 
                      className="hidden"
                    />

                    {newGroupCover && (
                      <div className="mt-3 p-2 bg-gray-55/15 rounded-2xl border border-gray-100 text-center relative max-w-sm mx-auto">
                        <span className="text-[9px] text-gray-400 block mb-1">معاينة غلاف المجموعة المختار:</span>
                        <img 
                          src={newGroupCover} 
                          alt="Cover Preview" 
                          className="mx-auto h-24 w-full object-cover rounded-xl border border-[#D4AF37]/30" 
                        />
                        <button 
                          type="button" 
                          onClick={() => setNewGroupCover('')}
                          className="mt-1 text-[9px] text-red-600 hover:underline inline-block"
                        >
                          حذف الغلاف المحدد ✕
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      <span className="text-[10px] text-gray-400 select-none pt-0.5 ml-1">أو اختر تصنيف سريع:</span>
                      {[
                        { label: 'شمامسة وخدمة ⛪', url: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&h=300' },
                        { label: 'اجتماع شباب 👥', url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&h=300' },
                        { label: 'كشافة وموسيقى 🎶', url: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=600&h=300' },
                        { label: 'دراسات كنسية 📚', url: 'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?auto=format&fit=crop&w=600&h=300' }
                      ].map(preset => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setNewGroupCover(preset.url)}
                          className={`px-2 py-1 text-[9px] rounded-lg border transition ${
                            newGroupCover === preset.url ? 'bg-[#4A0E17] text-white border-[#4A0E17]' : 'bg-gray-50 text-gray-600 border-gray-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">وصف المجموعة والترحيب المبدئي:</label>
                    <textarea 
                      rows={2}
                      placeholder="اكتب نبذة عن المجموعة وأهدافها الكنسية..."
                      value={newGroupDesc}
                      onChange={e => setNewGroupDesc(e.target.value)}
                      className="w-full px-3 py-2 bg-[#FAF6F0] border rounded-xl text-xs text-right outline-none resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 text-left">
                    <button 
                      onClick={() => {
                        if (!newGroupName.trim()) {
                          alert('من فضلك اكتب اسماً صالحاً للمجموعة! 👥');
                          return;
                        }
                        const finalCover = newGroupCover || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&h=300';
                        addSocialGroup({
                          name: newGroupName,
                          description: newGroupDesc || 'مجموعة كنسية تشاركية للخدمة والنقاش.',
                          coverUrl: finalCover,
                          privacy: newGroupPrivacy
                        });
                        setNewGroupName('');
                        setNewGroupDesc('');
                        setNewGroupCover('');
                        setShowCreateGroupModal(false);
                      }}
                      className="px-4 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white text-[11px] rounded-xl shadow cursor-pointer font-bold"
                    >
                      تأسيس وإطلاق المجموعة الآن ⚡👥
                    </button>
                    <button 
                      onClick={() => setShowCreateGroupModal(false)}
                      className="px-3 py-2 bg-gray-150 text-gray-750 text-[11px] font-bold rounded-xl cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </motion.div>
              )}

              {activeGroup ? (
                /* Group detail page */
                <div className="space-y-6">
                  {/* Back button */}
                  <button 
                    onClick={() => setActiveGroup(null)}
                    className="px-3 py-1.5 bg-white border border-[#EBE3D5] text-gray-750 hover:bg-[#FAF6F0] text-[11px] font-bold rounded-xl flex items-center gap-1 cursor-pointer transition shadow-sm w-fit mr-1"
                  >
                    <span>← العودة لجميع المجموعات الكنسية</span>
                  </button>

                  {/* Group header card */}
                  <div className="bg-white rounded-3xl border border-[#EBE3D5] overflow-hidden shadow-sm">
                    <div className="h-44 md:h-64 relative bg-[#4A0E17]">
                      <img 
                        src={activeGroup.coverUrl} 
                        alt={activeGroup.name} 
                        className="w-full h-full object-cover" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent flex flex-col justify-end p-5 text-white">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <h2 className="text-md md:text-lg font-black">{activeGroup.name}</h2>
                            <p className="text-[10px] md:text-xs text-gray-200 opacity-90 max-w-xl">{activeGroup.description}</p>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <span className={`px-2 py-1 text-[9px] rounded-lg font-bold flex items-center gap-1 ${
                              activeGroup.privacy === 'public' ? 'bg-emerald-500/85' : 'bg-amber-500/85'
                            }`}>
                              {activeGroup.privacy === 'public' ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                              <span>{activeGroup.privacy === 'public' ? 'مجموعة عامة' : 'خاصة ومغلقة'}</span>
                            </span>
                            <span className="px-2.5 py-1 bg-black/50 text-white text-[9px] rounded-lg font-bold">
                              {activeGroup.memberIds.length} عضو
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Member actions and details footer */}
                    <div className="p-4 bg-[#FAF6F0] flex flex-wrap items-center justify-between gap-3 border-t border-[#EBE3D5]">
                      <span className="text-[10px] text-gray-500 font-bold">
                        مؤسس المجموعة: {users.find(u => u.id === activeGroup.creatorId)?.name || 'خادم كنسي'}
                      </span>
                      
                      {activeGroup.creatorId !== currentUser.id ? (
                        <button 
                          onClick={() => {
                            leaveSocialGroup(activeGroup.id);
                            setActiveGroup(null);
                          }}
                          className="px-3 py-1 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-[10px] font-bold rounded-lg cursor-pointer transition"
                        >
                          مغادرة المجموعة 🚪
                        </button>
                      ) : (
                        <span className="text-[10px] text-indigo-700 font-extrabold bg-indigo-50 border border-indigo-150 px-2.5 py-0.5 rounded-lg">
                          أنت مؤسس ومسؤول المجموعة 🛡️
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Founder Controls / Admin Panel (Approval of pending requests) If user is founder */}
                  {activeGroup.creatorId === currentUser.id && (activeGroup.pendingRequestIds || []).length > 0 && (
                    <div className="bg-[#FAF6F0] p-4 rounded-3xl border border-amber-300 shadow-inner space-y-3">
                      <h3 className="text-xs font-black text-[#4A0E17] flex items-center gap-1">
                        <Sparkles className="w-4 h-4 text-[#D4AF37] animate-pulse" />
                        طلبات الانضمام المعلقة للمراجعة والموافقة ({activeGroup.pendingRequestIds.length})
                      </h3>
                      <div className="divide-y divide-gray-200/50">
                        {activeGroup.pendingRequestIds.map(reqId => {
                          const reqUser = users.find(u => u.id === reqId);
                          if (!reqUser) return null;
                          return (
                            <div key={reqId} className="py-2 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <img src={reqUser.photoUrl} alt="Avatar shadow" className="w-7 h-7 rounded-full object-cover shrink-0" />
                                <div className="text-right">
                                  <span className="block text-xs font-bold text-gray-800">{reqUser.name}</span>
                                  <span className="block text-[8px] text-gray-400">{reqUser.churchName} - {reqUser.talent}</span>
                                </div>
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => approveJoinRequest(activeGroup.id, reqId)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[9px] font-bold cursor-pointer transition flex items-center gap-0.5"
                                >
                                  <Check className="w-3 h-3" /> موافقة
                                </button>
                                <button
                                  onClick={() => rejectJoinRequest(activeGroup.id, reqId)}
                                  className="px-2.5 py-1 bg-gray-150 text-gray-700 hover:bg-gray-200 rounded-lg text-[9px] font-bold cursor-pointer transition"
                                >
                                  رفض
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Group Content Block (Checks privacy and membership keys) */}
                  {activeGroup.privacy === 'private' && !activeGroup.memberIds.includes(currentUser.id) && activeGroup.creatorId !== currentUser.id ? (
                    /* Locked private warning layout */
                    <div className="bg-white rounded-3xl p-10 border border-[#EBE3D5] text-center space-y-3 shadow-sm">
                      <Lock className="w-12 h-12 text-[#4A0E17] mx-auto animate-bounce" />
                      <h4 className="font-extrabold text-[#4A0E17] text-sm">محتوى المجموعة مغلق وخاص 🔐</h4>
                      <p className="text-gray-500 text-xs max-w-sm mx-auto leading-relaxed">
                        عذراً يا غالي! هذه المجموعة الكنسية خاصة ومغلقة وتحمي منشورات وتفاعلات المدارس والشمامسة. تفضل بطلب الانضمام من القائمة لتتمكن من تصفح المحتويات.
                      </p>
                    </div>
                  ) : (
                    /* Active members and feed */
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      
                      {/* Left Block: Group posts feed */}
                      <div className="md:col-span-8 space-y-6">
                        
                        {/* Feed post creation inside the group */}
                        <div className="bg-white rounded-3xl p-4 border border-[#EBE3D5] shadow-sm space-y-3">
                          <h4 className="font-bold text-xs text-slate-800">شارك منشوراً في الـمجموعة 📝</h4>
                          <div className="flex items-start gap-2.5">
                            <img src={userProfilePhoto} alt="Yours" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            <div className="flex-1 space-y-2">
                              <textarea 
                                rows={2}
                                value={postContent}
                                onChange={e => setPostContent(e.target.value)}
                                placeholder="اكتب مشاركتك الكنسية أو العلمية لزملائك في المجموعة..."
                                className="w-full py-2 px-3 border border-[#EBE3D5] rounded-xl text-xs placeholder-gray-400 text-right outline-none resize-none focus:border-[#4A0E17]"
                              />

                              {/* Media Preview inside Group Post Form */}
                              {groupMediaUrl && (
                                <div className="relative mt-2 rounded-2xl overflow-hidden border border-gray-200 bg-black/5 max-h-48 flex justify-center items-center">
                                  {groupMediaType === 'image' ? (
                                    <img src={groupMediaUrl} alt="Group Snippet Preview" className="max-h-48 object-contain" />
                                  ) : (
                                    <video src={groupMediaUrl} controls className="max-h-48 object-contain" />
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => { setGroupMediaUrl(''); setGroupMediaType('none'); }}
                                    className="absolute top-2 left-2 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 text-xs cursor-pointer"
                                    title="حذف المرفق"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}

                              <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => groupPostMediaInputRef.current?.click()}
                                    className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-gray-50 text-indigo-700 border border-gray-100 rounded-xl text-[10px] font-bold transition cursor-pointer"
                                    title="أضف صورة أو فيديو للمجموعة"
                                  >
                                    <Image className="w-3.5 h-3.5" />
                                    <span>صورة / فيديو 📱</span>
                                  </button>
                                  
                                  <input 
                                    type="file" 
                                    accept="image/*,video/*" 
                                    ref={groupPostMediaInputRef} 
                                    onChange={handleGroupPostFileUpload} 
                                    className="hidden"
                                  />
                                </div>

                                <div className="flex gap-2">
                                  <button
                                    onClick={() => {
                                      if (!postContent.trim() && !groupMediaUrl) return;
                                      addSocialPost(postContent, groupMediaType, groupMediaUrl || undefined, 'public', activeGroup.id);
                                      setPostContent('');
                                      setGroupMediaUrl('');
                                      setGroupMediaType('none');
                                      triggerNotification('تم النشر بمجموعة الكنيسة ⚡', 'تمت إضافة مشاركتك بداخل منشورات المجموعة بنجاح.');
                                    }}
                                    className="px-4 py-2 bg-gradient-to-l from-[#4A0E17] to-[#7B1120] text-white text-[10px] font-extrabold rounded-xl shadow-sm transition cursor-pointer active:scale-95"
                                  >
                                    نشر في الـمجموعة ✨
                                  </button>
                                </div>
                              </div>

                            </div>
                          </div>
                        </div>

                        {/* Computed Group Posts List */}
                        <div className="space-y-6">
                          {(() => {
                            const groupPosts = socialPosts.filter(p => p.groupId === activeGroup.id);
                            if (groupPosts.length === 0) {
                              return (
                                <div className="bg-white rounded-3xl p-10 text-center text-gray-400 border border-[#EBE3D5]">
                                  <Send className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                                  <span className="block font-bold text-xs">لا توجد أي منشورات كنسية داخل المجموعة بعد، شارك أول فكرة الآن! 😊</span>
                                </div>
                              );
                            }
                            
                            return groupPosts.map(post => {
                              return (
                                <div key={post.id} className="bg-white rounded-3xl p-5 border border-[#EBE3D5] shadow-sm space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <img src={post.senderPhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=40&h=40'} alt={post.senderName} className="w-8.5 h-8.5 rounded-full object-cover border" />
                                      <div className="text-right">
                                        <span className="block text-xs font-bold text-gray-800">{post.senderName}</span>
                                        <span className="block text-[8px] text-gray-400">
                                          {new Date(post.timestamp).toLocaleDateString('ar-EG')} - منشور بالجروب
                                        </span>
                                      </div>
                                    </div>
                                    
                                    {currentUser.id === post.senderId && (
                                      <button 
                                        onClick={() => deleteSocialPost(post.id)}
                                        className="text-gray-400 hover:text-red-500 cursor-pointer transition p-1"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  
                                  <p className="text-slate-800 text-xs leading-relaxed whitespace-pre-wrap">{post.content}</p>
                                  
                                  <div className="flex items-center gap-3 border-t pt-2.5 border-gray-100">
                                    <button
                                      onClick={() => toggleLikePost(post.id)}
                                      className={`text-[10px] font-bold flex items-center gap-1 ${
                                        post.likedByMe ? 'text-[#4A0E17]' : 'text-gray-400 hover:text-gray-600'
                                      }`}
                                    >
                                      <Heart className="w-3.5 h-3.5 fill-current" />
                                      <span>{post.likesCount} {post.likedByMe ? 'أعجبني' : 'إعجاب'}</span>
                                    </button>
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>

                      </div>

                      {/* Right Block: Active Members Sidebar list */}
                      <div className="md:col-span-4 space-y-4">
                        <div className="bg-white rounded-3xl p-4 border border-[#EBE3D5] shadow-sm space-y-3">
                          <h4 className="font-bold text-xs text-gray-900 border-b pb-2">أعضاء المجموعة الحاليين ({activeGroup.memberIds.length})</h4>
                          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                            {activeGroup.memberIds.map(mId => {
                              const memb = users.find(u => u.id === mId);
                              if (!memb) return null;
                              return (
                                <div key={mId} className="flex items-center gap-2 py-1">
                                  <img src={memb.photoUrl} alt="memb shadow" className="w-6 h-6 rounded-full object-cover shrink-0" />
                                  <div className="text-right">
                                    <span className="block text-[10px] font-bold text-gray-800 truncate max-w-[125px]">{memb.name}</span>
                                    <span className="block text-[8px] text-gray-400 shrink-0">{memb.role === 'admin' ? 'مسؤول المجموعة' : 'عضو مشارك'}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                    </div>
                  )}

                </div>
              ) : (
                /* Main Group directory list */
                <div className="space-y-6">
                  {/* Top directory header and controls */}
                  <div className="bg-gradient-to-l from-[#4A0E17] to-[#7A1D28] text-white p-5 rounded-3xl shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="space-y-1 text-center md:text-right">
                      <h2 className="text-xs md:text-sm font-black flex items-center justify-center md:justify-start gap-1">
                        <Users className="w-5 h-5 text-[#D4AF37]" />
                        <span>منتدى المجموعات والجروبات الكنسية في المـجتمع 👥</span>
                      </h2>
                      <p className="text-[10px] text-gray-200 opacity-90">
                        مساحات تفاعلية مخصصة للمدارس، فرق الشمامسة، الكشافة، والمجالس التعليمية لتبادل الدروس والقرارات الكنسية.
                      </p>
                    </div>
                    <button
                      onClick={() => setShowCreateGroupModal(true)}
                      className="px-3.5 py-2 bg-[#D4AF37] hover:bg-[#bfa032] text-[#4A0E17] text-[11px] font-extrabold rounded-xl transition duration-155 cursor-pointer shadow-md flex items-center gap-1.5 shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-[#4A0E17]" />
                      تأسيس مجموعة اجتماعية جديدة ✨
                    </button>
                  </div>

                  {/* Groups grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {socialGroups.map(group => {
                      const isMember = group.memberIds.includes(currentUser.id) || group.creatorId === currentUser.id;
                      const isPending = !isMember && (group.pendingRequestIds || []).includes(currentUser.id);
                      
                      return (
                        <div key={group.id} className="bg-white rounded-3xl border border-[#EBE3D5] overflow-hidden shadow-sm flex flex-col min-h-[190px]">
                          <div className="h-20 bg-slate-100 relative shrink-0">
                            <img src={group.coverUrl} alt="Group Card Cover" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/45 flex items-start justify-between p-3">
                              <span className={`px-2 py-0.5 rounded-md text-[8px] font-black text-white flex items-center gap-1 ${
                                group.privacy === 'public' ? 'bg-emerald-600/90' : 'bg-amber-600/90'
                              }`}>
                                {group.privacy === 'public' ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                <span>{group.privacy === 'public' ? 'مجموعة عامة' : 'خاصة ومغلقة'}</span>
                              </span>
                              
                              <span className="text-[9px] text-white font-bold bg-black/40 px-1.5 py-0.5 rounded-md">
                                {group.memberIds.length} عضو
                              </span>
                            </div>
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                            <div className="space-y-1">
                              <h3 className="text-xs font-black text-gray-900 leading-tight truncate">{group.name}</h3>
                              <p className="text-[10px] text-gray-500 line-clamp-2 leading-relaxed min-h-[30px]">{group.description}</p>
                            </div>

                            {/* Action switcher */}
                            <div className="pt-2 text-left shrink-0">
                              {isMember ? (
                                <button
                                  onClick={() => setActiveGroup(group)}
                                  className="w-full py-1.5 bg-gradient-to-l from-[#4A0E17] to-[#8C2D38] hover:from-[#3D0B13] text-white text-[10px] font-black rounded-xl transition duration-155 cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                                >
                                  <span>تصفح المجموعة 🚪</span>
                                </button>
                              ) : isPending ? (
                                <button
                                  disabled
                                  className="w-full py-1.5 bg-slate-100 text-slate-400 border border-slate-200 text-[10px] font-bold rounded-xl cursor-not-allowed"
                                >
                                  طلب انضمامك قيد المراجعة... ⏳
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    joinSocialGroup(group.id);
                                    triggerNotification('تم تقديم طلب الانضمام 👥', `تم تسجيل الانضمام أو إرسال الطلب لجروب: "${group.name}".`);
                                  }}
                                  className="w-full py-1.5 bg-[#4A0E17]/10 hover:bg-[#4A0E17]/20 text-[#4A0E17] text-[10px] font-black rounded-xl transition cursor-pointer"
                                >
                                  {group.privacy === 'public' ? 'انضمام فوري ⚡' : 'طلب انضمام للمجموعة 🔒'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                </div>
              )}
            </div>
          ) : (
            <>
              {/* 4. Write Post Section (Similar to Facebook "بماذا تفكر يا أحمد؟") */}
              {activeTab === 'feed' && (
            <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] shadow-sm space-y-4">
              <div className="flex items-start gap-3">
                <img 
                  src={userProfilePhoto} 
                  alt={currentUser.name} 
                  className="w-10 h-10 rounded-full object-cover border"
                />
                
                <form onSubmit={handleCreatePostSubmit} className="flex-1 space-y-3">
                  <textarea
                    rows={2}
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder={`بماذا تفكر يا ${currentUser.name.split(' ')[0]}؟ شارك عائلتك منشوراً أو دعاءً كنسياً... ✨`}
                    className="w-full py-2 px-3 border border-none focus:outline-none focus:ring-0 text-sm placeholder-gray-450 text-right resize-none"
                  />

                  {/* Attachment indicator if any */}
                  {mediaUrl && (
                    <div className="relative rounded-2xl overflow-hidden border border-[#EBE3D5] bg-gray-50 max-h-48 group">
                      {mediaType === 'image' ? (
                        <img src={mediaUrl} alt="Snippet to publish" className="w-full h-full object-contain" />
                      ) : (
                        <video src={mediaUrl} controls className="w-full max-h-48 object-contain" />
                      )}
                      <button 
                        type="button" 
                        onClick={() => { setMediaUrl(''); setMediaType('none'); }}
                        className="absolute top-2 left-2 bg-red-650 hover:bg-red-700 text-white rounded-full p-1 text-xs cursor-pointer"
                        title="إلغاء المرفق"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                    
                    <div className="flex gap-2">
                      <button 
                        type="button" 
                        onClick={() => postMediaInputRef.current?.click()}
                        className="flex items-center gap-1 px-3 py-1.5 hover:bg-gray-50 text-indigo-700 border border-gray-100 rounded-xl text-xs transition cursor-pointer"
                        title="أضف صورة"
                      >
                        <Image className="w-4 h-4" />
                        <span>صورة</span>
                      </button>
                      <button 
                        type="button" 
                        onClick={() => postMediaInputRef.current?.click()}
                        className="flex items-center gap-1 px-3 py-1.5 hover:bg-gray-50 text-emerald-700 border border-gray-100 rounded-xl text-xs transition cursor-pointer"
                        title="أضف فيديو"
                      >
                        <Video className="w-4 h-4" />
                        <span>فيديو</span>
                      </button>
                      
                      <div className="flex items-center gap-1 px-2.5 bg-gray-50 border rounded-xl">
                        <span className="text-[10px] text-gray-500 select-none">الخصوصية:</span>
                        <select 
                          value={postPrivacy} 
                          onChange={(e) => setPostPrivacy(e.target.value as 'public' | 'followers')}
                          className="bg-transparent border-none text-[10px] font-bold text-[#4A0E17] py-1 cursor-pointer outline-none"
                        >
                          <option value="public">العامة 🌐</option>
                          <option value="followers">المتابعون فقط 👥</option>
                        </select>
                      </div>

                      <input 
                        type="file" 
                        accept="image/*,video/*" 
                        ref={postMediaInputRef} 
                        onChange={(e) => handleFileUpload(e, 'post')} 
                        className="hidden"
                      />
                    </div>

                    <button 
                      type="submit"
                      disabled={!postContent.trim() && !mediaUrl}
                      className="px-5 py-2 bg-gradient-to-l from-[#4A0E17] to-[#7B1120] text-white text-xs font-bold rounded-xl shadow-md cursor-pointer transition active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      نشر المنشور الآن ✨
                    </button>

                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 5. Posts Feed Cards list */}
          <div className="space-y-6">
            
            {/* Compute visible posts according to privacy and ownership */}
            {socialPosts
              .filter(p => {
                // Block list safety filtering
                const isBlockedByMe = currentUser?.blockedUserIds?.includes(p.senderId);
                const senderUser = users.find(u => u.id === p.senderId);
                const isBlockedByThem = senderUser?.blockedUserIds?.includes(currentUser?.id || '');
                if (isBlockedByMe || isBlockedByThem) return false;

                // If browsing specific user, show only their posts
                if (browsedUser !== null && p.senderId !== browsedUser.id) {
                  return false;
                }
                // Privacy check
                if (p.senderId === currentUser.id) return true;
                if (p.privacy === 'public') return true;
                // If followers, show only if followers list includes it
                return followingUsers.includes(p.senderId);
              })
              .map((post) => {
                const alreadyLiked = post.likes.includes(currentUser.id);
                
                // Active emojis helper
                const baseReactions = (post.reactions || {}) as Record<string, string[]>;
                const hasReactions = Object.values(baseReactions).some(list => list.length > 0);
                const reactionsSummary = Object.entries(baseReactions)
                  .filter(([_, list]) => list.length > 0)
                  .map(([emoji, list]) => `${emoji} ${list.length}`)
                  .join(' • ');

                return (
                  <motion.div 
                    key={post.id} 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-3xl border border-[#EBE3D5] shadow-sm overflow-hidden text-right relative"
                  >
                    
                    {/* Post Card Header */}
                    <div className="p-4 md:p-5 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={() => {
                            const match = users.find(u => u.id === post.senderId);
                            if (match) {
                              setBrowsedUser(match);
                              setActiveTab('profile');
                            }
                          }}
                          className="hover:opacity-80 cursor-pointer"
                        >
                          <img 
                            src={post.senderPhoto || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150'} 
                            alt={post.senderName} 
                            className="w-10 h-10 rounded-full object-cover border"
                          />
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => {
                                const match = users.find(u => u.id === post.senderId);
                                if (match) {
                                  setBrowsedUser(match);
                                  setActiveTab('profile');
                                }
                              }}
                              className="font-extrabold text-sm text-gray-900 hover:underline cursor-pointer"
                            >
                              {post.senderName}
                            </button>
                            <span className="text-[8px] bg-amber-50 text-amber-705 border border-amber-200 px-1.5 py-0.5 rounded-full">
                              {post.senderRole === 'admin' ? 'مشرف عام كنيسة' : 'خادم شباب'}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-1.5 text-gray-400 text-[10px] font-sans mt-0.5 mt-0.5">
                            <span>
                              {new Date(post.timestamp).toLocaleDateString('ar-EG')} - {new Date(post.timestamp).toLocaleTimeString('ar-EG')}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5">
                              {post.privacy === 'public' ? <Globe className="w-3 h-3 text-gray-450" /> : <Users className="w-3 h-3 text-indigo-500" />}
                              {post.privacy === 'public' ? 'العامة' : 'المتابعون'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Editing / Deleting Controls for owners */}
                      {post.senderId !== currentUser.id && (
                        <button 
                          onClick={() => toggleBlockUser(post.senderId)}
                          className="p-1.5 text-gray-400 hover:text-red-650 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="حظر هذا الحساب تماماً"
                        >
                          <Ban className="w-3.5 h-3.5 text-red-500" />
                        </button>
                      )}
                      {post.senderId === currentUser.id && (
                        <div className="flex gap-1">
                          <button 
                            onClick={() => {
                              setEditingPostId(post.id);
                              setEditingPostContent(post.content);
                              setEditingPostPrivacy(post.privacy);
                            }}
                            className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg transition hover:bg-indigo-50 cursor-pointer"
                            title="تعديل المنشور"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => deleteSocialPost(post.id)}
                            className="p-1.5 text-gray-400 hover:text-red-650 rounded-lg transition hover:bg-red-50 cursor-pointer"
                            title="حذف المنشور"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Post Card Content / Editing view */}
                    {editingPostId === post.id ? (
                      <div className="p-4 bg-slate-50 border-y space-y-3">
                        <textarea
                          rows={3}
                          value={editingPostContent}
                          onChange={(e) => setEditingPostContent(e.target.value)}
                          className="w-full p-2.5 bg-white border rounded-2xl text-xs text-right focus:ring-1 focus:ring-[#4A0E17]"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-gray-500 font-sans">الخصوصية:</span>
                            <select 
                              value={editingPostPrivacy}
                              onChange={(e) => setEditingPostPrivacy(e.target.value as 'public' | 'followers')}
                              className="bg-white border rounded-lg text-[10px] py-1 cursor-pointer"
                            >
                              <option value="public">العامة 🌐</option>
                              <option value="followers">المتابعون 👥</option>
                            </select>
                          </div>
                          <div className="flex gap-1.5">
                            <button 
                              onClick={() => handleSavePostEdit(post.id)}
                              className="px-3.5 py-1.5 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-lg text-[11px] font-bold cursor-pointer"
                            >
                              حفظ التعديل ✔️
                            </button>
                            <button 
                              onClick={() => setEditingPostId(null)}
                              className="px-3 py-1.5 bg-white hover:bg-gray-100 text-gray-500 rounded-lg text-[11px]"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Display Text Content */
                      <div className="px-5 pb-4 text-xs md:text-sm text-gray-800 leading-relaxed font-sans whitespace-pre-wrap">
                        {post.content}
                      </div>
                    )}

                    {/* Post Media Attachment */}
                    {post.mediaUrl && !editingPostId && (
                      <div className="relative border-t border-gray-50 max-h-[460px] bg-slate-950 overflow-hidden flex items-center justify-center group/media">
                        {post.mediaType === 'image' ? (
                          <div 
                            onClick={() => setFullscreenMedia({ url: post.mediaUrl!, type: 'image' })}
                            className="w-full relative cursor-zoom-in"
                          >
                            <img 
                              src={post.mediaUrl} 
                              alt="Attached post element" 
                              className="w-full max-h-[460px] object-cover transition hover:scale-[1.015] duration-300"
                              referrerPolicy="no-referrer"
                            />
                            {/* Overlay hover prompt */}
                            <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/media:opacity-100 transition duration-200 flex items-center justify-center">
                              <span className="bg-black/60 text-white rounded-full px-4 py-2 text-[10px] md:text-xs font-bold flex items-center gap-1.5 backdrop-blur-md">
                                <Eye className="w-3.5 h-3.5 text-amber-400" />
                                عرض الصورة بالكامل 🌐
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full relative">
                            <video 
                              src={post.mediaUrl} 
                              controls 
                              className="w-full max-h-[460px] object-contain"
                            />
                            {/* Full-screen video launcher button */}
                            <button
                              onClick={() => setFullscreenMedia({ url: post.mediaUrl!, type: 'video' })}
                              className="absolute top-3 left-3 bg-black/65 text-white p-2 rounded-xl text-[10px] font-bold flex items-center gap-1.5 backdrop-blur-md hover:bg-black/80 transition cursor-pointer"
                              title="تكبير الفيديو لكامل الشاشة"
                            >
                              <Maximize className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                              كامل الشاشة
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Likes and Reactions summary row */}
                    <div className="px-5 py-2.5 bg-gray-55/15 border-t border-gray-100 flex justify-between items-center text-[10px] md:text-xs">
                      
                      <div className="flex items-center gap-1 text-[#4A0E17] font-bold font-sans">
                        {hasReactions ? (
                          <span className="flex items-center gap-1.5">
                            <ThumbsUp className="w-3 md:w-3.5 h-3 md:h-3.5 text-indigo-600 fill-indigo-200" />
                            <span>{reactionsSummary}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400">كن أول من يتفاعل 👍</span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-gray-450 font-sans">
                        <span>{post.comments.length} تعليقات</span>
                        <span>•</span>
                        <span>{post.sharesCount} مشاركات</span>
                      </div>

                    </div>

                    {/* facebook Interaction Bar (Like Popover & Comments, Share toggles) */}
                    <div className="relative border-y border-gray-50 flex divide-x divide-gray-100/50">
                      
                      {/* Rich Popover Reactions trigger wrapper */}
                      <div 
                        onMouseEnter={() => setHoveredPostId(post.id)}
                        onMouseLeave={() => setHoveredPostId(null)}
                        className="flex-1 relative py-2.5 text-center"
                      >
                        {/* Hover Drawer Popover bar */}
                        <AnimatePresence>
                          {hoveredPostId === post.id && (
                            <motion.div 
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ opacity: 1, y: -45 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute left-1/2 -translate-x-1/2 bg-white rounded-full px-2 py-1 flex items-center gap-2 shadow-2xl border border-gray-200 z-50 animate-bounce-subtle"
                            >
                              {REACTION_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  onClick={() => { reactToPost(post.id, emoji); setHoveredPostId(null); }}
                                  className="text-lg hover:scale-135 transition duration-150 cursor-pointer"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <button 
                          onClick={() => toggleLikePost(post.id)}
                          className={`w-full flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer ${
                            alreadyLiked ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700'
                          }`}
                        >
                          <ThumbsUp className={`w-4 h-4 ${alreadyLiked ? 'fill-indigo-100 text-indigo-600 animate-pulse' : 'text-gray-400'}`} />
                          <span>{alreadyLiked ? 'أعجبني وباقي التفاعلات' : 'إعجاب'}</span>
                        </button>
                      </div>

                      <div className="flex-1 py-2.5 text-center">
                        <button 
                          onClick={() => {
                            // Focus comment input
                            const el = document.getElementById(`comment-input-${post.id}`);
                            el?.focus();
                          }}
                          className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 transition cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4 text-gray-400" />
                          <span>تعليق</span>
                        </button>
                      </div>

                      <div className="flex-1 py-2.5 text-center">
                        <button 
                          onClick={() => sharePost(post.id)}
                          className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-700 transition cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 text-gray-400" />
                          <span>مشاركة</span>
                        </button>
                      </div>

                    </div>

                    {/* Comments block identical to Facebook */}
                    <div className="bg-gray-50 p-4 space-y-4">
                      
                      {post.comments.filter(c => !currentUser.blockedUserIds?.includes(c.senderId) && !users.find(u => u.id === c.senderId)?.blockedUserIds?.includes(currentUser.id)).length > 0 && (
                        <div className="space-y-3.5">
                          {post.comments.filter(c => !currentUser.blockedUserIds?.includes(c.senderId) && !users.find(u => u.id === c.senderId)?.blockedUserIds?.includes(currentUser.id)).map((comment) => (
                            <div key={comment.id} className="flex items-start gap-2.5 text-right">
                              <img 
                                src={comment.senderPhoto || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150'} 
                                alt={comment.senderName} 
                                className="w-7 h-7 rounded-full object-cover mt-0.5 border"
                              />
                              <div className="flex-1 max-w-lg">
                                {editingCommentId === comment.id ? (
                                  /* Edit Comment view */
                                  <div className="bg-white p-2.5 rounded-2xl border space-y-1">
                                    <input 
                                      type="text" 
                                      value={editingCommentText}
                                      onChange={e => setEditingCommentText(e.target.value)}
                                      className="w-full p-1 text-xs text-right outline-none font-sans"
                                    />
                                    <div className="flex justify-end gap-1.5 text-[8px] font-bold">
                                      <button 
                                        className="text-emerald-600 hover:underline cursor-pointer"
                                        onClick={() => {
                                          editCommentOnPost(post.id, comment.id, editingCommentText);
                                          setEditingCommentId(null);
                                        }}
                                      >
                                        تأكيد الحفظ ✔️
                                      </button>
                                      <button 
                                        className="text-gray-500 hover:underline cursor-pointer"
                                        onClick={() => setEditingCommentId(null)}
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  /* Display comment card with inline edit options */
                                  <div className="group relative">
                                    <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-gray-150 inline-block text-right">
                                      <span className="block font-black text-[11px] text-gray-900 leading-none">{comment.senderName}</span>
                                      <p className="text-xs text-gray-700 font-sans mt-1.5 leading-relaxed">{comment.content}</p>
                                    </div>
                                    
                                    <span className="block text-[8px] text-gray-400 font-sans pr-2 mt-0.5">
                                      {new Date(comment.timestamp).toLocaleTimeString('ar-EG')} - {new Date(comment.timestamp).toLocaleDateString('ar-EG')}
                                    </span>

                                    {/* Edit controls on hover */}
                                    {comment.senderId === currentUser.id && (
                                      <div className="absolute top-1/2 -left-12 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition flex gap-1">
                                        <button 
                                          onClick={() => {
                                            setEditingCommentId(comment.id);
                                            setEditingCommentText(comment.content);
                                          }}
                                          className="text-gray-400 hover:text-indigo-650 cursor-pointer p-0.5"
                                          title="تعديل التعليق"
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <button 
                                          onClick={() => deleteCommentFromPost(post.id, comment.id)}
                                          className="text-gray-400 hover:text-red-500 cursor-pointer p-0.5"
                                          title="حذف التعليق"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add comments interactive form row */}
                      <div className="flex gap-2 items-center">
                        <img 
                          src={userProfilePhoto} 
                          alt="Yours" 
                          className="w-7 h-7 rounded-full object-cover border"
                        />
                        <div className="flex-1 bg-white border border-gray-200 rounded-full py-1.5 px-3 flex items-center justify-between shadow-inner focus-within:ring-1 focus-within:ring-[#4A0E17]">
                          <input
                            type="text"
                            id={`comment-input-${post.id}`}
                            value={commentsInputs[post.id] || ''}
                            onChange={(e) => setCommentsInputs({ ...commentsInputs, [post.id]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleCommentSubmit(post.id);
                            }}
                            placeholder="اكتب تعليقاً على هذا المنشور... 💬"
                            className="w-full bg-transparent border-none text-xs text-right outline-none pl-3"
                          />
                          <button 
                            onClick={() => handleCommentSubmit(post.id)}
                            className="p-1 hover:bg-[#4A0E17]/5 rounded-full transition cursor-pointer"
                            title="إرسال"
                          >
                            <Send className="w-3.5 h-3.5 text-[#4A0E17]" />
                          </button>
                        </div>
                      </div>

                    </div>

                  </motion.div>
                );
              })}

            {/* Empty feed status */}
            {socialPosts.length === 0 && (
              <div className="bg-white rounded-3xl p-12 text-center text-gray-400 border border-[#EBE3D5]">
                <Send className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <span className="block font-bold text-sm">كن أول من يشارك فكرة أو خدمة على الفيس-بوك الكنسي! 😊📱</span>
              </div>
            )}

          </div>
          </>
          )}

        </div>

      </div>

      {/* Active Direct Messaging Pop-up Box (محادثة خاصة) */}
      {activeDmUser && (
        <div className="fixed bottom-0 left-6 z-50 w-80 md:w-96 bg-white border border-[#EBE3D5] rounded-t-3xl shadow-2xl flex flex-col h-[420px] font-sans">
          <div className="bg-gradient-to-l from-[#4A0E17] to-[#7A1D28] text-white p-3.5 px-4 rounded-t-3xl flex justify-between items-center shrink-0">
            <button 
              onClick={() => { setBrowsedUser(activeDmUser); setActiveTab('profile'); }}
              className="flex items-center gap-2 text-right hover:underline"
            >
              <img 
                src={activeDmUser.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                alt={activeDmUser.name} 
                className="w-8 h-8 rounded-full object-cover border border-white/20"
              />
              <div className="text-right">
                <span className="block text-xs font-bold leading-tight flex items-center gap-1">
                  {activeDmUser.name}
                  {isUserVerified(activeDmUser) && <CheckCircle2 className="w-3 h-3 text-blue-300 fill-blue-800" />}
                </span>
                <span className="block text-[8px] text-white/75">مراسلة خاصة كنسية نشطة 🔒</span>
              </div>
            </button>
            <button 
              onClick={() => setActiveDmUser(null)} 
              className="text-white hover:text-gray-200 p-1 rounded-full cursor-pointer bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Private message feed */}
          <div className="flex-1 overflow-y-auto p-4 bg-amber-50/20 space-y-3 flex flex-col-reverse">
            {(() => {
              const directMsgs = chatMessages.filter(
                msg => 
                  (msg.senderId === currentUser.id && msg.receiverId === activeDmUser.id) ||
                  (msg.senderId === activeDmUser.id && msg.receiverId === currentUser.id)
              );

              if (directMsgs.length === 0) {
                return (
                  <div className="text-center text-gray-400 py-12 text-[10px] space-y-1 my-auto">
                    <Lock className="w-8 h-8 text-gray-200 mx-auto" />
                    <p className="font-bold">المحادثة مشفرة وآمنة تماماً ثنائياً 🤫</p>
                    <p>ابدأ بإرسال رسالة خاصة للسلام والسؤال.</p>
                  </div>
                );
              }

              // Render and reverse lists
              return [...directMsgs].reverse().map(msg => (
                <div 
                  key={msg.id} 
                  className={`flex flex-col max-w-[75%] ${msg.senderId === currentUser.id ? 'self-start' : 'self-end'}`}
                >
                  <div className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    msg.senderId === currentUser.id 
                      ? 'bg-[#4A0E17] text-white rounded-br-none' 
                      : 'bg-white text-gray-800 border border-gray-155 rounded-bl-none'
                  }`}>
                    {msg.content || (msg as any).text}
                  </div>
                  <span className="text-[7.5px] text-gray-400 mt-1 self-end px-1">
                    {new Date(msg.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ));
            })()}
          </div>

          {/* Block checks and Private DM Form input */}
          {currentUser?.blockedUserIds?.includes(activeDmUser.id) ? (
            <div className="p-4 bg-red-50 text-red-700 text-center text-xs font-bold border-t border-red-100 flex flex-col gap-1.5 shrink-0">
              <span>🚫 لقد قمت بحظر هذا الحساب لحماية خصوصيتك</span>
              <button 
                type="button" 
                onClick={() => toggleBlockUser(activeDmUser.id)}
                className="text-[10px] text-[#4A0E17] font-extrabold underline hover:text-[#3d0b13] cursor-pointer"
              >
                اضغط هنا لإلغاء الحظر وتفعيل المراسلة مجدداً
              </button>
            </div>
          ) : activeDmUser.blockedUserIds?.includes(currentUser?.id || '') ? (
            <div className="p-4 bg-gray-50 text-gray-400 text-center text-xs font-semibold border-t border-gray-200 shrink-0">
              🔒 المراسلة الخاصة غير متاحة حالياً مع هذا الحساب
            </div>
          ) : (
            <form onSubmit={handleSendDm} className="p-3 border-t bg-gray-50 flex gap-2 items-center">
              <input 
                type="text" 
                value={dmInput}
                onChange={e => setDmInput(e.target.value)}
                placeholder="اكتب رسالتك الخاصة والسرية للسلام... 🕊️"
                className="flex-1 text-xs px-3.5 py-2.5 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-1 focus:ring-[#4A0E17]"
              />
              <button 
                type="submit"
                className="p-2.5 bg-[#4A0E17] text-white rounded-2xl hover:opacity-90 transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* Followers/Following Modal List (الجهود المتبادلة كنسياً ومراسلتهم الخاصة) */}
      {showFollowersListModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 border border-[#EBE3D5] space-y-4 shadow-2xl relative animate-in fade-in zoom-in duration-150">
            <button 
              onClick={() => setShowFollowersListModal(null)}
              className="absolute top-4 left-4 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="font-extrabold text-[#4A0E17] text-sm text-right flex items-center gap-2 border-b border-gray-100 pb-3">
              <Users className="w-5 h-5 text-amber-700" />
              {showFollowersListModal === 'followers' ? `المتابعون الكنسيون لـ ${activeProfileUser.name} 👥` : `جهات المتابعة لـ ${activeProfileUser.name} 👤`}
            </h3>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {(() => {
                const list = showFollowersListModal === 'followers' 
                  ? getFollowersOfUser(activeProfileUser) 
                  : getFollowingOfUser(activeProfileUser);

                if (list.length === 0) {
                  return (
                    <p className="text-center text-xs text-gray-400 py-12">لا يوجد أحد في هذه القائمة حالياً.</p>
                  );
                }

                return list.map(usr => (
                  <div key={usr.id} className="flex justify-between items-center p-2.5 rounded-2xl hover:bg-gray-50 transition border border-gray-100/50">
                    <button 
                      onClick={() => {
                        setBrowsedUser(usr);
                        setActiveTab('profile');
                        setShowFollowersListModal(null);
                      }}
                      className="flex items-center gap-2.5 text-right hover:opacity-80"
                    >
                      <img 
                        src={usr.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=40&h=40'} 
                        alt={usr.name} 
                        className="w-9 h-9 rounded-full object-cover border border-amber-100"
                      />
                      <div className="text-right">
                        <span className="block text-xs font-bold text-gray-800 flex items-center gap-1">
                          {usr.name}
                          {isUserVerified(usr) && <CheckCircle2 className="w-3 h-3 text-blue-500 fill-blue-50" />}
                        </span>
                        <span className="block text-[8px] text-gray-400">{usr.churchGroup || usr.churchName || 'ابن كنسي محب'}</span>
                      </div>
                    </button>

                    <div className="flex gap-2">
                      {usr.id !== currentUser.id && (
                        <button 
                          onClick={() => {
                            setActiveDmUser(usr);
                            setShowFollowersListModal(null);
                          }}
                          className="px-2.5 py-1 bg-amber-55 text-amber-805 hover:bg-amber-100 text-[10px] font-bold rounded-xl flex items-center gap-1 transition"
                        >
                          <MessageSquare className="w-3 h-3" />
                          مراسلة خاصة
                        </button>
                      )}
                      <button 
                        onClick={() => toggleFollowUser(usr.id)}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded-xl transition ${
                          isFollowing(usr.id) ? 'bg-slate-100 text-slate-500' : 'bg-[#4A0E17] text-white hover:bg-[#3d0b13]'
                        }`}
                      >
                        {isFollowing(usr.id) ? 'يتابع' : 'متابعة'}
                      </button>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Full-screen high definition photo and video media viewer modal (عرض بكامل الشاشة وحفظ) */}
      {fullscreenMedia && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col justify-between p-4">
          {/* Header section with closing and status */}
          <div className="flex justify-between items-center p-3 text-white">
            <button 
              onClick={() => setFullscreenMedia(null)}
              className="bg-white/10 hover:bg-white/20 p-2.5 rounded-full text-white cursor-pointer transition flex items-center gap-1.5"
            >
              <X className="w-5 h-5" />
              <span className="text-xs font-bold">إغلاق المعاينة الكاملة</span>
            </button>
            <div className="text-center">
              <span className="block text-xs font-bold text-amber-400">فحص وتأمين الوسائط الرقمية 🛡️</span>
              <span className="text-[9px] text-gray-400 font-sans">تطوير منصة تواصل اجتماعي آمنة وموثوقة</span>
            </div>
          </div>

          {/* Main Media item display container */}
          <div className="flex-1 flex items-center justify-center p-2 max-h-[85vh]">
            {fullscreenMedia.type === 'video' ? (
              <video 
                src={fullscreenMedia.url} 
                controls 
                autoPlay
                className="max-w-full max-h-[75vh] rounded-2xl shadow-2xl border border-white/10 object-contain"
              />
            ) : (
              <img 
                src={fullscreenMedia.url} 
                alt="Immversive fullscreen preview" 
                className="max-w-full max-h-[75vh] rounded-2xl shadow-2xl object-cover border border-white/10"
                referrerPolicy="no-referrer"
              />
            )}
          </div>

          {/* Footer interactive tools block (حفظ بكامل الشاشة ونسبة التقدم الحرة) */}
          <div className="max-w-md w-full mx-auto p-4 mb-4 bg-white/5 rounded-3xl border border-white/10 text-white space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="text-right">
                <span className="block text-xs font-bold">دقة العرض: عالية الجودة HD ✨</span>
                <span className="text-[10px] text-gray-400">اضغط على زر الحفظ أدناه لتحميل الملف على جهازك.</span>
              </div>
              <button 
                onClick={handleSaveMedia}
                disabled={isSavingMedia}
                className="px-4 py-2 bg-gradient-to-l from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:from-gray-600 disabled:to-gray-700 text-white font-extrabold text-xs rounded-2xl cursor-pointer shadow-lg transition flex items-center gap-1.5"
              >
                <Download className={`w-4 h-4 ${isSavingMedia ? 'animate-bounce' : ''}`} />
                {isSavingMedia ? 'جاري التحميل...' : 'حفظ على جهازك وبطاقتك 💾'}
              </button>
            </div>

            {isSavingMedia && (
              <div className="space-y-1 animate-in fade-in duration-200">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="text-amber-400 font-bold">{mediaSaveProgress}%</span>
                  <span>جاري تشفير وضغط الملف بأعلى سرعة...</span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-1.5 relative overflow-hidden">
                  <div 
                    className="bg-amber-400 h-1.5 rounded-full transition-all duration-100"
                    style={{ width: `${mediaSaveProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
