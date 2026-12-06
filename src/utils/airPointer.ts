/**
 * Dispatches real browser Pointer/Mouse events and hover highlights at the Air Cursor coordinates.
 * Ensures every button, slider, tab, menu, and draggable/resizable card responds naturally to air gestures.
 */
class AirPointerController {
  private lastHoveredEl: HTMLElement | null = null;
  private activeTargetEl: HTMLElement | null = null;
  private activePointerDown = false;

  private findInteractiveElement(el: Element | null): HTMLElement | null {
    let curr: Element | null = el;
    while (curr && curr !== document.body) {
      if (curr instanceof HTMLElement) {
        const tag = curr.tagName;
        if (
          tag === 'BUTTON' ||
          tag === 'A' ||
          tag === 'INPUT' ||
          tag === 'SELECT' ||
          curr.getAttribute('role') === 'button' ||
          curr.dataset.airInteractive === 'true'
        ) {
          return curr;
        }
      }
      curr = curr.parentElement;
    }
    return el instanceof HTMLElement ? el : null;
  }

  public updateHover(x: number, y: number): void {
    const raw = document.elementFromPoint(x, y);
    const interactive = this.findInteractiveElement(raw);

    if (this.lastHoveredEl && this.lastHoveredEl !== interactive) {
      this.lastHoveredEl.classList.remove('air-hovered');
    }

    if (
      interactive &&
      interactive !== document.body &&
      interactive !== document.documentElement &&
      (interactive.tagName === 'BUTTON' ||
        interactive.tagName === 'INPUT' ||
        interactive.tagName === 'SELECT' ||
        interactive.getAttribute('role') === 'button' ||
        interactive.dataset.airInteractive === 'true')
    ) {
      interactive.classList.add('air-hovered');
      this.lastHoveredEl = interactive;
    } else {
      this.lastHoveredEl = null;
    }

    if (this.activePointerDown) {
      const target = this.activeTargetEl ?? (raw as HTMLElement | null);
      if (target) {
        this.emitPointerEvent('pointermove', target, x, y, 1);
        this.emitMouseEvent('mousemove', target, x, y, 1);
      }
    }
  }

  public clearHover(): void {
    if (this.lastHoveredEl) {
      this.lastHoveredEl.classList.remove('air-hovered');
      this.lastHoveredEl = null;
    }
  }

  public pointerDown(x: number, y: number): void {
    const raw = document.elementFromPoint(x, y);
    const target = this.findInteractiveElement(raw) ?? (raw as HTMLElement | null);
    this.activeTargetEl = target;
    this.activePointerDown = true;

    if (target) {
      this.emitPointerEvent('pointerdown', target, x, y, 1);
      this.emitMouseEvent('mousedown', target, x, y, 1);
    }
  }

  public pointerMove(x: number, y: number): void {
    const target =
      this.activeTargetEl ?? (document.elementFromPoint(x, y) as HTMLElement | null);
    if (target) {
      this.emitPointerEvent('pointermove', target, x, y, this.activePointerDown ? 1 : 0);
      this.emitMouseEvent('mousemove', target, x, y, this.activePointerDown ? 1 : 0);

      // Direct support for HTML range sliders under air drag
      if (this.activePointerDown && target instanceof HTMLInputElement && target.type === 'range') {
        const rect = target.getBoundingClientRect();
        if (rect.width > 0) {
          const ratio = Math.min(Math.max((x - rect.left) / rect.width, 0), 1);
          const min = parseFloat(target.min || '0');
          const max = parseFloat(target.max || '100');
          const step = parseFloat(target.step || '1');
          const rawVal = min + ratio * (max - min);
          const stepped = Math.round(rawVal / step) * step;
          const clamped = Math.min(Math.max(stepped, min), max);
          const nativeSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            'value'
          )?.set;
          if (nativeSetter) {
            nativeSetter.call(target, String(clamped));
            target.dispatchEvent(new Event('input', { bubbles: true }));
            target.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      }
    }
  }

  public pointerUp(x: number, y: number, shouldClick: boolean): void {
    const raw = document.elementFromPoint(x, y);
    const releaseTarget = this.findInteractiveElement(raw) ?? (raw as HTMLElement | null);
    const downTarget = this.activeTargetEl ?? releaseTarget;

    if (downTarget) {
      this.emitPointerEvent('pointerup', downTarget, x, y, 0);
      this.emitMouseEvent('mouseup', downTarget, x, y, 0);
    }

    if (shouldClick && releaseTarget) {
      // Handle range input click directly
      if (releaseTarget instanceof HTMLInputElement && releaseTarget.type === 'range') {
        this.pointerMove(x, y);
      } else {
        releaseTarget.click();
      }
    }

    this.activePointerDown = false;
    this.activeTargetEl = null;
  }

  public scrollAt(x: number, y: number, deltaY: number): void {
    let el = document.elementFromPoint(x, y);
    while (el && el !== document.body) {
      if (el instanceof HTMLElement) {
        const style = window.getComputedStyle(el);
        const canScrollY =
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight;
        if (canScrollY) {
          el.scrollTop += deltaY;
          return;
        }
      }
      el = el.parentElement;
    }

    // Fallback to main desktop scroll container if cursor is over header/hud
    const mainScroller = document.querySelector('[data-air-scroll-container="true"]');
    if (mainScroller instanceof HTMLElement) {
      mainScroller.scrollTop += deltaY;
    }
  }

  private emitPointerEvent(
    type: string,
    target: HTMLElement,
    clientX: number,
    clientY: number,
    buttons: number
  ): void {
    const evt = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      pointerId: 99,
      pointerType: 'touch',
      isPrimary: true,
      clientX,
      clientY,
      screenX: clientX,
      screenY: clientY,
      button: 0,
      buttons,
    });
    target.dispatchEvent(evt);
  }

  private emitMouseEvent(
    type: string,
    target: HTMLElement,
    clientX: number,
    clientY: number,
    buttons: number
  ): void {
    const evt = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX,
      clientY,
      screenX: clientX,
      screenY: clientY,
      button: 0,
      buttons,
    });
    target.dispatchEvent(evt);
  }
}

export const airPointer = new AirPointerController();
