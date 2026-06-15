/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AttendanceRecord, Meeting, User } from '../types';

export function exportAttendanceToCSV(
  meeting: Meeting,
  records: AttendanceRecord[],
  users: User[]
) {
  // Construct spreadsheet rows
  const headers = [
    'المعرف الفريد',
    'الاسم الكامل',
    'مجموعة الخدمة',
    'رقم الهاتف',
    'الباركود الكنسي',
    'توقيت الحضور',
    'طريقة التحقق',
    'دقة الحضور'
  ];

  const rows = records.map(record => {
    const userDetail = users.find(u => u.id === record.memberId);
    return [
      record.memberId,
      record.memberName,
      userDetail?.churchGroup || 'غير محدد',
      userDetail?.phone || 'غير مسجل',
      userDetail?.barcode || 'بدون باركود',
      new Date(record.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date(record.timestamp).toLocaleDateString('ar-EG'),
      record.method === 'face' ? 'بصمة وجه ذكية' : record.method === 'barcode' ? 'ماسح الباركود' : 'يدوي / إدخال مشرف',
      record.status === 'present' ? 'حاضر' : 'غائب'
    ];
  });

  // Convert array to CSV string
  const csvContent = [
    [`تقرير حضور اجتماع: ${meeting.title}`],
    [`تاريخ الاجتماع: ${meeting.date}`],
    [`المتكلم: ${meeting.speaker}`],
    [],
    headers,
    ...rows
  ]
    .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  // Excel UTF-8 BOM representation: \uFEFF to preserve Arabic alphabet characters
  const blob = new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  
  // Format file name
  const formattedTitle = meeting.title.replace(/[\s/\\?%*:|"<>\.]/g, '_');
  link.setAttribute('download', `حضور_${formattedTitle}_${meeting.date}.csv`);
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportUsersToCSV(users: User[]) {
  const headers = [
    'المعرف الفريد',
    'الاسم الكامل',
    'البريد الإلكتروني',
    'الدور',
    'رقم الهاتف',
    'الجنس',
    'الباركود الكنسي',
    'مجموعة الخدمة',
    'كنيسة الانتماء',
    'العنوان',
    'الموهبة',
    'تاريخ الميلاد',
    'أب الاعتراف',
    'صورة شخصية'
  ];

  const rows = users.map(user => [
    user.id,
    user.name,
    user.email,
    user.role === 'admin' ? 'مشرف / أمين' : user.role === 'servant' ? 'خادم' : 'مخدوم شعب',
    user.phone,
    user.gender === 'male' ? 'ذكر' : 'أنثى',
    user.barcode,
    user.churchGroup || 'غير محدد',
    user.churchName || 'غير محدد',
    user.address || 'غير مسجل',
    user.talent || 'غير مسجل',
    user.birthDate || 'غير مسجل',
    user.confessionFather || 'غير مسجل',
    user.photoUrl || ''
  ]);

  const csvContent = [
    ['قاعدة بيانات سجل الأعضاء والخدمة التفاعلية'],
    [],
    headers,
    ...rows
  ]
    .map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([`\ufeff${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `كشف_الرعية_الكامل_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface ParsedMemberRow {
  name: string;
  phone: string;
  gender: 'male' | 'female';
  churchGroup?: string;
  churchName?: string;
  email?: string;
  address?: string;
  birthDate?: string;
  confessionFather?: string;
  photoUrl?: string;
}

export function parseCSVToMembers(csvText: string): ParsedMemberRow[] {
  const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) return [];

  // Detect delimiter
  const firstLine = lines[0];
  let delimiter = ',';
  if (firstLine.includes(';')) delimiter = ';';
  else if (firstLine.includes('\t')) delimiter = '\t';

  // Helper to split line respecting quotes
  const splitLine = (line: string) => {
    // Split by the delimiter inside line but ignore inside quotes
    const cols: string[] = [];
    let start = 0;
    let quote = false;
    for (let j = 0; j < line.length; j++) {
      if (line[j] === '"') quote = !quote;
      else if (line[j] === delimiter && !quote) {
        cols.push(line.substring(start, j).replace(/^"|"$/g, '').trim());
        start = j + 1;
      }
    }
    cols.push(line.substring(start).replace(/^"|"$/g, '').trim());
    return cols;
  };

  const firstCols = splitLine(firstLine).map(h => h.trim().toLowerCase());
  
  // Find column indexes based on common Arabic and English keywords
  let nameIdx = -1;
  let phoneIdx = -1;
  let genderIdx = -1;
  let groupIdx = -1;
  let churchIdx = -1;
  let emailIdx = -1;
  let addressIdx = -1;
  let birthDateIdx = -1;
  let confessionFatherIdx = -1;
  let photoIdx = -1;

  firstCols.forEach((h, idx) => {
    if (h.includes('الاسم') || h.includes('الاسم الكامل') || h.includes('name')) nameIdx = idx;
    else if (h.includes('هاتف') || h.includes('تف') || h.includes('موبايل') || h.includes('تلفون') || h.includes('phone') || h.includes('tel') || h.includes('رقم')) phoneIdx = idx;
    else if (h.includes('جنس') || h.includes('نوع') || h.includes('النوع') || h.includes('gender') || h.includes('sex')) genderIdx = idx;
    else if (h.includes('مجموعة') || h.includes('أسرة') || h.includes('اسرة') || h.includes('group') || h.includes('class')) groupIdx = idx;
    else if (h.includes('كنيسة') || h.includes('الكنيسة') || h.includes('church')) churchIdx = idx;
    else if (h.includes('بريد') || h.includes('إلكتروني') || h.includes('email') || h.includes('mail')) emailIdx = idx;
    else if (h.includes('عنوان') || h.includes('السكن') || h.includes('العنوان') || h.includes('address')) addressIdx = idx;
    else if (h.includes('ميلاد') || h.includes('تاريخ_ميلاد') || h.includes('تاريخ الميلاد') || h.includes('birth')) birthDateIdx = idx;
    else if (h.includes('اعتراف') || h.includes('أب_الاعتراف') || h.includes('أب الاعتراف') || h.includes('اب الاعتراف') || h.includes('confession')) confessionFatherIdx = idx;
    else if (h.includes('صورة') || h.includes('صورة_شخصية') || h.includes('الصورة الشخصية') || h.includes('photo') || h.includes('avatar') || h.includes('image')) photoIdx = idx;
  });

  // Fallback to absolute sequential order if headers are not recognized or don't exist
  const hasHeaders = nameIdx !== -1 || phoneIdx !== -1;
  const startRow = hasHeaders ? 1 : 0;

  if (!hasHeaders) {
    nameIdx = 0;
    phoneIdx = 1;
    groupIdx = 2;
    genderIdx = 3;
    churchIdx = 4;
    emailIdx = 5;
    addressIdx = 6;
    birthDateIdx = 7;
    confessionFatherIdx = 8;
    photoIdx = 9;
  }

  const results: ParsedMemberRow[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    if (cols.length < 1 || !cols[nameIdx]) continue; // Name is mandatory

    const name = cols[nameIdx]?.trim();
    let phone = cols[phoneIdx]?.trim() || '';
    
    // Convert to standard digits
    const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
    phone = phone.replace(/[٠-٩]/g, (d) => arabicDigits.indexOf(d).toString());

    let genderRaw = cols[genderIdx]?.trim().toLowerCase() || 'ذكر';
    const gender: 'male' | 'female' = (genderRaw.includes('أنثى') || genderRaw.includes('بنت') || genderRaw.includes('female') || genderRaw.includes('girl') || genderRaw.includes('f') || genderRaw.includes('انثى')) ? 'female' : 'male';

    results.push({
      name,
      phone,
      gender,
      churchGroup: groupIdx !== -1 && cols[groupIdx] ? cols[groupIdx].trim() : 'أسرة الجامعيين',
      churchName: churchIdx !== -1 && cols[churchIdx] ? cols[churchIdx].trim() : 'كنيسة مارجرجس الروماني الكنيسة',
      email: emailIdx !== -1 && cols[emailIdx] ? cols[emailIdx].trim() : undefined,
      address: addressIdx !== -1 && cols[addressIdx] ? cols[addressIdx].trim() : undefined,
      birthDate: birthDateIdx !== -1 && cols[birthDateIdx] ? cols[birthDateIdx].trim() : undefined,
      confessionFather: confessionFatherIdx !== -1 && cols[confessionFatherIdx] ? cols[confessionFatherIdx].trim() : undefined,
      photoUrl: photoIdx !== -1 && cols[photoIdx] ? cols[photoIdx].trim() : undefined
    });
  }

  return results;
}

