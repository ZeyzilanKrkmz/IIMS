/** POST /api/v1/assistant/query yanıtı (backend AssistantAnswerResponse ile birebir). */
export interface AssistantSource {
  id: string;
  label: string;
}

export type AssistantRefusalReason = "NO_SOURCE" | "OUT_OF_SCOPE";

export interface AssistantAnswer {
  answer: string;
  sources: AssistantSource[];
  refused: boolean;
  refusal_reason: AssistantRefusalReason | null;
  disclaimer: string;
  generator: string;
  corpus: string;
}
