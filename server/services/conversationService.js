/**
 * Helper utilities for WellSync Persistent Conversation Management
 */

/**
 * Generates a clean, concise, human-friendly conversation title from the first query
 * @param {string} query - The initial user prompt
 * @returns {string} Clean title (max ~50 chars)
 */
function generateConversationTitle(query) {
  if (!query || typeof query !== 'string') return 'New Conversation';
  let clean = query.trim().replace(/[\r\n\t]+/g, ' ');
  // Strip trailing punctuation
  clean = clean.replace(/[?.!,:;]+$/, '').trim();

  // Strip common conversational question prefixes
  const prefixes = [
    /^(can you |could you |please )?(tell me |explain |show me |help me with |what is |what are |how do i |how can i |how to |what does |why is |why do )+/i,
    /^(i want to know about |i need to know about |give me information on |tell me about )+/i,
  ];

  let simplified = clean;
  for (const prefix of prefixes) {
    if (prefix.test(simplified)) {
      simplified = simplified.replace(prefix, '').trim();
      break;
    }
  }

  // If simplified text got too short or empty, restore the original clean text
  if (simplified.length < 4) {
    simplified = clean;
  }

  // Capitalize first letter
  simplified = simplified.charAt(0).toUpperCase() + simplified.slice(1);

  // Truncate cleanly at word boundary if over 50 characters
  if (simplified.length > 50) {
    const truncated = simplified.slice(0, 48);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 20) {
      simplified = truncated.slice(0, lastSpace) + '...';
    } else {
      simplified = truncated + '...';
    }
  }

  return simplified.trim() || 'New Conversation';
}

/**
 * Sanitizes user-supplied conversation titles
 * @param {string} rawTitle 
 * @returns {string}
 */
function sanitizeTitle(rawTitle) {
  if (!rawTitle || typeof rawTitle !== 'string') return 'Untitled Conversation';
  const clean = rawTitle.trim().replace(/[\r\n\t]+/g, ' ').slice(0, 120);
  return clean || 'Untitled Conversation';
}

module.exports = {
  generateConversationTitle,
  sanitizeTitle,
};
