import apiClient from "../apiClient";
import type { Mood, TonightTime } from "./tonightScore";

export type TonightIntentSource = "llm" | "fallback";

export interface TonightIntentResult {
	mood: Mood;
	time: TonightTime;
	platforms: number[];
	source: TonightIntentSource;
}

export const fetchTonightIntent = async (text: string): Promise<TonightIntentResult> => {
	const { data } = await apiClient.post<TonightIntentResult>("/tonight/intent", { text }, {
		timeout: 20_000,
	});
	return data;
};
