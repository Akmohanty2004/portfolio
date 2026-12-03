import { useEffect, useState } from "react";

export function TypewriterText({ words, isDayMode }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[idx % words.length];
    let pauseTimer;
    const timer = setTimeout(
      () => {
        if (!deleting) {
          const next = word.slice(0, text.length + 1);
          setText(next);
          if (next.length === word.length) {
            pauseTimer = setTimeout(() => setDeleting(true), 1400);
          }
        } else {
          const next = word.slice(0, text.length - 1);
          setText(next);
          if (next.length === 0) {
            setDeleting(false);
            setIdx((i) => i + 1);
          }
        }
      },
      deleting ? 40 : 68
    );

    return () => {
      clearTimeout(timer);
      if (pauseTimer) clearTimeout(pauseTimer);
    };
  }, [text, deleting, idx, words]);

  return (
    <span className={isDayMode ? "font-bold text-amber-200" : "font-bold text-sky-300"}>
      {text}
      <span className="caret-blink ml-0.5">|</span>
    </span>
  );
}
