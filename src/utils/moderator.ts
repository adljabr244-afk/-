/**
 * Moderator Utility for Censoring Offensive and Insulting Words (Arabic & Slang)
 */

const OFFENSIVE_WORDS_BLACKLIST = [
  // Extreme Arabic Profanities & Slangs
  "كسم", "كس", "خول", "عرص", "شرموط", "عرصنة", "متنايك", "تنايك", 
  "قحبة", "شليت", "وسخ", "وسخة", "معرص", "ديوث", "شاذ", "ابن الكلب", "ابن كلب",
  "بنت الكلب", "ولاد الكلب", "كسمك", "يا جزمة", "جزمة", "يا حمار", "حمار", "يا كلب",
  "كلبة", "يا كلبة", "حقير", "حقيرة", "سافل", "سافلة", "عرصات", "متخلف", "متخلفة",
  "غبي", "غباء", "يا غبي", "يا غبية", "قذر", "قذرة", "قذارة", "تفو", "تفاهة",
  "يا تافه", "تافه", "صايع", "صايعة", "لوطي", "سحاق", "عاهر", "عاهرة", "شرموطة", 
  "بضان", "مستفز", "رذيل", "منحط", "منحطة", "زفت", "يا زفت", "حرامي", "نصاب", "كذاب", "كذابة"
];

/**
 * Censors the text content by replacing blacklisted profane words with asterisks.
 */
export function censorText(text: string): string {
  if (!text) return text;
  
  let censored = text;
  
  OFFENSIVE_WORDS_BLACKLIST.forEach(word => {
    // Clean escape for regex safety
    const escapedWord = word.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    
    // We use a regex matching pattern that handles Arabic characters boundaries correctly without relying on \b
    // This targets word start or space/punctuation boundaries
    const regex = new RegExp(`(^|\\s|[^\\w\\s\\d]|^)${escapedWord}(?=$|\\s|[^\\w\\s\\d]|$)`, 'gi');
    censored = censored.replace(regex, (match) => {
      // Maintain spacing if boundaries matched, and replace exact word with asterisks
      const leadMatch = match.match(/^\s*/)?.[0] || '';
      const trailMatch = match.match(/\s*$/)?.[0] || '';
      return `${leadMatch}${"*".repeat(word.length)}${trailMatch}`;
    });
  });

  return censored;
}

/**
 * Checks if a string contains any of the offensive terms.
 */
export function containsOffensive(text: string): boolean {
  if (!text) return false;
  const lowercaseText = text.toLowerCase();
  return OFFENSIVE_WORDS_BLACKLIST.some(word => {
    const lowercaseWord = word.toLowerCase();
    return lowercaseText.includes(lowercaseWord);
  });
}
