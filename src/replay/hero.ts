// The recorded example game shown on the home page and in the docs (public/demo/hero.json).
// A 1v1 game. Regenerate with: ./conquest -s 19 --width 24 --height 24 --turns 200 test_bots/eco test_bots/rush
// (then rename the players to "Forge" and "Raiders" and minify the JSON).
import { useEffect, useState } from "react";
import { parseReplay, type Replay } from "./replay";

let cache: Promise<Replay> | null = null;

export function useHeroReplay(): Replay | null {
  const [r, setR] = useState<Replay | null>(null);
  useEffect(() => {
    let live = true;
    cache ??= fetch("/demo/hero.json").then((res) => res.text()).then(parseReplay);
    cache.then((x) => live && setR(x)).catch(() => { cache = null; });
    return () => { live = false; };
  }, []);
  return r;
}
