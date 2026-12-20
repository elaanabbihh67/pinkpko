export type TeacherMode =
  | "conversation"
  | "pronunciation_coach"
  | "smart_shadowing"
  | "conference_simulator"
  | "instant_correction"
  | "c1_progress";

export type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export type AssessmentBasis =
  | "acoustic_phoneme_analysis"
  | "forced_alignment_prosody"
  | "transcript_heuristic_fallback";

export interface PronunciationResult {
  overallScore: number;
  stressScore: number;
  intonationScore: number;
  connectedSpeechScore: number;
  confidence: number; // 0 to 1
  assessmentBasis: AssessmentBasis;
  feedback: {
    shouldRetry: boolean;
    retryTarget: string;
    howToImproveAr: string;
  };
  phonemeFlags: Array<{
    word: string;
    issue: string;
    tipAr: string;
  }>;
}

export interface TeacherTurnOutput {
  sessionId: string;
  mode: TeacherMode;
  transcript: {
    rawText: string;
    language: "en";
    durationSec: number;
  };
  correction: {
    isNatural: boolean;
    correctedText: string;
    errors: Array<{
      type: "grammar" | "vocabulary" | "collocation" | "register";
      span: string;
      reasonAr: string;
      betterPhrasing: string;
    }>;
    repeatPrompt: string;
  };
  pronunciation: PronunciationResult;
  nextPrompt: {
    text: string;
    difficultyLevel: CefrLevel;
    audioUrl: string | null;
  };
  progressDelta: {
    estimatedLevel: CefrLevel;
    c1ReadinessPercent: number;
    weakSkills: string[];
  };
}
