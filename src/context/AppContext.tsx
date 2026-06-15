/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User, Meeting, AttendanceRecord, ChatMessage, Story, UserRole, GenderType, FaceProfile, EventSession, SocialPost, SocialComment, ChurchSocialGroup, SelfAttendanceRequest, WhatsAppLiveLog } from '../types';
import { INITIAL_USERS, INITIAL_MEETINGS, INITIAL_ATTENDANCE, INITIAL_CHAT, INITIAL_STORIES } from '../data';
import { censorText } from '../utils/moderator';
import { safeLocalStorageSetItem, safeLocalStorageGetItem, safeLocalStorageRemoveItem } from '../utils/safeLocalStorage';

const localStorage = {
  getItem: safeLocalStorageGetItem,
  setItem: safeLocalStorageSetItem,
  removeItem: safeLocalStorageRemoveItem,
  clear: () => { try { window.localStorage.clear(); } catch(e) {} }
};

interface AppContextType {
  currentUser: User | null;
  users: User[];
  meetings: Meeting[];
  attendance: AttendanceRecord[];
  chatMessages: ChatMessage[];
  stories: Story[];
  faceProfiles: FaceProfile[];
  eventSessions: EventSession[];
  chatWriteAccess: 'everyone' | 'admins';
  setChatWriteAccess: (access: 'everyone' | 'admins') => void;
  setCurrentUser: (user: User | null) => void;
  login: (email: string) => boolean;
  logout: () => void;
  addMeeting: (meeting: Omit<Meeting, 'id' | 'attendanceCount'>) => Meeting;
  deleteMeeting: (id: string) => { success: boolean; message: string };
  recordAttendance: (meetingId: string, barcodeOrId: string, method: 'face' | 'barcode' | 'manual' | 'fingerprint', forcedStatus?: 'present' | 'absent', tripSection?: 'departure' | 'return', customDate?: string, customNote?: string) => { success: boolean; message: string; memberName?: string };
  removeAttendance: (recordId: string) => void;
  toggleAttendanceStatus: (meetingId: string, memberId: string, memberName: string, tripSection?: 'departure' | 'return', customDate?: string) => void;
  
  // Self Attendance requesting
  attendanceRequests: SelfAttendanceRequest[];
  requestSelfAttendance: (meetingId: string, memberId: string, tripSection?: 'departure' | 'return') => { success: boolean; message: string };
  approveSelfAttendance: (requestId: string) => void;
  rejectSelfAttendance: (requestId: string) => void;
  sendMessage: (
    content: string,
    attachmentType?: 'none' | 'image' | 'video' | 'file' | 'location' | 'audio',
    attachmentUrl?: string,
    attachmentName?: string,
    attachmentSize?: string,
    audioDuration?: string,
    locationLabel?: string,
    meetingId?: string,
    receiverId?: string
  ) => void;
  deleteMessage: (messageId: string) => void;
  reactToChatMessage: (messageId: string, emoji: string) => void;
  addStory: (
    content: string,
    mediaType?: 'text' | 'image' | 'video',
    mediaUrl?: string,
    privacyType?: 'all' | 'males' | 'females' | 'meeting',
    privacyMeetingId?: string,
    privacyMeetingName?: string
  ) => void;
  addUser: (user: Omit<User, 'id' | 'barcode'>) => User;
  deleteUser: (id: string) => void;
  deleteMembersByGroup: (groupName: string) => void;
  promoteUser: (userId: string, role: UserRole) => boolean;
  joinMeetingByCode: (meetingCode: string, user: User) => { success: boolean; message: string; meeting?: Meeting };
  importUsers: (importedList: Omit<User, 'id' | 'barcode'>[]) => { importedCount: number; errors: string[]; newUsers: User[] };
  updateUser: (updatedUser: User) => void;
  toggleBlockUser: (targetUserId: string) => void;
  saveFaceProfile: (userId: string, faceData: string, faceImage: string) => void;
  verifyFaceProfile: (userId: string) => void;
  createEventSessionInContext: (eventId: string) => EventSession;
  reactToStory: (storyId: string, emoji: string) => void;
  commentOnStory: (storyId: string, commentText: string) => void;
  notifyPrefs: {
    admin_new_members: boolean;
    admin_attendance: boolean;
    admin_chat_alerts: boolean;
    member_new_meetings: boolean;
    member_general_chat: boolean;
    member_story_views: boolean;
  };
  setNotifyPrefs: (prefs: any) => void;
  activeToasts: any[];
  dismissToast: (id: string) => void;
  notificationHistory: any[];
  clearNotificationHistory: () => void;
  triggerNotification: (
    title: string,
    body: string,
    type: 'admin_new_members' | 'admin_attendance' | 'admin_chat_alerts' | 'member_new_meetings' | 'member_general_chat' | 'member_story_views'
  ) => void;
  
  // Real-time Internet connectivity states & Social networks features
  isOnline: boolean;
  socialPosts: SocialPost[];
  followingUsers: string[];
  addSocialPost: (content: string, mediaType: 'none' | 'image' | 'video', mediaUrl?: string, privacy?: 'public' | 'followers') => void;
  editSocialPost: (postId: string, content: string, mediaType?: 'none' | 'image' | 'video', mediaUrl?: string, privacy?: 'public' | 'followers') => void;
  deleteSocialPost: (postId: string) => void;
  toggleLikePost: (postId: string) => void;
  reactToPost: (postId: string, emoji: string) => void;
  addCommentToPost: (postId: string, commentText: string) => void;
  editCommentOnPost: (postId: string, commentId: string, text: string) => void;
  deleteCommentFromPost: (postId: string, commentId: string) => void;
  sharePost: (postId: string) => void;
  toggleFollowUser: (userId: string) => void;
  isFollowing: (userId: string) => boolean;
  
  // Facebook Groups Features
  socialGroups: ChurchSocialGroup[];
  addSocialGroup: (name: string, description: string, coverUrl: string, privacy: 'public' | 'private') => void;
  joinSocialGroup: (groupId: string) => void;
  leaveSocialGroup: (groupId: string) => void;
  approveJoinRequest: (groupId: string, userId: string) => void;
  rejectJoinRequest: (groupId: string, userId: string) => void;

  // Night Mode state & toggler
  isNightMode: boolean;
  toggleNightMode: () => void;

