/**
 * Extract WebP image URIs from Scryfall card data with graceful fallbacks
 */
export function extractScryfallImages(card: any): { artUri: string; fullCardUri: string } {
  const uris = card.image_uris || card.card_faces?.[0]?.image_uris || {};
  
  // Prefer WebP first, then fallbacks
  const artUri = 
    uris.art ||          // Scryfall v3 WebP crop (preferred)
    uris.art_crop ||     // Legacy JPEG crop
    uris.thumb ||        // Thumbnail fallback
    uris.small ||        // Small image
    '';
  
  const fullCardUri = 
    uris.png ||          // Full card PNG
    uris.large ||        // Large JPEG
    uris.normal ||       // Normal resolution
    uris.thumb ||        // Thumbnail fallback
    uris.art ||          // Fallback to crop
    '';
  
  return { artUri, fullCardUri };
}

/**
 * Classify token behavior based on type line and oracle text
 */
export function classifyTokenBehavior(card: any): 'creature' | 'consumable' | 'tappable' {
  const type = (card.type_line || '').toLowerCase();
  const oracle = (card.oracle_text || '').toLowerCase();
  
  if (type.includes('creature')) return 'creature';
  if (oracle.includes('sacrifice this') || oracle.includes('sacrifice ~')) return 'consumable';
  if (oracle.includes('{t}:') && !type.includes('land')) return 'tappable';
  
  // Default to consumable for non-creature, non-tapping artifacts
  return 'consumable';
}
