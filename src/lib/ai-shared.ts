export const AI_FIELDS = [
  ["common_name", "Possible common name"],
  ["scientific_name", "Scientific name"],
  ["variety", "Possible variety"],
  ["description", "Visible characteristics"],
  ["regions", "Global growing regions"],
  ["kenya_regions", "Kenya and local guidance"],
  ["climate", "Temperature, climate and altitude"],
  ["soil", "Soil and pH"],
  ["water", "Rainfall and water"],
  ["cultivation", "Growing, nutrition and harvest"],
  ["uses", "Uses, common pests and diseases"],
  ["visible_damage", "Visible health and possible causes"],
  ["next_steps", "Suggested next steps"],
  ["uncertainty", "Uncertainty and additional photos"],
] as const;
export type AIField = typeof AI_FIELDS[number][0];
export type AIAnalysis = Record<AIField, string>;
export const AI_GROUPS: { title: string; fields: AIField[] }[] = [
  { title: "What the image may show", fields: ["common_name", "scientific_name", "variety", "description", "visible_damage", "uncertainty"] },
  { title: "General guidance, subject to identification", fields: ["regions", "climate", "soil", "water", "cultivation", "uses"] },
  { title: "Kenya and location-specific guidance", fields: ["kenya_regions"] },
  { title: "Recommended next steps", fields: ["next_steps"] },
];
/** The same 14 text keys are accepted by the existing farmer-history database. */
export function isAIAnalysis(value: unknown): value is AIAnalysis {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).length === AI_FIELDS.length &&
    AI_FIELDS.every(([key]) => typeof record[key] === "string" && (record[key] as string).length <= 3000) &&
    ["common_name", "description", "uncertainty"].some((key) => (record[key] as string).trim().length > 0);
}
export const MAX_AI_IMAGE_BYTES = 4 * 1024 * 1024;
