import { useRef, useCallback, useState } from "react";

export function useVoice() {
  const [enabled, setEnabled] = useState(true);
  const lastSpoken = useRef({});

  // key + gap stop the same sentence from repeating again and again
  const speak = useCallback(
    (text, { key = text, gap = 4000, interrupt = false } = {}) => {
      if (!enabled || !("speechSynthesis" in window)) return;
      const now = Date.now();
      if (lastSpoken.current[key] && now - lastSpoken.current[key] < gap)
        return;
      lastSpoken.current[key] = now;
      if (interrupt) window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 1;
      window.speechSynthesis.speak(u);
    },
    [enabled],
  );

  const stop = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  return { speak, enabled, setEnabled, stop };
}