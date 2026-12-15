import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  inject,
  input,
} from '@angular/core';
import { animate, hover, press } from 'motion';

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Anima la entrada de tarjetas con escalonamiento opcional y agrega microinteracciones
 * de hover/press usando Motion JS, limpiando listeners al destruir el elemento.
 */
@Directive({
  selector: '[appMotionCard]',
})
export class MotionCardDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  readonly motionIndex = input<number>(0);
  readonly motionInteractive = input<boolean>(true);

  constructor() {
    afterNextRender(() => {
      const element = this.el.nativeElement;
      const delay = Math.min(this.motionIndex(), 10) * 0.045;

      const entrance = animate(
        element,
        { opacity: [0, 1], y: [14, 0], scale: [0.985, 1] },
        { duration: 0.36, delay, ease: EASE_OUT_EXPO },
      );

      let stopHover: VoidFunction | undefined;
      let stopPress: VoidFunction | undefined;

      if (this.motionInteractive()) {
        stopHover = hover(element, (target) => {
          animate(
            target,
            { y: -3, scale: 1.008 },
            { type: 'spring', stiffness: 420, damping: 28 },
          );
          return () => {
            animate(
              target,
              { y: 0, scale: 1 },
              { type: 'spring', stiffness: 380, damping: 30 },
            );
          };
        });

        stopPress = press(element, (target) => {
          animate(target, { scale: 0.992 }, { duration: 0.1 });
          return () => {
            animate(target, { scale: 1 }, { type: 'spring', stiffness: 450, damping: 25 });
          };
        });
      }

      this.destroyRef.onDestroy(() => {
        entrance.stop();
        stopHover?.();
        stopPress?.();
      });
    });
  }
}

/**
 * Anima la apertura de paneles modales con física spring de Motion JS.
 */
@Directive({
  selector: '[appMotionModal]',
})
export class MotionModalDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const anim = animate(
        this.el.nativeElement,
        { opacity: [0, 1], scale: [0.94, 1], y: [18, 0] },
        { type: 'spring', stiffness: 360, damping: 28 },
      );

      this.destroyRef.onDestroy(() => anim.stop());
    });
  }
}

/**
 * Anima el fondo oscuro (backdrop) de modales y drawers al aparecer.
 */
@Directive({
  selector: '[appMotionBackdrop]',
})
export class MotionBackdropDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const anim = animate(
        this.el.nativeElement,
        { opacity: [0, 1] },
        { duration: 0.2, ease: 'easeOut' },
      );

      this.destroyRef.onDestroy(() => anim.stop());
    });
  }
}

/**
 * Anima la entrada lateral derecha de drawers de detalle.
 */
@Directive({
  selector: '[appMotionDrawer]',
})
export class MotionDrawerDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const anim = animate(
        this.el.nativeElement,
        { x: [56, 0], opacity: [0, 1] },
        { duration: 0.28, ease: EASE_OUT_EXPO },
      );

      this.destroyRef.onDestroy(() => anim.stop());
    });
  }
}

/**
 * Transición suave de entrada para banners de feedback, filas dinámicas y estados vacíos.
 */
@Directive({
  selector: '[appMotionFade]',
})
export class MotionFadeDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  readonly motionDelay = input<number>(0);

  constructor() {
    afterNextRender(() => {
      const anim = animate(
        this.el.nativeElement,
        { opacity: [0, 1], y: [8, 0] },
        { duration: 0.26, delay: this.motionDelay(), ease: EASE_OUT_EXPO },
      );

      this.destroyRef.onDestroy(() => anim.stop());
    });
  }
}

/**
 * Microinteracción táctil (hover + press) para botones primarios y acciones destacadas.
 */
@Directive({
  selector: '[appMotionTap]',
})
export class MotionTapDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const element = this.el.nativeElement;

      const stopHover = hover(element, (target) => {
        if ((target as HTMLButtonElement).disabled) return;
        animate(target, { scale: 1.025 }, { type: 'spring', stiffness: 460, damping: 24 });
        return () => {
          animate(target, { scale: 1 }, { type: 'spring', stiffness: 420, damping: 28 });
        };
      });

      const stopPress = press(element, (target) => {
        if ((target as HTMLButtonElement).disabled) return;
        animate(target, { scale: 0.96 }, { duration: 0.08 });
        return () => {
          animate(target, { scale: 1 }, { type: 'spring', stiffness: 500, damping: 25 });
        };
      });

      this.destroyRef.onDestroy(() => {
        stopHover();
        stopPress();
      });
    });
  }
}
