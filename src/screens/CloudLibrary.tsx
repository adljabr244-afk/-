/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Cloud, 
  Folder, 
  File, 
  FileText, 
  Upload, 
  Plus, 
  Trash2, 
  Search, 
  Loader2, 
  LogOut, 
  ExternalLink, 
  FolderPlus, 
  ArrowRight,
  ShieldAlert,
  Download,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { 
  signInWithGoogle, 
  getAccessToken, 
  getGoogleUser, 
  googleLogout, 
  initGoogleAuth 
} from '../services/googleAuthService';
import { 
  listDriveFiles, 
  createDriveFolder, 
  uploadFileToDrive, 
  deleteDriveFile, 
  DriveFile 
} from '../services/googleDriveService';

interface Breadcrumb {
  id: string;
  name: string;
}

export default function CloudLibrary() {
  const { currentUser, triggerNotification } = useApp();
  
  // Auth states
  const [googleUser, setGoogleUser] = useState<any>(getGoogleUser());
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(!getAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  // Drive files & UI states
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentFolderId, setCurrentFolderId] = useState<string>('root');
  const [folderBreadcrumbs, setFolderBreadcrumbs] = useState<Breadcrumb[]>([
    { id: 'root', name: 'الملفات الرئيسية' }
  ]);
  
  // Create folder states
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  
  // Upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Sync google auth status with standard listener
  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch file list whenever folder or token changes
  useEffect(() => {
    if (accessToken) {
      fetchFiles();
    }
  }, [accessToken, currentFolderId]);

  const fetchFiles = async (queryStr?: string) => {
    if (!accessToken) return;
    setLoading(true);
    try {
      const parentId = currentFolderId === 'root' ? undefined : currentFolderId;
      const fetched = await listDriveFiles(accessToken, parentId, queryStr || undefined);
      setFiles(fetched);
    } catch (err: any) {
      console.error('Error listing files:', err);
      // If unauthorized, token might be expired. Ask for login again.
      if (err.message?.includes('unauthorized') || err.message?.includes('auth') || err.message?.includes('451') || err.message?.includes('401')) {
        handleGoogleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await signInWithGoogle();
      if (result) {
        setAccessToken(result.accessToken);
        setGoogleUser(result.user);
        setNeedsAuth(false);
        triggerNotification(
          'تم ربط Google Drive بنجاح ☁️',
          `أهلاً ${result.user.displayName}! متصل الآن بمساحة التخزين السحابية بنجاح للخدمة الكنسية.`,
          'admin_chat_alerts'
        );
      }
    } catch (err) {
      console.error('Failed to log in with Google Provider:', err);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await googleLogout();
    setAccessToken(null);
    setGoogleUser(null);
    setNeedsAuth(true);
    setFiles([]);
    setFolderBreadcrumbs([{ id: 'root', name: 'الملفات الرئيسية' }]);
    setCurrentFolderId('root');
  };

  // Search files with delay/button click
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFiles(searchQuery);
  };

  // Navigate deeper into a folder
  const handleFolderClick = (folder: DriveFile) => {
    setCurrentFolderId(folder.id);
    setFolderBreadcrumbs(prev => [...prev, { id: folder.id, name: folder.name }]);
    // Reset search
    setSearchQuery('');
  };

  // Breadcrumb navigation
  const handleBreadcrumbClick = (crumb: Breadcrumb, index: number) => {
    setCurrentFolderId(crumb.id);
    setFolderBreadcrumbs(prev => prev.slice(0, index + 1));
    setSearchQuery('');
  };

  // Create folder handler
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newFolderName.trim()) return;
    
    setIsCreatingFolder(true);
    try {
      const parentId = currentFolderId === 'root' ? undefined : currentFolderId;
      await createDriveFolder(accessToken, newFolderName.trim(), parentId);
      setNewFolderName('');
      setShowCreateFolderModal(false);
      // Refresh files list
      fetchFiles();
      
      triggerNotification(
        'تم إنشاء مجلد جديد 📁',
        `تم إنشاء المجلد "${newFolderName.trim()}" بنجاح في المكتبة الكنسية السحابية.`,
        'admin_chat_alerts'
      );
    } catch (err: any) {
      console.error('Error creating folder:', err);
      alert(`خطأ أثناء إنشاء المجلد: ${err.message}`);
    } finally {
      setIsCreatingFolder(false);
    }
  };

  // Upload file handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!accessToken || !selectedFile) return;

    setIsUploading(true);
    setUploadError('');
    try {
      const parentId = currentFolderId === 'root' ? undefined : currentFolderId;
      await uploadFileToDrive(accessToken, selectedFile, parentId);
      
      // Refresh files list
      fetchFiles();
      
      triggerNotification(
        'اكتمل رفع الملف سحابياً ☁️',
        `تم رفع الملف "${selectedFile.name}" بنجاح وتخزينه سحابياً بمجلد الخدمة.`,
        'admin_chat_alerts'
      );
    } catch (err: any) {
      console.error('Error uploading file:', err);
      setUploadError(`حدث خطأ أثناء الرفع: ${err.message}`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Delete file handler with MANDATORY user confirmation dialog
  const handleDeleteFile = async (item: DriveFile) => {
    if (!accessToken) return;

    const isFolder = item.mimeType === 'application/vnd.google-apps.folder';
    const isConfirmed = window.confirm(
      `هل أنت متأكد تماماً من حذف ${isFolder ? 'المجلد' : 'الملف'} "${item.name}" بشكل نهائي من Google Drive؟ هذه العملية لا يمكن التراجع عنها.`
    );

    if (!isConfirmed) return;

    setLoading(true);
    try {
      await deleteDriveFile(accessToken, item.id);
      // Refresh list
      fetchFiles();
      
      triggerNotification(
        'تم حذف الملف بنجاح 🗑️',
        `تم مسح ملف/مجلد الخدمة بشكل سحابي كامل من Google Drive.`,
        'admin_chat_alerts'
      );
    } catch (err: any) {
      console.error('Error deleting file:', err);
      alert(`خطأ أثناء حذف الملف: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Get human readable size
  const formatFileSize = (bytesString?: string) => {
    if (!bytesString) return '---';
    const bytes = parseInt(bytesString, 10);
    if (isNaN(bytes)) return '---';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Check file type and returns color/icon mapping
  const getFileIconAndColor = (mimeType: string) => {
    if (mimeType === 'application/vnd.google-apps.folder') {
      return {
        icon: <Folder className="w-5 h-5 text-amber-500 fill-amber-100" />,
        bgColor: 'bg-amber-50 border-amber-200 text-amber-800'
      };
    }
    if (mimeType.includes('pdf')) {
      return {
        icon: <FileText className="w-5 h-5 text-red-500" />,
        bgColor: 'bg-red-50 border-red-200 text-red-850'
      };
    }
    if (mimeType.includes('spreadsheet') || mimeType.includes('sheet') || mimeType.includes('csv')) {
      return {
        icon: <FileText className="w-5 h-5 text-emerald-600" />,
        bgColor: 'bg-emerald-50 border-emerald-250 text-emerald-850'
      };
    }
    if (mimeType.includes('document') || mimeType.includes('word') || mimeType.includes('plain')) {
      return {
        icon: <FileText className="w-5 h-5 text-blue-600" />,
        bgColor: 'bg-blue-50 border-blue-200 text-blue-850'
      };
    }
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) {
      return {
        icon: <FileText className="w-5 h-5 text-orange-500" />,
        bgColor: 'bg-orange-50 border-orange-200 text-orange-850'
      };
    }
    if (mimeType.includes('image')) {
      return {
        icon: <FileText className="w-5 h-5 text-purple-600" />,
        bgColor: 'bg-purple-50 border-purple-200 text-purple-850'
      };
    }
    // Default file fallback
    return {
      icon: <File className="w-5 h-5 text-gray-500" />,
      bgColor: 'bg-gray-50 border-gray-200 text-gray-800'
    };
  };

  return (
    <div className="space-y-6" id="cloud_library_module">
      
      {/* Title Header with Ecclesial Branding */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#EBE3D5] shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute top-0 right-0 w-48 h-full bg-[#4A0E17]/[0.02] -skew-x-12 transform origin-top-right pointer-events-none"></div>
        
        <div className="space-y-1 z-10 text-right">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📂</span>
            <h2 className="text-lg md:text-xl font-bold text-[#4A0E17]">خزانة الوثائق والمكتبة السحابية ☁️</h2>
          </div>
          <p className="text-[11px] text-[#D4AF37] font-semibold">
            تنظيم وحفظ المناهج اللاهوتية، أوراق الخدمة الكنسية والمذكرات التعليمية عبر Google Drive
          </p>
        </div>

        {/* User Role Privileges Badge */}
        <div className="z-10 bg-[#FAF6F0] border border-[#EBE3D5] p-3 rounded-2xl flex items-center gap-3">
          <div className="text-right">
            <span className="block text-[10px] font-bold text-gray-650">الصلاحية الكنسية للقسم</span>
            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-[#4A0E17] font-bold">
              {currentUser?.role === 'admin' ? 'إدارة كاملة (رفع/حذف) 🛠️' : 
               currentUser?.role === 'servant' ? 'مسؤول مكتبة ومناهج ✍️' : 'تصفح وتنزيل فقط 🕊️'}
            </span>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#4A0E17] text-[#D4AF37] flex items-center justify-center text-sm font-bold border border-[#D4AF37]">
            ☦️
          </div>
        </div>
      </div>

      {/* Primary OAuth Check Screen */}
      {needsAuth ? (
        <div className="bg-white rounded-3xl border border-[#EBE3D5] p-8 md:p-12 text-center max-w-xl mx-auto space-y-6 shadow-md" id="google_drive_login_banner">
          <div className="w-20 h-20 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto border-4 border-white shadow-md">
            <Cloud className="w-10 h-10 text-[#4A0E17] animate-pulse" />
          </div>
          
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-[#4A0E17]">بوابة المصادقة الآمنة لـ Google Drive</h3>
            <p className="text-[11px] text-gray-500 leading-relaxed max-w-sm mx-auto">
              تطلب المنظومة الوصول لسيرفرات القيادة بـ Google Drive لمزامنة وحفظ الملفات الدراسية وحقائب الأنشطة بنجاح. سنطلب إذنكم للمتابعة.
            </p>
          </div>

          <div className="bg-[#FAF6F0] p-4 rounded-2xl border border-[#EBE3D5] text-right space-y-2.5">
            <h4 className="text-xs font-bold text-[#4A0E17] flex items-center gap-1.5 justify-start">
              <ShieldAlert className="w-4 h-4 text-[#D4AF37]" />
              اتصال آمن بنسبة 100%
            </h4>
            <p className="text-[10px] text-gray-650 leading-relaxed font-sans">
              يتم حفظ التوكن ومصادقة البيانات داخل الذاكرة العشوائية للمتصفح دون تخزينها على السيرفر (Secure Session Authentication)، وهو متوافق تماماً مع مستويات الحماية الكهنوترية المتكاملة.
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={isLoggingIn}
            className="gsi-material-button mx-auto hover:shadow-lg transition cursor-pointer"
            id="sign_in_google_drive_btn"
          >
            <div className="gsi-material-button-state"></div>
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                {isLoggingIn ? (
                  <Loader2 className="w-5 h-5 text-gray-500 animate-spin" />
                ) : (
                  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                  </svg>
                )}
              </div>
              <span className="gsi-material-button-contents font-sans font-bold text-xs">اربط حساب Google Drive بالمنظومة الكنسية</span>
            </div>
          </button>
        </div>
      ) : (
        /* Google Drive Main Explorer UI */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6" id="drive_main_explorer_layout">
          
          {/* Right sidebar: Account Status, Controls and Upload Container */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Google connection and profile status card */}
            <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] space-y-4 text-right shadow-sm">
              <div className="flex items-center gap-3 justify-end">
                <div className="text-right">
                  <h4 className="font-bold text-xs text-gray-850 truncate">{googleUser?.displayName || 'حساب كنسي مجهول'}</h4>
                  <span className="text-[9px] text-gray-500 block truncate font-sans">{googleUser?.email}</span>
                </div>
                <img
                  src={googleUser?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=40&h=40'}
                  alt="Google Profile"
                  className="w-10 h-10 rounded-full border-2 border-emerald-400"
                />
              </div>

              <div className="flex justify-between items-center bg-[#FAF6F0] p-2.5 rounded-xl text-[9px] border border-[#EBE3D5]">
                <span className="font-bold text-emerald-700">نشط ومتصل ✓</span>
                <span className="text-gray-500 font-sans">بوابة التخزين</span>
              </div>

              <button
                onClick={handleGoogleLogout}
                className="w-full py-2 bg-red-50 hover:bg-red-100/70 border border-red-250 text-red-700 rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                قطع الاتصال السحابي الآمن
              </button>
            </div>

            {/* Action Tools: Only for Servants & Admins */}
            {(currentUser?.role === 'admin' || currentUser?.role === 'servant') && (
              <div className="bg-white rounded-3xl p-5 border border-[#EBE3D5] space-y-5 shadow-sm text-right">
                <h4 className="font-bold text-xs text-[#4A0E17] border-b border-[#FAF6F0] pb-2">📂 لوحة المشرف لرفع الملفات</h4>

                {/* Upload Button */}
                <div className="space-y-2">
                  <span className="block text-[10px] font-bold text-gray-550">ارفع ملف مناهج/ترانيم حقيقي:</span>
                  
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    disabled={isUploading}
                    className="hidden"
                    id="drive_file_selector"
                  />
                  
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full py-3 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-md disabled:bg-gray-300"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-white" />
                        <span>جاري الرفع سحابياً...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-[#D4AF37]" />
                        <span>تحميل ورفع ملف جديد ☁️</span>
                      </>
                    )}
                  </button>
                  
                  {uploadError && (
                    <div className="p-2 bg-red-50 border border-red-250 text-red-700 text-[9px] rounded-lg leading-relaxed flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{uploadError}</span>
                    </div>
                  )}
                </div>

                {/* Create Folder Button */}
                <button
                  onClick={() => setShowCreateFolderModal(true)}
                  className="w-full py-2.5 bg-amber-50 hover:bg-amber-100/70 border border-amber-250 text-[#4A0E17] rounded-xl text-[10px] font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4 text-amber-600" />
                  إنشاء مجلد كنسي جديد
                </button>
              </div>
            )}

            {/* Quick guidance notice for Ecclesial rules */}
            <div className="bg-[#FAF6F0] p-4 rounded-3xl border border-[#EBE3D5] space-y-2.5 text-right font-sans">
              <span className="inline-block text-[9px] font-bold bg-[#4A0E17] text-[#FAF6F0] px-2 py-0.5 rounded-full">دستور الاستخدام الرعوي</span>
              <p className="text-[9px] text-gray-550 leading-relaxed font-sans">
                الرجاء الحرص على تنظيم السيرفر وتصنيف المناهج بمجلداتها المخصصة: عائلات ابتدائي، إعدادي وثانوي، ومناهج إعداد الخدام لإبقاء الأرشيف ناصعاً ومتاحاً بانتظام.
              </p>
            </div>

          </div>

          {/* Left panel: File Browser with Breadcrumbs and Search */}
          <div className="lg:col-span-3 space-y-6">
            
            {/* Search and Navigation Bar Container */}
            <div className="bg-white rounded-3xl p-4 border border-[#EBE3D5] shadow-sm flex flex-col md:flex-row justify-between items-center gap-3">
              
              {/* Breadcrumb navigator */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 font-sans" dir="rtl">
                {folderBreadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.id}>
                    {idx > 0 && <span className="text-gray-300 font-sans">◀</span>}
                    <button
                      onClick={() => handleBreadcrumbClick(crumb, idx)}
                      className={`text-[10px] md:text-xs font-bold leading-none cursor-pointer whitespace-nowrap transition ${
                        idx === folderBreadcrumbs.length - 1 
                          ? 'text-[#4A0E17] font-extrabold underline decoration-[#D4AF37] decoration-2 underline-offset-4' 
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {/* Real-time search engine */}
              <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-72 shrink-0">
                <input
                  type="text"
                  placeholder="ابحث سحابياً بالملفات والمجلدات..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 px-3 py-2 bg-gray-50 border border-[#EBE3D5] rounded-xl text-xs text-right outline-none focus:ring-2 focus:ring-[#4A0E17] focus:border-transparent font-sans"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 bg-[#4A0E17] text-white hover:bg-[#3d0b13] rounded-xl transition cursor-pointer"
                  title="ابحث"
                >
                  <Search className="w-4 h-4 text-[#D4AF37]" />
                </button>
              </form>
            </div>

            {/* Folder / File display view list */}
            <div className="bg-white rounded-3xl border border-[#EBE3D5] overflow-hidden shadow-sm">
              
              <div className="bg-gray-50 p-3 border-b border-[#FAF6F0] grid grid-cols-12 text-right text-[10px] font-bold text-gray-500 uppercase font-sans">
                <div className="col-span-6 md:col-span-6">اسم الملف / المجلد الكنسي</div>
                <div className="col-span-3 md:col-span-2">حجم الملف</div>
                <div className="col-span-3 md:col-span-2">تاريخ الرفع</div>
                <div className="col-span-12 md:col-span-2 text-center md:text-left mt-1.5 md:mt-0">العمليات والروابط</div>
              </div>

              {loading ? (
                <div className="p-16 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-8 h-8 text-[#4A0E17] animate-spin" />
                  <span className="text-[11px] font-semibold text-gray-450 animate-pulse">جاري المزامنة في الوقت الفعلي مع Google Drive...</span>
                </div>
              ) : files.length === 0 ? (
                <div className="p-16 text-center space-y-2">
                  <div className="w-12 h-12 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto text-lg border border-gray-100">
                    📂
                  </div>
                  <h4 className="font-bold text-xs text-gray-700">لا يوجد مستندات أو محتويات حالياً</h4>
                  <p className="text-[10px] text-gray-500 max-w-xs mx-auto font-sans leading-relaxed">
                    هذا المجلد شاغر أو لم يعثر البحث على نتائج. يمكنك رفع نماذج ترانيم أو مقررات لاهوتية مباشرة إذا كنت مفوضاً بالرعاية الكنسية.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                  {files.map((file) => {
                    const { icon, bgColor } = getFileIconAndColor(file.mimeType);
                    const isFolder = file.mimeType === 'application/vnd.google-apps.folder';

                    return (
                      <div 
                        key={file.id} 
                        className="p-3.5 hover:bg-slate-50/50 transition grid grid-cols-12 items-center gap-2 md:gap-0"
                      >
                        {/* Name Column */}
                        <div className="col-span-12 md:col-span-6 flex items-center gap-2.5 min-w-0">
                          <span className={`p-2 rounded-xl border ${bgColor} shrink-0`}>
                            {icon}
                          </span>
                          
                          <div className="truncate text-right min-w-0">
                            {isFolder ? (
                              <button
                                onClick={() => handleFolderClick(file)}
                                className="font-bold text-xs text-[#4A0E17] hover:underline block truncate text-right cursor-pointer"
                              >
                                {file.name}
                              </button>
                            ) : (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="referrer noopener"
                                className="font-bold text-xs text-gray-800 hover:text-[#4A0E17] hover:underline block truncate text-right"
                              >
                                {file.name}
                              </a>
                            )}
                            <span className="text-[8px] text-gray-400 block truncate font-mono mt-0.5">{file.mimeType}</span>
                          </div>
                        </div>

                        {/* File Size Column */}
                        <div className="col-span-6 md:col-span-2 text-right font-mono text-[9px] md:text-xs text-gray-550 leading-relaxed font-sans">
                          {isFolder ? 'مجلد 📁' : formatFileSize(file.size)}
                        </div>

                        {/* Date Created Column */}
                        <div className="col-span-6 md:col-span-2 text-right text-[10px] text-gray-500 font-sans whitespace-nowrap">
                          {new Date(file.createdTime).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </div>

                        {/* Action Buttons */}
                        <div className="col-span-12 md:col-span-2 flex items-center justify-end gap-2 mt-2 md:mt-0 pt-2.5 md:pt-0 border-t border-dashed border-gray-100 md:border-none">
                          
                          {/* Open File / folder */}
                          {file.webViewLink && (
                            <a
                              href={file.webViewLink}
                              target="_blank"
                              rel="referrer noopener"
                              className="p-2 text-gray-500 hover:text-gray-850 hover:bg-gray-100 rounded-xl transition flex items-center justify-center cursor-pointer"
                              title="عرض سحابي مباشر"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-gray-600" />
                            </a>
                          )}

                          {/* Delete File: Servants & Admins Only */}
                          {(currentUser?.role === 'admin' || currentUser?.role === 'servant') && (
                            <button
                              onClick={() => handleDeleteFile(file)}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-xl transition flex items-center justify-center cursor-pointer"
                              title="حذف نهائي"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                        </div>

                      </div>
                    );
                  })}
                </div>
              )}

            </div>

          </div>

        </div>
      )}

      {/* Elegant Modal for folder creation */}
      <AnimatePresence>
        {showCreateFolderModal && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full text-right shadow-2xl border border-[#EBE3D5]"
            >
              <h3 className="font-bold text-xs md:text-sm text-[#4A0E17] mb-2 flex items-center gap-1.5 justify-start">
                <FolderPlus className="w-5 h-5 text-amber-500" />
                إنشاء مجلد سحابي جديد
              </h3>
              <p className="text-[10px] text-gray-500 leading-relaxed mb-4">
                سنقوم بتأسيس مجلد فرعي داخل الدليل الحالي لتوزيع وتصنيف أوراق الاجتماع والخدمة الكنسية.
              </p>
              
              <form onSubmit={handleCreateFolder} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-700 mb-1.5">اسم المجلد الجديد</label>
                  <input
                    type="text"
                    required
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="مثال: مناهج إعدادي أسبوع الشباب"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-[#EBE3D5] rounded-xl outline-none text-xs focus:ring-2 focus:ring-[#4A0E17] font-sans"
                  />
                </div>

                <div className="flex gap-2.5 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewFolderName('');
                      setShowCreateFolderModal(false);
                    }}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-805 rounded-xl text-[10px] font-bold transition"
                  >
                    إلغاء الأمر
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingFolder}
                    className="px-4 py-2 bg-[#4A0E17] hover:bg-[#3d0b13] text-white rounded-xl text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    {isCreatingFolder ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>جاري الإنشاء...</span>
                      </>
                    ) : (
                      <span>إنشاء المجلد 📂</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
