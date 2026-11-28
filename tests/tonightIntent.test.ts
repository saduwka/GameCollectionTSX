import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inferIntentFallback } from "../workers/rawg-proxy/src/tonight/intentFallback.ts";
import {
	handleTonightIntent,
	resolveTonightIntent,
} from "../workers/rawg-proxy/src/tonight/handleIntent.ts";
import {
	clampPhrase,
	extractJsonObject,
	parseIntentPayload,
} from "../workers/rawg-proxy/src/tonight/intentSchema.ts";

describe("tonight intent schema", () => {
	it("clamps and rejects empty or oversized phrases", () => {
		assert.equal(clampPhrase("  calm night  "), "calm night");
		assert.equal(clampPhrase(""), null);
		assert.equal(clampPhrase("x".repeat(281)), null);
	});

	it("parses valid llm json and rejects extra fields", () => {
		assert.deepEqual(
			parseIntentPayload({ mood: "calm", time: 30, platforms: [4] }, "llm"),
			{ mood: "calm", time: 30, platforms: [4], source: "llm" },
		);
		assert.equal(parseIntentPayload({ mood: "calm", time: 30, platforms: [], finishHours: 2 }, "llm"), null);
		assert.equal(parseIntentPayload({ mood: "sleepy", time: 30, platforms: [] }, "llm"), null);
	});

	it("extracts json from fenced model output", () => {
		const payload = extractJsonObject('```json\n{"mood":"coop","time":120,"platforms":[]}\n```');
		assert.deepEqual(payload, { mood: "coop", time: 120, platforms: [] });
	});
});

describe("tonight intent fallback", () => {
	it("maps russian co-op short session", () => {
		const intent = inferIntentFallback("спокойный кооп на полчаса на пк");
		assert.equal(intent.mood, "coop");
		assert.equal(intent.time, 30);
		assert.deepEqual(intent.platforms, [4]);
		assert.equal(intent.source, "fallback");
	});

	it("maps deep long evening", () => {
		const intent = inferIntentFallback("хочу провалиться в сюжет на весь вечер");
		assert.equal(intent.mood, "deep");
		assert.equal(intent.time, 300);
	});
});

describe("tonight intent handler", () => {
	it("returns fallback when model is unavailable", async () => {
		const intent = await resolveTonightIntent("короткая сессия закрыть что-то", {});
		assert.equal(intent.source, "fallback");
		assert.equal(intent.mood, "finish");
		assert.equal(intent.time, 30);
	});

	it("uses llm json when OpenAI-compatible endpoint answers", async () => {
		const previous = globalThis.fetch;
		globalThis.fetch = (async () =>
			new Response(
				JSON.stringify({
					choices: [{ message: { content: '{"mood":"calm","time":120,"platforms":[7]}' } }],
				}),
				{ status: 200 },
			)) as typeof fetch;
		try {
			const intent = await resolveTonightIntent("quiet switch evening", {
				LLM_BASE_URL: "http://127.0.0.1:9/v1",
				LLM_MODEL: "mock",
			});
			assert.deepEqual(intent, { mood: "calm", time: 120, platforms: [7], source: "llm" });
		} finally {
			globalThis.fetch = previous;
		}
	});

	it("retries once on invalid json then falls back", async () => {
		let calls = 0;
		const previous = globalThis.fetch;
		globalThis.fetch = (async () => {
			calls += 1;
			return new Response(JSON.stringify({ choices: [{ message: { content: "not-json" } }] }), {
				status: 200,
			});
		}) as typeof fetch;
		try {
			const intent = await resolveTonightIntent("co-op with a friend", {
				LLM_BASE_URL: "http://127.0.0.1:9/v1",
			});
			assert.equal(calls, 2);
			assert.equal(intent.source, "fallback");
			assert.equal(intent.mood, "coop");
		} finally {
			globalThis.fetch = previous;
		}
	});

	it("rejects bad request bodies", async () => {
		const missing = await handleTonightIntent(
			new Request("https://example.test/tonight/intent", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ text: "" }),
			}),
			{},
		);
		assert.equal(missing.status, 400);
	});
});
