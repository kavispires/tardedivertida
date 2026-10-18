// Ant Design Resources
import { Progress, type ProgressProps } from 'antd';

type TimerBarProps = ProgressProps & {
  /**
   * Number of steps to divide the progress into
   */
  steps?: number;
  /**
   * The current value of the timer
   */
  value: number;
  /**
   * The total value of the timer
   */
  total: number;
};

/**
 * Progress bar component for displaying timed operations with customizable steps and status
 */
export function TimerBar({
  steps,
  strokeLinecap,
  total,
  type = 'line',
  value,
  status = 'active',
  ...props
}: TimerBarProps) {
  const percentage = 100 - (value * 100) / total;
  return (
    <Progress
      percent={percentage}
      steps={steps}
      status={status}
      strokeLinecap={strokeLinecap}
      showInfo={false}
      style={{ marginBottom: '1rem' }}
      styles={{ track: { transition: 'width 1.1s linear' } }}
      size={steps && steps > 30 ? 'small' : undefined}
      type={type}
      {...props}
    />
  );
}
