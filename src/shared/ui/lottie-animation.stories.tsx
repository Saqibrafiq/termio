import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { LottieAnimation } from './lottie-animation';

// A tiny hand-made test animation, served only by Storybook (.storybook/public).
const SAMPLE_SRC = '/animations/sample-pulse.json';

const meta = {
  title: 'Design system/LottieAnimation',
  component: LottieAnimation,
  args: { src: SAMPLE_SRC, loop: true, className: 'max-w-40' },
} satisfies Meta<typeof LottieAnimation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Plays while visible; shows the first frame when the user prefers reduced motion. */
export const Looping: Story = {};

function HoverToPlay() {
  const [isHovered, setIsHovered] = useState(false);
  return (
    <button
      type="button"
      className="grid w-48 justify-items-center gap-3 rounded-lg border border-border bg-surface-raised p-6"
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={() => setIsHovered(true)}
      onBlur={() => setIsHovered(false)}
    >
      <LottieAnimation src={SAMPLE_SRC} loop isPlaying={isHovered} className="max-w-24" />
      Try as patient
    </button>
  );
}

/** Controlled playback, as on the demo login cards: plays on hover and focus. */
export const PlayOnHover: Story = { render: () => <HoverToPlay /> };

export const Dark: Story = { globals: { theme: 'dark' } };
