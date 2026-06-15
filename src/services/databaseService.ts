/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Local Database Service implementing localStorage mirrored fallbacks for offline-first resilience
import { safeLocalStorageSetItem, safeLocalStorageGetItem, safeLocalStorageRemoveItem } from '../utils/safeLocalStorage';

const localStorage = {
  getItem: safeLocalStorageGetItem,
  setItem: safeLocalStorageSetItem,
  removeItem: safeLocalStorageRemoveItem,
  clear: () => { try { window.localStorage.clear(); } catch(e) {} }
};

export const insertEvent = async (event: any): Promise<boolean> => {
  try {
    const list = JSON.parse(localStorage.getItem('local_sqlite_events') || '[]');
    list.push(event);
    localStorage.setItem('local_sqlite_events', JSON.stringify(list));
    return true;
  } catch (e) {
    console.error('Error saving local sqlite event:', e);
    return false;
  }
};

export const getEvents = async (): Promise<any[]> => {
  try {
    return JSON.parse(localStorage.getItem('local_sqlite_events') || '[]');
  } catch (e) {
    return [];
  }
};

export const insertMessage = async (message: any): Promise<boolean> => {
  try {
    const list = JSON.parse(localStorage.getItem('local_sqlite_messages') || '[]');
    list.push(message);
    localStorage.setItem('local_sqlite_messages', JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
};

export const getMessagesByConversation = async (conversationId: string): Promise<any[]> => {
  try {
    const list = JSON.parse(localStorage.getItem('local_sqlite_messages') || '[]');
    return list.filter((m: any) => m.conversationId === conversationId);
  } catch (e) {
    return [];
  }
};

export const insertStory = async (story: any): Promise<boolean> => {
  try {
    const list = JSON.parse(localStorage.getItem('local_sqlite_stories') || '[]');
    list.push(story);
    localStorage.setItem('local_sqlite_stories', JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
};

export const getActiveStories = async (userId: string): Promise<any[]> => {
  try {
    const list = JSON.parse(localStorage.getItem('local_sqlite_stories') || '[]');
    const now = Date.now();
    return list.filter((s: any) => s.expiresAt > now);
  } catch (e) {
    return [];
  }
};
