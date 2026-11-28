export const MAX_PHRASE_LENGTH = 280;
export const MOODS = ["calm", "deep", "finish", "coop"] as const;
export const TIMES = [30, 120, 300] as const;

export type Mood = (typeof MOODS)[number];
export type TonightTime = (typeof TIMES)[number];
export type IntentSource = "llm" | "fallback";

export interface TonightIntent {
	mood: Mood;
	time: TonightTime;
	platforms: number[];
	source: IntentSource;
}

export const clampPhrase = (value: unknown): string | null => {
	if (typeof value !== "string") return null;
	const text = value.trim().replace(/\s+/g, " ");
	if (!text || text.length > MAX_PHRASE_LENGTH) return null;
	return text;
};

const asMood = (value: unknown): Mood | null =>
	value === "calm" || value === "deep" || value === "finish" || value === "coop" ? value : null;

const asTime = (value: unknown): TonightTime | null =>
	value === 30 || value === 120 || value === 300 ? value : null;

const asPlatforms = (value: unknown): number[] | null => {
	if (value == null) return [];
	if (!Array.isArray(value)) return null;
	if (value.length > 5) return null;
	const ids: number[] = [];
	for (const item of value) {
		if (typeof item !== "number" || !Number.isInteger(item) || item <= 0) return null;
		ids.push(item);
	}
	return ids;
};

export const extractJsonObject = (raw: string): unknown => {
	const trimmed = raw.trim();
	const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
	const candidate = (fenced?.[1] ?? trimmed).trim();
	const start = candidate.indexOf("{");
	const end = candidate.lastIndexOf("}");
	if (start < 0 || end <= start) throw new Error("no_json");
	return JSON.parse(candidate.slice(start, end + 1));
};

export const parseIntentPayload = (
	payload: unknown,
	source: IntentSource,
): TonightIntent | null => {
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
	const record = payload as Record<string, unknown>;
	const allowed = new Set(["mood", "time", "platforms", "source"]);
	for (const key of Object.keys(record)) {
		if (!allowed.has(key)) return null;
	}
	const mood = asMood(record.mood);
	const time = asTime(typeof record.time === "string" ? Number(record.time) : record.time);
	const platforms = asPlatforms(record.platforms);
	if (!mood || !time || !platforms) return null;
	return { mood, time, platforms, source };
};
