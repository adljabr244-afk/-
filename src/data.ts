/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Meeting, AttendanceRecord, ChatMessage, Story } from './types';

export const INITIAL_USERS: User[] = [
  {
    id: 'u-1',
    name: 'القمص أنجيلوس ميخائيل',
    email: 'fr.angelos@church.org',
    role: 'admin',
    phone: '01223456789',
    gender: 'male',
    barcode: 'CH-A101',
    photoUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'الكهنة وآباء الكنيسة',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة'
  },
  {
    id: 'u-2',
    name: 'أ. فادي جابر',
    email: 'fadygaber34@gmail.com',
    role: 'servant',
    phone: '01012345678',
    gender: 'male',
    barcode: 'CH-S202',
    photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'خدمة الشباب والجامعيين',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة'
  },
  {
    id: 'u-3',
    name: 'تريزا سمير',
    email: 'teresa.samir@church.org',
    role: 'servant',
    phone: '01198765432',
    gender: 'female',
    barcode: 'CH-S203',
    photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'خدمة ثانوي وبنات',
    churchName: 'كنيسة السيدة العذراء مريم الكنيسة'
  },
  // Members / Children in sunday school / Youth
  {
    id: 'u-4',
    name: 'مينا راجي صموئيل',
    email: 'mina.ragy@member.org',
    role: 'member',
    gender: 'male',
    phone: '01511223344',
    barcode: 'CH-M301',
    photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'أسرة الجامعيين',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة',
    birthDate: '2004-06-15',
    points: 45,
    badge: 'كارت عضوية برونزي 🥉'
  },
  {
    id: 'u-5',
    name: 'مريم جرجس يوسف',
    email: 'mary.gerges@member.org',
    role: 'member',
    gender: 'female',
    phone: '01244556677',
    barcode: 'CH-M302',
    photoUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'أسرة إعدادي وثانوي',
    churchName: 'كنيسة السيدة العذراء مريم الكنيسة',
    birthDate: '2003-06-15',
    points: 110,
    badge: 'كارت مخدوم فضي قدير 🥈'
  },
  {
    id: 'u-6',
    name: 'كيرلس يوحنا رمزي',
    email: 'cyril.yohanna@member.org',
    role: 'member',
    gender: 'male',
    phone: '01099887766',
    barcode: 'CH-M303',
    photoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'أسرة ابتدائي بنين',
    churchName: 'كنيسة مارجرجس المنيب',
    birthDate: '2014-06-15',
    points: 240,
    badge: 'كارت مخدوم ذهبي ممتاز 🥇'
  },
  {
    id: 'u-7',
    name: 'سارة فوزي كمال',
    email: 'sara.fawzy@member.org',
    role: 'member',
    gender: 'female',
    phone: '01288998811',
    barcode: 'CH-M304',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'أسرة الثانوي بنات',
    churchName: 'كنيسة القديسة دميانة الهرم',
    birthDate: '2006-11-20',
    points: 60,
    badge: 'كارت مخدوم فضي قدير 🥈'
  },
  {
    id: 'u-8',
    name: 'جون عماد أديب',
    email: 'john.emad@member.org',
    role: 'member',
    gender: 'male',
    phone: '01533445588',
    barcode: 'CH-M305',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150',
    churchGroup: 'أسرة الجامعيين',
    churchName: 'كنيسة القديسة دميانة الهرم',
    birthDate: '2005-06-05',
    points: 15,
    badge: 'كارت عضوية برونزي 🥉'
  }
];

