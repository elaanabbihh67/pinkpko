import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync("web/teacher-adapter.js","utf8");
const context={AbortController,Blob,setTimeout,clearTimeout,fetch:globalThis.fetch,console};
vm.createContext(context);vm.runInContext(source,context);
const {MockTeacherAdapter,TeacherApiAdapter}=context.EnglishMapTeacherAdapter;
test("mock adapter returns honest text-only result",async()=>{
 const r=await new MockTeacherAdapter().submitTextTurn({mode:"smart_shadowing",text:"The proposal needs cooperation.",level:"B2",accent:"en-GB"});
 assert.equal(r.ok,true);assert.equal(r.data.pronunciation.assessmentBasis,"transcript_heuristic_fallback");assert.equal(r.data.pronunciation.confidence,0);assert.equal(r.data.pronunciation.overallScore,0);assert.ok(r.warnings.length);
});

test("audio transcription client sends a bounded recording and returns transcript",async()=>{
 let seen;
 const audio=new Blob([new Uint8Array(700)],{type:"audio/webm"});
 const adapter=new TeacherApiAdapter("/api/tutor",100,async(url,options)=>{seen={url,options};return {ok:true,json:async()=>({text:"A clear English sentence.",durationSec:8})}});
 const result=await adapter.transcribeAudio(audio,8);
 assert.equal(result.ok,true);assert.equal(result.text,"A clear English sentence.");assert.equal(seen.url,"/api/tutor/transcribe");assert.equal(seen.options.headers["Content-Type"],"audio/webm");
});
test("audio transcription client reports missing server binding clearly",async()=>{
 const adapter=new TeacherApiAdapter("/api/tutor",100,async()=>({ok:false,status:503}));
 const result=await adapter.transcribeAudio(new Blob([new Uint8Array(700)],{type:"audio/webm"}),2);
 assert.equal(result.ok,false);assert.match(result.messageAr,/مش متفعّلة/);
});

test("empty text is rejected before network",async()=>{
 const r=await new TeacherApiAdapter("/api/tutor",100,async()=>{throw Error("must not run")}).submitTextTurn({mode:"conversation",text:" ",level:"B1",accent:"en-US"});
 assert.equal(r.ok,false);assert.equal(r.code,"EMPTY_TEXT");
});
test("invalid server payload is blocked",async()=>{
 const r=await new TeacherApiAdapter("/api/tutor",100,async()=>({ok:true,json:async()=>({sessionId:"bad",mode:"conversation"})})).submitTextTurn({mode:"conversation",text:"Hello.",level:"B1",accent:"en-US"});
 assert.equal(r.ok,false);assert.equal(r.code,"INVALID_SCHEMA");
});
test("valid server payload passes",async()=>{
 const payload={sessionId:"test-session",mode:"conversation",transcript:{rawText:"Hello.",language:"en",durationSec:0},correction:{isNatural:true,correctedText:"Hello.",errors:[],repeatPrompt:"Say more."},pronunciation:{overallScore:0,stressScore:0,intonationScore:0,connectedSpeechScore:0,confidence:0,assessmentBasis:"transcript_heuristic_fallback",feedback:{shouldRetry:false,retryTarget:"",howToImproveAr:"Text only."},phonemeFlags:[]},nextPrompt:{text:"Say more.",difficultyLevel:"B1",audioUrl:null},progressDelta:{estimatedLevel:"B1",c1ReadinessPercent:0,weakSkills:[]}};
 const r=await new TeacherApiAdapter("/api/tutor",100,async()=>({ok:true,json:async()=>payload})).submitTextTurn({mode:"conversation",text:"Hello.",level:"B1",accent:"en-US"});
 assert.equal(r.ok,true);assert.equal(r.data.sessionId,"test-session");
});
