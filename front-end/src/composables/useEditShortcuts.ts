import { onBeforeUnmount, onMounted } from 'vue';
import { useTrackStore } from '@stores/trackStore';

const TYPING_TAGS = ['INPUT', 'SELECT', 'TEXTAREA'];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return TYPING_TAGS.includes(target.tagName) || target.isContentEditable;
}

export function useEditShortcuts() {
  const trackStore = useTrackStore();

  function onKeydown(event: KeyboardEvent) {
    if (isTypingTarget(event.target)) return;
    if (document.querySelector('.modal-open')) return;

    const withModifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (withModifier && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) trackStore.redo();
      else trackStore.undo();
      return;
    }

    if (withModifier && key === 'y') {
      event.preventDefault();
      trackStore.redo();
      return;
    }

    if (withModifier || event.altKey) return;

    if (key === 's') {
      event.preventDefault();
      trackStore.splitAtPlayhead();
    } else if (key === 'delete' || key === 'backspace') {
      event.preventDefault();
      trackStore.deleteSelectedClip();
    }
  }

  onMounted(() => window.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
}
