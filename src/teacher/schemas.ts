import { z } from "zod";

export const TeacherModeSchema = z.enum([
  "conversation",
  "pronunciation_coach",
  "smart_shadowing",
  "conference_simulator",
  "instant_correction",
  "c1_progress",
]);

export const CefrLevelSchema = z.enum(["A1", "A2", "B1", "B2", "C1"]);

export const AssessmentBasisSchema = z.enum([
  "acoustic_phoneme_analysis",
  "forced_alignment_prosody",
  "transcript_heuristic_fallback",
]);

export const PronunciationResultSchema = z.object({
  overallScore: z.number().min(0).max(100),
  stressScore: z.number().min(0).max(100),
  intonationScore: z.number().min(0).max(100),
  connectedSpeechScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  assessmentBasis: AssessmentBasisSchema,
  feedback: z.object({
    shouldRetry: z.boolean(),
    retryTarget: z.string(),
    howToImproveAr: z.string(),
  }),
  phonemeFlags: z.array(
    z.object({
      word: z.string(),
      issue: z.string(),
      tipAr: z.string(),
    })
  ),
});

export const TeacherTurnOutputSchema = z.object({
  sessionId: z.string().min(1),
  mode: TeacherModeSchema,
  transcript: z.object({
    rawText: z.string(),
    language: z.literal("en"),
    durationSec: z.number().min(0),
  }),
  correction: z.object({
    isNatural: z.boolean(),
    correctedText: z.string(),
    errors: z.array(
      z.object({
        type: z.enum(["grammar", "vocabulary", "collocation", "register"]),
        span: z.string(),
        reasonAr: z.string(),
        betterPhrasing: z.string(),
      })
    ),
    repeatPrompt: z.string(),
  }),
  pronunciation: PronunciationResultSchema,
  nextPrompt: z.object({
    text: z.string(),
    difficultyLevel: CefrLevelSchema,
    audioUrl: z.union([z.string().url(), z.string().startsWith("/")]).nullable(),
  }),
  progressDelta: z.object({
    estimatedLevel: CefrLevelSchema,
    c1ReadinessPercent: z.number().min(0).max(100),
    weakSkills: z.array(z.string()),
  }),
});

export function parseTeacherTurnOutput(payload: unknown) {
  return TeacherTurnOutputSchema.safeParse(payload);
}
