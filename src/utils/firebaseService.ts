/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, addDoc, doc, setDoc } from 'firebase/firestore';
import { safeLocalStorageSetItem, safeLocalStorageGetItem, safeLocalStorageRemoveItem } from './safeLocalStorage';

const localStorage = {
  getItem: safeLocalStorageGetItem,
  setItem: safeLocalStorageSetItem,
  removeItem: safeLocalStorageRemoveItem,
  clear: () => { try { window.localStorage.clear(); } catch(e) {} }
};

// Graceful fallback for Firebase configuration inside the AI Studio Sandbox environment.
const getFirebaseConfig = () => {
  // Try to find credentials in standard environment variables, or use a default standard template
  const metaEnv = (import.meta as any).env || {};
  const apiKey = metaEnv.VITE_FIREBASE_API_KEY || '';
  const projectId = metaEnv.VITE_FIREBASE_PROJECT_ID || '';
  
  if (apiKey && projectId) {
    return {
      apiKey,
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      storageBucket: `${projectId}.appspot.com`,
      messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: metaEnv.VITE_FIREBASE_APP_ID || '',
    };
  }
  return null;
};

// Initialize the Firebase app lazily to prevent crashing if the user hasn't configured environment variables.
let dbInstance: any = null;
let isFirebaseConfigured = false;

export const getFirebaseDB = () => {
  if (dbInstance) return dbInstance;

  try {
    const config = getFirebaseConfig();
    if (config) {
      const app = getApps().length === 0 ? initializeApp(config) : getApp();
      dbInstance = getFirestore(app);
      isFirebaseConfigured = true;
      console.log('✅ Firebase initialized and connected successfully');
      return dbInstance;
    }
  } catch (error) {
    console.warn('⚠️ Firebase failed to initialize. Falling back to analog simulator:', error);
  }
  
  return null;
};

export const checkFirebaseStatus = (): { configured: boolean; message: string } => {
  const db = getFirebaseDB();
  return {
    configured: isFirebaseConfigured && db !== null,
    message: isFirebaseConfigured 
      ? 'متصل بقاعدة المزامنة السحابية للخدمة (Firebase) ☁️' 
      : 'نمط التخزين الهجين (مزامنة محلية مضافة مع دعم جاهز لـ Firebase) 📂'
  };
};

export interface FirebaseScanLog {
  meetingId: string;
  userId: string;
  userName: string;
  barcode: string;
  method: 'face' | 'barcode';
  timestamp: string;
  deviceChecksum: number;
  faceSignatureCode: string;
  matchScorePercentage: number;
  status: 'present' | 'absent';
}

/**
 * Saves a confirmed biometric verification result directly to Firebase Firestore
 * and synchronizes with local fallback to guarantee no data loss.
 */
export const storeScanResultToFirebase = async (scanLog: FirebaseScanLog): Promise<{ success: boolean; isCloud: boolean }> => {
  console.log('📦 [Firebase Service] Attempting to store biometric result:', scanLog);
  
  // 1. Local storage persistence (Local Mirror) to behave offline-first and protect records
  try {
    const savedLogsString = localStorage.getItem('church_firebase_sync_logs') || '[]';
    const currentLogs = JSON.parse(savedLogsString);
    currentLogs.push({ ...scanLog, id: `log-${Date.now()}-${Math.floor(Math.random()*1000)}`, synced: false });
    localStorage.setItem('church_firebase_sync_logs', JSON.stringify(currentLogs));
  } catch (err) {
    console.error('Error writing to local mirror storage:', err);
  }

  // 2. Real Cloud Firestore sync
  const firestoreDb = getFirebaseDB();
  if (firestoreDb) {
    try {
      // Structure the payload cleanly
      const docData = {
        meetingId: scanLog.meetingId,
        userId: scanLog.userId,
        userName: scanLog.userName,
        barcode: scanLog.barcode,
        method: scanLog.method,
        timestamp: scanLog.timestamp,
        deviceChecksum: scanLog.deviceChecksum,
        faceSignatureCode: scanLog.faceSignatureCode,
        matchScorePercentage: scanLog.matchScorePercentage,
        status: scanLog.status,
        syncedAt: new Date().toISOString()
      };

      // Add document to the "attendance_biometric_logs" collection
      const collectionRef = collection(firestoreDb, 'attendance_biometric_logs');
      await addDoc(collectionRef, docData);
      
      console.log('☁️ [Firebase Service] Scan log successfully written to Cloud Firestore collection "attendance_biometric_logs"');
      return { success: true, isCloud: true };
    } catch (error) {
      console.error('⚠️ [Firebase Service] Failed writing to Firestore:', error);
      return { success: false, isCloud: false };
    }
  }

  // If Firebase keys are not set yet, fallback happily
  console.log('📂 [Firebase Service] Firebase not yet configured. Local hybrid mode saved the scan log.');
  return { success: true, isCloud: false };
};
