import { useEffect, useRef, useState } from 'react';

const hasFiles = (e) => [...(e.dataTransfer?.types ?? [])].includes('Files');
const busy = () => Boolean(document.querySelector('.ui-dialog'));

/** Files dropped anywhere on the page or pasted. onFiles(files, point?) gets viewport pixels for a drop. */
export function usePhotoDrops(onFiles) {
  const [over, setOver] = useState(false);
  const handle = useRef();
  handle.current = onFiles;

  useEffect(() => {
    const onDragOver = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); // or the browser would leave the app to show the file
      e.dataTransfer.dropEffect = busy() ? 'none' : 'copy';
      setOver(!busy());
    };
    const onDragLeave = (e) => !e.relatedTarget && setOver(false);
    const onDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setOver(false);
      if (!busy()) handle.current([...e.dataTransfer.files], { x: e.clientX, y: e.clientY });
    };
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.files ?? [])];
      if (!files.length || busy()) return;
      e.preventDefault();
      handle.current(files);
    };
    const events = { dragover: onDragOver, dragleave: onDragLeave, drop: onDrop, paste: onPaste };
    Object.entries(events).forEach(([name, fn]) => window.addEventListener(name, fn));
    return () => Object.entries(events).forEach(([name, fn]) => window.removeEventListener(name, fn));
  }, []);

  return over;
}
