import NumberFlow from '@number-flow/react';

interface AnimatedNumberProps {
  value: number;
  variant?: 'currency' | 'integer';
  prefix?: string;
  suffix?: string;
  className?: string;
}

export default function AnimatedNumber({
  value,
  variant = 'integer',
  prefix,
  suffix,
  className,
}: AnimatedNumberProps) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const format =
    variant === 'currency'
      ? ({
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0,
        } as const)
      : ({
          maximumFractionDigits: 0,
        } as const);

  return (
    <NumberFlow
      value={safeValue}
      locales="id-ID"
      format={format}
      prefix={prefix}
      suffix={suffix}
      respectMotionPreference
      transformTiming={{ duration: 380, easing: 'ease-out' }}
      className={`tabular animated-number${className ? ` ${className}` : ''}`}
    />
  );
}
