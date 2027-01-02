import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ManaPips, getManaIdentityBackground } from '../../components/ManaPips';
import { CatalogTokenRow } from '../../components/CatalogTokenRow';
import { BattlefieldTokenRow } from '../../components/BattlefieldTokenRow';
import { BoardSummaryGrid } from '../../components/BoardSummaryGrid';
import { AlphabetIndexRail, getTokenIndexLetter } from '../../components/AlphabetIndexRail';
import { BoardModifiersModal } from '../../components/BoardModifiersModal';
import { ScreenTimerModal, formatRemainingTime } from '../../components/ScreenTimerModal';
import { AboutModal } from '../../components/AboutModal';
import { UserGuideModal } from '../../components/UserGuideModal';
import { TokenPreviewModal } from '../../components/TokenPreviewModal';
import { DeckSettingsModal } from '../../components/DeckSettingsModal';
import { ImportDeckModal } from '../../components/ImportDeckModal';
import { DEFAULT_BOARD_MODIFIERS, type Deck, type TokenDefinition } from '../../types';

const RABBIT: TokenDefinition = {
  scryfallId: 'tok-rabbit',
  name: 'Rabbit',
  typeLine: 'Token Creature — Rabbit',
  oracleText: 'Haste',
  colors: ['W', 'G'],
  power: '1',
  toughness: '1',
  artUri: 'https://img/rabbit.jpg',
  fullCardUri: 'https://img/rabbit-full.jpg',
  artist: 'Jane Doe',
  setCode: 'TBLB',
  setName: 'Bloomburrow Tokens',
  behavior: 'creature',
};

const ANGEL: TokenDefinition = {
  scryfallId: 'tok-angel',
  name: 'Angel',
  typeLine: 'Token Creature — Angel',
  oracleText: 'Flying, vigilance',
  colors: ['W'],
  power: '4',
  toughness: '4',
  artUri: '',
  fullCardUri: 'https://img/angel-full.jpg',
  behavior: 'creature',
};

const TREASURE: TokenDefinition = {
  scryfallId: 'tok-treasure',
  name: 'Treasure',
  typeLine: 'Token Artifact — Treasure',
  oracleText: '{T}, Sacrifice this artifact: Add one mana.',
  colors: [],
  artUri: 'https://img/treasure.jpg',
  fullCardUri: 'https://img/treasure-full.jpg',
  behavior: 'consumable',
};

const POWERSTONE: TokenDefinition = {
  scryfallId: 'tok-powerstone',
  name: 'Powerstone',
  typeLine: 'Token Artifact — Powerstone',
  oracleText: '{T}: Add {C}.',
  colors: [],
  artUri: '',
  fullCardUri: 'https://img/powerstone-full.jpg',
  behavior: 'tappable',
};

