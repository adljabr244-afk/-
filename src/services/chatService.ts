/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ref, set, get, update, onValue } from 'firebase/database';
import { database } from './firebaseService';
import { insertMessage } from './databaseService';
import { v4 as uuidv4 } from 'uuid';

export const createGroupConversation = async (eventId: string, participantIds: string[], conversationName: string) => {
  try {
    const conversationId = uuidv4();
    
    const conversation = {
      id: conversationId,
      eventId,
      name: conversationName,
      type: 'group',
      participantIds,
      createdAt: new Date().getTime(),
      updatedAt: new Date().getTime(),
      messagePermissions: 'everyone', // 'everyone' or 'adminsOnly'
    };

    await set(ref(database, `conversations/${conversationId}`), conversation);
    return { success: true, conversationId };
  } catch (error) {
    console.error('❌ Error creating conversation:', error);
    throw error;
  }
};

export const createDirectConversation = async (userId1: string, userId2: string, user1Name: string, user2Name: string) => {
  try {
    const conversationId = uuidv4();
    const participantIds = [userId1, userId2].sort();
    
    const conversation = {
      id: conversationId,
      type: 'direct',
      participantIds,
      participantNames: [user1Name, user2Name],
      createdAt: new Date().getTime(),
      updatedAt: new Date().getTime(),
    };

    await set(ref(database, `conversations/${conversationId}`), conversation);
    return { success: true, conversationId };
  } catch (error) {
    console.error('❌ Error creating direct conversation:', error);
    throw error;
  }
};

export const sendMessage = async (conversationId: string, message: any) => {
  try {
    const messageId = uuidv4();
    
    const messageData = {
      id: messageId,
      conversationId,
      senderId: message.senderId,
      senderName: message.senderName,
      senderImage: message.senderImage,
      messageType: message.messageType, // 'text', 'image', 'video', 'audio', 'file', 'location'
      content: message.content,
      mediaUrl: message.mediaUrl || null,
      timestamp: new Date().getTime(),
      isRead: false,
      reactions: [],
      replyTo: message.replyTo || null,
      isPinned: false,
    };

    // حفظ في Firebase
    await set(ref(database, `messages/${messageId}`), messageData);

    // تحديث آخر رسالة في المحادثة
    await update(ref(database, `conversations/${conversationId}`), {
      lastMessage: message.content,
      lastMessageTime: new Date().getTime(),
      updatedAt: new Date().getTime(),
    });

    // حفظ محلياً
    await insertMessage(messageData);

    return { success: true, messageId };
  } catch (error) {
    console.error('❌ Error sending message:', error);
    throw error;
  }
};

export const getConversationMessages = async (conversationId: string) => {
  try {
    const snapshot = await get(ref(database, 'messages'));
    if (snapshot.exists()) {
      const allMessages = snapshot.val();
      const messages = Object.values(allMessages)
        .filter((msg: any) => msg.conversationId === conversationId)
        .sort((a: any, b: any) => a.timestamp - b.timestamp);
      return messages;
    }
    return [];
  } catch (error) {
    console.error('❌ Error fetching messages:', error);
    return [];
  }
};

export const getUserConversations = async (userId: string) => {
  try {
    const snapshot = await get(ref(database, 'conversations'));
    if (snapshot.exists()) {
      const conversations = Object.values(snapshot.val())
        .filter((conv: any) => conv.participantIds && conv.participantIds.includes(userId));
      return conversations;
    }
    return [];
  } catch (error) {
    console.error('❌ Error fetching conversations:', error);
    return [];
  }
};

export const addReaction = async (messageId: string, userId: string, emoji: string) => {
  try {
    const snapshot = await get(ref(database, `messages/${messageId}`));
    if (snapshot.exists()) {
      const message = snapshot.val();
      const reactions = message.reactions || [];
      reactions.push({ userId, emoji, timestamp: new Date().getTime() });

      await update(ref(database, `messages/${messageId}`), { reactions });
    }
    return { success: true };
  } catch (error) {
    console.error('❌ Error adding reaction:', error);
    throw error;
  }
};

export const pinMessage = async (messageId: string, isPinned: boolean) => {
  try {
    await update(ref(database, `messages/${messageId}`), { isPinned });
    return { success: true };
  } catch (error) {
    console.error('❌ Error pinning message:', error);
    throw error;
  }
};

export const setMessagePermissions = async (conversationId: string, permissions: 'everyone' | 'adminsOnly') => {
  try {
    await update(ref(database, `conversations/${conversationId}`), {
      messagePermissions: permissions,
    });
    return { success: true };
  } catch (error) {
    console.error('❌ Error setting permissions:', error);
    throw error;
  }
};

export const subscribeToMessages = (conversationId: string, callback: (messages: any[]) => void) => {
  try {
    const messagesRef = ref(database, 'messages');
    return onValue(messagesRef, (snapshot) => {
      if (snapshot.exists()) {
        const allMessages = snapshot.val();
        const messages = Object.values(allMessages)
          .filter((msg: any) => msg.conversationId === conversationId)
          .sort((a: any, b: any) => a.timestamp - b.timestamp);
        callback(messages);
      }
    });
  } catch (error) {
    console.error('❌ Error subscribing to messages:', error);
  }
};
