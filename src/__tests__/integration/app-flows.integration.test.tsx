import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { STORAGE_KEYS } from '../../types';

function mockScryfallFetch() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);

    if (url.endsWith('/cards/collection')) {
      const bodyStr = '{}';
      void bodyStr;
      // Return deck cards on first call or token cards when ids start with tok-
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            {
              id: 'card-baylen',
              name: 'Baylen, the Haymaker',
              all_parts: [
                { object: 'related_card', id: 'tok-rabbit', component: 'token', name: 'Rabbit', type_line: 'Token Creature — Rabbit', uri: '' },
                { object: 'related_card', id: 'tok-treasure', component: 'token', name: 'Treasure', type_line: 'Token Artifact — Treasure', uri: '' },
                { object: 'related_card', id: 'tok-angel', component: 'token', name: 'Angel', type_line: 'Token Creature — Angel', uri: '' },
              ],
            },
          ],
          not_found: [],
        }),
      } as Response;
    }

    if (url.includes('/cards/search')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          has_more: false,
          data: [
            {
              id: 'alt-rabbit-sld',
              name: 'Rabbit',
              set: 'tsld',
              set_name: 'Secret Lair Tokens',
              power: '1',
              toughness: '1',
              colors: ['W', 'G'],
              artist: 'SLD Artist',
              image_uris: { art_crop: 'https://img/rabbit-sld.jpg', large: 'https://img/rabbit-sld-full.jpg' },
            },
          ],
        }),
      } as Response;
    }

    return { ok: false, status: 404, json: async () => ({}) } as Response;
  });
}

function setupSmartScryfallMock() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = String(input);
    if (url.endsWith('/cards/collection')) {
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : { identifiers: [] };
      const ids: Array<{ id?: string; name?: string }> = parsedBody.identifiers || [];
      const isTokenBatch = ids.some((x) => x.id?.startsWith('tok-'));

      if (isTokenBatch) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            data: [
              {
                id: 'tok-angel',
                name: 'Angel',
                type_line: 'Token Creature — Angel',
                oracle_text: 'Flying, vigilance',
                colors: ['W'],
                power: '4',
                toughness: '4',
                set: 'tfdn',
                set_name: 'Foundations Tokens',
                image_uris: { art_crop: 'https://img/angel.jpg', large: 'https://img/angel-full.jpg' },
                artist: 'Angel Artist',
              },
              {
                id: 'tok-rabbit',
                name: 'Rabbit',
                type_line: 'Token Creature — Rabbit',
                oracle_text: '',
                colors: ['W', 'G'],
                power: '1',
                toughness: '1',
                set: 'tblb',
                set_name: 'Bloomburrow Tokens',
                image_uris: { art_crop: 'https://img/rabbit.jpg', large: 'https://img/rabbit-full.jpg' },
                artist: 'Rabbit Artist',
              },
              {
                id: 'tok-treasure',
                name: 'Treasure',
                type_line: 'Token Artifact — Treasure',
                oracle_text: '{T}, Sacrifice this artifact: Add one mana of any color.',
                colors: [],
                set: 'totj',
                set_name: 'OTJ Tokens',
                image_uris: { art_crop: 'https://img/treasure.jpg', large: 'https://img/treasure-full.jpg' },
                artist: 'Treasure Artist',
              },
            ],
            not_found: [],
          }),
        } as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            {
              id: 'card-baylen',
              name: 'Baylen, the Haymaker',
              all_parts: [
                { object: 'related_card', id: 'tok-angel', component: 'token', name: 'Angel', type_line: 'Token Creature — Angel', uri: '' },
                { object: 'related_card', id: 'tok-rabbit', component: 'token', name: 'Rabbit', type_line: 'Token Creature — Rabbit', uri: '' },
                { object: 'related_card', id: 'tok-treasure', component: 'token', name: 'Treasure', type_line: 'Token Artifact — Treasure', uri: '' },
              ],
            },
          ],
          not_found: [],
        }),
      } as Response;
    }

    if (url.includes('/cards/search')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          has_more: false,
          data: [
            {
              id: 'alt-rabbit-sld',
              name: 'Rabbit',
              set: 'tsld',
              set_name: 'Secret Lair Tokens',
              power: '1',
              toughness: '1',
              colors: ['W', 'G'],
              artist: 'SLD Artist',
              image_uris: { art_crop: 'https://img/rabbit-sld.jpg', large: 'https://img/rabbit-sld-full.jpg' },
            },
          ],
        }),
      } as Response;
    }

    return { ok: false, status: 404, json: async () => ({}) } as Response;
  });
}

