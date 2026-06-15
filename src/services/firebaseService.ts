/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Graceful fallback for Realtime Database initialization inside the AI Studio Sandbox environment
const getFirebaseConfig = () => {
  const metaEnv = (import.meta as any).env || {};
  const apiKey = metaEnv.VITE_FIREBASE_API_KEY || '';
  const projectId = metaEnv.VITE_FIREBASE_PROJECT_ID || '';
  
  if (apiKey && projectId) {
    return {
      apiKey,
      authDomain: `${projectId}.firebaseapp.com`,
      projectId,
      databaseURL: metaEnv.VITE_FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
      storageBucket: `${projectId}.appspot.com`,
    };
  }
  // Safe default template to prevent crashes
  return {
    apiKey: 'dummy-key-for-standalone-compiling',
    projectId: 'dummy-project-standalone',
    databaseURL: 'https://dummy-project-standalone-default-rtdb.firebaseio.com',
  };
};

const config = getFirebaseConfig();
const app = getApps().length === 0 ? initializeApp(config) : getApp();

export const database = getDatabase(app);
