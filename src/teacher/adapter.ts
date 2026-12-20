import { parseTeacherTurnOutput } from "./schemas";
import type { CefrLevel, TeacherMode, TeacherTurnOutput } from "./types";

export interface TeacherTurnRequest {
  mode: TeacherMode;
  text: string;
  level: CefrLevel;
  accent: "en-US" | "en-GB";
  history?: Array<{ role: "learner" | "teacher"; text: string }>;
  durationSec?: number;
}
export type TeacherAdapterErrorCode = "EMPTY_TEXT" | "NETWORK_ERROR" | "TIMEOUT" | "INVALID_SCHEMA" | "SERVER_ERROR";
export type TeacherAdapterResponse =
  | { ok: true; data: TeacherTurnOutput; warnings: string[] }
  | { ok: false; code: TeacherAdapterErrorCode; messageAr: string; details?: unknown };

export class TeacherApiAdapter {
  constructor(private readonly endpointUrl="/api/tutor", private readonly timeoutMs=20000, private readonly fetchImpl: typeof fetch=fetch) {}
  async transcribeAudio(audio: Blob, durationSec = 0): Promise<
    | { ok: true; text: string; durationSec: number }
    | { ok: false; code: "EMPTY_AUDIO" | "NETWORK_ERROR" | "TIMEOUT" | "SERVER_ERROR"; messageAr: string }
  > {
    if (!audio || audio.size < 512) return {ok:false,code:"EMPTY_AUDIO",messageAr:"التسجيل قصير جدًا أو فارغ؛ سجّلي إجابتك مرة تانية."};
    if (audio.size > 5 * 1024 * 1024) return {ok:false,code:"SERVER_ERROR",messageAr:"التسجيل أكبر من الحد المسموح (5 ميجابايت)."};
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const mime = audio.type.split(";")[0] || "audio/webm";
      const response = await this.fetchImpl("/api/tutor/transcribe", {
        method: "POST",
        headers: {"Content-Type": mime, "X-Audio-Duration": String(Math.max(0, Math.min(120, durationSec)))},
        body: audio,
        signal: controller.signal,
      });
      if (!response.ok) return {ok:false,code:"SERVER_ERROR",messageAr:response.status===503?"خدمة تحويل الصوت لنص مش متفعّلة على السيرفر لسه.":"تعذر تحويل التسجيل لنص (رمز "+response.status+")."};
      const payload = await response.json() as {text?:unknown;durationSec?:unknown};
      if (typeof payload.text !== "string" || !payload.text.trim()) return {ok:false,code:"SERVER_ERROR",messageAr:"لم يتم التعرف على كلام واضح في التسجيل."};
      return {ok:true,text:payload.text.trim(),durationSec:Number(payload.durationSec)||durationSec};
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "AbortError";
      return {ok:false,code:timedOut?"TIMEOUT":"NETWORK_ERROR",messageAr:timedOut?"تحويل التسجيل استغرق وقتًا طويلًا؛ جرّبي تسجيلًا أقصر.":"حصلت مشكلة في الاتصال بخدمة تحويل الصوت."};
    } finally { clearTimeout(timer); }
  }

  async submitTextTurn(req: TeacherTurnRequest): Promise<TeacherAdapterResponse> {
    if (!req.text.trim()) return {ok:false,code:"EMPTY_TEXT",messageAr:"اكتبي أو قولي إجابة الأول."};
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),this.timeoutMs);
    try {
      const response=await this.fetchImpl(this.endpointUrl,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({mode:req.mode,text:req.text.trim(),level:req.level,accent:req.accent,history:(req.history??[]).slice(-6),durationSec:req.durationSec??0}),
        signal:controller.signal
      });
      if(!response.ok) return {ok:false,code:"SERVER_ERROR",messageAr:"تعذر الحصول على رد المدرّس (رمز "+response.status+").",details:{status:response.status}};
      const parsed=parseTeacherTurnOutput(await response.json());
      if(!parsed.success) return {ok:false,code:"INVALID_SCHEMA",messageAr:"رد المدرّس وصل بصيغة غير صحيحة، فوقفنا عرضه لحماية بيانات التقدم.",details:parsed.error.flatten()};
      const warnings:string[]=[];
      if(parsed.data.pronunciation.assessmentBasis==="transcript_heuristic_fallback") warnings.push("التقييم الحالي من النص فقط، وليس تحليلًا صوتيًا للنطق.");
      if(parsed.data.pronunciation.confidence<0.6) warnings.push("ثقة التقييم منخفضة؛ لا تعتمدي على الدرجة وحدها.");
      return {ok:true,data:parsed.data,warnings};
    } catch(error) {
      const timedOut=error instanceof Error&&error.name==="AbortError";
      return {ok:false,code:timedOut?"TIMEOUT":"NETWORK_ERROR",messageAr:timedOut?"المدرّس اتأخر في الرد. جرّبي مرة تانية.":"حصلت مشكلة في الاتصال بخدمة المدرّس.",details:error instanceof Error?error.message:String(error)};
    } finally { clearTimeout(timer); }
  }
}

/** Deterministic local adapter for UI and contract tests; it never pretends to score audio. */
export class MockTeacherAdapter {
  async submitTextTurn(req:TeacherTurnRequest):Promise<TeacherAdapterResponse>{
    if(!req.text.trim())return {ok:false,code:"EMPTY_TEXT",messageAr:"اكتبي إجابتك الأول."};
    const text=req.text.trim();
    const prompt=req.mode==="conference_simulator"?"What evidence would make your proposal more convincing?":"Could you give one example to explain your point?";
    const output:TeacherTurnOutput={
      sessionId:"mock-session",mode:req.mode,
      transcript:{rawText:text,language:"en",durationSec:0},
      correction:{isNatural:true,correctedText:text,errors:[],repeatPrompt:prompt},
      pronunciation:{overallScore:0,stressScore:0,intonationScore:0,connectedSpeechScore:0,confidence:0,assessmentBasis:"transcript_heuristic_fallback",feedback:{shouldRetry:false,retryTarget:"",howToImproveAr:"ده اختبار تجريبي للنص فقط؛ مفيش تسجيل صوتي اتقاس."},phonemeFlags:[]},
      nextPrompt:{text:prompt,difficultyLevel:req.level,audioUrl:null},
      progressDelta:{estimatedLevel:req.level,c1ReadinessPercent:0,weakSkills:["speaking fluency","pronunciation assessment"]}
    };
    const parsed=parseTeacherTurnOutput(output);
    return parsed.success?{ok:true,data:parsed.data,warnings:["Mock mode: no live AI or acoustic analysis was used."]}:{ok:false,code:"INVALID_SCHEMA",messageAr:"بيانات الاختبار التجريبي غير مطابقة للعقد.",details:parsed.error.flatten()};
  }
}
