import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { soundManager } from '../utils/sounds';
import {
  OpticAmbientGlow,
  OpticMeshCard,
  OpticTone,
  OPTIC_TONES,
} from '../components/ui/OpticSurface';
import { ModernIcon, ModernIconName } from '../components/ui/ModernIcon';

interface Props {
  onComplete: () => void;
}

interface TutorialStepItem {
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  icon: ModernIconName;
  tone: OpticTone;
}

const TUTORIAL_STEPS: TutorialStepItem[] = [
  {
    titleEs: 'Bienvenido',
    titleEn: 'Welcome',
    descriptionEs:
      'Un juego social para adultos con estética OLED. Elige un modo y deja que la noche suba de tono.',
    descriptionEn:
      'An OLED social party game for adults. Pick a mode and let the night build momentum.',
    icon: 'sparkles',
    tone: 'extreme',
  },
  {
    titleEs: 'Elige tu Modo',
    titleEn: 'Choose Your Mode',
    descriptionEs:
      'El modo Mixto divide la pantalla en dos zonas. Los modos Gay, Lésbico y Sin Límites usan toda la pantalla.',
    descriptionEn:
      'Mixed mode splits the screen into two zones. Gay, Lesbian, and Free-for-All modes use the full canvas.',
    icon: 'users',
    tone: 'sapphire',
  },
  {
    titleEs: 'Escala la Intensidad',
    titleEn: 'Pick Your Intensity',
    descriptionEs:
      'Comienza en Enamorarse o Suave y sube hasta Picante o Extremo. Puedes cambiar el nivel en cualquier momento.',
    descriptionEn:
      'Start with Fall in Love or Mild and climb up to Spicy or Extreme. Switch intensity anytime.',
    icon: 'flame',
    tone: 'spicy',
  },
  {
    titleEs: 'Selección Táctil',
    titleEn: 'Finger Selection',
    descriptionEs:
      'Todos apoyan un dedo en la pantalla. Tras 3 segundos, la ruleta luminosa elige al jugador o pareja.',
    descriptionEn:
      'Everyone places a finger on the screen. After 3 seconds, the luminous roulette locks onto a player or pair.',
    icon: 'hand',
    tone: 'violet',
  },
  {
    titleEs: 'Cumple o Salta',
    titleEn: 'Complete or Skip',
    descriptionEs:
      'Cumple la carta antes de que termine el temporizador para sumar puntos, o acepta un castigo divertido.',
    descriptionEn:
      'Complete the card before the timer runs out to score points, or take a playful penalty.',
    icon: 'clock',
    tone: 'mild',
  },
  {
    titleEs: 'Respeta los Límites',
    titleEn: 'Respect Boundaries',
    descriptionEs:
      'Lo primero es el consentimiento y pasarlo bien. Oculta cualquier carta que no encaje con tu grupo.',
    descriptionEn:
      'Consent and comfort always come first. Hide any prompt that does not fit your group.',
    icon: 'heart',
    tone: 'love',
  },
];

export default function TutorialScreen({ onComplete }: Props) {
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);

  const step = TUTORIAL_STEPS[currentStep];
  const toneTokens = OPTIC_TONES[step.tone];

  const handleNext = () => {
    soundManager.playSound('tap');
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep === 0) return;
    soundManager.playSound('tap');
    setCurrentStep(currentStep - 1);
  };

  return (
    <View style={styles.container}>
      <OpticAmbientGlow color={toneTokens.glow} intensity={0.24} showBottom />

      <View style={styles.topBar}>
        <Text style={styles.stepCounter}>
          {currentStep + 1} / {TUTORIAL_STEPS.length}
        </Text>
        <TouchableOpacity
          style={styles.skipButton}
          onPress={onComplete}
          activeOpacity={0.75}
          accessibilityRole="button"
        >
          <Text style={styles.skipText}>{tr('Saltar', 'Skip')}</Text>
          <ModernIcon name="arrow-right" size={15} color="#A1A1AA" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <OpticMeshCard
          tone={step.tone}
          luminous
          style={styles.cardWrap}
          contentStyle={styles.cardInner}
        >
          <View style={styles.iconWrap}>
            <ModernIcon name={step.icon} size={44} color={toneTokens.accent} strokeWidth={1.65} />
          </View>

          <Text style={styles.title}>{tr(step.titleEs, step.titleEn)}</Text>
          <Text style={styles.description}>{tr(step.descriptionEs, step.descriptionEn)}</Text>

          <View style={styles.dotsContainer}>
            {TUTORIAL_STEPS.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  index === currentStep && [
                    styles.activeDot,
                    { backgroundColor: toneTokens.accent },
                  ],
                ]}
              />
            ))}
          </View>

          <View style={styles.navRow}>
            {currentStep > 0 && (
              <TouchableOpacity
                style={styles.prevButton}
                onPress={handlePrev}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={tr('Anterior', 'Previous')}
              >
                <ModernIcon name="arrow-left" size={18} color="#E4E4E7" strokeWidth={2} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.nextButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleNext}
              activeOpacity={0.86}
              accessibilityRole="button"
            >
              <Text style={styles.nextButtonText}>
                {currentStep === TUTORIAL_STEPS.length - 1
                  ? tr('¡A jugar!', "Let's Play!")
                  : tr('Siguiente', 'Next')}
              </Text>
              <ModernIcon name="arrow-right" size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>
        </OpticMeshCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'web' ? 24 : 48,
    paddingBottom: 12,
    zIndex: 10,
  },
  stepCounter: {
    color: '#A1A1AA',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  skipText: {
    color: '#A1A1AA',
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 24,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 460,
  },
  cardInner: {
    padding: 30,
    alignItems: 'center',
  },
  iconWrap: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  description: {
    fontSize: 15.5,
    color: '#D4D4D8',
    textAlign: 'center',
    lineHeight: 24,
    minHeight: 72,
  },
  dotsContainer: {
    flexDirection: 'row',
    marginTop: 28,
    marginBottom: 28,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  activeDot: {
    width: 26,
  },
  navRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  prevButton: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 22,
  },
  nextButtonText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
