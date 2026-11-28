import type { Mood, TonightIntent, TonightTime } from "./intentSchema";

const has = (text: string, pattern: RegExp) => pattern.test(text);

export const inferIntentFallback = (phrase: string): TonightIntent => {
	const text = phrase.toLowerCase();

	let mood: Mood = "finish";
	if (has(text, /coop|co-op|кооп|вдвоём|вдвоем|с\s+другом|с\s+кем|вместе|local\s+multi|multiplayer/)) {
		mood = "coop";
	} else if (has(text, /calm|relax|chill|спокой|выдох|уют|relaxing|атмосфер|peaceful|cozy/)) {
		mood = "calm";
	} else if (has(text, /deep|story|rpg|погруж|провалит|сюжет|атмосферн.*долг|open.?world|длинн/)) {
		mood = "deep";
	} else if (has(text, /finish|short|закрыть|коротк|закончить|до\s+титров|one.?shot|быстр/)) {
		mood = "finish";
	}

	let time: TonightTime = 120;
	if (has(text, /\b30\b|полчаса|half.?hour|пятнадцать|15\s*мин|быстро|короткая\s+сессия/)) {
		time = 30;
	} else if (has(text, /весь\s+вечер|all\s+evening|три\s+час|3\s*час|300|надолго|долг(о|ая\s+сессия)/)) {
		time = 300;
	} else if (has(text, /пар[ауи]\s+час|couple|два\s+час|2\s*час|час\s+два|120/)) {
		time = 120;
	}

	const platforms: number[] = [];
	if (has(text, /playstation|ps5|ps4|\bps\b|плейстейш/)) platforms.push(187);
	else if (has(text, /xbox|series\s*x|серис/)) platforms.push(186);
	else if (has(text, /switch|nintendo|свитч/)) platforms.push(7);
	else if (has(text, /steam\s*deck|дек/)) platforms.push(4);
	else if (has(text, /\bpc\b|компьютер|пк|steam\b/)) platforms.push(4);

	return { mood, time, platforms, source: "fallback" };
};
