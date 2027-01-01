import { TokenDefinition } from '../types';

/**
 * Sample deck: Lord of the Nazgûl (Commander)
 * Includes various token types: creatures, artifacts, consumption tokens
 */
export const LORD_OF_THE_NAZGUL_DECK = `
Lord of the Nazgul
10x Goblin Tactician
25x Goblin Grenadier
8x Goblin Lackey
5x Goblin Piker
2x Goblin Sharpshooter
4x Goblin Scout
3x Goblin Bombardier
6x Treasure
7x Darksteel Ingot
10x Metalworker
8x Arcbound Ravager
` satisfies string;

/**
 * Sample deck: Najeela, the Blade-Blossom (Commander)
 */
export const NAJEELA_DECK = `
Najeela, the Blade-Blossom
15x Liliana Vess
12x Thoughtseize
8x Path to Exile
20x Dark Ritual
6x Cryptic Command
4x Duskwatch Recruiter
` satisfies string;

/**
 * Create sample TokenDefinition objects with placeholder data
 */
export const SAMPLE_TOKENS: TokenDefinition[] = [
  {
    scryfallId: 'goblin-tactician-token-1',
    name: 'Grenade Grenadier',
    typeLine: 'Creature — Goblin Warrior',
    oracleText: '{T}: Add a 2/0 artifact creature token with "This can\'t block" to the battlefield.',
    colors: ['W'],
    accentHex: '#38BDF8',
    power: '2',
    toughness: '0',
    artUri: '', // Will be populated by Scryfall
    fullCardUri: '',
    artist: 'Arthur Rutter',
    behavior: 'creature' as const,
    iconKey: 'swords',
  },
  {
    scryfallId: 'treasure-token',
    name: 'Treasure',
    typeLine: '{T}: Add "{C}" of any type to your mana pool.',
    oracleText: '{T}: Add "{C}" of any type to your mana pool. (This can be white, blue, black, red, or green.)',
    colors: [],
    accentHex: '#EAB308',
    power: '0',
    toughness: '0',
    artUri: '',
    fullCardUri: '',
    artist: 'Dana Casey',
    behavior: 'consumable' as const,
    iconKey: 'coins',
  },
  {
    scryfallId: 'darksteel-ingot-token',
    name: 'Darksteel Ingot',
    typeLine: 'Artifact — Metalworker creates these',
    oracleText: '{T}: Add "{C}" of any color to your mana pool.',
    colors: [],
    accentHex: '#7C3AED',
    power: '0',
    toughness: '0',
    artUri: '',
    fullCardUri: '',
    artist: 'Daniele Riggi',
    behavior: 'tappable' as const,
    iconKey: 'shield',
  },
  {
    scryfallId: 'vibranium-token',
    name: 'Vibranium Mine',
    typeLine: '{T}: Add "{C}" of any color to your mana pool.',
    oracleText: '{T}: Add "{C}" of any color to your mana pool. (This can be white, blue, black, red, or green.) When you cast a permanent spell that\'s not from your hand, its costs are increased by its mana value.',
    colors: [],
    accentHex: '#7C3AED',
    power: '0',
    toughness: '0',
    artUri: '',
    fullCardUri: '',
    artist: 'Daniele Riggi',
    behavior: 'tappable' as const,
    iconKey: 'gem',
  },
];
