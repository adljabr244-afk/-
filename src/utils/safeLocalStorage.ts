/**
 * Safe localStorage wrapper to prevent QuotaExceededError and app crashes.
 */

export function safeLocalStorageSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (error: any) {
    console.warn(`[SafeLocalStorage] Quota exceeded or error when setting "${key}". Pruning older history to resolve...`, error);
    
    try {
      // Step 1: Identify and order non-essential keys
      const chatKeys = Object.keys(localStorage).filter(k => k.includes('church_chat_v2') || k.includes('local_sqlite_messages'));
      const storyKeys = Object.keys(localStorage).filter(k => k.includes('church_stories_v2') || k.includes('local_sqlite_stories'));
      const postKeys = Object.keys(localStorage).filter(k => k.includes('church_social_posts_v2') || k.includes('local_sqlite_events'));
      const logsKeys = Object.keys(localStorage).filter(k => k.includes('church_firebase_sync_logs') || k.includes('church_notify_history'));
      const faceKeys = Object.keys(localStorage).filter(k => k.includes('church_face_profiles_v2'));

      // Clean notifications first (safest, zero impact on core features)
      for (const k of logsKeys) {
        localStorage.removeItem(k);
      }
      
      // Clean stories (which are ephemeral anyway and contain large base64 strings)
      for (const k of storyKeys) {
        localStorage.removeItem(k);
      }

      // Limit chat histories by keeping only the last few text messages, dropping base64 files
      for (const k of chatKeys) {
        try {
          const chatsStr = localStorage.getItem(k);
          if (chatsStr) {
            const chats = JSON.parse(chatsStr);
            if (Array.isArray(chats) && chats.length > 3) {
              const pruned = chats.slice(-3).map((m: any) => ({
                ...m,
                attachmentUrl: (m.attachmentUrl && m.attachmentUrl.startsWith('data:')) ? '' : m.attachmentUrl
              }));
              localStorage.setItem(k, JSON.stringify(pruned));
            } else {
              localStorage.removeItem(k);
            }
          }
        } catch {
          localStorage.removeItem(k);
        }
      }

      // Keep only up to 2 social posts with compressed images
      for (const k of postKeys) {
        try {
          const postsStr = localStorage.getItem(k);
          if (postsStr) {
            const posts = JSON.parse(postsStr);
            if (Array.isArray(posts) && posts.length > 2) {
              const pruned = posts.slice(0, 2).map((p: any) => ({
                ...p,
                mediaUrl: (p.mediaUrl && p.mediaUrl.startsWith('data:')) ? '' : p.mediaUrl,
                senderPhoto: (p.senderPhoto && p.senderPhoto.startsWith('data:')) ? '' : p.senderPhoto
              }));
              localStorage.setItem(k, JSON.stringify(pruned));
            } else {
              localStorage.removeItem(k);
            }
          }
        } catch {
          localStorage.removeItem(k);
        }
      }

      // Now retry putting the item back
      localStorage.setItem(key, value);
      console.log(`[SafeLocalStorage] Recovery successful! Saved "${key}" to localStorage.`);
    } catch (innerErr) {
      console.error(`[SafeLocalStorage] Failed post-pruning retry of "${key}". Aggressive cleanup starting...`, innerErr);
      
      try {
        // Clear everything EXCEPT core identity, user catalogs, and meetings
        const keysToKeep = ['church_current_user_v2', 'church_users_v2', 'church_meetings_v2'];
        Object.keys(localStorage).forEach(k => {
          const keep = keysToKeep.some(token => k.includes(token));
          if (!keep) {
            localStorage.removeItem(k);
          }
        });
        
        localStorage.setItem(key, value);
        console.log(`[SafeLocalStorage] Aggressive recovery successful. Saved "${key}".`);
      } catch (lastDitchErr) {
        // Safe lock: do not throw to prevent crashing the app. Return gracefully.
        console.error(`[SafeLocalStorage] Hard limit reached! Cannot save "${key}" because value is too large. Ignored to avoid crash.`, lastDitchErr);
      }
    }
  }
}

export function safeLocalStorageGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.error(`[SafeLocalStorage] GetItem failed for "${key}":`, e);
    return null;
  }
}

export function safeLocalStorageRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.error(`[SafeLocalStorage] RemoveItem failed for "${key}":`, e);
  }
}
