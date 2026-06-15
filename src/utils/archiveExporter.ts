import * as XLSX from 'xlsx';
import { Meeting, AttendanceRecord, User } from '../types';

/**
 * 📊 Exports a comprehensive, multi-sheet Excel workbook containing meetings data
 * and master attendance records formatted for Church office archiving.
 */
export function exportAllDataToExcel(meetings: Meeting[], attendance: AttendanceRecord[], users: User[]) {
  // 1. Prepare Meetings Sheet Rows
  const meetingsRows = meetings.map(m => {
    const recs = attendance.filter(a => a.meetingId === m.id || a.eventId === m.id);
    return {
      'كود الاجتماع الكنسي': m.meetingCode || m.id,
      'عنوان الاجتماع / اللقاء': m.title,
      'تاريخ الإقامة': m.date,
      'التوقيت': m.time,
      'المرحلة السنية': m.stage || 'جامعيين',
      'المجموعة الخدمية': m.group || 'شعب عام',
      'المتحدث والواعظ': m.speaker,
      'قاعة الاجتماع': m.location,
      'كنيسة ومقر الاجتماع': m.churchName || 'كنيسة مارجرجس الروماني الكنيسة',
      'نوع الاجتماع': m.meetingType === 'trip' ? 'رحلة / مؤتمر' : m.meetingType === 'zoom' ? 'اجتماع رقمي زووم' : 'اجتماع تقليدي بالدار',
      'التدوين الإحصائي (الحاضرين)': recs.filter(r => r.status === 'present').length,
    };
  });

  // 2. Prepare Attendance Sheet Rows
  const attendanceRows = attendance.map(a => {
    const meeting = meetings.find(m => m.id === a.meetingId || m.id === a.eventId);
    const userDetail = users.find(u => u.id === a.memberId);
    return {
      'تاريخ اللقاء': meeting?.date || '',
      'اسم الاجتماع الكنسي': meeting?.title || 'اجتماع عام',
      'كود العضو': a.memberId,
      'اسم الخادم / المخدوم': a.memberName || userDetail?.name || '',
      'الباركود الكنسي المخصص': userDetail?.barcode || '',
      'رقم الهاتف الجوال': userDetail?.phone || 'غير مسجل',
      'مجموعة الخدمة': userDetail?.churchGroup || 'غير محدد',
      'الدور بالخدمة': userDetail?.role === 'admin' ? 'مشرف كنسي' : userDetail?.role === 'servant' ? 'خادم نشط' : 'مخدوم',
      'حالة الحضور اليومية': a.status === 'present' ? 'حاضر' : a.status === 'absent' ? 'غائب' : 'مستأذن بعذر',
      'وسيلة التحقق الفورية': a.method === 'face' ? 'بصمة وجه كنسية' : a.method === 'barcode' ? 'الباركود الرقمي' : 'يدوي / مشرف',
      'ساعة رصد البصمة والدخول': a.timestamp ? new Date(a.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '',
    };
  });

  // 3. Generate Workbook
  const workbook = XLSX.utils.book_new();

  // Meetings Sheet RTL Setup
  const wsMeetings = XLSX.utils.json_to_sheet(meetingsRows);
  if (!wsMeetings['!cols']) wsMeetings['!cols'] = [];
  wsMeetings['!dir'] = 'rtl';
  XLSX.utils.book_append_sheet(workbook, wsMeetings, 'سجل الاجتماعات والدروس');

  // Attendance Sheet RTL Setup
  const wsAttendance = XLSX.utils.json_to_sheet(attendanceRows);
  if (!wsAttendance['!cols']) wsAttendance['!cols'] = [];
  wsAttendance['!dir'] = 'rtl';
  XLSX.utils.book_append_sheet(workbook, wsAttendance, 'بيان السجل الإحصائي للحضور');

  // Write file to user's browser
  const todayStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(workbook, `الأرشيف_الإحصائي_الكنسي_الشامل_${todayStr}.xlsx`);
}

/**
 * 🖨️ Generates a high-fidelity standalone HTML report document loaded with rich styles.
 * It contains meeting records, analytics counters, and detailed logs.
 * A print utility trigger is integrated for instant PDF conversion in standard browsers.
 */
export function generateHTMLArchiveReportContent(
  meetings: Meeting[],
  attendance: AttendanceRecord[],
  users: User[],
  churchName: string = 'كنيسة مارجرجس الروماني الكنيسة'
): string {
  const totalMeetings = meetings.length;
  const totalAttendanceCount = attendance.filter(a => a.status === 'present').length;
  const totalRegisteredMembers = users.filter(u => u.role === 'member').length;
  const totalServants = users.filter(u => u.role === 'servant').length;
  
  // Calculate average attendance per meeting
  const avgAttendance = totalMeetings > 0 ? (totalAttendanceCount / totalMeetings).toFixed(1) : '0';

  // Build meeting records table
  const meetingsRowsHTML = meetings.map((m, idx) => {
    const count = attendance.filter(a => (a.meetingId === m.id || a.eventId === m.id) && a.status === 'present').length;
    return `
      <tr>
        <td style="text-align: center;">${idx + 1}</td>
        <td style="font-weight: bold; color: #4A0E17;">${m.title}</td>
        <td>${m.date}</td>
        <td>${m.time}</td>
        <td>${m.speaker}</td>
        <td>${m.group}</td>
        <td style="text-align: center; font-weight: bold; color: #10B981;">${count}</td>
      </tr>
    `;
  }).join('');

  // Detailed breakdown per meeting
  const detailedSectionsHTML = meetings.map(m => {
    const attendees = attendance.filter(a => (a.meetingId === m.id || a.eventId === m.id) && a.status === 'present');
    const attendeesRows = attendees.map((a, i) => {
      const u = users.find(usr => usr.id === a.memberId);
      return `
        <tr>
          <td style="text-align: center;">${i + 1}</td>
          <td style="font-weight: bold;">${a.memberName}</td>
          <td>${u?.barcode || 'بدون'}</td>
          <td>${u?.phone || 'غير مسجل'}</td>
          <td>${u?.churchGroup || 'الشعب العام'}</td>
          <td>${a.method === 'face' ? '📷 بصمة وجه' : a.method === 'barcode' ? '🏷️ باركود' : '✍️ يدوي'}</td>
          <td>${a.timestamp ? new Date(a.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : ''}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="meeting-section" style="page-break-inside: avoid; margin-top: 30px; border-top: 2px solid #EBE3D5; pt-20px;">
        <h3 style="color: #4A0E17; font-size: 16px; margin-bottom: 8px; border-bottom: 2px solid #4A0E17; padding-bottom: 5px;">
          📌 كشف حضور: ${m.title} <span style="font-size: 12px; color: #666; font-weight: normal; float: left;">التاريخ: ${m.date} | الواعظ: ${m.speaker}</span>
        </h3>
        
        ${attendeesRows.length > 0 ? `
          <table class="report-table">
            <thead>
              <tr>
                <th style="width: 5%;">م</th>
                <th style="width: 25%;">اسم العضو الكامل</th>
                <th style="width: 15%;">الباركود الكنسي</th>
                <th style="width: 15%;">رقم الهاتف</th>
                <th style="width: 20%;">مجموعة الخدمة</th>
                <th style="width: 12%;">طريقة الحضور</th>
                <th style="width: 13%;">ساعة الرصد</th>
              </tr>
            </thead>
            <tbody>
              ${attendeesRows}
            </tbody>
          </table>
        ` : `
          <p style="text-align: center; color: #888; font-style: italic; padding: 15px; background: #FAF6F0; border-radius: 8px;">
            لم تسجل أي بيانات حضور معتمدة لهذا اللقاء الكنسي بعد.
          </p>
        `}
      </div>
    `;
  }).join('');

  return `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>الأرشيف الإحصائي والكنسي الشامل</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap');
    
    body {
      font-family: 'Cairo', sans-serif;
      margin: 0;
      padding: 0;
      background-color: #f8f5f0;
      color: #333;
      direction: rtl;
    }

    /* Print styling rules */
    @media print {
      body {
        background-color: #fff;
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
      .page-break {
        page-break-before: always;
      }
      .print-border {
        border: 2px double #4A0E17;
        padding: 20px;
        margin: 10px;
      }
    }

    .container {
      max-width: 1100px;
      margin: 20px auto;
      background: #ffffff;
      padding: 40px;
      border-radius: 20px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.05);
      border: 1px solid #EBE3D5;
    }

    .header-box {
      text-align: center;
      border-bottom: 3px double #4A0E17;
      padding-bottom: 25px;
      margin-bottom: 30px;
      position: relative;
    }

    .church-title {
      font-size: 24px;
      font-weight: 900;
      color: #4A0E17;
      margin: 0;
    }

    .report-subtitle {
      font-size: 14px;
      color: #D4AF37;
      font-weight: bold;
      letter-spacing: 1px;
      margin-top: 5px;
      margin-bottom: 20px;
    }

    .report-title-badge {
      display: inline-block;
      background: #4A0E17;
      color: white;
      padding: 8px 30px;
      border-radius: 50px;
      font-weight: bold;
      font-size: 16px;
      border: 2px solid #D4AF37;
    }

    .top-info {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #666;
      margin-top: 15px;
    }

    /* Statistics Cards widgets */
    .stat-grid {
      display: grid;
      grid-template-cols: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 35px;
    }

    .stat-card {
      background: #FAF6F0;
      border: 1px solid #EBE3D5;
      border-radius: 12px;
      padding: 15px;
      text-align: center;
    }

    .stat-label {
      font-size: 11px;
      color: #666;
      font-weight: bold;
    }

    .stat-value {
      font-size: 24px;
      font-weight: 900;
      color: #4A0E17;
      margin: 5px 0 0 0;
    }

    /* Premium layout report table */
    .report-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 15px;
      margin-bottom: 30px;
      font-size: 12px;
    }

    .report-table th {
      background-color: #4A0E17;
      color: #ffffff;
      padding: 12px 10px;
      border: 1px solid #4A0E17;
      font-weight: bold;
      text-align: right;
    }

    .report-table td {
      padding: 10px;
      border: 1px solid #EBE3D5;
      color: #444;
    }

    .report-table tr:nth-child(even) {
      background-color: #FAF6F0;
    }

    .actions-bar {
      display: flex;
      justify-content: center;
      gap: 15px;
      margin-bottom: 25px;
    }

    .btn {
      font-family: 'Cairo', sans-serif;
      padding: 12px 25px;
      border-radius: 10px;
      font-weight: bold;
      font-size: 13px;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }

    .btn-print {
      background: #4A0E17;
      color: white;
      border: 1px solid #D4AF37;
    }

    .btn-print:hover {
      background: #3d0b13;
    }

    .btn-close {
      background: #e2e8f0;
      color: #475569;
    }

    .signature-area {
      margin-top: 50px;
      display: flex;
      justify-content: space-between;
      page-break-inside: avoid;
    }

    .sig-box {
      width: 200px;
      text-align: center;
      border-top: 1px solid #333;
      padding-top: 10px;
      font-size: 12px;
      font-weight: bold;
      color: #444;
    }
  </style>
</head>
<body>

  <div class="no-print" style="background: rgba(74, 14, 23, 0.05); padding: 15px; text-align: center; border-bottom: 1px solid #EBE3D5;">
    <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: bold; color: #4A0E17;">
      💡 لقد قمت بتحميل التقرير كملف أوفلاين مستقل ومتكامل! يمكنك الآن فتح هذا الملف في أي وقت، طباعته، أو حفظه بصيغة PDF.
    </p>
    <div class="actions-bar">
      <button class="btn btn-print" onclick="window.print()">🖨️ طباعة التقرير الكنسي أو حفظه كـ PDF</button>
    </div>
  </div>

  <div class="container print-border">
    <div class="header-box">
      <h1 class="church-title">${churchName}</h1>
      <p class="report-subtitle">مطرانية شؤون الأقباط الأرثوذكس للشباب والخِدمات الكنسية</p>
      
      <span class="report-title-badge">الأرشيف الإحصائي الشمولي وسجلات الحضور</span>
      
      <div class="top-info">
        <span>تاريخ توليد المستند: ${new Date().toLocaleDateString('ar-EG')} - ${new Date().toLocaleTimeString('ar-EG')}</span>
        <span>المستوى الأمني: أرشيف خاص بسكرتارية الأمانة العامة</span>
      </div>
    </div>

    <!-- Stats widgets -->
    <div class="stat-grid">
      <div class="stat-card">
        <label class="stat-label">إجمالي الاجتماعات</label>
        <p class="stat-value">${totalMeetings}</p>
      </div>
      <div class="stat-card">
        <label class="stat-label">المخدومين المسجلين</label>
        <p class="stat-value">${totalRegisteredMembers}</p>
      </div>
      <div class="stat-card">
        <label class="stat-label">إجمالي رصد الحضور</label>
        <p class="stat-value" style="color: #10B981;">${totalAttendanceCount}</p>
      </div>
      <div class="stat-card">
        <label class="stat-label">متوسط الحضور / اجتماع</label>
        <p class="stat-value" style="color: #D4AF37;">${avgAttendance}</p>
      </div>
    </div>

    <!-- Section 1 : Meetings Summary -->
    <h2 style="color: #4A0E17; font-size: 16px; border-bottom: 2px solid #4A0E17; padding-bottom: 8px; margin-top: 40px;">
      📜 أولاً: جدول ملخص اللقاءات والمحاضرات المفهرسة
    </h2>
    <table class="report-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">م</th>
          <th style="width: 25%;">عنوان اللقاء وحافظة الموضوع</th>
          <th style="width: 15%;">تاريخ الإقامة</th>
          <th style="width: 10%;">التوقيت</th>
          <th style="width: 20%;">المتلقي / الواعظ</th>
          <th style="width: 15%;">مجموعة الخدمة المقررة</th>
          <th style="width: 10%; text-align: center;">عدد الحاضرين</th>
        </tr>
      </thead>
      <tbody>
        ${meetingsRowsHTML || '<tr><td colspan="7" style="text-align: center; color: #999;">لا توجد أي اجتماعات مسجلة بالنظام حالياً.</td></tr>'}
      </tbody>
    </table>

    <div class="page-break"></div>

    <!-- Section 2 : Detailed breakdown -->
    <h2 style="color: #4A0E17; font-size: 16px; border-bottom: 2px solid #4A0E17; padding-bottom: 8px; margin-top: 40px;">
      📝 ثانياً: تفصيل كشوف الحضور الاسمية المنفردة لكل اجتماع
    </h2>
    ${detailedSectionsHTML}

    <!-- Official Signature Footers -->
    <div class="signature-area">
      <div class="sig-box">
        خادم ومسؤول الإحصاء الالكتروني
        <br><br><br>
        ____________________
      </div>
      <div class="sig-box">
        أمين عام الخدمة والمتابعة
        <br><br><br>
        ____________________
      </div>
      <div class="sig-box">
        كاهن وملاك الكنيسة المفوض
        <br><br><br>
        ____________________
      </div>
    </div>
  </div>

</body>
</html>
  `;
}

/**
 * ⬇️ Downloads the standalone high-fidelity HTML report file directly.
 * Serves as a perfect offline archive that can be printed or saved as native PDF with zero iframe restrictions.
 */
export function downloadHTMLArchiveReport(meetings: Meeting[], attendance: AttendanceRecord[], users: User[], churchName?: string) {
  const content = generateHTMLArchiveReportContent(meetings, attendance, users, churchName);
  const blob = new Blob([content], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const todayStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `تقرير_الأرشيف_الكنسي_المفصل_${todayStr}.html`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
