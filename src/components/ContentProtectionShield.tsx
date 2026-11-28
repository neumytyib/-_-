import React, { useEffect } from 'react';

interface ContentProtectionShieldProps {
  active?: boolean;
  onBlockedCopy?: () => void;
}

export const ContentProtectionShield: React.FC<ContentProtectionShieldProps> = ({
  active = true,
  onBlockedCopy,
}) => {
  useEffect(() => {
    if (!active) return;

    const isEditableTarget = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : (target as Node | null)?.parentElement;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable;
    };

    const isInsideExcerptSelectable = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : (target as Node | null)?.parentElement;
      if (!el) return false;
      return Boolean(el.closest('.select-text'));
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      try {
        e.clipboardData?.setData('text/plain', '');
      } catch {
        // ignore
      }
      onBlockedCopy?.();
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const handleDragStart = (e: DragEvent) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };

    const handleSelectStart = (e: Event) => {
      if (isEditableTarget(e.target) || isInsideExcerptSelectable(e.target)) return;
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;
      const key = e.key.toLowerCase();

      // Block copy / cut / select-all / save / source shortcuts across the site
      if ((e.ctrlKey || e.metaKey) && ['c', 'x', 'a', 's', 'u'].includes(key)) {
        e.preventDefault();
        if (key === 'c' || key === 'x') {
          onBlockedCopy?.();
        }
      }
    };

    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('selectstart', handleSelectStart);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('dragstart', handleDragStart);
      document.removeEventListener('selectstart', handleSelectStart);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [active, onBlockedCopy]);

  return null;
};