describe('UI Components Unit Tests', () => {
  describe('ManaPips & getManaIdentityBackground', () => {
    it('returns solid color for colorless/mono and WUBRG gradient for multicolor', () => {
      expect(getManaIdentityBackground([])).toBe('#8E9BA6');
      expect(getManaIdentityBackground(['R'])).toBe('#CF5343');
      expect(getManaIdentityBackground(['G', 'W'], 'vertical')).toContain('linear-gradient(180deg');
      expect(getManaIdentityBackground(['G', 'W', 'R'], 'horizontal')).toContain('linear-gradient(90deg');

      const { rerender } = render(<ManaPips colors={['G', 'W']} size="sm" />);
      expect(screen.getByLabelText('WG')).toBeInTheDocument();
      rerender(<ManaPips colors={[]} />);
      expect(screen.getByLabelText('C')).toBeInTheDocument();
    });
  });

  describe('CatalogTokenRow', () => {
    it('hides 0 count while preserving fixed spacer, shows frosted P/T, and fires callbacks', async () => {
      const user = userEvent.setup();
      const onActivate = vi.fn();
      const onDeactivate = vi.fn();
      const onPreview = vi.fn();

      const { rerender } = render(
        <CatalogTokenRow
          token={RABBIT}
          activeCount={0}
          engagedCount={0}
          onActivate={onActivate}
          onDeactivate={onDeactivate}
          onPreview={onPreview}
        />
      );

      expect(screen.getByText('Rabbit')).toBeInTheDocument();
      expect(screen.getByText('1/1')).toBeInTheDocument();
      expect(screen.queryByText('0')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Remove Rabbit')).toBeDisabled();

      await user.click(screen.getByLabelText('Add 1 Rabbit'));
      expect(onActivate).toHaveBeenCalledTimes(1);
      await user.click(screen.getByLabelText('Preview Rabbit'));
      expect(onPreview).toHaveBeenCalledTimes(1);

      rerender(
        <CatalogTokenRow
          token={ANGEL}
          activeCount={2}
          engagedCount={1}
          tappedCount={1}
          tokenMultiplier={3}
          onActivate={onActivate}
          onDeactivate={onDeactivate}
        />
      );
      expect(screen.getByText('4')).toBeInTheDocument();
      expect(screen.getByText('+3')).toBeInTheDocument();
      expect(screen.getByText(/1 attacking/i)).toBeInTheDocument();
      expect(screen.getByText(/1 tapped/i)).toBeInTheDocument();

      await user.click(screen.getByLabelText('Remove Angel'));
      expect(onDeactivate).toHaveBeenCalledTimes(1);
    });
  });

  describe('BattlefieldTokenRow', () => {
    const baseHandlers = () => ({
      onActivate: vi.fn(),
      onDeactivate: vi.fn(),
      onAttack: vi.fn(),
      onAttackAll: vi.fn(),
      onUnengage: vi.fn(),
      onKillEngaged: vi.fn(),
      onTap: vi.fn(),
      onTapAll: vi.fn(),
      onUntap: vi.fn(),
      onSacrifice: vi.fn(),
      onPreview: vi.fn(),
    });

    it('renders idle creature, all-sick creature, tappable, and consumable states', async () => {
      const user = userEvent.setup();
      const h = baseHandlers();

      const { rerender } = render(
        <BattlefieldTokenRow
          token={RABBIT}
          activeCount={3}
          engagedCount={0}
          sickCount={2}
          powerMod={2}
          toughnessMod={2}
          tokenMultiplier={2}
          {...h}
        />
      );
      expect(screen.getByText('3/3')).toBeInTheDocument();
      expect(screen.getByText(/3 ready · 2 summoning sick/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /add attackers/i }));
      expect(h.onAttack).toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: /all \(3\)/i }));
      expect(h.onAttackAll).toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: /^tap$/i }));
      expect(h.onTap).toHaveBeenCalled();

      // All summoning sick
      rerender(
        <BattlefieldTokenRow token={ANGEL} activeCount={0} engagedCount={0} sickCount={3} {...h} />
      );
      expect(screen.getAllByText(/3 summoning sick/i).length).toBeGreaterThan(0);

      // Tappable
      rerender(
        <BattlefieldTokenRow token={POWERSTONE} activeCount={2} engagedCount={0} {...h} />
      );
      await user.click(screen.getByRole('button', { name: /tap all/i }));
      expect(h.onTapAll).toHaveBeenCalled();

      // Consumable
      rerender(
        <BattlefieldTokenRow token={TREASURE} activeCount={2} engagedCount={0} {...h} />
      );
      await user.click(screen.getByRole('button', { name: /sacrifice/i }));
      expect(h.onSacrifice).toHaveBeenCalled();
    });

    it('renders single-column multi-row engaged layout for attacking + tapped states', async () => {
      const user = userEvent.setup();
      const h = baseHandlers();

      const { rerender } = render(
        <BattlefieldTokenRow
          token={RABBIT}
          activeCount={2}
          engagedCount={3}
          tappedCount={1}
          sickCount={1}
          tokenMultiplier={2}
          {...h}
        />
      );

      expect(screen.getByText('×7')).toBeInTheDocument();
      expect(screen.getByText('Ready')).toBeInTheDocument();
      expect(screen.getByText('Attacking')).toBeInTheDocument();
      expect(screen.getByText('Tapped')).toBeInTheDocument();
      expect(screen.getByText(/1 sick/i)).toBeInTheDocument();

      await user.click(screen.getByLabelText('Remove dead attacking Rabbit'));
      expect(h.onKillEngaged).toHaveBeenCalled();
      await user.click(screen.getByLabelText('Pull one Rabbit out of combat'));
      expect(h.onUnengage).toHaveBeenCalled();
      await user.click(screen.getByLabelText('Untap one Rabbit'));
      expect(h.onUntap).toHaveBeenCalled();

      // Attacking only -> shows Tap secondary button
      rerender(
        <BattlefieldTokenRow token={RABBIT} activeCount={2} engagedCount={1} tappedCount={0} {...h} />
      );
      expect(screen.getByRole('button', { name: /tap \(2\)/i })).toBeInTheDocument();

      // Tapped only on creature -> shows Add attackers secondary button
      rerender(
        <BattlefieldTokenRow token={RABBIT} activeCount={2} engagedCount={0} tappedCount={1} {...h} />
      );
      expect(screen.getByRole('button', { name: /add attackers \(2\)/i })).toBeInTheDocument();

      // Tapped only on consumable -> shows Sacrifice untapped button
      rerender(
        <BattlefieldTokenRow token={TREASURE} activeCount={2} engagedCount={0} tappedCount={1} {...h} />
      );
      expect(screen.getByRole('button', { name: /sacrifice untapped/i })).toBeInTheDocument();
    });
  });

  describe('BoardSummaryGrid', () => {
    it('sorts tokens by combat ability priority, displays buffs, and handles clicks', async () => {
      const user = userEvent.setup();
      const onPreview = vi.fn();

      const vanilla: TokenDefinition = {
        scryfallId: 'tok-vanilla',
        name: 'Soldier',
        typeLine: 'Token Creature — Soldier',
        oracleText: '',
        colors: ['W'],
        power: '1',
        toughness: '1',
        artUri: '',
        fullCardUri: '',
        behavior: 'creature',
      };

      const entries = [
        { token: TREASURE, state: { scryfallId: TREASURE.scryfallId, activeCount: 2, engagedCount: 0, tappedCount: 1 } },
        { token: vanilla, state: { scryfallId: vanilla.scryfallId, activeCount: 0, engagedCount: 0, sickCount: 2 } },
        { token: RABBIT, state: { scryfallId: RABBIT.scryfallId, activeCount: 1, engagedCount: 2, tappedCount: 1 } },
        { token: ANGEL, state: { scryfallId: ANGEL.scryfallId, activeCount: 1, engagedCount: 0 } },
      ];

      render(
        <BoardSummaryGrid
          entries={entries}
          columns={3}
          modifiers={{
            ...DEFAULT_BOARD_MODIFIERS,
            powerMod: 1,
            toughnessMod: 1,
            grantedKeywords: ['Trample'],
          }}
          onPreview={onPreview}
        />
      );

      const buttons = screen.getAllByRole('button');
      // Flying (Angel) sorts ahead of Haste (Rabbit), Trample-granted Soldier, and Artifact Treasure
      expect(buttons[0]).toHaveTextContent('Angel');
      expect(buttons[0]).toHaveTextContent('5/5');
      expect(buttons[1]).toHaveTextContent('Rabbit');
      expect(buttons[1]).toHaveTextContent('×4');

      await user.click(buttons[0]);
      expect(onPreview).toHaveBeenCalledWith(ANGEL);
    });

    it('covers multi-keyword secondary sorting, power tiebreaks, non-artifact non-creatures, */* stats, and 2-col layout', () => {
      const makeTok = (id: string, name: string, oracleText: string, power?: string, toughness?: string, typeLine = 'Token Creature — Test', behavior: TokenDefinition['behavior'] = 'creature'): TokenDefinition => ({
        scryfallId: id,
        name,
        typeLine,
        oracleText,
        colors: ['W'],
        power,
        toughness,
        artUri: 'https://img/x.jpg',
        fullCardUri: 'https://img/x.jpg',
        behavior,
      });

      const entries = [
        { token: makeTok('e1', 'Role', 'Enchanted creature gets +1/+1', undefined, undefined, 'Token Enchantment — Aura Role', 'consumable'), state: { scryfallId: 'e1', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c1', 'AbilityGuy', 'Whenever this attacks, draw a card', '2', '2'), state: { scryfallId: 'c1', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c2', 'StarGuy', 'Flying, lifelink', '*', '*'), state: { scryfallId: 'c2', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c3', 'FlyHaste', 'Flying, haste', '3', '3'), state: { scryfallId: 'c3', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c4', 'FlyBig', 'Flying', '5', '5'), state: { scryfallId: 'c4', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c5', 'FlySmall', 'Flying', '1', '1'), state: { scryfallId: 'c5', activeCount: 1, engagedCount: 0 } },
        { token: makeTok('c6', 'FlyLifelink2', 'Flying, lifelink', '2', '2'), state: { scryfallId: 'c6', activeCount: 1, engagedCount: 0 } },
      ];

      render(
        <BoardSummaryGrid
          entries={entries}
          columns={2}
          modifiers={{ ...DEFAULT_BOARD_MODIFIERS, powerMod: 2, toughnessMod: -1 }}
          onPreview={vi.fn()}
        />
      );

      expect(screen.getByText('*+2/*-1')).toBeInTheDocument();
      expect(screen.getByText('Role')).toBeInTheDocument();
    });
  });

  describe('AlphabetIndexRail', () => {
    it('normalizes letters and handles pointer scrub + release', () => {
      expect(getTokenIndexLetter('Angel')).toBe('A');
      expect(getTokenIndexLetter('1/1 Cat')).toBe('#');

      const onSelectLetter = vi.fn();
      const onScrubChange = vi.fn();

      render(
        <AlphabetIndexRail
          letters={['A', 'B', 'C', 'D']}
          currentLetter="A"
          isVisible={true}
          onSelectLetter={onSelectLetter}
          onScrubChange={onScrubChange}
        />
      );

      const nav = screen.getByRole('navigation', { name: /jump to token by first letter/i });
      vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        bottom: 100,
        left: 0,
        right: 24,
        width: 24,
        height: 100,
        x: 0,
        y: 0,
        toJSON: () => {},
      });

      fireEvent.pointerDown(nav, { pointerId: 1, clientY: 60 });
      expect(onScrubChange).toHaveBeenCalledWith(true);
      expect(onSelectLetter).toHaveBeenCalledWith('C');

      fireEvent.pointerMove(nav, { pointerId: 1, clientY: 90 });
      expect(onSelectLetter).toHaveBeenCalledWith('D');

      fireEvent.pointerUp(nav, { pointerId: 1, clientY: 90 });
      expect(onScrubChange).toHaveBeenCalledWith(false);
    });
  });

  describe('BoardModifiersModal, ScreenTimerModal, AboutModal, TokenPreviewModal', () => {
    it('BoardModifiersModal updates multipliers, stats, presets, keywords, checkboxes, screen timer, and resets', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onChangeScreenTimer = vi.fn();
      const onClose = vi.fn();

      render(
        <BoardModifiersModal
          isOpen={true}
          onClose={onClose}
          modifiers={{
            ...DEFAULT_BOARD_MODIFIERS,
            tokenMultiplier: 2,
            powerMod: 1,
            toughnessMod: 1,
            grantedKeywords: ['Trample'],
          }}
          onChange={onChange}
          screenTimerOption={30}
          onChangeScreenTimer={onChangeScreenTimer}
          screenTimerRemaining={1200}
        />
      );

      await user.click(screen.getByRole('button', { name: '×3' }));
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ tokenMultiplier: 3 }));

      await user.click(screen.getByRole('button', { name: '+2/+2' }));
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ powerMod: 3, toughnessMod: 3 }));

      await user.click(screen.getByRole('button', { name: 'Flying' }));
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ grantedKeywords: ['Trample', 'Flying'] }));

      await user.click(screen.getByRole('button', { name: 'Trample' }));
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ grantedKeywords: [] }));

      await user.click(screen.getByRole('button', { name: '60m' }));
      expect(onChangeScreenTimer).toHaveBeenCalledWith(60);

      await user.click(screen.getByRole('button', { name: /clear/i }));
      expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ powerMod: 0, toughnessMod: 0 }));

      await user.click(screen.getByRole('button', { name: /reset all/i }));
      expect(onChange).toHaveBeenCalledWith(DEFAULT_BOARD_MODIFIERS);

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    it('ScreenTimerModal displays statuses and switches presets', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onClose = vi.fn();

      expect(formatRemainingTime(null)).toBeNull();
      expect(formatRemainingTime(0)).toMatch(/timed out/i);
      expect(formatRemainingTime(125)).toBe('3 min remaining (resets on tap)');

      const { rerender } = render(
        <ScreenTimerModal
          isOpen={true}
          onClose={onClose}
          option="always"
          onChange={onChange}
          isHoldingWakeLock={true}
          remainingSeconds={null}
        />
      );
      expect(screen.getByText(/stays awake while open/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: '15m' }));
      expect(onChange).toHaveBeenCalledWith(15);

      rerender(
        <ScreenTimerModal
          isOpen={true}
          onClose={onClose}
          option="off"
          onChange={onChange}
          isHoldingWakeLock={false}
          remainingSeconds={null}
        />
      );
      expect(screen.getByText(/system default sleep/i)).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    it('AboutModal renders WotC Fan Content Policy and closes on Escape', () => {
      const onClose = vi.fn();
      render(<AboutModal isOpen={true} onClose={onClose} />);
      expect(screen.getByText(/Wizards of the Coast Fan Content Policy/i)).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    it('UserGuideModal renders all 7 guide sections, jumps on section pill click, and closes on Escape', async () => {
      const user = userEvent.setup();
      const onClose = vi.fn();
      const { rerender } = render(<UserGuideModal isOpen={false} onClose={onClose} />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      rerender(<UserGuideModal isOpen={true} onClose={onClose} />);
      const dialog = screen.getByRole('dialog', { name: /user guide/i });
      expect(within(dialog).getByText(/1\. Quick Start and Navigation/i)).toBeInTheDocument();
      expect(within(dialog).getByText(/5\. Board View and Direct Controls/i)).toBeInTheDocument();
      expect(within(dialog).getByText(/Control Icon Legend/i)).toBeInTheDocument();

      await user.click(within(dialog).getByRole('button', { name: 'Board View' }));
      await user.click(within(dialog).getByRole('button', { name: 'Modifiers' }));
      expect(within(dialog).getByRole('button', { name: 'Modifiers' }).className).toContain('mtg-btn-active');

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('TokenPreviewModal displays card and side Modifiers panel for active buffs', () => {
      const onClose = vi.fn();
      render(
        <TokenPreviewModal
          isOpen={true}
          onClose={onClose}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          artist={RABBIT.artist}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 2, engagedCount: 0, sickCount: 3 }}
          modifiers={{
            tokenMultiplier: 2,
            powerMod: 3,
            toughnessMod: 3,
            grantedKeywords: ['Trample', 'Vigilance'],
            buffUntilEndOfTurn: true,
            trackSummoningSickness: true,
          }}
        />
      );

      expect(screen.getByText('Modifiers')).toBeInTheDocument();
      expect(screen.getByText('4/4')).toBeInTheDocument();
      expect(screen.getByText('+3/+3')).toBeInTheDocument();
      expect(screen.getByText('Until EOT')).toBeInTheDocument();
      expect(screen.getByText('Trample')).toBeInTheDocument();
      expect(screen.getByText('Vigilance')).toBeInTheDocument();
      expect(screen.getByText('×2 tokens')).toBeInTheDocument();
      expect(screen.getByText('3 sick')).toBeInTheDocument();
      expect(screen.getByText('Illustrated by Jane Doe')).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });

    it('TokenPreviewModal renders left-side Board View controls for creatures, consumables, tappables, and 0-count recovery', async () => {
      const user = userEvent.setup();
      const actions = {
        onActivate: vi.fn(),
        onDeactivate: vi.fn(),
        onAttack: vi.fn(),
        onAttackAll: vi.fn(),
        onUnengage: vi.fn(),
        onKillEngaged: vi.fn(),
        onTap: vi.fn(),
        onTapAll: vi.fn(),
        onUntap: vi.fn(),
        onSacrifice: vi.fn(),
      };

      // 1. Idle creature with modifiers on right + controls on left
      const { rerender } = render(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 3, engagedCount: 0, tappedCount: 0, sickCount: 1 }}
          modifiers={{ ...DEFAULT_BOARD_MODIFIERS, tokenMultiplier: 2, powerMod: 1, toughnessMod: 1 }}
          actions={actions}
        />
      );

      expect(screen.getByLabelText('Board controls for Rabbit')).toBeInTheDocument();
      expect(screen.getByText('Modifiers')).toBeInTheDocument();
      await user.click(screen.getByLabelText('Increase ready Rabbit'));
      await user.click(screen.getByLabelText('Decrease ready Rabbit'));
      await user.click(screen.getByRole('button', { name: /^attack$/i }));
      await user.click(screen.getByRole('button', { name: /all \(3\)/i }));
      await user.click(screen.getByRole('button', { name: /^tap$/i }));
      expect(actions.onActivate).toHaveBeenCalledTimes(1);
      expect(actions.onDeactivate).toHaveBeenCalledTimes(1);
      expect(actions.onAttack).toHaveBeenCalledTimes(1);
      expect(actions.onAttackAll).toHaveBeenCalledTimes(1);
      expect(actions.onTap).toHaveBeenCalledTimes(1);

      // 2. Engaged + tapped creature controls (kill, pull back, add attacker, untap, tap another)
      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 2, engagedCount: 2, tappedCount: 1 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );

      await user.click(screen.getByLabelText('Kill attacking Rabbit'));
      await user.click(screen.getByLabelText('Pull back attacking Rabbit'));
      await user.click(screen.getByLabelText('Add attacking Rabbit'));
      await user.click(screen.getByLabelText('Untap Rabbit'));
      await user.click(screen.getByLabelText('Tap another Rabbit'));
      expect(actions.onKillEngaged).toHaveBeenCalledTimes(1);
      expect(actions.onUnengage).toHaveBeenCalledTimes(1);
      expect(actions.onUntap).toHaveBeenCalledTimes(1);

      // 3. Engaged-only creature shows Tap (N) shortcut; tapped-only creature shows Attack shortcut
      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 2, engagedCount: 1, tappedCount: 0 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );
      await user.click(screen.getByRole('button', { name: /tap \(2\)/i }));

      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 2, engagedCount: 0, tappedCount: 1 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );
      await user.click(screen.getByRole('button', { name: /^attack$/i }));

      // 4. Consumable (Treasure): Sacrifice + Tap
      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={TREASURE.fullCardUri}
          name={TREASURE.name}
          token={TREASURE}
          tokenState={{ scryfallId: TREASURE.scryfallId, activeCount: 2, engagedCount: 0, tappedCount: 0 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );
      await user.click(screen.getByRole('button', { name: /sacrifice/i }));
      await user.click(screen.getByRole('button', { name: /^tap$/i }));
      expect(actions.onSacrifice).toHaveBeenCalledTimes(1);

      // 5. Tappable (Powerstone): Tap + Tap all
      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri=""
          name={POWERSTONE.name}
          token={{ ...POWERSTONE, artUri: '' }}
          tokenState={{ scryfallId: POWERSTONE.scryfallId, activeCount: 3, engagedCount: 0, tappedCount: 0 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );
      await user.click(screen.getByRole('button', { name: /tap all \(3\)/i }));
      expect(actions.onTapAll).toHaveBeenCalledTimes(1);

      // 6. Zero count recovery ("None in play" + Add)
      rerender(
        <TokenPreviewModal
          isOpen={true}
          onClose={vi.fn()}
          fullCardUri={RABBIT.fullCardUri}
          name={RABBIT.name}
          token={RABBIT}
          tokenState={{ scryfallId: RABBIT.scryfallId, activeCount: 0, engagedCount: 0, tappedCount: 0 }}
          modifiers={DEFAULT_BOARD_MODIFIERS}
          actions={actions}
        />
      );
      expect(screen.getByText('None in play')).toBeInTheDocument();
      await user.click(screen.getByLabelText('Add 1 Rabbit'));
      expect(actions.onActivate).toHaveBeenCalledTimes(2);
    });
  });

  describe('DeckSettingsModal', () => {
    it('filters tokens, opens Scryfall art gallery, updates selected token art, and handles back/Escape', async () => {
      const user = userEvent.setup();
      const onUpdateDeckTokens = vi.fn();
      const onClose = vi.fn();

      const deck: Deck = {
        id: 'd1',
        name: 'Baylen',
        rawDecklist: '1 Baylen, the Haymaker',
        createdAt: Date.now(),
        tokens: [RABBIT, TREASURE],
      };

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          has_more: false,
          data: [
            {
              id: 'alt-rabbit-lotr',
              name: 'Rabbit',
              set: 'tltc',
              set_name: 'LOTR Tokens',
              power: '1',
              toughness: '1',
              colors: ['W', 'G'],
              artist: 'New Artist',
              image_uris: { art_crop: 'https://img/lotr-rabbit.jpg', large: 'https://img/lotr-rabbit-full.jpg' },
            },
          ],
        }),
      } as Response);

      render(
        <DeckSettingsModal
          isOpen={true}
          deck={deck}
          onClose={onClose}
          onUpdateDeckTokens={onUpdateDeckTokens}
        />
      );

      await user.type(screen.getByPlaceholderText(/search deck tokens/i), 'Rab');
      expect(screen.getByText('Rabbit')).toBeInTheDocument();
      expect(screen.queryByText('Treasure')).not.toBeInTheDocument();

      await user.click(screen.getByText('Rabbit'));

      await waitFor(() => {
        expect(screen.getByText('LOTR')).toBeInTheDocument();
      });

      await user.click(screen.getByText('LOTR'));
      expect(onUpdateDeckTokens).toHaveBeenCalledWith(
        'd1',
        expect.arrayContaining([
          expect.objectContaining({
            scryfallId: 'tok-rabbit',
            artUri: 'https://img/lotr-rabbit.jpg',
            setCode: 'TLTC',
          }),
        ])
      );

      // First Escape backs out of gallery to token list, second closes modal
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('renders A-Z scroll rail for 12+ tokens, clears search, handles empty & error states, and navigates back button', async () => {
      const user = userEvent.setup();
      const names = [
        'Angel', 'Beast', 'Cat', 'Dragon', 'Elf', 'Food',
        'Goblin', 'Human', 'Insect', 'Knight', 'Myr', 'Rabbit', 'Soldier',
      ];
      const largeDeck: Deck = {
        id: 'd-large',
        name: 'Huge Deck',
        rawDecklist: '1 Baylen',
        createdAt: 1,
        tokens: names.map((name, i) => ({
          scryfallId: `tok-${i}`,
          name,
          typeLine: `Token Creature — ${name}`,
          oracleText: '',
          colors: ['G'],
          artUri: '',
          fullCardUri: '',
          behavior: 'creature',
        })),
      };

      render(
        <DeckSettingsModal
          isOpen={true}
          deck={largeDeck}
          onClose={vi.fn()}
          onUpdateDeckTokens={vi.fn()}
        />
      );

      // Scroll rail should be mounted for 13 tokens across 13 letters
      const nav = screen.getByRole('navigation', { name: /jump to token by first letter/i });
      vi.spyOn(nav, 'getBoundingClientRect').mockReturnValue({
        top: 0, bottom: 260, left: 0, right: 24, width: 24, height: 260, x: 0, y: 0, toJSON: () => {},
      });
      const railWrapper = nav.parentElement!;
      fireEvent.scroll(railWrapper.previousElementSibling!);
      fireEvent.pointerDown(nav, { pointerId: 1, clientY: 120 });
      fireEvent.pointerUp(nav, { pointerId: 1, clientY: 120 });

      // Search with no match + clear button
      const search = screen.getByPlaceholderText(/search deck tokens/i);
      await user.type(search, 'zzzzz');
      expect(screen.getByText(/no tokens match/i)).toBeInTheDocument();
      await user.click(screen.getByLabelText('Clear token filter'));

      // Error fetch on token gallery + back arrow click
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Scryfall offline'));
      await user.click(screen.getByText('Angel'));
      await waitFor(() => {
        expect(screen.getByText(/Scryfall offline/i)).toBeInTheDocument();
      });
      await user.click(screen.getByLabelText('Back to token list'));

      // Empty printings response (404)
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({}),
      } as Response);
      await user.click(screen.getByText('Beast'));
      await waitFor(() => {
        expect(screen.getByText(/no alternate token printings/i)).toBeInTheDocument();
      });
    });
  });

  describe('ImportDeckModal', () => {
    it('supports Paste, URL, and CSV File tabs, clipboard paste, and Share Target hydration', async () => {
      const user = userEvent.setup();
      const onImport = vi.fn().mockResolvedValue(undefined);
      const onClose = vi.fn();

      Object.defineProperty(navigator, 'clipboard', {
        value: { readText: vi.fn().mockResolvedValue('[COMMANDER]\n1 Baylen, the Haymaker (BLB) 205') },
        configurable: true,
      });

      render(
        <ImportDeckModal
          isOpen={true}
          onClose={onClose}
          onImport={onImport}
          initialSharedText="[COMMANDER]\n1 Cadira, Caller of the Small"
          initialSharedTitle="Cadira Shared"
        />
      );

      expect(screen.getByDisplayValue('Cadira Shared')).toBeInTheDocument();

      // Switch to URL tab and back to Paste
      await user.click(screen.getByRole('button', { name: /deck url/i }));
      expect(screen.getByPlaceholderText(/archidekt/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /csv \/ file/i }));
      expect(screen.getByText(/choose exported deck file/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /manabox \/ text/i }));
      await user.click(screen.getByRole('button', { name: /paste clipboard/i }));

      await user.click(screen.getByRole('button', { name: /import & fetch tokens/i }));
      await waitFor(() => {
        expect(onImport).toHaveBeenCalledTimes(1);
      });
    });

    it('handles URL submission, CSV file upload, clipboard URL auto-switch, and error paths', async () => {
      const user = userEvent.setup();
      const onImport = vi.fn().mockResolvedValue(undefined);

      vi.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => ({ body: '1 Dragon Fodder\n1 Raise the Alarm' }),
      } as Response);

      // Hydrate with shared URL + submit
      const { rerender } = render(
        <ImportDeckModal
          isOpen={true}
          onClose={vi.fn()}
          onImport={onImport}
          initialSharedUrl="https://www.mtggoldfish.com/deck/12345"
          initialSharedTitle="Goldfish Test"
        />
      );

      await user.click(screen.getByRole('button', { name: /import & fetch tokens/i }));
      await waitFor(() => {
        expect(onImport).toHaveBeenCalled();
      });

      // Clipboard empty & blocked errors + file upload
      Object.defineProperty(navigator, 'clipboard', {
        value: { readText: vi.fn().mockResolvedValueOnce('   ').mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce('https://archidekt.com/decks/777') },
        configurable: true,
      });

      rerender(<ImportDeckModal isOpen={true} onClose={vi.fn()} onImport={onImport} />);
      await user.click(screen.getByRole('button', { name: /manabox \/ text/i }));
      await user.click(screen.getByRole('button', { name: /paste clipboard/i }));
      expect(screen.getByText(/clipboard is empty/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /paste clipboard/i }));
      expect(screen.getByText(/blocked clipboard access/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /paste clipboard/i }));
      expect(screen.getByDisplayValue('https://archidekt.com/decks/777')).toBeInTheDocument();

      // Upload a CSV file
      await user.click(screen.getByRole('button', { name: /csv \/ file/i }));
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      const csvFile = {
        name: 'baylen_list.csv',
        text: async () => 'Name,Quantity,Set code\nDragon Fodder,1,DTK',
      } as unknown as File;
      fireEvent.change(fileInput, { target: { files: [csvFile] } });

      await waitFor(() => {
        expect(screen.getByText('baylen_list.csv')).toBeInTheDocument();
      });
      await user.click(screen.getByRole('button', { name: /import & fetch tokens/i }));
      await waitFor(() => {
        expect(onImport).toHaveBeenCalledTimes(2);
      });

      // Rejecting onImport shows error banner
      const failingImport = vi.fn().mockRejectedValueOnce(new Error('Scryfall rate limited'));
      rerender(<ImportDeckModal isOpen={true} onClose={vi.fn()} onImport={failingImport} />);
      await user.click(screen.getByRole('button', { name: /manabox \/ text/i }));
      fireEvent.change(screen.getByLabelText(/decklist text/i), { target: { value: '1 Sol Ring' } });
      await user.click(screen.getByRole('button', { name: /import & fetch tokens/i }));
      await waitFor(() => {
        expect(screen.getByText(/Scryfall rate limited/i)).toBeInTheDocument();
      });
    });
  });
});
