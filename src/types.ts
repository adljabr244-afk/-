/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'servant' | 'member'; // مشرف, خادم, مخدوم
export type GenderType = 'male' | 'female'; // ذكر, أنثى

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  gender: GenderType;
  barcode: string; // Used for attendance scanning
  photoUrl?: string; // Used for face recognition simulation
  attendanceCode?: string;
  churchGroup?: string; // عائلة الخدمة أو المجموعة (مثل: ابتدائي، إعدادي، خريجين)
  churchName?: string; // اسم الكنيسة أو الفريق
  address?: string; // العنوان
  talent?: string; // الموهبة
  birthDate?: string; // تاريخ الميلاد
  confessionFather?: string; // أب الاعتراف
  bio?: string; // السيرة الذاتية
  faceDescriptor?: string; // بصمة الوجه كإحداثيات تماثلية مشفرة
  faceBioUrl?: string; // لقطة بصمة الوجه من الكاميرا الأمامية
  fingerprintPattern?: string; // بصمة الإصبع التماثلية المشفرة
  password?: string; // الرقم السري للملف الشخصي
  passcode?: string; // الكود القصير PIN لتسجيل الحضور والدخول السريع
  addedById?: string; // منشئ العضو أو المشرف الذي أضافه للحذف المخصص
  profilePrivacy?: 'public' | 'followers' | 'private'; // خصوصية ظهور البيانات للمستخدمين
  blockedUserIds?: string[]; // قائمة الحظر السريع لمنع المضايقات وحماية الخصوصية
  coverUrl?: string; // صورة غلاف الملف الشخصي الاجتماعي للمستخدم
  points?: number; // نقاط الالتزام والحضور المباشر المبكر
  badge?: string; // رتبة العضوية الذكية التشجيعية (بطل برونزي، بطل ذهبي، سفير كنسي ممتاز إلخ)
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  speaker: string;
  group: string;
  attendanceCount: number;
  meetingCode: string; // كود الاجتماع الفريد للنسخ والانضمام
  stage?: string; // المرحلة (بديل أيقونة التاريخ)
  churchName?: string; // اسم الكنيسة أو الفريق لتضمينه
  groupImageUrl?: string; // صورة المجموعة
  category?: string; // الفئة
  creatorId?: string; // معرف منشئ الاجتماع
  meetingType?: 'normal' | 'trip' | 'zoom'; // نوع الاجتماع لفرز الحضور والتحضير وبث الزوم المباشر
  days?: string[]; // أيام الأسبوع المختارة
  recurrence?: 'once' | 'weekly' | 'monthly'; // معدل التكرار
  details?: string; // تفاصيل الاجتماع
}

export interface AttendanceRecord {
  id: string;
  eventId: string; // معرف الاجتماع أو الفعالية
  userId: string; // معرف العضو المخدوم أو الخادم
  userName: string; // الاسم الكامل للعضو
  userImage?: string; // صورة العضو المخصصة أو الافتراضية
  attendanceType: 'face' | 'barcode' | 'manual' | 'fingerprint'; // طريقة الحضور (بصمة وجه، باركود، يدوي، بصمة إصبع)
  timestamp: string; // وقت التحقق والتسجيل
  status: 'present' | 'absent'; // حالة الحضور
  notes?: string; // ملاحظات الحضور الإضافية
  tripSection?: 'departure' | 'return'; // "ذهاب" أو "عودة" لخدمات الرحلات والمؤتمرات والمناطق

  // حقول التوافقية السابقة للحفاظ على سلامة شاشات النظام القديمة
  meetingId?: string;
  memberId?: string;
  memberName?: string;
  method?: 'face' | 'barcode' | 'manual' | 'fingerprint';
}

export interface FaceProfile {
  userId: string; // معرف المستخدم المرتبط به الملف
  faceData: string; // الكود الرقمي المشفر لملامح الوجه الذكي
  faceImage: string; // الصورة الملتقطة لبصمة الوجه الفريدة
  lastUpdated: string; // تاريخ آخر تحديث للبصمة مالم تعدل
  isVerified: boolean; // حالة تفعيل البصمة التلقائي
}

export interface EventSession {
  id: string; // معرف الجلسة
  eventId: string; // معرف الفعالية الكنسية
  createdAt: string; // وقت بدء الجلسة
  totalAttendees: number; // إجمالي المسجلين
  presentCount: number; // عدد الحاضرين الفعليين
  absentCount: number; // عدد الغائبين
  attendanceRecords: AttendanceRecord[]; // وثائق سجلات الحضور للجلسة
}