describe('App End-to-End Integration Flows', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts fresh with zero legacy sample decks, strips old sample-1/sample-2, and opens About & Screen Timer', async () => {
    const user = userEvent.setup();
    // Seed old placeholder deck from previous builds
    localStorage.setItem(
      STORAGE_KEYS.DECKS,
      JSON.stringify([{ id: 'sample-1', name: 'Old Sample', rawDecklist: 'Sample deck', tokens: [], createdAt: 1 }])
    );

    render(<App />);
    expect(screen.getByText(/no decks yet/i)).toBeInTheDocument();

    // Open Screen Timer modal
    await user.click(screen.getByLabelText('Screen awake timer'));
    expect(screen.getByRole('dialog', { name: /screen timer/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '30m' }));
    await user.click(screen.getByLabelText('Close screen timer'));

    // Open About modal
    await user.click(screen.getByLabelText(/about and legal notices/i));
    expect(screen.getByText(/Wizards of the Coast Fan Content Policy/i)).toBeInTheDocument();
    await user.click(screen.getByLabelText('Close about dialog'));

    // Open integrated User Guide from Deck List header and empty state
    await user.click(screen.getByLabelText('User guide'));
    const guideDialog = screen.getByRole('dialog', { name: /user guide/i });
    expect(within(guideDialog).getByText(/1\. Quick Start and Navigation/i)).toBeInTheDocument();
    await user.click(within(guideDialog).getByLabelText('Close user guide'));

    await user.click(screen.getByRole('button', { name: /read user guide/i }));
    expect(screen.getByRole('dialog', { name: /user guide/i })).toBeInTheDocument();
    await user.click(screen.getByLabelText('Close user guide'));
  });

  it('completes full Commander game flow: import deck -> spawn tokens -> attack + tap without losing tapped -> modifiers -> Board View + Flip -> card preview -> End turn -> art customization', async () => {
    const user = userEvent.setup();
    setupSmartScryfallMock();
    void mockScryfallFetch;

    render(<App />);

    // 1. Import ManaBox decklist
    await user.click(screen.getByRole('button', { name: /import your first deck/i }));
    const textarea = screen.getByLabelText(/decklist text/i);
    fireEvent.change(textarea, {
      target: { value: '[COMMANDER]\n1 Baylen, the Haymaker (BLB) 205' },
    });
    await user.click(screen.getByRole('button', { name: /import & fetch tokens/i }));

    await waitFor(() => {
      expect(screen.getAllByText('Baylen, the Haymaker').length).toBeGreaterThan(0);
    });

    // 2. Catalog: search & filter pills & spawn tokens
    const catalogSearch = screen.getByPlaceholderText(/search tokens, types, keywords/i);
    await user.type(catalogSearch, 'Rabbit');
    expect(screen.getByLabelText('Add 1 Rabbit')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Clear search'));

    // Spawn 4 Rabbits, 2 Angels, 3 Treasures (use [0] because Catalog and Field are both mounted in pager)
    for (let i = 0; i < 4; i++) {
      await user.click(screen.getAllByLabelText('Add 1 Rabbit')[0]);
    }
    for (let i = 0; i < 2; i++) {
      await user.click(screen.getAllByLabelText('Add 1 Angel')[0]);
    }
    for (let i = 0; i < 3; i++) {
      await user.click(screen.getAllByLabelText('Add 1 Treasure')[0]);
    }

    // Filter to Artifacts & more -> Catalog only shows Treasure (Field still has Rabbit mounted)
    await user.click(screen.getByRole('button', { name: /artifacts & more/i }));
    expect(screen.getAllByLabelText('Add 1 Rabbit')).toHaveLength(1);
    expect(screen.getAllByLabelText('Add 1 Treasure').length).toBeGreaterThanOrEqual(2);
    await user.click(screen.getByRole('button', { name: /^all$/i }));

    const primaryNav = screen.getByRole('navigation', { name: /primary navigation/i });

    // 3. Switch to Field -> verify single-column combat + universal Baylen tapping preserves tappedCount!
    await user.click(within(primaryNav).getByRole('button', { name: /field/i }));

    // Find Rabbit's Add attackers button and engage 1, then Tap 1, then add another attacker!
    const addAttackerButtons = screen.getAllByRole('button', { name: /add attackers/i });
    await user.click(addAttackerButtons[1]); // Rabbit (Angel is index 0, Rabbit is index 1)

    // Tap one of the remaining 3 ready Rabbits
    await user.click(screen.getByRole('button', { name: /tap \(3\)/i }));

    // Now add a second attacking Rabbit — tappedCount MUST remain 1 (regression test!)
    await user.click(screen.getByLabelText('Add another attacking Rabbit'));
    expect(screen.getByText('Tapped')).toBeInTheDocument();
    expect(screen.getByText('Attacking')).toBeInTheDocument();

    // Tap a Treasure without sacrificing (Baylen/Jaheira)
    const tapTreasureBtns = screen.getAllByRole('button', { name: /^tap$/i });
    await user.click(tapTreasureBtns[tapTreasureBtns.length - 1]);

    // 4. Open Modifiers -> enable +2/+2, Trample, ×2 multiplier, EOT auto-clear, Summoning Sickness
    const modButtons = screen.getAllByRole('button', { name: /modifiers/i });
    await user.click(modButtons[modButtons.length - 1]);
    const modDialog = screen.getByRole('dialog', { name: /board modifiers/i });
    await user.click(within(modDialog).getByRole('button', { name: '×2' }));
    await user.click(within(modDialog).getByRole('button', { name: '+2/+2' }));
    await user.click(within(modDialog).getByRole('button', { name: 'Trample' }));
    await user.click(within(modDialog).getByLabelText(/clear buffs automatically on end turn/i));
    await user.click(within(modDialog).getByLabelText(/track summoning sickness/i));
    await user.click(within(modDialog).getByLabelText('Close board modifiers'));

    // Summoning sickness ON: adding Rabbit with ×2 adds 2 summoning-sick Rabbits!
    await user.click(screen.getAllByLabelText('Add 2 Rabbit')[0]);
    expect(screen.getByText(/2 sick/i)).toBeInTheDocument();

    // Tapping another Rabbit prioritizes summoning-sick copy FIRST (Baylen smart priority!)
    await user.click(screen.getByLabelText('Tap another Rabbit'));
    expect(screen.getByText(/1 sick/i)).toBeInTheDocument();

    // 5. Switch to Board View -> verify Flip 180° keeps top header controls upright!
    await user.click(screen.getByLabelText('Opponent board avatar view'));
    const flipBtn = screen.getByRole('button', { name: /flip/i });
    await user.click(flipBtn);
    // Top header containing Flip button must NOT have rotate-180
    expect(flipBtn.closest('header')?.className).not.toContain('rotate-180');
    // Toggle 3x -> 2x
    await user.click(screen.getByTitle('Toggle tile size'));
    expect(screen.getByText('2×')).toBeInTheDocument();

    // Tap Rabbit tile in Board View -> opens TokenPreviewModal with left Controls & right Modifiers!
    const rabbitTile = screen.getAllByRole('button').find((b) => b.textContent?.includes('Rabbit'));
    expect(rabbitTile).toBeDefined();
    await user.click(rabbitTile!);
    const previewDialog = screen.getByRole('dialog', { name: /rabbit card preview/i });
    expect(within(previewDialog).getByText('+2/+2')).toBeInTheDocument();
    expect(within(previewDialog).getByText('Trample')).toBeInTheDocument();
    expect(within(previewDialog).getByText('3/3')).toBeInTheDocument();
    expect(within(previewDialog).getByLabelText('Board controls for Rabbit')).toBeInTheDocument();

    // Manage Rabbit directly from Board View preview (increase +2, decrease twice, attack/pull back, tap/untap)
    await user.click(within(previewDialog).getByLabelText('Increase ready Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Decrease ready Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Decrease ready Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Add attacking Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Pull back attacking Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Tap another Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Untap Rabbit'));
    await user.click(within(previewDialog).getByLabelText('Close card preview'));

    // Board View header also exposes Clear and End turn directly so players never need to switch back to List view!
    expect(screen.getByRole('button', { name: /^clear$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /end turn/i })).toBeEnabled();

    // 6. Click End turn directly from Board View (then switch back to List view to verify cleanup)!
    await user.click(screen.getByRole('button', { name: /end turn/i }));
    await user.click(screen.getByLabelText('Control list view'));
    expect(screen.queryByText('Attacking')).not.toBeInTheDocument();
    expect(screen.queryByText('Tapped')).not.toBeInTheDocument();
    expect(screen.queryByText(/sick/i)).not.toBeInTheDocument();

    // 7. Deck List: verify combined badge ("3 tokens · 11 in play"), customize Rabbit art, preserve board count!
    await user.click(screen.getByRole('button', { name: /deck list/i }));
    expect(screen.getByText(/3 tokens · 11 in play/i)).toBeInTheDocument();

    await user.click(screen.getByLabelText(/token art settings for baylen/i));
    const settingsDialog = screen.getByRole('dialog');
    await user.click(within(settingsDialog).getByText('Rabbit'));
    await waitFor(() => {
      expect(within(settingsDialog).getByText('Secret Lair')).toBeInTheDocument();
    });
    await user.click(within(settingsDialog).getByText('Secret Lair'));
    await user.click(within(settingsDialog).getByLabelText('Close token art settings'));

    // Board count must still be intact after changing Rabbit art!
    expect(screen.getByText(/3 tokens · 11 in play/i)).toBeInTheDocument();

    // 8. Catalog 2-tap Clear all resets board to 0
    await user.click(within(primaryNav).getByRole('button', { name: /catalog/i }));
    await user.click(screen.getByRole('button', { name: /clear all/i }));
    await user.click(screen.getByRole('button', { name: /confirm clear/i }));
    expect(screen.queryByRole('button', { name: /clear all/i })).not.toBeInTheDocument();
  });

  it('exercises deactivate, attack all, kill/unengage, tap all/untap, sacrifice, refresh, delete, A-Z scroll rail, pager drag, and share target', async () => {
    const user = userEvent.setup();
    setupSmartScryfallMock();

    // Seed a 14-token deck + second deck in localStorage so A-Z rails activate on Catalog & Field
    const alphabetNames = [
      'Angel', 'Beast', 'Cat', 'Dragon', 'Elf', 'Fairy',
      'Goblin', 'Human', 'Insect', 'Knight', 'Myr', 'Powerstone', 'Rabbit', 'Treasure',
    ];
    const seededDeck = {
      id: 'deck-big',
      name: 'Mega Token Deck',
      rawDecklist: '1 Baylen, the Haymaker',
      source: 'text',
      createdAt: 100,
      tokens: alphabetNames.map((name, idx) => ({
        scryfallId: `tok-seed-${idx}`,
        name,
        typeLine:
          name === 'Treasure'
            ? 'Token Artifact — Treasure'
            : name === 'Powerstone'
            ? 'Token Artifact — Powerstone'
            : `Token Creature — ${name}`,
        oracleText:
          name === 'Treasure'
            ? '{T}, Sacrifice this artifact: Add one mana.'
            : name === 'Powerstone'
            ? '{T}: Add {C}.'
            : name === 'Angel'
            ? 'Flying'
            : '',
        colors: ['W', 'G'],
        power: name === 'Treasure' || name === 'Powerstone' ? undefined : '2',
        toughness: name === 'Treasure' || name === 'Powerstone' ? undefined : '2',
        artUri: `https://img/${name}.jpg`,
        fullCardUri: `https://img/${name}-full.jpg`,
        behavior:
          name === 'Treasure'
            ? 'consumable'
            : name === 'Powerstone'
            ? 'tappable'
            : 'creature',
      })),
    };
    const secondDeck = {
      id: 'deck-2',
      name: 'URL Deck',
      rawDecklist: '1 Dragon Fodder',
      source: 'archidekt',
      sourceUrl: 'https://archidekt.com/decks/123',
      createdAt: 90,
      tokens: [],
    };
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify([seededDeck, secondDeck]));
    localStorage.setItem(
      STORAGE_KEYS.BOARDS,
      JSON.stringify({
        'deck-big': Object.fromEntries(
          seededDeck.tokens.map((t) => [
            t.scryfallId,
            { scryfallId: t.scryfallId, activeCount: 3, engagedCount: 0, tappedCount: 0, sickCount: 0 },
          ])
        ),
      })
    );

    render(<App />);

    // Both decks appear; test selecting deck, refresh, and delete
    expect(screen.getAllByText('Mega Token Deck').length).toBeGreaterThan(0);

    // Trigger A-Z scroll rail on Catalog & Field (14 tokens across 14 letters)
    const rails = screen.getAllByRole('navigation', { name: /jump to token by first letter/i });
    expect(rails.length).toBe(2);
    for (const rail of rails) {
      vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue({
        top: 0, bottom: 280, left: 0, right: 24, width: 24, height: 280, x: 0, y: 0, toJSON: () => {},
      });
      const listContainer = rail.parentElement?.previousElementSibling as HTMLElement;
      fireEvent.scroll(listContainer);
      fireEvent.pointerDown(rail, { pointerId: 1, clientY: 140 });
      fireEvent.pointerUp(rail, { pointerId: 1, clientY: 140 });
    }

    // Exercise desktop mouse-drag & scroll on pager track
    const pager = document.querySelector('.pager-track') as HTMLElement;
    fireEvent.pointerDown(pager, { pointerType: 'mouse', button: 0, clientX: 300 });
    fireEvent.pointerMove(pager, { pointerType: 'mouse', clientX: 250 });
    fireEvent.pointerUp(pager, { pointerType: 'mouse' });
    fireEvent.scroll(pager);

    // Field actions: Attack All on Angel -> Kill 1 -> Unengage 1 -> Deactivate 1
    const allAttackBtns = screen.getAllByRole('button', { name: /all \(3\)/i });
    await user.click(allAttackBtns[0]);
    await user.click(screen.getByLabelText('Remove dead attacking Angel'));
    await user.click(screen.getByLabelText('Pull one Angel out of combat'));
    await user.click(screen.getByLabelText('Decrease untapped Angel'));

    // Tappable Powerstone: Tap all -> Untap one
    await user.click(screen.getByRole('button', { name: /tap all/i }));
    await user.click(screen.getByLabelText('Untap one Powerstone'));

    // Consumable Treasure: Sacrifice one
    await user.click(screen.getByRole('button', { name: /sacrifice/i }));

    // Catalog search with 0 results -> Reset filter
    const searchInput = screen.getByPlaceholderText(/search tokens, types, keywords/i);
    await user.type(searchInput, 'NoSuchTokenXYZ');
    await user.click(screen.getByRole('button', { name: /reset filter/i }));
    expect(searchInput).toHaveValue('');

    // Filter On field & Creatures
    await user.click(screen.getByRole('button', { name: /on field/i }));
    await user.click(screen.getByRole('button', { name: /^creatures$/i }));
    await user.click(screen.getByRole('button', { name: /^all$/i }));

    // Refresh plaintext deck & delete second deck
    await user.click(screen.getByLabelText('Refresh tokens for Mega Token Deck'));
    await waitFor(() => {
      expect(screen.getByLabelText('Refresh tokens for Mega Token Deck')).not.toBeDisabled();
    });

    await user.click(screen.getByLabelText('Delete URL Deck'));
    expect(screen.queryByText('URL Deck')).not.toBeInTheDocument();

    // Live Android native Share Sheet event opens Import modal
    act(() => {
      window.dispatchEvent(
        new CustomEvent('mtgtokens:share', { detail: { text: '1 Sol Ring', title: 'Shared Deck' } })
      );
    });
    await waitFor(() => {
      expect(screen.getByDisplayValue('Shared Deck')).toBeInTheDocument();
    });
  });

  it('re-aligns horizontal pager on landscape rotation and Pixel Fold width changes without drifting screens', async () => {
    const user = userEvent.setup();
    const observeCallbacks: Array<() => void> = [];
    const OriginalResizeObserver = globalThis.ResizeObserver;

    class MockResizeObserver {
      constructor(cb: () => void) {
        observeCallbacks.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;

    try {
      render(<App />);
      const pager = document.querySelector('.pager-track') as HTMLElement;
      const scrollToSpy = vi.spyOn(pager, 'scrollTo');

      let currentWidth = 411;
      Object.defineProperty(pager, 'clientWidth', {
        get: () => currentWidth,
        configurable: true,
      });

      // Navigate to Field (index 2) while folded at 411px
      const nav = screen.getByRole('navigation', { name: /primary navigation/i });
      const fieldTab = within(nav).getByRole('button', { name: /field/i });
      const decksTab = within(nav).getByRole('button', { name: /deck list/i });
      const catalogTab = within(nav).getByRole('button', { name: /catalog/i });

      await user.click(fieldTab);
      expect(scrollToSpy).toHaveBeenLastCalledWith({ left: 822, behavior: 'smooth' });
      expect(fieldTab.className).toContain('mtg-btn-active');

      // Intermediate smooth-scroll frames (near Deck List, then Catalog) must NOT bounce the active tab back
      pager.scrollLeft = 24;
      fireEvent.scroll(pager);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
      expect(fieldTab.className).toContain('mtg-btn-active');
      expect(decksTab.className).not.toContain('mtg-btn-active');

      pager.scrollLeft = 411;
      fireEvent.scroll(pager);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
      expect(fieldTab.className).toContain('mtg-btn-active');
      expect(catalogTab.className).not.toContain('mtg-btn-active');

      // Arriving at Field (822px) + scrollend releases the programmatic scroll lock
      pager.scrollLeft = 822;
      fireEvent.scroll(pager);
      act(() => {
        pager.dispatchEvent(new Event('scrollend'));
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
      expect(fieldTab.className).toContain('mtg-btn-active');

      // Simulate Pixel Fold unfolding to 791px while browser fires a synthetic scroll event
      currentWidth = 791;
      pager.scrollLeft = 411;
      fireEvent.scroll(pager);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });

      // Must re-align to index 2 * 791 = 1582 instead of drifting back to Catalog/Deck List
      expect(scrollToSpy).toHaveBeenLastCalledWith({ left: 1582, behavior: 'auto' });

      // Simulate landscape rotation to 873px via orientationchange + ResizeObserver
      currentWidth = 873;
      act(() => {
        window.dispatchEvent(new Event('orientationchange'));
        observeCallbacks.forEach((cb) => cb());
      });
      expect(scrollToSpy).toHaveBeenLastCalledWith({ left: 1746, behavior: 'auto' });

      // Normal user swipe at steady 873px width updates active screen
      pager.scrollLeft = 873;
      fireEvent.scroll(pager);
      await act(async () => {
        await new Promise((r) => setTimeout(r, 25));
      });
      expect(catalogTab.className).toContain('mtg-btn-active');
    } finally {
      globalThis.ResizeObserver = OriginalResizeObserver;
    }
  });

  it('handles multi-column A-Z scrolling: row-tie first-letter tracking, overflow gating, scrub lock, and jump highlight', async () => {
    const letters = ['Angel', 'Beast', 'Cat', 'Dragon', 'Elf', 'Fairy', 'Goblin', 'Human', 'Insect', 'Knight', 'Myr', 'Rabbit'];
    const deck = {
      id: 'deck-grid',
      name: 'Tablet Grid Deck',
      rawDecklist: '1 Baylen',
      source: 'text',
      createdAt: 1,
      tokens: letters.map((name, idx) => ({
        scryfallId: `tok-grid-${idx}`,
        name,
        typeLine: `Token Creature — ${name}`,
        oracleText: '',
        colors: ['G'],
        power: '1',
        toughness: '1',
        artUri: `https://img/${name}.jpg`,
        fullCardUri: `https://img/${name}-full.jpg`,
        behavior: 'creature',
      })),
    };
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify([deck]));

    render(<App />);

    const catalogRail = screen.getByRole('navigation', { name: /jump to token by first letter/i });
    const railWrapper = catalogRail.parentElement as HTMLElement;
    const listContainer = railWrapper.previousElementSibling as HTMLElement;

    // Simulate 4-column tablet layout: Row 1 (A..D) at offsetTop=12, Row 2 (E..H) at offsetTop=120, Row 3 (I..R) at offsetTop=228
    const anchors = Array.from(listContainer.querySelectorAll<HTMLElement>('[data-letter-anchor^="catalog-"]'));
    anchors.forEach((el, idx) => {
      const row = Math.floor(idx / 4);
      Object.defineProperty(el, 'offsetTop', { value: 12 + row * 108, configurable: true });
    });

    // 1. Overflow gating: when list fits without meaningful overflow (720 <= 700 * 1.25), rail stays hidden
    Object.defineProperty(listContainer, 'clientHeight', { value: 700, configurable: true });
    Object.defineProperty(listContainer, 'scrollHeight', { value: 720, configurable: true });
    fireEvent.scroll(listContainer);
    expect(railWrapper.className).toContain('opacity-0');

    // 2. When list overflows vertically (1400 > 700 * 1.25), scrolling reveals rail and picks FIRST letter of top visible row
    Object.defineProperty(listContainer, 'scrollHeight', { value: 1400, configurable: true });
    listContainer.scrollTop = 0;
    fireEvent.scroll(listContainer);
    expect(railWrapper.className).toContain('opacity-100');
    expect(within(catalogRail).getByText('A').className).toContain('scale-125');
    expect(within(catalogRail).getByText('D').className).not.toContain('scale-125');

    // Scrolling down to Row 2 highlights E (first letter of Row 2, not H)
    listContainer.scrollTop = 100;
    fireEvent.scroll(listContainer);
    expect(within(catalogRail).getByText('E').className).toContain('scale-125');
    expect(within(catalogRail).getByText('H').className).not.toContain('scale-125');

    // 3. Jumping to a mid-row letter (C = index 2 of 12) pulses the Cat card and keeps C locked against immediate onScroll
    vi.spyOn(catalogRail, 'getBoundingClientRect').mockReturnValue({
      top: 0, bottom: 240, left: 0, right: 24, width: 24, height: 240, x: 0, y: 0, toJSON: () => {},
    });
    // index 2 of 12 => clientY ~ 50 (50 / 240 * 12 = 2.5 -> floor 2 = 'C')
    fireEvent.pointerDown(catalogRail, { pointerId: 1, clientY: 50 });
    fireEvent.pointerUp(catalogRail, { pointerId: 1, clientY: 50 });

    const catAnchor = listContainer.querySelector<HTMLElement>('[data-letter-anchor="catalog-C"]')!;
    expect(catAnchor.className).toContain('ring-2');

    // Immediate scroll event during jump lock keeps C highlighted instead of snapping back to A
    listContainer.scrollTop = 4;
    fireEvent.scroll(listContainer);
    expect(within(catalogRail).getByText('C').className).toContain('scale-125');
  });

  it('never blocks horizontal swipe chaining on any of the 3 pager screens (Deck List, Catalog, Field)', () => {
    render(<App />);

    const panes = Array.from(document.querySelectorAll<HTMLElement>('.pager-pane'));
    expect(panes.length).toBe(3);

    // Every vertical scroll container inside a pager pane must NOT set overscroll-contain / overscroll-x-contain / overscroll-x-none,
    // which prevents Android WebView / Chromium from chaining horizontal swipes to the parent .pager-track.
    for (const pane of panes) {
      const verticalScrollers = Array.from(pane.querySelectorAll<HTMLElement>('.overflow-y-auto'));
      expect(verticalScrollers.length).toBeGreaterThan(0);
      for (const scroller of verticalScrollers) {
        const classes = scroller.className.split(/\s+/);
        expect(classes).not.toContain('overscroll-contain');
        expect(classes).not.toContain('overscroll-none');
        expect(classes).not.toContain('overscroll-x-contain');
        expect(classes).not.toContain('overscroll-x-none');
        expect(classes).not.toContain('touch-none');
      }
    }
  });
});
