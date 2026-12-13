import { memo, useCallback, useMemo } from 'react';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import { Particles, ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';

export type StageSnowVariant = 'snow' | 'gold' | 'dew';

interface StageSnowParticlesProps {
  variant: StageSnowVariant;
  reducedMotion: boolean;
}

const PALETTE_BY_VARIANT: Record<StageSnowVariant, string[]> = {
  snow: ['#ffffff', '#f5f5f4', '#e6f5dd'],
  gold: ['#ffffff', '#fff7eb', '#ffd48a'],
  dew: ['#ffffff', '#e2f4d8', '#c6e9b2'],
};

function StageSnowParticlesInner({ variant, reducedMotion }: StageSnowParticlesProps) {
  const initEngine = useCallback(async (engine: Engine) => {
    await loadSlim(engine);
  }, []);

  const options = useMemo<ISourceOptions>(
    () => ({
      fullScreen: { enable: false },
      background: { color: { value: 'transparent' } },
      fpsLimit: 60,
      detectRetina: true,
      interactivity: {
        events: {
          resize: { enable: true },
        },
      },
      particles: {
        number: {
          value: 44,
          density: {
            enable: true,
            width: 820,
            height: 300,
          },
        },
        color: {
          value: PALETTE_BY_VARIANT[variant],
        },
        shape: {
          type: 'circle',
        },
        opacity: {
          value: { min: 0.28, max: 0.9 },
          animation: {
            enable: true,
            speed: 0.55,
            sync: false,
          },
        },
        size: {
          value: { min: 1.3, max: 4.2 },
        },
        wobble: {
          enable: true,
          distance: 9,
          speed: { min: -3, max: 4 },
        },
        zIndex: {
          value: { min: 0, max: 100 },
          opacityRate: 0.55,
          sizeRate: 1.15,
          velocityRate: 1.35,
        },
        move: {
          enable: true,
          direction: 'bottom',
          speed: { min: 0.45, max: 1.55 },
          straight: false,
          random: true,
          drift: { min: -0.35, max: 0.55 },
          outModes: {
            default: 'out',
          },
        },
      },
    }),
    [variant],
  );

  if (reducedMotion) return null;

  return (
    <div className={`fstage-particles fstage-particles--${variant}`} aria-hidden="true">
      <ParticlesProvider init={initEngine}>
        <Particles
          id={`fstage-snow-${variant}`}
          className="fstage-particles-canvas"
          options={options}
        />
      </ParticlesProvider>
    </div>
  );
}

export const StageSnowParticles = memo(StageSnowParticlesInner);
export default StageSnowParticles;