export interface ChatMessage {
  id: string;
  meetingId?: string; // معرف الاجتماع المرتبط به المحادثة
  receiverId?: string; // معرف المستلم للمراسلات الخاصة المباشرة
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  timestamp: string;
  attachmentType?: 'none' | 'image' | 'video' | 'file' | 'location' | 'audio';
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentSize?: string;
  audioDuration?: string;
  locationLabel?: string;
  churchName?: string; // اسم الكنيسة المرتبطة بالمحادثة العامة أو كعزل غرف
  reactions?: Record<string, string[]>; // e.g. {'❤️': ['u-1'], '👍': ['u-5']}
  isEncrypted?: boolean; // هل الرسالة مشفرة بين العضو والخدمة للحفاظ على الخصوصية والمصداقية؟
}

export interface Story {
  id: string;
  uploadedBy: string;
  uploaderName: string;
  uploaderRole: UserRole;
  mediaType: 'image' | 'text' | 'video';
  mediaUrl?: string;
  content: string; // text or simulated image URL/styled background or caption
  timestamp: string;
  views: number;
  privacyType?: 'all' | 'males' | 'females' | 'meeting';
  privacyMeetingId?: string;
  privacyMeetingName?: string;
  comments?: Array<{ id: string; senderName: string; content: string; timestamp: string }>;
  reactions?: Record<string, number>;
}

export const CHURCH_OPTIONS = [
  'كنيسة السيدة العذراء مريم بخاتم المرسلين',
  'كنيسة القديسة فيرينا بأرض البحر',
  'كنيسة مارجرجس الروماني الكنيسة',
  'كنيسة السيدة العذراء مريم الكنيسة',
  'كنيسة السيدة العذراء مريم بالاخلاص',
  'كنيسة القديس ماربولس بالدكتور',
  'كنيسة القديس نيقولاوس الطالبية',
  'كنيسة الملاك سوريال ومارمينا العمرانية',
  'كنيسة مارجرجس المنيب',
  'كنيسة القديسة دميانة الهرم',
  'كنيسة ماريوحنا المريوطية',
  'كنيسة مارجرجس الجيزة',
  'أخرى'
] as const;

export const CATEGORY_OPTIONS = [
  'قداسات وبصخات ⛪',
  'اجتماع روحي عام 🙏',
  'درس كتاب وتفسير 📖',
  'خدمة مدارس الأحد الطفولية 🧸',
  'اجتماع شباب وجامعيين وخريجين 🎓',
  'خدمة الخدام والخادمات 🛡️',
  'صلاة وتسبحة وألحان 🎶',
  'رحلات ومؤتمرات كنسية 🚌',
  'أخرى 🏷️'
] as const;

export interface SocialComment {
  id: string;
  postId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  content: string;
  timestamp: string;
}

export interface SocialPost {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderPhoto?: string;
  senderCover?: string; // Cover photo URL or color
  content: string;
  mediaType: 'none' | 'image' | 'video';
  mediaUrl?: string;
  privacy: 'public' | 'followers';
  timestamp: string;
  likes: string[]; // List of user IDs who liked
  reactions: Record<string, string[]>; // e.g., {'👍': ['user1'], '❤️': ['user2']}
  comments: SocialComment[];
  sharesCount: number;
  sharedPostId?: string;
  sharedSenderName?: string;
  sharedPostContent?: string; // Optional direct content cache for shared posts
  groupId?: string; // If this post belongs to a group
  postBackground?: string; // Optional CSS background class or gradient style (Facebook style)
}

export interface WhatsAppLiveLog {
  id: string;
  memberName: string;
  parentPhone: string;
  content: string;
  timestamp: string;
  status: 'sent' | 'pending';
}

export interface ChurchSocialGroup {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  creatorId: string;
  privacy: 'public' | 'private';
  memberIds: string[]; // Includes the creator
  pendingRequestIds: string[]; // Pending join requests for private groups
  createdAt: string;
}

export interface SelfAttendanceRequest {
  id: string;
  meetingId: string;
  meetingTitle: string;
  memberId: string;
  memberName: string;
  memberImage?: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
  tripSection?: 'departure' | 'return';
  approvedAt?: string;
}