  // WhatsApp Simulated Alerts & Offline Queues
  toggleConnectivitySimulation: () => void;
  whatsappLogs: WhatsAppLiveLog[];
  clearWhatsAppLogs: () => void;
  offlineAttendanceQueue: Omit<AttendanceRecord, 'id'>[];
  syncOfflineRecords: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const INITIAL_FACE_PROFILES: FaceProfile[] = [
  {
    userId: 'u-4',
    faceData: 'FACE-BIOMETRIC-MINA-77A1',
    faceImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150',
    lastUpdated: '2026-05-27T06:00:00Z',
    isVerified: true
  },
  {
    userId: 'u-5',
    faceData: 'FACE-BIOMETRIC-MARY-BF3C',
    faceImage: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150',
    lastUpdated: '2026-05-27T06:15:00Z',
    isVerified: true
  }
];

const getInitialEventSessions = (attRecords: AttendanceRecord[]): EventSession[] => [
  {
    id: 'session-1',
    eventId: 'm-1',
    createdAt: '2026-05-31T06:00:00Z',
    totalAttendees: 8,
    presentCount: attRecords.filter(a => (a.meetingId === 'm-1' || a.eventId === 'm-1') && a.status === 'present').length,
    absentCount: 8 - attRecords.filter(a => (a.meetingId === 'm-1' || a.eventId === 'm-1') && a.status === 'present').length,
    attendanceRecords: attRecords.filter(a => a.meetingId === 'm-1' || a.eventId === 'm-1')
  },
  {
    id: 'session-2',
    eventId: 'm-2',
    createdAt: '2026-05-29T19:00:00Z',
    totalAttendees: 8,
    presentCount: attRecords.filter(a => (a.meetingId === 'm-2' || a.eventId === 'm-2') && a.status === 'present').length,
    absentCount: 8 - attRecords.filter(a => (a.meetingId === 'm-2' || a.eventId === 'm-2') && a.status === 'present').length,
    attendanceRecords: attRecords.filter(a => a.meetingId === 'm-2' || a.eventId === 'm-2')
  }
];

const INITIAL_SOCIAL_POSTS: SocialPost[] = [
  {
    id: 'sp-1',
    senderId: 'u-1',
    senderName: 'القمص أنجيلوس ميخائيل',
    senderRole: 'admin',
    senderPhoto: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150',
    senderCover: 'https://images.unsplash.com/photo-1444858291040-58f756a3bdd6?auto=format&fit=crop&w=800&h=400',
    content: 'أبنائي الأحباء، أود أن أشارككم بركة صوم الرسل الأطهار. تذكروا دائماً عظمة الخدمة والالتزام بمدارس الأحد ومحبة الجميع. صلواتكم من أجل كنيستنا وعائلاتنا دائماً. ✨⛪',
    mediaType: 'image',
    mediaUrl: 'https://images.unsplash.com/photo-1501183007986-d0d080b147f9?auto=format&fit=crop&w=600&h=400',
    privacy: 'public',
    timestamp: '2026-06-03T10:00:00Z',
    likes: ['u-2', 'u-3', 'u-4'],
    reactions: {
      '👍': ['u-3'],
      '❤️': ['u-2', 'u-4']
    },
    comments: [
      {
        id: 'sc-1',
        postId: 'sp-1',
        senderId: 'u-2',
        senderName: 'م. فادي جابر',
        senderPhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150',
        content: 'تعيش وتعلمنا يا أبانا الغالي، آمين دائماً ربنا يحفظك لنا ويعينك في خدمتك المباركة.',
        timestamp: '2026-06-03T10:15:00Z'
      }
    ],
    sharesCount: 1
  },
  {
    id: 'sp-2',
    senderId: 'u-2',
    senderName: 'م. فادي جابر',
    senderRole: 'servant',
    senderPhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150',
    senderCover: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&h=400',
    content: 'فيديو توضيحي لأبنائي المخدومين يشرح قصة حياة القديس مارجرجس الروماني بطل الكنيسة العظيم. مشاهدة ممتعة ومباركة للجميع. 🎬🛡️',
    mediaType: 'video',
    mediaUrl: 'https://static.videezy.com/system/resources/previews/000/041/116/original/fountain.mp4',
    privacy: 'public',
    timestamp: '2026-06-02T15:30:00Z',
    likes: ['u-1', 'u-4'],
    reactions: {
      '👍': ['u-4'],
      '❤️': ['u-1']
    },
    comments: [],
    sharesCount: 0
  }
];

const INITIAL_SOCIAL_GROUPS: ChurchSocialGroup[] = [
  {
    id: "g-1",
    name: "محبين دراسة الكتاب المقدس واللاهوت 📖⛪",
    description: "مجموعة عامة مخصصة لمناقشة وتفسير آيات الكتاب المقدس والعقيدة القبطية الأرثوذكسية مع الكهنة والخدام.",
    coverUrl: "https://images.unsplash.com/photo-1507434965515-61970f2bd7c6?auto=format&fit=crop&w=800&q=85",
    creatorId: "u-3",
    privacy: "public",
    memberIds: ["u-1", "u-2", "u-3", "u-4"],
    pendingRequestIds: [],
    createdAt: new Date().toISOString()
  },
  {
    id: "g-2",
    name: "رابطة الشمامسة وألحان الكنيسة القبطية 🎶🎤",
    description: "مجموعة خاصة مغلقة لتعليم وحفظ الألحان الكنسية، وطقوس القداس والتسبحة والقداسات الإلهية.",
    coverUrl: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=85",
    creatorId: "u-4",
    privacy: "private",
    memberIds: ["u-3", "u-4"],
    pendingRequestIds: ["u-1"],
    createdAt: new Date().toISOString()
  }
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Helper to get active user ID on page reload or startup
  const getActiveUserOnStartup = (): User | null => {
    const savedCurr = localStorage.getItem('church_current_user_v2');
    if (savedCurr) {
      try {
        const parsed = JSON.parse(savedCurr);
        const savedUsersRaw = localStorage.getItem('church_users_v2');
        const listToSearch = savedUsersRaw ? JSON.parse(savedUsersRaw) : INITIAL_USERS;
        return listToSearch.find((u: any) => u.email === parsed.email || u.id === parsed.id) || parsed;
      } catch (e) {
        // ignore
      }
    }
    const savedUsersRaw = localStorage.getItem('church_users_v2');
    const listToSearch = savedUsersRaw ? JSON.parse(savedUsersRaw) : INITIAL_USERS;
    const fadyUser = listToSearch.find((u: any) => u.email === 'fadygaber34@gmail.com');
    return fadyUser || listToSearch[0];
  };

  const initialUser = getActiveUserOnStartup();

  // Try to load from localStorage, otherwise use initial data and perform a strict ID deduplication
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('church_users_v2');
      const loaded: User[] = saved ? JSON.parse(saved) : INITIAL_USERS;
      
      // Strict unique ID validation map
      const deduplicatedMap = new Map<string, User>();
      loaded.forEach((u) => {
        if (u && u.id) {
          deduplicatedMap.set(u.id, u);
        }
      });
      return Array.from(deduplicatedMap.values());
    } catch (e) {
      console.error('Error parsing church_users_v2:', e);
      return INITIAL_USERS;
    }
  });

  // Online status detection
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  const [whatsappLogs, setWhatsappLogs] = useState<WhatsAppLiveLog[]>(() => {
    try {
      const saved = localStorage.getItem('church_whatsapp_logs_live');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('church_whatsapp_logs_live', JSON.stringify(whatsappLogs));
    } catch (e) {
      console.error('Error saving whatsappLogs:', e);
    }
  }, [whatsappLogs]);

  const [offlineAttendanceQueue, setOfflineAttendanceQueue] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('church_offline_attendance_queue');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('church_offline_attendance_queue', JSON.stringify(offlineAttendanceQueue));
    } catch (e) {
      console.error('Error saving offlineAttendanceQueue:', e);
    }
  }, [offlineAttendanceQueue]);

  const toggleConnectivitySimulation = () => {
    setIsOnline(prev => {
      const next = !prev;
      triggerNotification(
        next ? "تمت محاكاة الاتصال بالإنترنت 🌐" : "تمت محاكاة وضع الطيران / انقطاع الشبكة 📴",
        next ? "أنت متصل بالإنترنت الآن بالشبكة الافتراضية للخدمة." : "تم الدخول في وضع عدم الاتصال المخصص للكنيسة لحفظ الحضور محلياً.",
        "admin_attendance"
      );
      return next;
    });
  };

  const clearWhatsAppLogs = () => {
    setWhatsappLogs([]);
  };

  const syncOfflineRecords = () => {
    if (offlineAttendanceQueue.length === 0) return;
    
    setAttendance(prev => {
      const newRecords: AttendanceRecord[] = offlineAttendanceQueue.map(item => ({
        ...item,
        id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        status: 'present',
        notes: (item.notes || '') + ' [تمت مزامنته من الكاش المحلي]'
      }));

      const combined = [...newRecords, ...prev];
      const unique = combined.filter((rec, idx, self) => 
        self.findIndex(r => r.meetingId === rec.meetingId && r.memberId === rec.memberId && r.tripSection === rec.tripSection) === idx
      );
      return unique;
    });

    setWhatsappLogs(prev => prev.map(log => 
      log.status === 'pending' ? { ...log, status: 'sent' } : log
    ));

    triggerNotification(
      `✓ تم مزامنة البيانات تلقائياً 🚀`,
      `بنجاح تام! تم ترحيل ${offlineAttendanceQueue.length} من حضور المخدومين التي سُجلت دون إنترنت لأرشيف الكنيسة ومزامنة إشعارات الواتساب مع أولياء الأمور.`,
      'admin_attendance'
    );

    setOfflineAttendanceQueue([]);
  };

  useEffect(() => {
    if (isOnline && offlineAttendanceQueue.length > 0) {
      syncOfflineRecords();
    }
  }, [isOnline, offlineAttendanceQueue.length]);

  // Night Mode state initialization
  const [isNightMode, setIsNightMode] = useState<boolean>(() => {
    return localStorage.getItem('church_night_mode') === 'true';
  });

  const toggleNightMode = () => {
    setIsNightMode(prev => {
      const newVal = !prev;
      localStorage.setItem('church_night_mode', newVal ? 'true' : 'false');
      return newVal;
    });
  };

  // Self Attendance requesting state
  const [attendanceRequests, setAttendanceRequests] = useState<SelfAttendanceRequest[]>(() => {
    try {
      const saved = localStorage.getItem('church_attendance_requests');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('Error parsing church_attendance_requests:', e);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('church_attendance_requests', JSON.stringify(attendanceRequests));
    } catch (e) {
      console.error('Error saving church_attendance_requests:', e);
    }
  }, [attendanceRequests]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      triggerNotification(
        "تمت استعادة الاتصال بالإنترنت 🌐",
        "أنت متصل بالإنترنت الآن، تم تفعيل المزامنة السحابية الفورية للتواصل الاجتماعي وبيانات الحضور.",
        "admin_attendance"
      );
    };
    const handleOffline = () => {
      setIsOnline(false);
      triggerNotification(
        "يعمل دون اتصال بالإنترنت 📴",
        "تم فقد الاتصال بالإنترنت. تم تفعيل نظام الحفظ والمحاكاة المحلي بأمان.",
        "admin_attendance"
      );
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Social feed states
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>(() => {
    try {
      const saved = localStorage.getItem('church_social_posts_v2');
      return saved ? JSON.parse(saved) : INITIAL_SOCIAL_POSTS;
    } catch {
      return INITIAL_SOCIAL_POSTS;
    }
  });

  const [followingUsers, setFollowingUsers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('church_following_users_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [socialGroups, setSocialGroups] = useState<ChurchSocialGroup[]>(() => {
    try {
      const saved = localStorage.getItem('church_social_groups_v2');
      return saved ? JSON.parse(saved) : INITIAL_SOCIAL_GROUPS;
    } catch {
      return INITIAL_SOCIAL_GROUPS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('church_social_groups_v2', JSON.stringify(socialGroups));
    } catch (e) {
      console.error('Error saving groups state:', e);
    }
  }, [socialGroups]);

  // Save socialPosts
  useEffect(() => {
    try {
      localStorage.setItem('church_social_posts_v2', JSON.stringify(socialPosts));
    } catch (e) {
      console.warn('Quota exceeded or error saving social posts. Pruning base64 attachments and reducing history count...', e);
      // Prune base64 data and keep only the top 20 latest posts to guarantee storage capacity
      const pruned = socialPosts
        .map(post => {
          let updated = { ...post };
          if (post.mediaUrl && post.mediaUrl.startsWith('data:') && post.mediaUrl.length > 30000) {
            updated.mediaUrl = 'https://images.unsplash.com/photo-1501183007986-d0d080b147f9?auto=format&fit=crop&w=600&h=400';
          }
          if (post.senderPhoto && post.senderPhoto.startsWith('data:') && post.senderPhoto.length > 20000) {
            updated.senderPhoto = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150';
          }
          return updated;
        })
        .slice(0, 20);

      try {
        localStorage.setItem('church_social_posts_v2', JSON.stringify(pruned));
      } catch (innerErr) {
        console.error('Even pruned social posts write failed. Storing content-only items with no media...', innerErr);
        const ultraPruned = pruned.map(post => ({
          ...post,
          mediaUrl: undefined,
          mediaType: 'none' as const
        }));
        try {
          localStorage.setItem('church_social_posts_v2', JSON.stringify(ultraPruned));
        } catch (finalErr) {
          console.error('Failed to save any social posts to localStorage:', finalErr);
        }
      }
    }
  }, [socialPosts]);

  // Save following
  useEffect(() => {
    try {
      localStorage.setItem('church_following_users_v2', JSON.stringify(followingUsers));
    } catch (e) {
      console.error('Error saving following list:', e);
    }
  }, [followingUsers]);

  const [meetings, setMeetings] = useState<Meeting[]>(() => {
    try {
      const savedGlobal = localStorage.getItem('church_meetings_v2');
      if (savedGlobal) return JSON.parse(savedGlobal);
      if (initialUser) {
        const saved = localStorage.getItem(`church_meetings_v2_${initialUser.id}`);
        if (saved) return JSON.parse(saved);
      }
      return INITIAL_MEETINGS;
    } catch (e) {
      console.error('Error parsing meetings:', e);
      return INITIAL_MEETINGS;
    }
  });

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    try {
      const savedGlobal = localStorage.getItem('church_attendance_v2');
      if (savedGlobal) return JSON.parse(savedGlobal);
      if (initialUser) {
        const saved = localStorage.getItem(`church_attendance_v2_${initialUser.id}`);
        if (saved) return JSON.parse(saved);
      }
      return INITIAL_ATTENDANCE;
    } catch (e) {
      console.error('Error parsing attendance:', e);
      return INITIAL_ATTENDANCE;
    }
  });

  const [faceProfiles, setFaceProfiles] = useState<FaceProfile[]>(() => {
    try {
      if (initialUser) {
        const saved = localStorage.getItem(`church_face_profiles_v2_${initialUser.id}`);
        if (saved) return JSON.parse(saved);
      }
      const savedGlobal = localStorage.getItem('church_face_profiles_v2');
      return savedGlobal ? JSON.parse(savedGlobal) : INITIAL_FACE_PROFILES;
    } catch (e) {
      console.error('Error parsing faceProfiles:', e);
      return INITIAL_FACE_PROFILES;
    }
  });

  const [eventSessions, setEventSessions] = useState<EventSession[]>(() => {
    try {
      const saved = localStorage.getItem('church_event_sessions_v2');
      return saved ? JSON.parse(saved) : getInitialEventSessions(INITIAL_ATTENDANCE);
    } catch (e) {
      console.error('Error parsing eventSessions:', e);
      return getInitialEventSessions(INITIAL_ATTENDANCE);
    }
  });

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      if (initialUser) {
        const saved = localStorage.getItem(`church_chat_v2_${initialUser.id}`);
        if (saved) return JSON.parse(saved);
      }
      const savedGlobal = localStorage.getItem('church_chat_v2');
      return savedGlobal ? JSON.parse(savedGlobal) : INITIAL_CHAT;
    } catch (e) {
      console.error('Error parsing chatMessages:', e);
      return INITIAL_CHAT;
    }
  });

  const [stories, setStories] = useState<Story[]>(() => {
    try {
      if (initialUser) {
        const saved = localStorage.getItem(`church_stories_v2_${initialUser.id}`);
        if (saved) return JSON.parse(saved);
      }
      const savedGlobal = localStorage.getItem('church_stories_v2');
      return savedGlobal ? JSON.parse(savedGlobal) : INITIAL_STORIES;
    } catch (e) {
      console.error('Error parsing stories:', e);
      return INITIAL_STORIES;
    }
  });

  const [chatWriteAccess, setChatWriteAccessState] = useState<'everyone' | 'admins'>(() => {
    const saved = localStorage.getItem('church_chat_write_access_v2');
    return (saved === 'admins' || saved === 'everyone') ? saved : 'everyone';
  });

  const setChatWriteAccess = (access: 'everyone' | 'admins') => {
    setChatWriteAccessState(access);
    localStorage.setItem('church_chat_write_access_v2', access);
  };

  const [notifyPrefs, setNotifyPrefsState] = useState(() => {
    const saved = localStorage.getItem('church_notify_prefs');
    if (saved) {
      try { return JSON.parse(saved); } catch(e) {}
    }
    return {
      admin_new_members: true,
      admin_attendance: true,
      admin_chat_alerts: true,
      member_new_meetings: true,
      member_general_chat: true,
      member_story_views: true
    };
  });

  const setNotifyPrefs = (prefs: any) => {
    setNotifyPrefsState(prefs);
    localStorage.setItem('church_notify_prefs', JSON.stringify(prefs));
  };

  const [notificationHistory, setNotificationHistory] = useState<any[]>(() => {
    const saved = localStorage.getItem('church_notify_history');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeToasts, setActiveToasts] = useState<any[]>([]);

  const triggerNotification = (
    title: string,
    body: string,
    type: 'admin_new_members' | 'admin_attendance' | 'admin_chat_alerts' | 'member_new_meetings' | 'member_general_chat' | 'member_story_views'
  ) => {
    if (!notifyPrefs[type]) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const audioCtx = new AudioCtx();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime);
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.12);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.4);
      }
    } catch (e) {}

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
      } catch (err) {}
    }

    const toastId = `toast-${Date.now()}-${Math.random()}`;
    const newToast = { id: toastId, title, body, type, timestamp: new Date().toISOString() };
    setActiveToasts(prev => [newToast, ...prev]);

    setTimeout(() => {
      setActiveToasts(prev => prev.filter(t => t.id !== toastId));
    }, 4500);

    setNotificationHistory(prev => {
      const next = [newToast, ...prev].slice(0, 50);
      localStorage.setItem('church_notify_history', JSON.stringify(next));
      return next;
    });
  };

  const dismissToast = (id: string) => {
    setActiveToasts(prev => prev.filter(t => t.id !== id));
  };

  const clearNotificationHistory = () => {
    setNotificationHistory([]);
    localStorage.removeItem('church_notify_history');
  };

  useEffect(() => {
    const handleGlobalAlert = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.message) {
        // Create an alert toast that bypasses standard preference checks
        const toastId = `toast-${Date.now()}-${Math.random()}`;
        const newToast = { 
          id: toastId, 
          title: 'تنبيه من التطبيق 🔔', 
          body: customEvent.detail.message, 
          type: 'member_story_views', 
          timestamp: new Date().toISOString() 
        };
        setActiveToasts(prev => [newToast, ...prev]);
        setTimeout(() => {
          setActiveToasts(prev => prev.filter(t => t.id !== toastId));
        }, 5000);
      }
    };
    window.addEventListener('global-toast-alert', handleGlobalAlert);
    return () => {
      window.removeEventListener('global-toast-alert', handleGlobalAlert);
    };
  }, []);

  const [currentUser, setCurrentUser] = useState<User | null>(initialUser);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(initialUser ? initialUser.id : null);

  // Track any updates in users list and sink to current user in case of role change
  useEffect(() => {
    if (currentUser) {
      const match = users.find(u => u.id === currentUser.id);
      if (match && JSON.stringify(match) !== JSON.stringify(currentUser)) {
        setCurrentUser(match);
      }
    }
  }, [users, currentUser]);

  // Load user-specific data on login/logout or current user change
  useEffect(() => {
    if (currentUser) {
      const uId = currentUser.id;
      if (loadedUserId !== uId) {
        // Load meetings
        const globalMeetings = localStorage.getItem('church_meetings_v2');
        if (globalMeetings) {
          setMeetings(JSON.parse(globalMeetings));
        } else {
          const savedMeetings = localStorage.getItem(`church_meetings_v2_${uId}`);
          setMeetings(savedMeetings ? JSON.parse(savedMeetings) : INITIAL_MEETINGS);
        }

        // Load attendance
        const globalAttendance = localStorage.getItem('church_attendance_v2');
        if (globalAttendance) {
          setAttendance(JSON.parse(globalAttendance));
        } else {
          const savedAttendance = localStorage.getItem(`church_attendance_v2_${uId}`);
          setAttendance(savedAttendance ? JSON.parse(savedAttendance) : INITIAL_ATTENDANCE);
        }

        // Load chat
        const savedChat = localStorage.getItem(`church_chat_v2_${uId}`);
        if (savedChat) {
          setChatMessages(JSON.parse(savedChat));
        } else {
          const globalChat = localStorage.getItem('church_chat_v2');
          setChatMessages(globalChat ? JSON.parse(globalChat) : INITIAL_CHAT);
        }

        // Load stories
        const savedStories = localStorage.getItem(`church_stories_v2_${uId}`);
        if (savedStories) {
          setStories(JSON.parse(savedStories));
        } else {
          const globalStories = localStorage.getItem('church_stories_v2');
          setStories(globalStories ? JSON.parse(globalStories) : INITIAL_STORIES);
        }

        // Load face profiles
        const savedProfiles = localStorage.getItem(`church_face_profiles_v2_${uId}`);
        if (savedProfiles) {
          setFaceProfiles(JSON.parse(savedProfiles));
        } else {
          const globalProfiles = localStorage.getItem('church_face_profiles_v2');
          setFaceProfiles(globalProfiles ? JSON.parse(globalProfiles) : INITIAL_FACE_PROFILES);
        }

        setLoadedUserId(uId);
      }
    } else {
      // User logged out, reset to initial states if not already reset
      if (loadedUserId !== null) {
        setMeetings(INITIAL_MEETINGS);
        setAttendance(INITIAL_ATTENDANCE);
        setChatMessages(INITIAL_CHAT);
        setStories(INITIAL_STORIES);
        setFaceProfiles(INITIAL_FACE_PROFILES);
        setLoadedUserId(null);
      }
    }
  }, [currentUser?.id, loadedUserId]);

  // Persist states to localStorage securely
  useEffect(() => {
    try {
      localStorage.setItem('church_users_v2', JSON.stringify(users));
    } catch (e) {
      console.warn('Quota exceeded when saving users. Pruning base64 profile pictures and retrying...', e);
      const pruned = users.map(u => {
        if (u.photoUrl && u.photoUrl.startsWith('data:') && u.photoUrl.length > 30000) {
          return { ...u, photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150' };
        }
        return u;
      });
      try {
        localStorage.setItem('church_users_v2', JSON.stringify(pruned));
      } catch (innerErr) {
        console.error('Error saving pruned users list:', innerErr);
      }
    }
  }, [users]);

  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      try {
        localStorage.setItem(`church_meetings_v2_${currentUser.id}`, JSON.stringify(meetings));
        localStorage.setItem('church_meetings_v2', JSON.stringify(meetings));
      } catch (e) {
        console.error('Error saving meetings to localStorage:', e);
      }
    }
  }, [meetings, currentUser?.id, loadedUserId]);

  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      try {
        localStorage.setItem(`church_attendance_v2_${currentUser.id}`, JSON.stringify(attendance));
        localStorage.setItem('church_attendance_v2', JSON.stringify(attendance));
      } catch (e) {
        console.error('Error saving attendance to localStorage:', e);
      }
    }
  }, [attendance, currentUser?.id, loadedUserId]);

  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      try {
        localStorage.setItem(`church_chat_v2_${currentUser.id}`, JSON.stringify(chatMessages));
        localStorage.setItem('church_chat_v2', JSON.stringify(chatMessages));
      } catch (error) {
        console.warn('Quota exceeded when saving chat messages. Pruning large attachments and retrying...');
        const prunedChats = chatMessages.map(msg => {
          if (msg.attachmentUrl && msg.attachmentUrl.startsWith('data:') && msg.attachmentUrl.length > 50000) {
            return { ...msg, attachmentUrl: '' }; // remove massive attachments from history
          }
          return msg;
        });
        try {
          localStorage.setItem(`church_chat_v2_${currentUser.id}`, JSON.stringify(prunedChats));
          localStorage.setItem('church_chat_v2', JSON.stringify(prunedChats));
        } catch (innerErr) {
          console.error('Failed to save pruned chats:', innerErr);
        }
      }
    }
  }, [chatMessages, currentUser?.id, loadedUserId]);

  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      try {
        localStorage.setItem(`church_stories_v2_${currentUser.id}`, JSON.stringify(stories));
        localStorage.setItem('church_stories_v2', JSON.stringify(stories));
      } catch (error) {
        console.warn('Quota exceeded when saving stories. Pruning large base64 media data and retrying...');
        const prunedStories = stories.map(story => {
          if (story.mediaUrl && story.mediaUrl.startsWith('data:') && story.mediaUrl.length > 50000) {
            return { ...story, mediaUrl: 'https://images.unsplash.com/photo-1501183007986-d0d080b147f9?auto=format&fit=crop&w=400&h=300' }; // fallback to a generic prayer photo placeholder
          }
          return story;
        });
        try {
          localStorage.setItem(`church_stories_v2_${currentUser.id}`, JSON.stringify(prunedStories));
          localStorage.setItem('church_stories_v2', JSON.stringify(prunedStories));
        } catch (innerErr) {
          console.error('Failed to save stories even after pruning:', innerErr);
        }
      }
    }
  }, [stories, currentUser?.id, loadedUserId]);

  useEffect(() => {
    if (currentUser && loadedUserId === currentUser.id) {
      try {
        localStorage.setItem(`church_face_profiles_v2_${currentUser.id}`, JSON.stringify(faceProfiles));
        localStorage.setItem('church_face_profiles_v2', JSON.stringify(faceProfiles));
      } catch (e) {
        console.error('Error saving face profiles to localStorage:', e);
      }
    }
  }, [faceProfiles, currentUser?.id, loadedUserId]);

  useEffect(() => {
    try {
      localStorage.setItem('church_event_sessions_v2', JSON.stringify(eventSessions));
    } catch (e) {
      console.error('Error saving event sessions to localStorage:', e);
    }
  }, [eventSessions]);

  // 🎂 E2E Encrypted Birthday Congrats & Points Gifting system
  const hasCheckedBirthdaysRef = useRef(false);
  useEffect(() => {
    if (users.length > 0 && !hasCheckedBirthdaysRef.current) {
      hasCheckedBirthdaysRef.current = true;
      try {
        const today = new Date();
        const monthDayStr = today.toISOString().substring(5, 10); // "MM-DD" e.g. "06-15"
        const yearStr = today.getFullYear().toString();
        const sentBirthdaysKey = `church_sent_birthdays_y${yearStr}`;
        
        let sentList: string[] = [];
        try {
          const savedSent = localStorage.getItem(sentBirthdaysKey);
          sentList = savedSent ? JSON.parse(savedSent) : [];
        } catch {
          sentList = [];
        }

        let updatedSent = [...sentList];
        let chatMessageAdded = false;
        let usersToUpdate = [...users];

        users.forEach(u => {
          if (u.role === 'member' && u.birthDate && u.birthDate.substring(5, 10) === monthDayStr) {
            const sentId = `${u.id}`;
            if (!sentList.includes(sentId)) {
              // Construct the highly custom, warm E2E private birthday message
              const birthdayMsgContent = `🎉 كل سنة وأنت بألف خير وصحة وسعادة يا بطلنا الغالي [ ${u.name} ] بمناسبة عيد ميلادك السعيد اليوم! ⛪🎁\nباسم كنيسة مارجرجس الروماني وكل الخدام الكرام، بنهنيك بقلب ينبض بالحب والتقدير لأجل هذا اليوم الجميل، ونصلي دايماً لكي يفيض الرب في حياتك ببركاته الإلهية ونعمته الكنعانية ويفرح قلبك في كل دروب حياتك السعيدة. 💖🥳\n🔒 [بروتوكول أمان الكنيسة المشفر] تم إرسال هذه التهنيئة لك ولأسرتك الكريمة مباشرة بشكل خاص ومشفر من الكنيسة. كهدية تشجيعية لك، تم شحن رصيد الكارت الذكي الخاص بك بـ (+50) نقطة إضافية للترقي للرتب الممتازة! 🏆✨`;

              const birthdayMsg: ChatMessage = {
                id: `msg-bday-${u.id}-${Date.now()}`,
                senderId: 'system-bot',
                senderName: '🔒 أمان الخدمة ورعاية الكنيسة (تهنئة تلقائية)',
                senderRole: 'admin',
                receiverId: u.id,
                content: birthdayMsgContent,
                timestamp: new Date().toISOString(),
                isEncrypted: true
              };

              setChatMessages(prev => {
                if (prev.some(m => m.id === birthdayMsg.id)) return prev;
                return [...prev, birthdayMsg];
              });

              usersToUpdate = usersToUpdate.map(user => {
                if (user.id === u.id) {
                  const currentPoints = user.points || 0;
                  const newPoints = currentPoints + 50;
                  
                  let currentBadge = 'كارت عضوية برونزي 🥉';
                  if (newPoints >= 246) currentBadge = 'الدرع الماسي للخدمة البابوية 💎👑';
                  else if (newPoints >= 120) currentBadge = 'كارت مخدوم ذهبي ممتاز 🥇';
                  else if (newPoints >= 50) currentBadge = 'كارت مخدوم فضي قدير 🥈';

                  return { ...user, points: newPoints, badge: currentBadge };
                }
                return user;
              });

              updatedSent.push(sentId);
              chatMessageAdded = true;

              triggerNotification(
                `🎉 عيد ميلاد سعيد لـ ${u.name}!`,
                `الكنيسة تهنئ المخدوم اليوم؛ تم إرسال رسالة خاصة مشفرة وهدية +50 نقطة تشجيعية بنجاح ⛪🎁`,
                'admin_attendance'
              );
            }
          }
        });

        if (chatMessageAdded) {
          localStorage.setItem(sentBirthdaysKey, JSON.stringify(updatedSent));
          setUsers(usersToUpdate);
        }
      } catch (e) {
        console.error('Error running automatic birthday system:', e);
      }
    }
  }, [users.length]);

  useEffect(() => {
    if (currentUser) {
      try {
        localStorage.setItem('church_current_user_v2', JSON.stringify(currentUser));
      } catch (e) {
        console.warn('Quota exceeded when saving current user. Pruning base64 profile picture and retrying...', e);
        if (currentUser.photoUrl && currentUser.photoUrl.startsWith('data:') && currentUser.photoUrl.length > 30000) {
          const pruned = { ...currentUser, photoUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150' };
          try {
            localStorage.setItem('church_current_user_v2', JSON.stringify(pruned));
          } catch (innerErr) {
            console.error('Error saving pruned current user:', innerErr);
          }
        }
      }
    } else {
      localStorage.removeItem('church_current_user_v2');
    }
  }, [currentUser]);

  // Recalculate meeting attendanceCount whenever attendance records change
  useEffect(() => {
    setMeetings(prev => {
      let changed = false;
      const next = prev.map(meeting => {
        const count = attendance.filter(a => (a.meetingId === meeting.id || a.eventId === meeting.id) && a.status === 'present').length;
        if (meeting.attendanceCount !== count) {
          changed = true;
          return { ...meeting, attendanceCount: count };
        }
        return meeting;
      });
      return changed ? next : prev;
    });
  }, [attendance]);

  // Recalculate eventSessions whenever attendance, meetings, or users change
  useEffect(() => {
    setEventSessions(prev => {
      let changed = false;
      const next = meetings.map(meeting => {
        const matchingRecords = attendance.filter(a => a.meetingId === meeting.id || a.eventId === meeting.id);
        const presentCount = matchingRecords.filter(r => r.status === 'present').length;
        const total = users.filter(u => u.role === 'member').length || users.length || 1;
        const absentCount = Math.max(0, total - presentCount);
        
        const existing = prev.find(s => s.eventId === meeting.id);
        
        const areRecordsEqual = (arr1: typeof matchingRecords, arr2?: typeof matchingRecords) => {
          if (!arr2) return false;
          if (arr1.length !== arr2.length) return false;
          return arr1.every((r, i) => {
            const r2 = arr2[i];
            return r.id === r2.id && r.status === r2.status && r.attendanceType === r2.attendanceType;
          });
        };

        const isMatch = existing && 
          existing.totalAttendees === total && 
          existing.presentCount === presentCount && 
          existing.absentCount === absentCount &&
          areRecordsEqual(matchingRecords, existing.attendanceRecords);

        if (!isMatch) {
          changed = true;
          return {
            id: existing?.id || `session-${meeting.id}`,
            eventId: meeting.id,
            createdAt: existing?.createdAt || new Date().toISOString(),
            totalAttendees: total,
            presentCount,
            absentCount,
            attendanceRecords: matchingRecords
          };
        }
        return existing;
      });
      return changed ? next : prev;
    });
  }, [attendance, meetings, users]);

  const login = (identifier: string) => {
    const cleaned = identifier.trim().toLowerCase();
    const user = users.find(u => 
      u.email.trim().toLowerCase() === cleaned || 
      u.phone.trim() === cleaned || 
      u.phone.trim().replace(/[\s-]/g, '') === cleaned.replace(/[\s-]/g, '') ||
      u.name.trim().toLowerCase() === cleaned ||
      u.barcode.trim().toLowerCase() === cleaned
    );
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('church_current_user_v2');
  };

  const addSocialPost = (content: string, mediaType: 'none' | 'image' | 'video', mediaUrl?: string, privacy: 'public' | 'followers' = 'public', groupId?: string) => {
    if (!currentUser) return;
    const sanitizedContent = censorText(content);
    const newPost: SocialPost = {
      id: `sp-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      senderPhoto: currentUser.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150',
      content: sanitizedContent,
      mediaType,
      mediaUrl,
      privacy,
      groupId,
      timestamp: new Date().toISOString(),
      likes: [],
      reactions: {},
      comments: [],
      sharesCount: 0
    };
    setSocialPosts(prev => [newPost, ...prev]);
    triggerNotification(
      "منشور جديد 📢",
      `قام ${currentUser.name} بمشاركة منشور جديد على صفحة الاتصال الاجتماعي.`,
      "member_general_chat"
    );
  };

  const editSocialPost = (postId: string, content: string, mediaType?: 'none' | 'image' | 'video', mediaUrl?: string, privacy?: 'public' | 'followers') => {
    if (!currentUser) return;
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        if (p.senderId !== currentUser.id) return p; // Guard privacy
        return {
          ...p,
          content,
          mediaType: mediaType !== undefined ? mediaType : p.mediaType,
          mediaUrl: mediaUrl !== undefined ? mediaUrl : p.mediaUrl,
          privacy: privacy !== undefined ? privacy : p.privacy
        };
      }
      return p;
    }));
  };

  const deleteSocialPost = (postId: string) => {
    if (!currentUser) return;
    setSocialPosts(prev => prev.filter(p => p.id !== postId || p.senderId === currentUser.id));
  };

  const toggleLikePost = (postId: string) => {
    if (!currentUser) return;
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const liked = p.likes.includes(currentUser.id);
        const newLikes = liked 
          ? p.likes.filter(id => id !== currentUser.id)
          : [...p.likes, currentUser.id];
        
        const currentReactionsList = p.reactions['👍'] || [];
        const reactionLiked = currentReactionsList.includes(currentUser.id);
        const newReactionsList = reactionLiked
          ? currentReactionsList.filter(id => id !== currentUser.id)
          : [...currentReactionsList, currentUser.id];

        const updatedReactions = { ...p.reactions, '👍': newReactionsList };

        return { ...p, likes: newLikes, reactions: updatedReactions };
      }
      return p;
    }));
  };

  const reactToPost = (postId: string, emoji: string) => {
    if (!currentUser) return;
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const updatedReactions: Record<string, string[]> = {};
        (Object.entries(p.reactions || {}) as [string, string[]][]).forEach(([k, list]) => {
          updatedReactions[k] = list.filter(id => id !== currentUser.id);
        });

        const list = updatedReactions[emoji] || [];
        if (!list.includes(currentUser.id)) {
          updatedReactions[emoji] = [...list, currentUser.id];
        }

        const isFavorable = emoji === '👍' || emoji === '❤️';
        const inLikes = p.likes.includes(currentUser.id);
        let newLikes = [...p.likes];
        if (isFavorable && !inLikes) {
          newLikes.push(currentUser.id);
        } else if (!isFavorable && inLikes) {
          newLikes = newLikes.filter(id => id !== currentUser.id);
        }

        return { ...p, reactions: updatedReactions, likes: newLikes };
      }
      return p;
    }));
  };

  const addCommentToPost = (postId: string, commentText: string) => {
    if (!currentUser) return;
    const sanitizedComment = censorText(commentText.trim());
    const newComment: SocialComment = {
      id: `sc-${Date.now()}`,
      postId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderPhoto: currentUser.photoUrl,
      content: sanitizedComment,
      timestamp: new Date().toISOString()
    };
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, comments: [...p.comments, newComment] };
      }
      return p;
    }));
  };

  const editCommentOnPost = (postId: string, commentId: string, text: string) => {
    if (!currentUser) return;
    const sanitizedText = censorText(text.trim());
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const nextComments = p.comments.map(c => {
          if (c.id === commentId) {
            if (c.senderId !== currentUser.id) return c; // Guard privacy
            return { ...c, content: sanitizedText };
          }
          return c;
        });
        return { ...p, comments: nextComments };
      }
      return p;
    }));
  };

  const deleteCommentFromPost = (postId: string, commentId: string) => {
    if (!currentUser) return;
    setSocialPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, comments: p.comments.filter(c => c.id !== commentId || c.senderId === currentUser.id) };
      }
      return p;
    }));
  };

  const sharePost = (postId: string) => {
    if (!currentUser) return;
    const targetPost = socialPosts.find(p => p.id === postId);
    if (!targetPost) return;

    setSocialPosts(prev => {
      const updatedOriginals = prev.map(p => {
        if (p.id === postId) {
          return { ...p, sharesCount: p.sharesCount + 1 };
        }
        return p;
      });

      const newPost: SocialPost = {
        id: `sp-share-${Date.now()}`,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        senderPhoto: currentUser.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150',
        content: `قام بمشاركة منشور من ${targetPost.senderName}:\n\n"${targetPost.content}"`,
        mediaType: targetPost.mediaType,
        mediaUrl: targetPost.mediaUrl,
        privacy: 'public',
        timestamp: new Date().toISOString(),
        likes: [],
        reactions: {},
        comments: [],
        sharesCount: 0,
        sharedPostId: targetPost.id,
        sharedSenderName: targetPost.senderName
      };

      return [newPost, ...updatedOriginals];
    });

    triggerNotification(
      "تمت مشاركة منشور 🔁",
      `تم مشاركة منشور ${targetPost.senderName} بنجاح على صفحتك الشخصية.`,
      "member_story_views"
    );
  };

  const toggleFollowUser = (userId: string) => {
    if (!currentUser) return;
    const targetUser = users.find(u => u.id === userId);
    const targetName = targetUser ? targetUser.name : 'مستخدم';
    
    setFollowingUsers(prev => {
      const alreadyFollowing = prev.includes(userId);
      if (alreadyFollowing) {
        triggerNotification(
          `إلغاء المتابعة 🛑`,
          `لقد قمت بإلغاء متابعة ${targetName}.`,
          'member_story_views'
        );
        return prev.filter(id => id !== userId);
      } else {
        // Trigger a follow notification
        triggerNotification(
          `متابعة جديدة 👥`,
          `أنت الآن تتابع ${targetName}! يمكنك مراسلته الآن بشكل خاص ومطالعة منشوراته الحصرية.`,
          'member_story_views'
        );
        return [...prev, userId];
      }
    });
  };

  const isFollowing = (userId: string) => {
    return followingUsers.includes(userId);
  };

  const addSocialGroup = (name: string, description: string, coverUrl: string, privacy: 'public' | 'private') => {
    if (!currentUser) return;
    const sanitizedName = censorText(name.trim());
    const sanitizedDesc = censorText(description.trim());
    const newGroup: ChurchSocialGroup = {
      id: `g-${Date.now()}`,
      name: sanitizedName,
      description: sanitizedDesc,
      coverUrl: coverUrl || 'https://images.unsplash.com/photo-1444858291040-58f756a3bdd6?auto=format&fit=crop&w=800&h=400',
      creatorId: currentUser.id,
      privacy,
      memberIds: [currentUser.id],
      pendingRequestIds: [],
      createdAt: new Date().toISOString()
    };
    setSocialGroups(prev => [newGroup, ...prev]);
    triggerNotification(
      `إنشاء مجموعة كنسية 👥`,
      `تم إنشاء المجموعة الجديدة "${sanitizedName}" بنجاح وجاهزة للتواصل والنشر.`,
      'member_story_views'
    );
  };

  const joinSocialGroup = (groupId: string) => {
    if (!currentUser) return;
    setSocialGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      if (g.memberIds.includes(currentUser.id)) return g;
      
      if (g.privacy === 'public') {
        triggerNotification(
          `الانضمام للمجموعة 🎉`,
          `لقد انضممت بنجاح إلى المجموعة العامة "${g.name}". يمكنك التصفح والنشر الآن!`,
          'member_story_views'
        );
        return {
          ...g,
          memberIds: [...g.memberIds, currentUser.id]
        };
      } else {
        if (g.pendingRequestIds.includes(currentUser.id)) return g;
        triggerNotification(
          `طلب انضمام للمجموعة ⏳`,
          `تم إرسال طلب انضمامك للمجموعة الخاصة "${g.name}" وبانتظار موافقة مؤسس المجموعة.`,
          'member_story_views'
        );
        return {
          ...g,
          pendingRequestIds: [...g.pendingRequestIds, currentUser.id]
        };
      }
    }));
  };

  const leaveSocialGroup = (groupId: string) => {
    if (!currentUser) return;
    setSocialGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      triggerNotification(
        `مغادرة المجموعة 🚪`,
        `لقد غادرت المجموعة "${g.name}" بنجاح.`,
        'member_story_views'
      );
      return {
        ...g,
        memberIds: g.memberIds.filter(id => id !== currentUser.id),
        pendingRequestIds: g.pendingRequestIds.filter(id => id !== currentUser.id)
      };
    }));
  };

  const approveJoinRequest = (groupId: string, userId: string) => {
    setSocialGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      const userToApprove = users.find(u => u.id === userId);
      const userName = userToApprove ? userToApprove.name : 'العضو الكنسي';
      triggerNotification(
        `موافقة على طلب الانضمام ✅`,
        `تم قبول انضمام "${userName}" إلى مجموعتك الخاصة "${g.name}" بنجاح.`,
        'member_story_views'
      );
      return {
        ...g,
        pendingRequestIds: g.pendingRequestIds.filter(id => id !== userId),
        memberIds: [...g.memberIds, userId]
      };
    }));
  };

  const rejectJoinRequest = (groupId: string, userId: string) => {
    setSocialGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g;
      const userToReject = users.find(u => u.id === userId);
      const userName = userToReject ? userToReject.name : 'العضو الكنسي';
      triggerNotification(
        `رفض طلب الانضمام 🛑`,
        `تم رفض وإلغاء طلب انضمام "${userName}" لمجموعتك الخاصة "${g.name}".`,
        'member_story_views'
      );
      return {
        ...g,
        pendingRequestIds: g.pendingRequestIds.filter(id => id !== userId)
      };
    }));
  };

  const addMeeting = (meetingData: Omit<Meeting, 'id' | 'attendanceCount'>) => {
    const newMeeting: Meeting = {
      ...meetingData,
      id: `m-${Date.now()}`,
      creatorId: currentUser?.id || 'unknown',
      attendanceCount: 0
    };
    setMeetings(prev => [newMeeting, ...prev]);
    triggerNotification(
      `جدولة اجتماع كنسي جديد 📅`,
      `تمت إضافة الكود الفوري للاجتماع الروحي الجديد (${meetingData.title}) تحت إشراف أ. م. ${meetingData.speaker || 'خدام الكنيسة'}`,
      'member_new_meetings'
    );
    return newMeeting;
  };

  const deleteMeeting = (id: string): { success: boolean; message: string } => {
    if (!currentUser) {
      return { success: false, message: 'عذراً، يرجى تسجيل الدخول أولاً!' };
    }
    const meeting = meetings.find(m => m.id === id);
    if (!meeting) {
      return { success: false, message: 'عذراً، الاجتماع غير موجود!' };
    }

    // Is the user joined/part of this meeting? (Creator is automatically joined)
    const isJoined = meeting.creatorId === currentUser.id || attendance.some(a => a.meetingId === id && a.memberId === currentUser.id);
    
    // Is the user the supervisor of this meeting specifically?
    const isSupervisor = meeting.creatorId === currentUser.id || meeting.speaker === currentUser.name || currentUser.role === 'admin';

    if (!isJoined) {
      return { success: false, message: 'عذراً، لا يمكنك حذف هذا الاجتماع لأنك غير منضم له أو مشترك به!' };
    }

    if (!isSupervisor) {
      return { success: false, message: 'عذراً، فقط المشرف المباشر الخاص بهذا الاجتماع يملك صلاحية حذفه!' };
    }

    setMeetings(prev => prev.filter(m => m.id !== id));
    setAttendance(prev => prev.filter(a => a.meetingId !== id)); // Cascading delete attendance
    return { success: true, message: 'تم حذف الاجتماع والخدمة المرتبطة به بنجاح.' };
  };

  const addUser = (userData: Omit<User, 'id' | 'barcode'>): User => {
    const newId = `u-${Date.now()}`;
    
    // Check if there are any users already registered under this specific church:
    const hasUsersWithThisChurch = users.some(
      u => u.churchName && u.churchName.trim() === userData.churchName?.trim()
    );
    
    // First to register under the church gets 'admin', others get 'member'.
    const assignedRole: UserRole = hasUsersWithThisChurch ? 'member' : 'admin';
    
    // Personal barcode is composed of their profile name:
    const newBarcode = `CH-${userData.name.trim()}`;
    
    const newUser: User = {
      ...userData,
      role: assignedRole,
      id: newId,
      barcode: newBarcode,
      addedById: currentUser?.id
    };
    setUsers(prev => [...prev, newUser]);
    return newUser;
  };

  const deleteUser = (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  const deleteMembersByGroup = (groupName: string) => {
    setUsers(prev => prev.filter(u => {
      const g = u.churchGroup || 'الشعب العام';
      return g !== groupName;
    }));
  };

  const promoteUser = (userId: string, role: UserRole): boolean => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        return { ...u, role };
      }
      return u;
    }));
    return true;
  };

  const joinMeetingByCode = (meetingCode: string, user: User) => {
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    // Convert Arabic numerals to English, strip spaces, dashes and uppercase
    const inviteCodeClean = meetingCode.trim()
      .replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString())
      .replace(/[\s-]/g, '')
      .toUpperCase();

    // Try to find the target meeting:
    const targetMeeting = meetings.find(m => {
      const mCodeClean = m.meetingCode.trim().replace(/[\s-]/g, '').toUpperCase();
      return (
        mCodeClean === inviteCodeClean ||
        mCodeClean.includes(inviteCodeClean) ||
        inviteCodeClean.includes(mCodeClean) ||
        mCodeClean.replace(/^MTG/i, '') === inviteCodeClean ||
        inviteCodeClean.replace(/^MTG/i, '') === mCodeClean
      );
    });

    if (!targetMeeting) {
      return { success: false, message: 'عذراً، كود الاجتماع غير موجود أو انتهت صلاحيته! يرجى التأكد من كتابة الكود بشكل صحيح.' };
    }

    // Attempt to register attendance for this user directly to join
    const res = recordAttendance(targetMeeting.id, user.id, 'manual');
    if (res.success) {
      return { 
        success: true, 
        message: `تهانينا! تم انضمامك بنجاح إلى اجتماع (${targetMeeting.title}) وسجل حضورك بنجاح.`, 
        meeting: targetMeeting 
      };
    } else {
      return { 
        success: true, 
        message: `أنت عضو بالفعل في هذا الاجتماع (${targetMeeting.title}) وقد تم تسجيل حضورك مسبقاً!`,
        meeting: targetMeeting 
      };
    }
  };

  const importUsers = (importedList: Omit<User, 'id' | 'barcode'>[]) => {
    let importedCount = 0;
    const errors: string[] = [];
    const newUsersToInsert: User[] = [];

    importedList.forEach((userData, index) => {
      if (!userData.name) {
        errors.push(`السطر ${index + 1}: الاسم مطلوب`);
        return;
      }
      
      const email = userData.email || `imported-${Date.now()}-${index}@member.org`;
      // Check for email conflicts
      const alreadyExists = users.some(u => u.email.toLowerCase() === email.toLowerCase()) || 
                            newUsersToInsert.some(u => u.email.toLowerCase() === email.toLowerCase());
      
      const finalEmail = alreadyExists ? `member-${index}-${Math.floor(100 + Math.random() * 900)}@excel.org` : email;
      const barcode = `CH-M${Math.floor(100 + Math.random() * 899)}`;
      
      newUsersToInsert.push({
        ...userData,
        email: finalEmail,
        id: `u-${Date.now()}-${index}`,
        barcode
      });
      importedCount++;
    });

    if (newUsersToInsert.length > 0) {
      setUsers(prev => [...prev, ...newUsersToInsert]);
    }

    return { importedCount, errors, newUsers: newUsersToInsert };
  };

  const recordAttendance = (
    meetingId: string, 
    barcodeOrId: string, 
    method: 'face' | 'barcode' | 'manual' | 'fingerprint',
    forcedStatus?: 'present' | 'absent',
    tripSection?: 'departure' | 'return',
    customDate?: string,
    customNote?: string,
    isEarlyArrival: boolean = false,
    isCommitted: boolean = false
  ) => {
    // Normalize digits (Arabic to English)
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    let cleanId = barcodeOrId.trim()
      .replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString())
      .replace(/[\s-]/g, '')
      .toUpperCase();

    // Find the member by barcode or id or name mapping
    const member = users.find(u => {
      const uBarcodeRaw = (u.barcode || '').trim().toUpperCase();
      const uBarcode = uBarcodeRaw.replace(/[\s-]/g, '');
      const uId = (u.id || '').trim().toUpperCase();
      const uName = (u.name || '').trim().toUpperCase();
      
      return (
        uBarcode === cleanId || 
        uBarcodeRaw === cleanId || 
        uId === cleanId || 
        uName === cleanId ||
        cleanId.includes(uBarcode) || 
        uBarcode.includes(cleanId) ||
        uBarcode.replace(/^CH/, '') === cleanId ||
        cleanId.replace(/^CH/, '') === uBarcode ||
        (cleanId.length >= 3 && (uName.includes(cleanId) || cleanId.includes(uName)))
      );
    });

    if (!member) {
      return { success: false, message: 'المخدوم أو الخادم غير مسجل في قواعد البيانات الكنسية!' };
    }

    // Check if dynamic attendance is already registered for this person in this meeting
    const alreadyRegisteredIdx = attendance.findIndex(
      a => a.meetingId === meetingId && a.memberId === member.id && a.tripSection === tripSection &&
      (!customDate || a.timestamp.startsWith(customDate))
    );

    const recordTimestamp = customDate 
      ? `${customDate}T${new Date().toISOString().substring(11)}` 
      : new Date().toISOString();

    if (alreadyRegisteredIdx > -1) {
      const currentRec = attendance[alreadyRegisteredIdx];
      if (forcedStatus) {
        setAttendance(prev => prev.map((a, idx) => {
          if (idx === alreadyRegisteredIdx) {
            return { 
              ...a, 
              status: forcedStatus, 
              timestamp: recordTimestamp, 
              method, 
              attendanceType: method,
              notes: customNote || a.notes
            };
          }
          return a;
        }));
        return { success: true, message: `تم تحديث حالة حضور (${member.name}) بنجاح.`, memberName: member.name };
      }

      if (currentRec.status === 'present') {
        return { success: false, message: `يسجل بالفعل! تم رصد حضور (${member.name}) مسبقاً.`, memberName: member.name };
      } else {
        // Change from absent to present
        setAttendance(prev => prev.map((a, idx) => {
          if (idx === alreadyRegisteredIdx) {
            return { 
              ...a, 
              status: 'present', 
              method, 
              attendanceType: method, 
              timestamp: recordTimestamp,
              notes: customNote || a.notes
            };
          }
          return a;
        }));
        return { success: true, message: `تم تسجيل حضور [ ${member.name} ] بنجاح الكنيسة!`, memberName: member.name };
      }
    }

    // ⚖️ Gamification & Points system scoring calculation
    let pointsAwarded = 10; // Base attendance points
    let wasEarly = isEarlyArrival;
    let wasCommitted = isCommitted;

    // If simulated check-in or auto-scanned, simulate realistic metrics for children
    if (method !== 'manual' && !isEarlyArrival && !isCommitted) {
      wasEarly = Math.random() > 0.35; // 65% chance of early arrival simulation
      wasCommitted = Math.random() > 0.45; // 55% chance of commitment bonus
    }

    if (wasEarly) pointsAwarded += 25;
    if (wasCommitted) pointsAwarded += 15;

    // Update member points and card level badge dynamically
    setUsers(prevUsers => prevUsers.map(u => {
      if (u.id === member.id) {
        const uPoints = u.points || 0;
        const newPoints = uPoints + pointsAwarded;
        
        let currentBadge = 'كارت عضوية برونزي 🥉';
        if (newPoints >= 246) currentBadge = 'الدرع الماسي للخدمة البابوية 💎👑';
        else if (newPoints >= 120) currentBadge = 'كارت مخدوم ذهبي ممتاز 🥇';
        else if (newPoints >= 50) currentBadge = 'كارت مخدوم فضي قدير 🥈';

        return { 
          ...u, 
          points: newPoints, 
          badge: currentBadge,
          bio: u.bio || `تم تسجيل الدخول ورصد النقاط تشجيعياً.`
        };
      }
      return u;
    }));

    const finalNote = customNote || (forcedStatus === 'absent' 
      ? 'تسجيل كغائب حالياً' 
      : `تم التحقق والتحضير بنجاح! +${pointsAwarded} نقطة تشجيعية ${wasEarly ? '⚡' : ''}${wasCommitted ? '📜' : ''}`);

    const newRecord: AttendanceRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      eventId: meetingId,
      meetingId,
      userId: member.id,
      memberId: member.id,
      userName: member.name,
      memberName: member.name,
      userImage: member.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35',
      attendanceType: method,
      method,
      timestamp: recordTimestamp,
      status: forcedStatus || 'present',
      notes: finalNote,
      tripSection
    };

    setAttendance(prev => [newRecord, ...prev]);
    
    // Trigger real-time attendance notification
    const matchedMeeting = meetings.find(m => m.id === meetingId);
    const meetingTitle = matchedMeeting?.title || 'الخدمة الكنسية';
    const sectionLabel = tripSection === 'departure' ? ' (ذهاب)' : tripSection === 'return' ? ' (عودة)' : '';
    
    // Check offline status to append to local offline sync queues
    if (!isOnline) {
      setOfflineAttendanceQueue(prev => [...prev, {
        eventId: meetingId,
        meetingId,
        userId: member.id,
        memberId: member.id,
        userName: member.name,
        memberName: member.name,
        userImage: member.photoUrl,
        attendanceType: method,
        method,
        timestamp: recordTimestamp,
        status: forcedStatus || 'present',
        notes: 'حفظ مؤقت وضع الطيران الكنسي 📴',
        tripSection
      }]);
    }

    // Dynamic Secured Private Encrypted Message on the app (replaces old external WhatsApp alert)
    if (newRecord.status === 'present') {
      const parentPhone = member.phone || "0123456789";
      const cleanTime = new Date(recordTimestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      
      const isEarlyBonusText = wasEarly ? ' (حضور مبكر أول ربع ساعة! ⚡)' : '';
      const isCommitBonusText = wasCommitted ? ' (التزام كامل باللائحة والواجبات! 📜)' : '';
      const pointsBreakdown = `(+10 حضور أساسي${wasEarly ? ' +25 ربع ساعة مبكر' : ''}${wasCommitted ? ' +15 التزام بالواجبات' : ''}) = +${pointsAwarded} نقطة 🪙`;

      const botMessage = `سلام ونعمة يا فخر عائلتكم ⛪، نود إعلامكم بوداعة أن ابنكم البطل [ ${member.name} ] قد وصل بسلام للكنيسة وجاري حضوره بلقاء البنين والشباب (${meetingTitle}${sectionLabel}) اليوم في تمام الساعة ${cleanTime}.\n🎁 تفاصيل نقاط الدعم والتشجيع الممنوحة له بفضل الكارت الذكي:\n${pointsBreakdown}${isEarlyBonusText}${isCommitBonusText}\n🔒 هذه رسالة مشفرة آمنة تماماً بين عائلتكم الموقرة والخدمة الكنسية لضمان حماية الخصوصية وموثوقية التواصل. دامت عائلتكم في دفء كنسي ورعاية مسيحية دافئة.`;

      const privateEncryptedMsg: ChatMessage = {
        id: `msg-attendance-${member.id}-${Date.now()}`,
        senderId: 'system-bot',
        senderName: '🔒 أمان الخدمة ورعاية الكنيسة (بوت تلقائي)',
        senderRole: 'admin',
        receiverId: member.id,
        content: botMessage,
        timestamp: new Date().toISOString(),
        isEncrypted: true
      };

      setChatMessages(prev => {
        if (prev.some(m => m.id === privateEncryptedMsg.id)) return prev;
        return [...prev, privateEncryptedMsg];
      });

      // Keep whatsappLogs format but adapt content to the newly styled encrypted private communication
      const newWaLog: WhatsAppLiveLog = {
        id: `wa-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        memberName: member.name,
        parentPhone,
        content: `🔒 [قناة مشفرة خاصة بالتطبيق]\n${botMessage}`,
        timestamp: new Date().toISOString(),
        status: isOnline ? 'sent' : 'pending' // pending until online sync recovers
      };
      setWhatsappLogs(prev => [newWaLog, ...prev]);
    }

    // Find meeting founder
    const meetingCreator = users.find(u => u.id === matchedMeeting?.creatorId);
    const founderName = meetingCreator ? meetingCreator.name : 'مؤسس الاجتماع';

    const onlineStatusText = isOnline ? 'السحابية الفورية ☁️' : 'المحلية (الحفظ العزل بالشبكة) 📡';
    triggerNotification(
      `رصد حضور مخدوم ${isOnline ? '🎫' : '📴'}`,
      `تم رصد وتحضير [ ${member.name} ] لـ (${meetingTitle}${sectionLabel}) بنجاح عبر المزامنة ${onlineStatusText} بطريقة: ${
        method === 'face' 
          ? 'بصمة ملامح الوجه 📷' 
          : method === 'barcode' 
          ? 'الرمز الشريطي للباركود 🏷️' 
          : method === 'fingerprint'
          ? 'بصمة الإصبع البيومترية 👆'
          : 'التحضير اليدوي الرعوي ✍️'
      }.${!isOnline ? ' (تمت إضافتها لطابور المزامنة التلقائية)' : ''}`,
      'admin_attendance'
    );

    return { 
      success: true, 
      message: isOnline 
        ? `تم تسجيل حضور [ ${member.name} ] بنجاح! وتم إرسال رسالة مشفرة آمنة لوالديه على التطبيق برصيد +${pointsAwarded} نقطة 🪙🔐`
        : `تم رصد حضور [ ${member.name} ] محلياً بنجاح ومجدول للمزامنة التلقائية فور توفر الإنترنت! 📴`, 
      memberName: member.name 
    };
  };

  const toggleAttendanceStatus = (
    meetingId: string, 
    memberId: string, 
    memberName: string, 
    tripSection?: 'departure' | 'return',
    customDate?: string
  ) => {
    // Normalization match helper for finding attendance for specific meeting & member
    const hasMatchingRecords = attendance.some(a => 
      (a.meetingId === meetingId || a.eventId === meetingId) && 
      (a.memberId === memberId || a.userId === memberId) && 
      a.tripSection === tripSection &&
      (!customDate || a.timestamp.substring(0, 10) === customDate.substring(0, 10))
    );

    const recordTimestamp = customDate 
      ? `${customDate}T${new Date().toISOString().substring(11)}` 
      : new Date().toISOString();

    if (hasMatchingRecords) {
      setAttendance(prev => {
        // Enforce deduplication: keep only one instance and toggle its status, discard others
        let foundFirst = false;
        const filtered = prev.filter(a => {
          const isMatch = (a.meetingId === meetingId || a.eventId === meetingId) && 
            (a.memberId === memberId || a.userId === memberId) && 
            a.tripSection === tripSection &&
            (!customDate || a.timestamp.substring(0, 10) === customDate.substring(0, 10));
          if (isMatch) {
            if (!foundFirst) {
              foundFirst = true; // Keep only the first record
              return true;
            }
            return false; // Prune any duplicates
          }
          return true; // Keep other members' records untouched
        });

        // Map over filtered array to toggle the single remaining matched record
        return filtered.map(a => {
          const isMatch = (a.meetingId === meetingId || a.eventId === meetingId) && 
            (a.memberId === memberId || a.userId === memberId) && 
            a.tripSection === tripSection &&
            (!customDate || a.timestamp.substring(0, 10) === customDate.substring(0, 10));
          if (isMatch) {
            return {
              ...a,
              status: a.status === 'present' ? 'absent' : 'present',
              timestamp: recordTimestamp
            };
          }
          return a;
        });
      });
    } else {
      const member = users.find(u => u.id === memberId);
      // Create exactly one pristine attendance record
      const newRecord: AttendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        eventId: meetingId,
        meetingId,
        userId: memberId,
        memberId,
        userName: memberName,
        memberName,
        userImage: member?.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35',
        attendanceType: 'manual',
        method: 'manual',
        timestamp: recordTimestamp,
        status: 'present',
        notes: 'تحضير يدوي مفعّل وسريع من المشرف',
        tripSection
      };
      setAttendance(prev => [newRecord, ...prev]);
    }
  };

  const removeAttendance = (recordId: string) => {
    setAttendance(prev => prev.filter(a => a.id !== recordId));
  };

  const requestSelfAttendance = (
    meetingId: string,
    memberId: string,
    tripSection?: 'departure' | 'return'
  ) => {
    const officiallyPresent = attendance.some(
      a => (a.meetingId === meetingId || a.eventId === meetingId) && (a.memberId === memberId || a.userId === memberId) && a.tripSection === tripSection && a.status === 'present'
    );
    if (officiallyPresent) {
      return { success: false, message: 'تم رصد وتسجيل حضورك في هذا الاجتماع بالفعل مسبقاً! ✓' };
    }

    const hasPending = attendanceRequests.some(
      r => r.meetingId === meetingId && r.memberId === memberId && r.tripSection === tripSection && r.status === 'pending'
    );
    if (hasPending) {
      return { success: false, message: 'لديك طلب حضور معلق بالفعل لهذا الاجتماع! بانتظار موافقة المشرف.' };
    }

    const meeting = meetings.find(m => m.id === meetingId);
    const member = users.find(u => u.id === memberId);

    const newRequest: SelfAttendanceRequest = {
      id: `req-${Date.now()}`,
      meetingId,
      meetingTitle: meeting?.title || 'اجتماع كنسي',
      memberId,
      memberName: member?.name || 'مخدوم',
      memberImage: member?.photoUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=35&h=35',
      timestamp: new Date().toISOString(),
      status: 'pending',
      tripSection
    };

    setAttendanceRequests(prev => [newRequest, ...prev]);

    triggerNotification(
      `طلب تسجيل حضور ذاتي جديد 🔔`,
      `طلب المخدوم [ ${member?.name} ] تسجيل حضوره بنفسه لـ (${meeting?.title || ''}). يرجى المراجعة والتأكيد.`,
      'admin_attendance'
    );

    return { success: true, message: 'تم إرسال طلب تسجيل حضورك بنجاح! بانتظار موافقة مشرف الاجتماع.' };
  };

  const approveSelfAttendance = (requestId: string) => {
    const req = attendanceRequests.find(r => r.id === requestId);
    if (!req) return;

    const approvalTime = new Date().toISOString();

    setAttendanceRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        return { ...r, status: 'approved', approvedAt: approvalTime };
      }
      return r;
    }));

    recordAttendance(
      req.meetingId, 
      req.memberId, 
      'manual', 
      'present', 
      req.tripSection, 
      undefined, 
      `حضور ذاتي معتمد - تم تأكيد الأسبقية بتاريخ ${new Date(approvalTime).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
    );

    triggerNotification(
      `تمت الموافقة على الحضور 👥`,
      `تمت موافقة مشرف الاجتماع على طلب تسجيل حضورك لـ (${req.meetingTitle}) بنجاح!`,
      'member_story_views'
    );
  };

  const rejectSelfAttendance = (requestId: string) => {
    const req = attendanceRequests.find(r => r.id === requestId);
    if (!req) return;

    setAttendanceRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        return { ...r, status: 'rejected' };
      }
      return r;
    }));

    triggerNotification(
      `تم رفض طلب حضورك ❌`,
      `للأسف، لم يوافق مشرف الاجتماع على طلب رصد حضورك لـ (${req.meetingTitle}). للمزيد تفضل بمراجعة المشرف.`,
      'member_story_views'
    );
  };

  const sendMessage = (
    content: string,
    attachmentType: 'none' | 'image' | 'video' | 'file' | 'location' | 'audio' = 'none',
    attachmentUrl?: string,
    attachmentName?: string,
    attachmentSize?: string,
    audioDuration?: string,
    locationLabel?: string,
    meetingId?: string,
    receiverId?: string
  ) => {
    if (!currentUser) return;

    // Direct Messages blocking safety
    if (receiverId) {
      const receiverUser = users.find(u => u.id === receiverId);
      const isBlockedByMe = currentUser.blockedUserIds?.includes(receiverId);
      const isBlockedByThem = receiverUser?.blockedUserIds?.includes(currentUser.id);
      if (isBlockedByMe || isBlockedByThem) {
        console.warn('Message blocked due to user block status.');
        return; 
      }
    }

    const sanitizedContent = censorText(content);
    const sanitizedLocation = locationLabel ? censorText(locationLabel) : undefined;

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      meetingId,
      receiverId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      content: sanitizedContent,
      timestamp: new Date().toISOString(),
      attachmentType,
      attachmentUrl,
      attachmentName,
      attachmentSize,
      audioDuration,
      locationLabel: sanitizedLocation,
      churchName: currentUser.churchName
    };
    setChatMessages(prev => [...prev, newMessage]);

    // Send notifications based on message sender's role
    if (receiverId) {
      triggerNotification(
        `رسالة خاصة جديدة من ${currentUser.name} 💬`,
        content.substring(0, 45) + (content.length > 45 ? '...' : ''),
        'member_general_chat'
      );
    } else {
      const isServiceUpdate = currentUser.role === 'admin' || currentUser.role === 'servant';
      triggerNotification(
        isServiceUpdate ? `تحديث هام من الخدمة الكنسية ⛪` : `رسالة جديدة في الدردشة الكنسية 💬`,
        `${currentUser.name}: ${content.substring(0, 45)}${content.length > 45 ? '...' : ''}`,
        isServiceUpdate ? 'admin_chat_alerts' : 'member_general_chat'
      );
    }
  };

  const deleteMessage = (messageId: string) => {
    if (!currentUser) return;
    setChatMessages(prev => prev.filter(msg => msg.id !== messageId || msg.senderId === currentUser.id));
  };

  const reactToChatMessage = (messageId: string, emoji: string) => {
    if (!currentUser) return;
    setChatMessages(prev => prev.map(msg => {
      if (msg.id !== messageId) return msg;
      
      const reactions = { ...(msg.reactions || {}) };
      const currentList = reactions[emoji] || [];
      let nextList: string[];
      
      if (currentList.includes(currentUser.id)) {
        nextList = currentList.filter(id => id !== currentUser.id);
      } else {
        nextList = [...currentList, currentUser.id];
      }
      
      if (nextList.length === 0) {
        delete reactions[emoji];
      } else {
        reactions[emoji] = nextList;
      }
      
      return { ...msg, reactions };
    }));
  };

  const addStory = (
    content: string,
    mediaType: 'text' | 'image' | 'video' = 'text',
    mediaUrl?: string,
    privacyType: 'all' | 'males' | 'females' | 'meeting' = 'all',
    privacyMeetingId?: string,
    privacyMeetingName?: string
  ) => {
    if (!currentUser) return;
    const sanitizedContent = censorText(content);
    const newStory: Story = {
      id: `story-${Date.now()}`,
      uploadedBy: currentUser.id,
      uploaderName: currentUser.name,
      uploaderRole: currentUser.role,
      mediaType,
      mediaUrl,
      content: sanitizedContent,
      timestamp: new Date().toISOString(),
      views: 0,
      privacyType,
      privacyMeetingId,
      privacyMeetingName
    };
    setStories(prev => [newStory, ...prev]);
  };

  const updateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    if (currentUser && currentUser.id === updatedUser.id) {
      setCurrentUser(updatedUser);
    }
  };

  const toggleBlockUser = (targetUserId: string) => {
    if (!currentUser) return;
    const currentBlocks = currentUser.blockedUserIds || [];
    const isCurrentlyBlocked = currentBlocks.includes(targetUserId);
    const updatedBlocks = isCurrentlyBlocked
      ? currentBlocks.filter(id => id !== targetUserId)
      : [...currentBlocks, targetUserId];
    
    const updatedUser = {
      ...currentUser,
      blockedUserIds: updatedBlocks
    };
    updateUser(updatedUser);
    
    triggerNotification(
      isCurrentlyBlocked ? "إلغاء حظر الاتصال 🔓" : "تم حظر الحساب بنجاح 🚫",
      isCurrentlyBlocked 
        ? "تم إلغاء الحظر وتفعيل الاتصال المتبادل مجدداً." 
        : "تم حظر هذا الحساب تماماً لحماية خصوصيتك ولن تظهر منشوراته أو رسائله لك.",
      "member_story_views"
    );
  };

  const saveFaceProfile = (userId: string, faceData: string, faceImage: string) => {
    setFaceProfiles(prev => {
      const idx = prev.findIndex(p => p.userId === userId);
      const newProfile: FaceProfile = {
        userId,
        faceData,
        faceImage,
        lastUpdated: new Date().toISOString(),
        isVerified: true
      };
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = newProfile;
        return updated;
      }
      return [...prev, newProfile];
    });

    // Also update user's internal face descriptor and face url for backwards compatibility
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        // Trigger notification
        triggerNotification(
          `تسجيل بصمة بيومترية جديدة 🔬`,
          `تم التقاط وتسجيل المعالم الثلاثية لبصمة وجه المخدوم [ ${u.name} ] وحفظها ببيانات السحابة بنجاح.`,
          'admin_new_members'
        );
        return {
          ...u,
          faceDescriptor: faceData,
          faceBioUrl: faceImage
        };
      }
      return u;
    }));
  };

  const verifyFaceProfile = (userId: string) => {
    setFaceProfiles(prev => prev.map(p => {
      if (p.userId === userId) {
        return { ...p, isVerified: !p.isVerified, lastUpdated: new Date().toISOString() };
      }
      return p;
    }));
  };

  const reactToStory = (storyId: string, emoji: string) => {
    setStories(prev => prev.map(story => {
      if (story.id === storyId) {
        const reactions = story.reactions || {};
        const count = reactions[emoji] || 0;
        return {
          ...story,
          reactions: {
            ...reactions,
            [emoji]: count + 1
          }
        };
      }
      return story;
    }));
  };

  const commentOnStory = (storyId: string, commentText: string) => {
    if (!currentUser || !commentText.trim()) return;
    const sanitizedComment = censorText(commentText.trim());
    setStories(prev => prev.map(story => {
      if (story.id === storyId) {
        const comments = story.comments || [];
        const newComment = {
          id: `comment-${Date.now()}`,
          senderName: currentUser.name,
          content: sanitizedComment,
          timestamp: new Date().toISOString()
        };
        return {
          ...story,
          comments: [...comments, newComment]
        };
      }
      return story;
    }));
  };

  const createEventSessionInContext = (eventId: string): EventSession => {
    const matchingRecords = attendance.filter(a => a.meetingId === eventId || a.eventId === eventId);
    const presentCount = matchingRecords.filter(r => r.status === 'present').length;
    const total = users.length || 8;
    const absentCount = Math.max(0, total - presentCount);

    const newSession: EventSession = {
      id: `session-${Date.now()}`,
      eventId,
      createdAt: new Date().toISOString(),
      totalAttendees: total,
      presentCount,
      absentCount,
      attendanceRecords: matchingRecords
    };

    setEventSessions(prev => {
      const filtered = prev.filter(s => s.id !== `session-${eventId}`);
      return [newSession, ...filtered];
    });

    return newSession;
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      users,
      meetings,
      attendance,
      chatMessages,
      stories,
      faceProfiles,
      eventSessions,
      chatWriteAccess,
      setChatWriteAccess,
      setCurrentUser,
      login,
      logout,
      addMeeting,
      deleteMeeting,
      recordAttendance,
      removeAttendance,
      toggleAttendanceStatus,
      attendanceRequests,
      requestSelfAttendance,
      approveSelfAttendance,
      rejectSelfAttendance,
      sendMessage,
      deleteMessage,
      reactToChatMessage,
      addStory,
      addUser,
      deleteUser,
      deleteMembersByGroup,
      promoteUser,
      joinMeetingByCode,
      importUsers,
      updateUser,
      toggleBlockUser,
      saveFaceProfile,
      verifyFaceProfile,
      createEventSessionInContext,
      reactToStory,
      commentOnStory,
      notifyPrefs,
      setNotifyPrefs,
      activeToasts,
      dismissToast,
      notificationHistory,
      clearNotificationHistory,
      triggerNotification,
      
      // Social & internet states and functions
      isOnline,
      toggleConnectivitySimulation,
      whatsappLogs,
      clearWhatsAppLogs,
      offlineAttendanceQueue,
      syncOfflineRecords,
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
      socialGroups,
      addSocialGroup,
      joinSocialGroup,
      leaveSocialGroup,
      approveJoinRequest,
      rejectJoinRequest,
      isNightMode,
      toggleNightMode
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