export const INITIAL_MEETINGS: Meeting[] = [
  {
    id: 'm-1',
    title: 'القداس الإلهي الرئيسي (الأحد)',
    date: '2026-05-31',
    time: '06:00 ص - 08:30 ص',
    location: 'الكنيسة الكبرى - الهيكل الرئيسي',
    speaker: 'القمص أنجيلوس ميخائيل',
    group: 'عام لكافة أفراد الشعب الكنسي',
    attendanceCount: 5,
    meetingCode: 'LIT-9921',
    stage: 'عام وشعب',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة',
    groupImageUrl: 'https://images.unsplash.com/photo-1478147427282-58a87a120781?auto=format&fit=crop&w=600&h=300'
  },
  {
    id: 'm-2',
    title: 'اجتماع الشباب والجامعيين الأسبوعي',
    date: '2026-05-29',
    time: '07:00 م - 09:00 م',
    location: 'قاعة الأنشطة بالدور الثالث',
    speaker: 'أ. فادي جابر',
    group: 'خدمة الشباب والجامعيين',
    attendanceCount: 3,
    meetingCode: 'YOUTH-728',
    stage: 'جامعيين وشباب',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة',
    groupImageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=600&h=300'
  },
  {
    id: 'm-3',
    title: 'دراسة وتفسير سفر الرؤيا الكنسي',
    date: '2026-05-27',
    time: '06:30 م - 08:00 م',
    location: 'كنيسة مارجرجس الجانبية',
    speaker: 'القمص أنجيلوس ميخائيل',
    group: 'خدمة الخدام والخادمات',
    attendanceCount: 4,
    meetingCode: 'REVE-221',
    stage: 'الخدام والدرس الروحي',
    churchName: 'كنيسة مارجرجس الروماني الكنيسة',
    groupImageUrl: 'https://images.unsplash.com/photo-1543191879-742cb4749a75?auto=format&fit=crop&w=600&h=300'
  },
  {
    id: 'm-4',
    title: 'مهرجان الكرازة لمدارس الأحد',
    date: '2026-05-30',
    time: '04:00 م - 06:00 م',
    location: 'مسرح مبنى الخدمات الرئيسي',
    speaker: 'تريزا سمير',
    group: 'أسرة إعدادي وثانوي',
    attendanceCount: 2,
    meetingCode: 'KERY-303',
    stage: 'إعدادي وثانوي',
    churchName: 'كنيسة السيدة العذراء مريم الكنيسة',
    groupImageUrl: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=600&h=300'
  }
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'att-1',
    eventId: 'm-1',
    meetingId: 'm-1',
    userId: 'u-4',
    memberId: 'u-4',
    userName: 'مينا راجي صموئيل',
    memberName: 'مينا راجي صموئيل',
    userImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150',
    attendanceType: 'barcode',
    method: 'barcode',
    timestamp: '2026-05-31T06:15:00Z',
    status: 'present',
    notes: 'حضر في الميعاد المحدد بالباركود'
  },
  {
    id: 'att-2',
    eventId: 'm-1',
    meetingId: 'm-1',
    userId: 'u-5',
    memberId: 'u-5',
    userName: 'مريم جرجس يوسف',
    memberName: 'مريم جرجس يوسف',
    userImage: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&h=150',
    attendanceType: 'face',
    method: 'face',
    timestamp: '2026-05-31T06:22:00Z',
    status: 'present',
    notes: 'تم تحقق بصمة وجه ذكية'
  },
  {
    id: 'att-3',
    eventId: 'm-1',
    meetingId: 'm-1',
    userId: 'u-6',
    memberId: 'u-6',
    userName: 'كيرلس يوحنا رمزي',
    memberName: 'كيرلس يوحنا رمزي',
    userImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&h=150',
    attendanceType: 'manual',
    method: 'manual',
    timestamp: '2026-05-31T06:30:00Z',
    status: 'present',
    notes: 'تحضير يدوي من المشرف'
  },
  {
    id: 'att-4',
    eventId: 'm-2',
    meetingId: 'm-2',
    userId: 'u-4',
    memberId: 'u-4',
    userName: 'مينا راجي صموئيل',
    memberName: 'مينا راجي صموئيل',
    userImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150',
    attendanceType: 'face',
    method: 'face',
    timestamp: '2026-05-29T19:05:00Z',
    status: 'present',
    notes: 'تم تسجيل الحضور لمجلس الشباب لبصمة الوجه تزامناً مع الدخول'
  },
  {
    id: 'att-5',
    eventId: 'm-2',
    meetingId: 'm-2',
    userId: 'u-8',
    memberId: 'u-8',
    userName: 'جون عماد أديب',
    memberName: 'جون عماد أديب',
    userImage: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150',
    attendanceType: 'barcode',
    method: 'barcode',
    timestamp: '2026-05-29T19:12:00Z',
    status: 'present',
    notes: 'مسح ضوئي مفعّل'
  }
];

export const INITIAL_CHAT: ChatMessage[] = [
  {
    id: 'msg-1',
    senderId: 'u-1',
    senderName: 'القمص أنجيلوس ميخائيل',
    senderRole: 'admin',
    content: 'سلام ونعمة يا أحبائي الخدام. نود التذكير بضرورة إعداد تقارير الحضور لمهرجان الكرازة لهذا الأسبوع.',
    timestamp: '2026-05-26T12:00:00Z'
  },
  {
    id: 'msg-2',
    senderId: 'u-2',
    senderName: 'أ. فادي جابر',
    content: 'نعمة وبركة يا أبونا. تم بفضل الله تسجيل حضور شباب الجامعة يوم الجمعة الماضية، وسأقوم بتحميل ملف الإكسيل الآن.',
    senderRole: 'servant',
    timestamp: '2026-05-26T12:05:00Z'
  },
  {
    id: 'msg-3',
    senderId: 'u-3',
    senderName: 'تريزا سمير',
    content: 'أبونا الحبيب، قمنا في خدمة إعدادي بإطلاق نظام الباركود الجديد لتسهيل الحضور على المخدومين في الكنيسة، وتجاوب الأطفال معه كان رائعاً جداً!',
    senderRole: 'servant',
    timestamp: '2026-05-26T12:15:00Z'
  }
];

export const INITIAL_STORIES: Story[] = [
  {
    id: 'story-1',
    uploadedBy: 'u-1',
    uploaderName: 'القمص أنجيلوس ميخائيل',
    uploaderRole: 'admin',
    mediaType: 'text',
    content: '📖 "أَسْتَطِيعُ كُلَّ شَيْءٍ فِي الْمَسِيحِ الَّذِي يُقَوِّينِي" (فيلبي ٤: ١٣). تأمل يومي ممتد لجميع الخدام.',
    timestamp: '2026-05-26T10:00:00Z',
    views: 45
  },
  {
    id: 'story-2',
    uploadedBy: 'u-2',
    uploaderName: 'أ. فادي جابر',
    uploaderRole: 'servant',
    mediaType: 'text',
    content: '🌟 تذكير: غداً البث المباشر المخصص للشباب لجامعة القاهرة وعين شمس. حضوركم يسعدنا ويغني اللقاء!',
    timestamp: '2026-05-26T11:30:00Z',
    views: 32
  }
];
