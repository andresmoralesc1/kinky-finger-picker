import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ModeSelectionScreen from '../ModeSelectionScreen';
import { GameMode } from '../../types';

describe('ModeSelectionScreen', () => {
  const mockOnSelectMode = jest.fn();
  const mockOnQuickPlay = jest.fn();
  const mockOnOpenSettings = jest.fn();
  const mockOnOpenStats = jest.fn();
  const mockOnOpenAchievements = jest.fn();
  const mockOnOpenDailyChallenges = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the title', () => {
    const { getByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    expect(getByText('Kinky Finger Picker')).toBeTruthy();
  });

  it('should render all three game mode buttons', () => {
    const { getByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    expect(getByText('Hetero')).toBeTruthy();
    expect(getByText('Gay')).toBeTruthy();
    expect(getByText('Lesbiana')).toBeTruthy();
  });

  it('should call onSelectMode with "hetero" when Hetero button is pressed', () => {
    const { getByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    fireEvent.press(getByText('Hetero'));

    expect(mockOnSelectMode).toHaveBeenCalledWith('hetero');
    expect(mockOnSelectMode).toHaveBeenCalledTimes(1);
  });

  it('should call onSelectMode with "gay" when Gay button is pressed', () => {
    const { getByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    fireEvent.press(getByText('Gay'));

    expect(mockOnSelectMode).toHaveBeenCalledWith('gay');
  });

  it('should call onSelectMode with "lesbian" when Lesbian button is pressed', () => {
    const { getByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    fireEvent.press(getByText('Lesbiana'));

    expect(mockOnSelectMode).toHaveBeenCalledWith('lesbian');
  });

  it('should render Quick Play button when onQuickPlay is provided', () => {
    const { getByText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickPlay={mockOnQuickPlay}
      />
    );

    expect(getByText('PARTIDA RÁPIDA')).toBeTruthy();
    expect(getByText('Hetero • Suave')).toBeTruthy();
  });

  it('should call onQuickPlay when Quick Play button is pressed', () => {
    const { getByText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickPlay={mockOnQuickPlay}
      />
    );

    fireEvent.press(getByText('PARTIDA RÁPIDA'));

    expect(mockOnQuickPlay).toHaveBeenCalledTimes(1);
  });

  it('should not render Quick Play button when onQuickPlay is not provided', () => {
    const { queryByText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    expect(queryByText('PARTIDA RÁPIDA')).toBeNull();
  });

  it('should render settings icon button when onOpenSettings is provided', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onOpenSettings={mockOnOpenSettings}
      />
    );

    expect(getByLabelText('Ajustes')).toBeTruthy();
  });

  it('should call onOpenSettings when settings button is pressed', async () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onOpenSettings={mockOnOpenSettings}
      />
    );

    fireEvent.press(getByLabelText('Ajustes'));

    // Wait for the setTimeout in AccessibleTouchable to complete
    await waitFor(() => {
      expect(mockOnOpenSettings).toHaveBeenCalledTimes(1);
    });
  });

  it('should render and trigger Cita para Enamorarse shortcut when onQuickLove is provided', () => {
    const mockOnQuickLove = jest.fn();
    const { getByText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickLove={mockOnQuickLove}
      />
    );

    fireEvent.press(getByText('Cita para Enamorarse'));
    expect(mockOnQuickLove).toHaveBeenCalledTimes(1);
  });

  it('should render stats button when onOpenStats is provided', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onOpenStats={mockOnOpenStats}
      />
    );

    expect(getByLabelText('Estadísticas')).toBeTruthy();
  });

  it('should render achievements button when onOpenAchievements is provided', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onOpenAchievements={mockOnOpenAchievements}
      />
    );

    expect(getByLabelText('Logros')).toBeTruthy();
  });

  it('should render daily challenges button when onOpenDailyChallenges is provided', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onOpenDailyChallenges={mockOnOpenDailyChallenges}
      />
    );

    expect(getByLabelText('Desafíos diarios')).toBeTruthy();
  });

  it('should render all optional buttons when all handlers are provided', () => {
    const { getByText, getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickPlay={mockOnQuickPlay}
        onOpenSettings={mockOnOpenSettings}
        onOpenStats={mockOnOpenStats}
        onOpenAchievements={mockOnOpenAchievements}
        onOpenDailyChallenges={mockOnOpenDailyChallenges}
      />
    );

    expect(getByText('PARTIDA RÁPIDA')).toBeTruthy();
    expect(getByLabelText('Ajustes')).toBeTruthy();
    expect(getByLabelText('Estadísticas')).toBeTruthy();
    expect(getByLabelText('Logros')).toBeTruthy();
    expect(getByLabelText('Desafíos diarios')).toBeTruthy();
  });

  it('should have proper accessibility labels on mode buttons', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    expect(getByLabelText('Modo Hetero')).toBeTruthy();
    expect(getByLabelText('Modo Gay')).toBeTruthy();
    expect(getByLabelText('Modo Lesbiana')).toBeTruthy();
  });

  it('should have proper accessibility label on Quick Play button', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickPlay={mockOnQuickPlay}
      />
    );

    expect(getByLabelText('Partida Rápida')).toBeTruthy();
  });

  it('should render sound mute button and invoke onToggleSound when pressed', async () => {
    const mockOnToggleSound = jest.fn();
    const { getByLabelText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        soundEnabled={true}
        onToggleSound={mockOnToggleSound}
      />
    );

    fireEvent.press(getByLabelText('Silenciar sonido'));
    await waitFor(() => {
      expect(mockOnToggleSound).toHaveBeenCalledTimes(1);
    });
  });

  it('should not show hardcoded question count on Cita para Enamorarse card', () => {
    const { queryByText } = render(
      <ModeSelectionScreen
        onSelectMode={mockOnSelectMode}
        onQuickLove={jest.fn()}
      />
    );

    expect(queryByText(/36\+ PREGUNTAS/i)).toBeNull();
  });

  it('should render all 5 static luminous mode cards simultaneously and trigger onSelectMode directly', () => {
    const { getByLabelText } = render(
      <ModeSelectionScreen onSelectMode={mockOnSelectMode} />
    );

    expect(getByLabelText('Modo Hetero')).toBeTruthy();
    expect(getByLabelText('Modo Gay')).toBeTruthy();
    expect(getByLabelText('Modo Lesbiana')).toBeTruthy();
    expect(getByLabelText('Modo Solo Pareja')).toBeTruthy();
    expect(getByLabelText('Modo Ruleta de Nombres')).toBeTruthy();

    fireEvent.press(getByLabelText('Modo Solo Pareja'));
    expect(mockOnSelectMode).toHaveBeenCalledWith('couple');

    fireEvent.press(getByLabelText('Modo Ruleta de Nombres'));
    expect(mockOnSelectMode).toHaveBeenCalledWith('roulette');
  });
});

