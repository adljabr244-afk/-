/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ref, set, get, update, remove } from 'firebase/database';
import { database } from './firebaseService';
import { insertEvent } from './databaseService';
import { v4 as uuidv4 } from 'uuid';

// Simple helper to generate secure alphanumeric event codes
const generateEventCode = (): string => {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
};

export const createEvent = async (eventData: any) => {
  try {
    const eventId = uuidv4();
    const code = generateEventCode();
    
    const newEvent = {
      id: eventId,
      ...eventData,
      code,
      admins: [eventData.creatorId],
      members: [eventData.creatorId],
      createdAt: new Date().getTime(),
      updatedAt: new Date().getTime(),
    };

    // حفظ في Firebase
    await set(ref(database, `events/${eventId}`), newEvent);

    // حفظ محلياً
    await insertEvent(newEvent);

    return { success: true, eventId, code };
  } catch (error) {
    console.error('❌ Error creating event:', error);
    throw error;
  }
};

export const getEventById = async (eventId: string) => {
  try {
    const snapshot = await get(ref(database, `events/${eventId}`));
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return null;
  } catch (error) {
    console.error('❌ Error fetching event:', error);
    return null;
  }
};

export const getAllEvents = async () => {
  try {
    const snapshot = await get(ref(database, 'events'));
    if (snapshot.exists()) {
      const events = snapshot.val();
      return Object.values(events);
    }
    return [];
  } catch (error) {
    console.error('❌ Error fetching events:', error);
    return [];
  }
};

export const joinEventByCode = async (userId: string, userName: string, code: string) => {
  try {
    const snapshot = await get(ref(database, 'events'));
    let eventId: string | null = null;
    let matchingEvent: any = null;

    if (snapshot.exists()) {
      const events = snapshot.val();
      for (const [id, event] of Object.entries(events) as [string, any][]) {
        if (event.code === code) {
          eventId = id;
          matchingEvent = event;
          break;
        }
      }
    }

    if (!eventId || !matchingEvent) {
      throw new Error('الكود غير صحيح');
    }

    // إضافة المستخدم لقائمة الأعضاء
    const currentMembers = matchingEvent.members || [];
    if (!currentMembers.includes(userId)) {
      await update(ref(database, `events/${eventId}`), {
        members: [...currentMembers, userId],
        updatedAt: new Date().getTime(),
      });
    }

    return { success: true, eventId };
  } catch (error) {
    console.error('❌ Error joining event:', error);
    throw error;
  }
};

export const updateEvent = async (eventId: string, updates: any) => {
  try {
    await update(ref(database, `events/${eventId}`), {
      ...updates,
      updatedAt: new Date().getTime(),
    });
    return { success: true };
  } catch (error) {
    console.error('❌ Error updating event:', error);
    throw error;
  }
};

export const deleteEvent = async (eventId: string) => {
  try {
    await remove(ref(database, `events/${eventId}`));
    return { success: true };
  } catch (error) {
    console.error('❌ Error deleting event:', error);
    throw error;
  }
};

export const promoteToAdmin = async (eventId: string, userId: string) => {
  try {
    const eventSnapshot = await get(ref(database, `events/${eventId}`));
    if (eventSnapshot.exists()) {
      const event = eventSnapshot.val();
      const admins = event.admins || [];
      if (!admins.includes(userId)) {
        admins.push(userId);
      }

      await update(ref(database, `events/${eventId}`), {
        admins,
        updatedAt: new Date().getTime(),
      });
    }

    return { success: true };
  } catch (error) {
    console.error('❌ Error promoting to admin:', error);
    throw error;
  }
};
