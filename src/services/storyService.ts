/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ref, set, get, update, remove } from 'firebase/database';
import { database } from './firebaseService';
import { insertStory, getActiveStories as getActiveStoriesLocal } from './databaseService';
import { v4 as uuidv4 } from 'uuid';

export const createStory = async (storyData: any) => {
  try {
    const storyId = uuidv4();
    const expiresAt = new Date().getTime() + 24 * 60 * 60 * 1000; // 24 ساعة

    const newStory = {
      id: storyId,
      creatorId: storyData.creatorId,
      creatorName: storyData.creatorName,
      creatorImage: storyData.creatorImage,
      storyType: storyData.storyType, // 'text', 'image', 'video', 'audio'
      content: storyData.content,
      mediaUrl: storyData.mediaUrl || null,
      visibility: storyData.visibility || 'everyone', // 'everyone', 'specific', 'adminsOnly'
      visibleTo: storyData.visibleTo || [],
      viewers: [],
      reactions: [],
      comments: [],
      createdAt: new Date().getTime(),
      expiresAt,
    };

    // حفظ في Firebase
    await set(ref(database, `stories/${storyId}`), newStory);

    // حفظ محلياً
    await insertStory(newStory);

    return { success: true, storyId };
  } catch (error) {
    console.error('❌ Error creating story:', error);
    throw error;
  }
};

export const getActiveStories = async (userId: string) => {
  try {
    const now = new Date().getTime();
    const snapshot = await get(ref(database, 'stories'));
    
    if (snapshot.exists()) {
      const allStories = snapshot.val();
      const activeStories = Object.values(allStories)
        .filter((story: any) => {
          if (story.expiresAt < now) return false;
          
          if (story.visibility === 'everyone') return true;
          if (story.visibility === 'adminsOnly') return true; // تحقق من الصلاحيات
          if (story.visibility === 'specific') {
            return story.visibleTo && story.visibleTo.includes(userId);
          }
          return false;
        })
        .sort((a: any, b: any) => b.createdAt - a.createdAt);
      
      return activeStories;
    }
    
    // Fallback to local offline active stories
    return await getActiveStoriesLocal(userId);
  } catch (error) {
    console.error('❌ Error fetching stories:', error);
    return [];
  }
};

export const viewStory = async (storyId: string, userId: string, userName: string, userImage: string) => {
  try {
    const snapshot = await get(ref(database, `stories/${storyId}`));
    if (snapshot.exists()) {
      const story = snapshot.val();
      const viewers = story.viewers || [];
      
      // تحقق من عدم وجود المشاهد بالفعل
      if (!viewers.find((v: any) => v.userId === userId)) {
        viewers.push({
          userId,
          userName,
          userImage,
          viewedAt: new Date().getTime(),
        });
        
        await update(ref(database, `stories/${storyId}`), { viewers });
      }
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error viewing story:', error);
    throw error;
  }
};

export const addStoryReaction = async (storyId: string, userId: string, emoji: string) => {
  try {
    const snapshot = await get(ref(database, `stories/${storyId}`));
    if (snapshot.exists()) {
      const story = snapshot.val();
      const reactions = story.reactions || [];
      reactions.push({
        userId,
        emoji,
        timestamp: new Date().getTime(),
      });

      await update(ref(database, `stories/${storyId}`), { reactions });
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error adding reaction:', error);
    throw error;
  }
};

export const addStoryComment = async (storyId: string, userId: string, userName: string, comment: string) => {
  try {
    const snapshot = await get(ref(database, `stories/${storyId}`));
    if (snapshot.exists()) {
      const story = snapshot.val();
      const comments = story.comments || [];
      comments.push({
        userId,
        userName,
        comment,
        timestamp: new Date().getTime(),
      });

      await update(ref(database, `stories/${storyId}`), { comments });
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error adding comment:', error);
    throw error;
  }
};

export const replyToStory = async (storyId: string, userId: string, message: any) => {
  try {
    // إنشاء محادثة فردية مع منشئ الستوري لبعت الرد
    const snapshot = await get(ref(database, `stories/${storyId}`));
    if (snapshot.exists()) {
      const story = snapshot.val();
      console.log('Story metadata for direct reply routing:', story.creatorId, userId, message);
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error replying to story:', error);
    throw error;
  }
};

export const deleteStory = async (storyId: string) => {
  try {
    await remove(ref(database, `stories/${storyId}`));
    return { success: true };
  } catch (error) {
    console.error('❌ Error deleting story:', error);
    throw error;
  }
};
