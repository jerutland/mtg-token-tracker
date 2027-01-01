import { describe, it, expect } from 'vitest';
import { extractScryfallImages, classifyTokenBehavior } from '../../lib/scryfall-utils';

describe('scryfall-utils', () => {
  describe('extractScryfallImages', () => {
    it('prefers art and png URIs when available', () => {
      const result = extractScryfallImages({
        image_uris: {
          art: 'https://img/art.webp',
          art_crop: 'https://img/art.jpg',
          png: 'https://img/full.png',
          large: 'https://img/large.jpg',
        },
      });
      expect(result).toEqual({
        artUri: 'https://img/art.webp',
        fullCardUri: 'https://img/full.png',
      });
    });

    it('falls back through art_crop, thumb, small and large, normal, thumb, art', () => {
      expect(
        extractScryfallImages({
          image_uris: { art_crop: 'crop', large: 'large' },
        })
      ).toEqual({ artUri: 'crop', fullCardUri: 'large' });

      expect(
        extractScryfallImages({
          image_uris: { thumb: 'thumb', normal: 'normal' },
        })
      ).toEqual({ artUri: 'thumb', fullCardUri: 'normal' });

      expect(
        extractScryfallImages({
          image_uris: { small: 'small', thumb: 'thumb' },
        })
      ).toEqual({ artUri: 'thumb', fullCardUri: 'thumb' });

      expect(
        extractScryfallImages({
          image_uris: { small: 'small', art: 'artOnly' },
        })
      ).toEqual({ artUri: 'artOnly', fullCardUri: 'artOnly' });

      expect(
        extractScryfallImages({
          image_uris: { small: 'smallOnly' },
        })
      ).toEqual({ artUri: 'smallOnly', fullCardUri: '' });
    });

    it('reads image_uris from first card_face for double-faced tokens and handles empty cards', () => {
      expect(
        extractScryfallImages({
          card_faces: [{ image_uris: { art_crop: 'face-crop', large: 'face-large' } }],
        })
      ).toEqual({ artUri: 'face-crop', fullCardUri: 'face-large' });

      expect(extractScryfallImages({})).toEqual({ artUri: '', fullCardUri: '' });
    });
  });

  describe('classifyTokenBehavior', () => {
    it('classifies creatures, consumables, tappables, and defaults cleanly', () => {
      expect(classifyTokenBehavior({ type_line: 'Token Creature — Rabbit', oracle_text: '' })).toBe('creature');
      expect(
        classifyTokenBehavior({
          type_line: 'Token Artifact — Treasure',
          oracle_text: '{T}, Sacrifice this artifact: Add one mana of any color.',
        })
      ).toBe('consumable');
      expect(
        classifyTokenBehavior({
          type_line: 'Token Artifact — Food',
          oracle_text: '{2}, {T}, Sacrifice ~: You gain 3 life.',
        })
      ).toBe('consumable');
      expect(
        classifyTokenBehavior({
          type_line: 'Token Artifact — Powerstone',
          oracle_text: '{T}: Add {C}. This mana cannot be spent to cast a nonartifact spell.',
        })
      ).toBe('tappable');
      expect(
        classifyTokenBehavior({
          type_line: 'Token Land',
          oracle_text: '{T}: Add {G}.',
        })
      ).toBe('consumable');
      expect(classifyTokenBehavior({})).toBe('consumable');
    });
  });
});
