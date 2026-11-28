import { inferIntentFallback } from "./intentFallback";
import {
	clampPhrase,
	extractJsonObject,
	parseIntentPayload,
	type TonightIntent,
} from "./intentSchema";

const DEFAULT_MODEL = "@cf/qwen/qwen3.8-27b";
const LOCAL_MODEL = "qwen3.5-coder";
const TIMEOUT_MS = 12_000;

export interface IntentEnv {
	AI?: Ai;
	LLM_BASE_URL?: string;
	LLM_API_KEY?: string;
	LLM_MODEL?: string;
}

const SYSTEM_PROMPT = [
	"Map a user's evening gaming wish into JSON only.",
	'Schema: {"mood":"calm"|"deep"|"finish"|"coop","time":30|120|300,"platforms":number[]}',
	"If the wish mentions co-op, coop, кооп, вдвоём, вместе, or with a friend, mood MUST be coop even if it also sounds calm.",
	"mood calm = solo unwind; deep = long story immersion; finish = short completable solo session; coop = play with someone.",
	"time is minutes available: 30, 120, or 300. полчаса/half hour => 30; pair of hours => 120; all evening => 300.",
	"platforms are optional RAWG ids only from this set: pc/ПК/computer/steam deck => 4; ps5 => 187; ps4 => 18; xbox => 186; switch => 7. Never use 1. Use [] if unspecified.",
	"Do not invent games. Output one JSON object, no markdown, no extra keys.",
].join(" ");

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

const buildMessages = (phrase: string): ChatMessage[] => [
	{ role: "system", content: SYSTEM_PROMPT },
	{ role: "user", content: phrase },
];

const contentFromOpenAi = (payload: unknown): string | null => {
	if (!payload || typeof payload !== "object") return null;
	const choice = (payload as { choices?: { message?: { content?: unknown } }[] }).choices?.[0];
	const content = choice?.message?.content;
	return typeof content === "string" ? content : null;
};

const contentFromWorkersAi = (payload: unknown): string | null => {
	if (typeof payload === "string") return payload;
	if (!payload || typeof payload !== "object") return null;
	const record = payload as { response?: unknown; result?: { response?: unknown } };
	if (typeof record.response === "string") return record.response;
	if (typeof record.result?.response === "string") return record.result.response;
	return contentFromOpenAi(payload);
};

const callOpenAiCompat = async (env: IntentEnv, phrase: string): Promise<string> => {
	const base = (env.LLM_BASE_URL ?? "").replace(/\/$/, "");
	const model = env.LLM_MODEL?.trim() || LOCAL_MODEL;
	const headers: Record<string, string> = { "Content-Type": "application/json" };
	if (env.LLM_API_KEY) headers.Authorization = `Bearer ${env.LLM_API_KEY}`;
	const response = await fetch(`${base}/chat/completions`, {
		method: "POST",
		headers,
		body: JSON.stringify({
			model,
			messages: buildMessages(phrase),
			temperature: 0.1,
			max_tokens: 120,
		}),
		signal: AbortSignal.timeout(TIMEOUT_MS),
	});
	if (!response.ok) throw new Error(`llm_http_${response.status}`);
	const text = contentFromOpenAi(await response.json());
	if (!text) throw new Error("llm_empty");
	return text;
};

const callWorkersAi = async (env: IntentEnv, phrase: string): Promise<string> => {
	if (!env.AI) throw new Error("ai_missing");
	const model = env.LLM_MODEL?.trim() || DEFAULT_MODEL;
	const result = await env.AI.run(model as keyof AiModels, {
		messages: buildMessages(phrase),
		temperature: 0.1,
		max_tokens: 120,
	});
	const text = contentFromWorkersAi(result);
	if (!text) throw new Error("llm_empty");
	return text;
};

const intentFromModelText = (raw: string): TonightIntent | null => {
	try {
		return parseIntentPayload(extractJsonObject(raw), "llm");
	} catch {
		return null;
	}
};

export const resolveTonightIntent = async (
	phrase: string,
	env: IntentEnv,
): Promise<TonightIntent> => {
	const run = async () => {
		const raw = env.LLM_BASE_URL?.trim()
			? await callOpenAiCompat(env, phrase)
			: await callWorkersAi(env, phrase);
		const parsed = intentFromModelText(raw);
		if (!parsed) throw new Error("llm_invalid");
		return parsed;
	};

	try {
		return await run();
	} catch {
		try {
			return await run();
		} catch {
			return inferIntentFallback(phrase);
		}
	}
};

const json = (body: unknown, status: number) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});

export const handleTonightIntent = async (request: Request, env: IntentEnv): Promise<Response> => {
	if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return json({ error: "invalid_json" }, 400);
	}

	const phrase = clampPhrase((body as { text?: unknown })?.text);
	if (!phrase) return json({ error: "invalid_text" }, 400);

	const intent = await resolveTonightIntent(phrase, env);
	return json(intent, 200);
};