describe('Uniform Bilingual Localization Helpers', () => {
  it('translates all achievements, daily challenges, and 3D warp cards to English', () => {
    const { ACHIEVEMENTS, getLocalizedAchievement } = require('../../utils/achievements');
    const { generateDailyChallenges, getLocalizedDailyChallenge } = require('../../utils/dailyChallenges');
    const { buildIntensityWarpCards, buildModeWarpCards } = require('../../components/ui/WarpCarousel');

    for (const ach of ACHIEVEMENTS) {
      const en = getLocalizedAchievement(ach, 'en');
      expect(en.title.length).toBeGreaterThan(0);
      expect(en.description.length).toBeGreaterThan(0);
    }

    const daily = generateDailyChallenges('2026-12-15');
    for (const ch of daily) {
      const en = getLocalizedDailyChallenge(ch, 'en');
      expect(en.title.length).toBeGreaterThan(0);
      expect(en.description).not.toEqual(ch.description);
    }

    const esModes = buildModeWarpCards('es');
    const enModes = buildModeWarpCards('en');
    expect(esModes).toHaveLength(5);
    expect(enModes).toHaveLength(5);
    expect(esModes[0].title).toContain('Hetero');
    expect(enModes[0].title).toContain('Mixed');

    const esCards = buildIntensityWarpCards('es');
    const enCards = buildIntensityWarpCards('en');
    expect(esCards).toHaveLength(4);
    expect(enCards).toHaveLength(4);
    expect(enCards[0].title).toContain('Fall in Love');
    expect(esCards[0].title).toContain('Enamorarse');
  });
});
