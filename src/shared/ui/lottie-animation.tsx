'use client';

import type { DotLottie } from '@lottiefiles/dotlottie-react';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { useIsDarkTheme } from '@/shared/lib/use-is-dark-theme';
import { useMediaQuery } from '@/shared/lib/use-media-query';

/** Copied from the package by scripts/copy-dotlottie-wasm.js, so nothing loads from a CDN. */
const DOTLOTTIE_WASM_URL = '/vendor/dotlottie-player.wasm';

// The player (and its WebAssembly renderer) loads only in the browser, after the page.
const DotLottiePlayer = dynamic(
  () =>
    import('@lottiefiles/dotlottie-react').then((module) => {
      module.setWasmUrl(DOTLOTTIE_WASM_URL);
      return module.DotLottieReact;
    }),
  { ssr: false },
);

export type LottieAnimationProps = {
  /** A `.lottie` file in public/animations, for example `/animations/empty-search.lottie`. */
  src: string;
  /** Width / height of the animation, for example `'4 / 3'`. Space is reserved before it loads. */
  aspectRatio?: string;
  loop?: boolean;
  /**
   * Leave out to play as soon as the animation is visible. Pass it to control playback,
   * for example `isPlaying={isHovered}` on the demo login cards.
   */
  isPlaying?: boolean;
  /** Frame shown when the user prefers reduced motion: the start, or the finished state. */
  staticFrame?: 'first' | 'last';
  /** Theme ids from the .lottie manifest, recoloured to the brand tokens. */
  themes?: { light?: string; dark?: string };
  className?: string;
};

/**
 * The only way to show a Lottie animation.
 * Import it from '@/shared/ui/lottie-animation' (not the barrel), so pages without an
 * animation never load it. Decorative (`aria-hidden`): the text next to it
 * carries the meaning. Pauses while off-screen, and shows a still frame under reduced motion.
 */
export function LottieAnimation({
  src,
  aspectRatio = '1 / 1',
  loop = false,
  isPlaying,
  staticFrame = 'first',
  themes,
  className,
}: LottieAnimationProps) {
  // Assume reduced motion until the browser says otherwise, so nothing moves before we know.
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)', true);
  const isDarkTheme = useIsDarkTheme();
  const [player, setPlayer] = useState<DotLottie | null>(null);
  const shouldPlay = !prefersReducedMotion && (isPlaying ?? true);

  useEffect(() => {
    if (!player) return;
    function showStaticFrame() {
      if (!player || shouldPlay) return;
      player.pause();
      player.setFrame(staticFrame === 'last' ? Math.max(player.totalFrames - 1, 0) : 0);
    }
    if (shouldPlay) player.play();
    else if (player.isLoaded) showStaticFrame();
    player.addEventListener('load', showStaticFrame);
    return () => player.removeEventListener('load', showStaticFrame);
  }, [player, shouldPlay, staticFrame]);

  return (
    <div aria-hidden className={cn('relative w-full', className)} style={{ aspectRatio }}>
      <DotLottiePlayer
        src={src}
        loop={loop}
        autoplay={shouldPlay}
        themeId={isDarkTheme ? themes?.dark : themes?.light}
        renderConfig={{ autoResize: true, freezeOnOffscreen: true }}
        dotLottieRefCallback={setPlayer}
        className="absolute inset-0 size-full"
      />
    </div>
  );
}
