/* EnglishMap multi-mode C1 teacher. Browser-first; server AI is optional and never exposes keys. */
const teacherModes=[
 ["conversation","Conversation","محادثة"],
 ["pronunciation_coach","Pronunciation coach","مدرب النطق"],
 ["smart_shadowing","Smart shadowing","الشادونج"],
 ["conference_simulator","Conference simulator","محاكاة المؤتمرات"],
 ["instant_correction","Instant correction","تصحيح فوري"],
 ["c1_progress","C1 progress","متابعة C1"]
];
const teacherPrompts={
 conversation:["What topic have you been thinking about recently, and why does it matter?","Tell me about a decision you changed your mind about. What changed your perspective?","How would you explain a complex issue to someone new to the subject?"],
 pronunciation_coach:["The international community needs to work together to address this challenge.","I would like to distinguish between the immediate effects and the long-term consequences.","Although the proposal has clear advantages, its implementation requires careful planning."],
 smart_shadowing:["Thank you for raising that important point. I would like to add a different perspective.","The evidence suggests that a coordinated international response would be more effective.","We should consider not only what is politically possible, but also what is practically sustainable."],
 conference_simulator:["A delegate asks: How can your proposal be funded, and how would you measure its impact?","A journalist challenges your position: Is this policy likely to deepen existing inequalities?","A panel chair asks: What is the most urgent action the international community should take?"],
 instant_correction:["In my opinion, governments should invest more in education because it affect the whole society.","I am interested to discuss how technology can support international cooperation.","The main problem is not only the policy itself, but how countries implement it."],
 c1_progress:["Summarise a complex international issue, explain two competing perspectives, and defend your conclusion."]
};
let teacherMode="conversation",teacherLevel="B1",teacherAccent="en-US",teacherDraft="",teacherLast=null,teacherHistory=[],teacherBusy=false,teacherTranscript="";
const teacherState=()=>state.teacherProgress??={turns:0,byMode:{},recent:[],weakSkills:[],lastLevel:state.level||"B1"};
const teacherEsc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const teacherT=(a,b)=>t(a,b);
function teacherPrompt(){const a=teacherPrompts[teacherMode]||teacherPrompts.conversation;return a[teacherState().turns%a.length]}
function teacherArg(value){return "'"+String(value).replace(/\\/g,"\\\\").replace(/'/g,"\\'").replace(/\r?\n/g,"\\n")+"'"}
function teacherSpeak(text,rate=1){if(!("speechSynthesis"in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=teacherAccent;u.rate=rate;const v=speechSynthesis.getVoices().find(x=>x.lang===teacherAccent)||speechSynthesis.getVoices().find(x=>x.lang.startsWith(teacherAccent.slice(0,2)));if(v)u.voice=v;speechSynthesis.speak(u)}
function teacherStatus(en,ar){const el=document.querySelector("#teacherStatus");if(el)el.textContent=t(en,ar)}
function teacherListen(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){teacherStatus("Speech recognition is unavailable. Type your answer instead.","التعرف على الكلام غير متاح؛ اكتبي إجابتك.");return}
 const r=new SR();r.lang=teacherAccent;r.interimResults=true;r.continuous=false;teacherTranscript="";
 teacherStatus("Listening… speak naturally in English.","بسمعك… اتكلمي بالإنجليزي.");
 r.onresult=e=>{teacherTranscript=Array.from(e.results).map(x=>x[0].transcript).join(" ");const el=document.querySelector("#teacherDraft");if(el){el.value=teacherTranscript;teacherDraft=teacherTranscript}};
 r.onerror=()=>teacherStatus("I could not recognise that clearly. Try again or type it.","لم أتعرف على الكلام بوضوح؛ حاولي تاني أو اكتبي.");
 r.onend=()=>{if(teacherTranscript)teacherStatus("Transcript ready. Review it, then submit.","النص جاهز؛ راجعيه وبعدها ابعتيه.")};
 try{r.start()}catch{teacherStatus("Microphone could not start.","تعذر تشغيل الميكروفون.")}
}

let teacherRecorder=null,teacherRecorderStream=null,teacherAudioChunks=[],teacherRecordStartedAt=0,teacherRecordLimitTimer=null;
async function teacherRecordAudio(){
 if(teacherRecorder&&teacherRecorder.state==="recording"){teacherRecorder.stop();return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){teacherStatus("Audio recording is not supported here. Use browser dictation or type your answer.","تسجيل الصوت غير مدعوم هنا؛ استخدمي الإملاء من المتصفح أو اكتبي إجابتك.");return}
 try{
  teacherRecorderStream=await navigator.mediaDevices.getUserMedia({audio:true});
  const mime=MediaRecorder.isTypeSupported("audio/webm;codecs=opus")?"audio/webm;codecs=opus":MediaRecorder.isTypeSupported("audio/webm")?"audio/webm":"";
  teacherRecorder=new MediaRecorder(teacherRecorderStream,mime?{mimeType:mime}:{});
  teacherAudioChunks=[];teacherRecordStartedAt=Date.now();
  teacherRecorder.ondataavailable=e=>{if(e.data&&e.data.size)teacherAudioChunks.push(e.data)};
  teacherRecorder.onerror=()=>teacherStatus("Recording failed. Check microphone permission and try again.","فشل التسجيل؛ راجعي إذن الميكروفون وحاولي تاني.");
  teacherRecorder.onstop=async()=>{
   clearTimeout(teacherRecordLimitTimer);teacherRecordLimitTimer=null;
   const duration=(Date.now()-teacherRecordStartedAt)/1000;
   teacherRecorderStream?.getTracks().forEach(track=>track.stop());teacherRecorderStream=null;
   const blob=new Blob(teacherAudioChunks,{type:teacherRecorder?.mimeType||"audio/webm"});
   teacherRecorder=null;teacherAudioChunks=[];
   const btn=document.querySelector("#teacherRecordBtn");if(btn)btn.textContent=t("Record for AI transcription","سجّلي لتحويل الصوت لنص");
   const Adapter=window.EnglishMapTeacherAdapter?.TeacherApiAdapter;
   if(!Adapter){teacherStatus("Audio adapter is not loaded. Use browser dictation for now.","ملف تحويل الصوت مش جاهز؛ استخدمي الإملاء من المتصفح مؤقتًا.");return}
   teacherStatus("Transcribing your recording…","بحوّل التسجيل لنص…");
   const result=await new Adapter("/api/tutor",25000).transcribeAudio(blob,duration);
   if(!result.ok){teacherStatus(result.messageAr,result.messageAr);return}
   teacherDraft=result.text;
   const input=document.querySelector("#teacherDraft");if(input)input.value=result.text;
   teacherStatus("Transcript ready. Review the text, then send it for feedback.","النص جاهز. راجعيه وبعدها ابعتيه للتصحيح.");
  };
  teacherRecorder.start(250);
  teacherRecordLimitTimer=setTimeout(()=>{if(teacherRecorder&&teacherRecorder.state==="recording"){teacherStatus("Two-minute limit reached. Transcribing…","وصلنا للحد الأقصى دقيقتين؛ جاري تحويل التسجيل.");teacherRecorder.stop()}},120000);
  const btn=document.querySelector("#teacherRecordBtn");if(btn)btn.textContent=t("Stop recording","إيقاف التسجيل");
  teacherStatus("Recording up to two minutes. Click Stop when finished. The recording is sent for transcription only after you stop.","التسجيل بحد أقصى دقيقتين. اضغطي إيقاف عند الانتهاء. التسجيل مش هيتبعت للتحويل إلا بعد الإيقاف.");
 }catch(error){
  teacherRecorderStream?.getTracks().forEach(track=>track.stop());teacherRecorderStream=null;
  teacherStatus("Microphone permission was not granted or recording could not start.","لم يتم منح إذن الميكروفون أو تعذر بدء التسجيل.");
 }
}
function teacherValidate(x){
 const levels=["A1","A2","B1","B2","C1"],modes=teacherModes.map(x=>x[0]),bases=["acoustic_phoneme_analysis","forced_alignment_prosody","transcript_heuristic_fallback"];
 if(!x||typeof x!=="object"||typeof x.sessionId!=="string"||!modes.includes(x.mode))return false;
 if(!x.transcript||typeof x.transcript.rawText!=="string"||x.transcript.language!=="en"||!Number.isFinite(x.transcript.durationSec)||x.transcript.durationSec<0)return false;
 if(!x.correction||typeof x.correction.isNatural!=="boolean"||typeof x.correction.correctedText!=="string"||!Array.isArray(x.correction.errors)||typeof x.correction.repeatPrompt!=="string")return false;
 const p=x.pronunciation;if(!p||!["overallScore","stressScore","intonationScore","connectedSpeechScore"].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=100)||!Number.isFinite(p.confidence)||p.confidence<0||p.confidence>1||!bases.includes(p.assessmentBasis)||!p.feedback||typeof p.feedback.shouldRetry!=="boolean"||typeof p.feedback.retryTarget!=="string"||typeof p.feedback.howToImproveAr!=="string"||!Array.isArray(p.phonemeFlags))return false;
 if(!x.nextPrompt||typeof x.nextPrompt.text!=="string"||!levels.includes(x.nextPrompt.difficultyLevel)||!(x.nextPrompt.audioUrl===null||typeof x.nextPrompt.audioUrl==="string"))return false;
 return !!x.progressDelta&&levels.includes(x.progressDelta.estimatedLevel)&&Number.isFinite(x.progressDelta.c1ReadinessPercent)&&x.progressDelta.c1ReadinessPercent>=0&&x.progressDelta.c1ReadinessPercent<=100&&Array.isArray(x.progressDelta.weakSkills)
}
function teacherFallback(text,mode){
 const checked=typeof inspectEnglish==="function"?inspectEnglish(text):{out:text,notes:[]},clean=checked.out;
 const errors=checked.notes.map(note=>({type:"grammar",span:text,reasonAr:note,betterPhrasing:clean}));
 const prompts={conversation:"Could you give a specific example to support your point?",pronunciation_coach:"Listen to the model once more, then repeat the sentence at a comfortable pace.",smart_shadowing:"Repeat the sentence again, paying attention to stressed words and linking.",conference_simulator:"What evidence or practical example would strengthen your response?",instant_correction:"Try saying the improved sentence again, then add one supporting reason.",c1_progress:"Summarise the same issue in a more precise and balanced way."};
 return {sessionId:"local-"+Date.now(),mode:mode,transcript:{rawText:text,language:"en",durationSec:0},correction:{isNatural:clean===text&&errors.length===0,correctedText:clean,errors:errors,repeatPrompt:prompts[mode]||prompts.conversation},pronunciation:{overallScore:0,stressScore:0,intonationScore:0,connectedSpeechScore:0,confidence:0,assessmentBasis:"transcript_heuristic_fallback",feedback:{shouldRetry:false,retryTarget:"",howToImproveAr:"لم يتم تحليل الصوت؛ مقارنة النص وحدها لا تقيس النطق أو اللكنة."},phonemeFlags:[]},nextPrompt:{text:prompts[mode]||prompts.conversation,difficultyLevel:teacherLevel,audioUrl:null},progressDelta:{estimatedLevel:teacherLevel,c1ReadinessPercent:0,weakSkills:["pronunciation assessment","spontaneous speaking"]}}
}
async function teacherRequest(text,mode){
 try{
  const Adapter=window.EnglishMapTeacherAdapter?.TeacherApiAdapter;
  if(Adapter){
   const result=await new Adapter("/api/tutor",20000).submitTextTurn({mode:mode,text:text,level:teacherLevel,accent:teacherAccent,history:teacherHistory.slice(-6)});
   if(result.ok)return result.data;
   teacherStatus("Online teacher unavailable; using local practice.","المدرس المتصل غير متاح؛ هنستخدم التدريب المحلي.");
  }
 }catch{}
 if(window.LanguageModel){
  try{if(await LanguageModel.availability()==="available"){
   const model=await LanguageModel.create();
   try{
    const prompt="Return ONLY JSON matching the teacher turn schema. mode="+mode+". Learner text="+JSON.stringify(text)+". Correct grammar, vocabulary, collocations and register. Explain errors in Egyptian Arabic. Ask one useful follow-up. CRITICAL: input is text only, so pronunciation must have all scores 0, confidence 0, assessmentBasis transcript_heuristic_fallback, empty phonemeFlags, and feedback explaining that acoustic pronunciation was not measured. Use difficulty "+teacherLevel+".";
    const raw=await model.prompt(prompt),parsed=JSON.parse(raw);if(teacherValidate(parsed))return parsed;
   }finally{model.destroy?.()}
  }}catch{}
 }
 return teacherFallback(text,mode)
}
async function teacherSubmit(){
 const text=(document.querySelector("#teacherDraft")?.value||teacherDraft).trim();if(!text||teacherBusy)return;
 teacherDraft=text;teacherBusy=true;teacherStatus("Analysing your response…","بحلل إجابتك…");
 try{
  const result=await teacherRequest(text,teacherMode);teacherLast=result;const p=teacherState();
  p.turns++;p.byMode[teacherMode]=(p.byMode[teacherMode]||0)+1;p.lastLevel=result.progressDelta.estimatedLevel;
  p.weakSkills=[...new Set([...(p.weakSkills||[]),...result.progressDelta.weakSkills])].slice(0,8);
  p.recent=[{mode:teacherMode,text:text,corrected:result.correction.correctedText,at:Date.now(),basis:result.pronunciation.assessmentBasis},...(p.recent||[])].slice(0,20);
  teacherHistory.push({role:"learner",text:text},{role:"teacher",text:result.nextPrompt.text});teacherHistory=teacherHistory.slice(-12);save();teacherBusy=false;render();
 }finally{teacherBusy=false}
}
function teacherChangeMode(mode){if(!teacherModes.some(x=>x[0]===mode))return;teacherMode=mode;teacherDraft="";teacherLast=null;render()}
function teacherPage(){
 const p=teacherState(),prompt=teacherPrompt(),r=teacherLast,target=["smart_shadowing","pronunciation_coach","conference_simulator"].includes(teacherMode)?prompt:"";
 const tabs=teacherModes.map(x=>'<button class="chip '+(teacherMode===x[0]?"primary":"")+'" onclick="teacherChangeMode(\''+x[0]+'\')">'+t(x[1],x[2])+"</button>").join("");
 const fallback=r&&r.pronunciation.assessmentBasis==="transcript_heuristic_fallback";
 let html='<section class="teacher-shell paper stack"><div class="teacher-hero"><div><span class="label">ENGLISHMAP · C1 SPEAKING LAB</span><h2>'+t("Your personal English teacher","مدرّسك الشخصي للإنجليزي")+'</h2><p>'+t("Speak, get precise feedback, repeat, and build confidence for international discussions.","اتكلمي وخدي تصحيح واضح وكرري لحد ما تبني ثقة للنقاشات الدولية")+'</p></div><div class="teacher-stats"><b>'+p.turns+'</b><small>'+t("practice turns","محاولات تدريب")+'</small><b>'+teacherEsc(p.lastLevel||teacherLevel)+'</b><small>'+t("last estimate · not certified","آخر تقدير · مش شهادة")+'</small></div></div><div class="teacher-tabs">'+tabs+'</div><div class="teacher-card stack"><div class="row between"><span class="level">'+teacherLevel+'</span><label>'+t("Target level","المستوى المستهدف")+' <select onchange="teacherLevel=this.value;render()">'+["A1","A2","B1","B2","C1"].map(x=>'<option '+(x===teacherLevel?"selected":"")+'>'+x+"</option>").join("")+'</select></label></div><label>'+t("Voice model","نموذج اللكنة")+' <select onchange="teacherAccent=this.value"><option value="en-US" '+(teacherAccent==="en-US"?"selected":"")+'>American English</option><option value="en-GB" '+(teacherAccent==="en-GB"?"selected":"")+'>British English</option></select></label>';
 html+='<div class="teacher-prompt"><small>'+t(target?"Your speaking challenge":"Conversation starter",target?"تحدي الكلام":"بداية المحادثة")+'</small><p dir="ltr">'+teacherEsc(target||prompt)+'</p><div class="row"><button onclick="teacherSpeak('+teacherArg(target||prompt)+')">'+t("Listen to model","اسمعي النموذج")+'</button><button onclick="teacherSpeak('+JSON.stringify(target||prompt)+',.78)">'+t("Slow model","اسمعي ببطء")+'</button></div></div><textarea id="teacherDraft" dir="ltr" rows="4" maxlength="1800" placeholder="'+t("Speak or type your answer…","اتكلمي أو اكتبي إجابتك…")+'" oninput="teacherDraft=this.value">'+teacherEsc(teacherDraft)+'</textarea><div class="row"><button class="primary" id="teacherRecordBtn" onclick="teacherRecordAudio()">🎙 '+t("Record for AI transcription","سجّلي لتحويل الصوت لنص")+'</button><button onclick="teacherListen()">'+t("Browser dictation","إملاء المتصفح")+'</button><button onclick="teacherSubmit()" '+(teacherBusy?"disabled":"")+'>'+t("Send for feedback","ابعتي للتصحيح")+'</button><button class="chip" onclick="teacherDraft=\'\';render()">'+t("Clear","مسح")+'</button></div><p id="teacherStatus" role="status">'+t("AI transcription sends the recording to the configured server for transcription; it is not saved by this feature.","تحويل الصوت بالذكاء الاصطناعي يرسل التسجيل للسيرفر لتحويله لنص فقط؛ الميزة دي مش بتحفظ التسجيل")+'</p></div>';
 if(r){
  html+='<section class="teacher-card stack"><div class="row between"><h3>'+t("Your feedback","التصحيح")+'</h3><span class="level">'+teacherEsc(r.mode)+'</span></div><small>'+t("What you said","اللي قولتيه")+'</small><p dir="ltr">'+teacherEsc(r.transcript.rawText)+'</p><small>'+t("More natural English","الصياغة الطبيعية")+'</small><div class="teacher-answer" dir="ltr">'+teacherEsc(r.correction.correctedText)+'</div>';
  if(r.correction.errors.length)html+='<h3>'+t("Corrections explained","الأخطاء وسببها")+'</h3>'+r.correction.errors.map(x=>'<div class="teacher-error"><b>'+teacherEsc(x.span)+'</b><p>'+teacherEsc(x.reasonAr)+'</p><p dir="ltr">'+teacherEsc(x.betterPhrasing)+'</p></div>').join("");
  else html+='<p>'+t("No clear issue was detected in this text; that does not guarantee every nuance is perfect.","مش ظاهر خطأ واضح في النص، لكن ده مش ضمان إن كل التفاصيل مثالية")+'</p>';
  html+='<div class="teacher-prompt"><small>'+t("Repeat this","كرري الجملة دي")+'</small><p dir="ltr">'+teacherEsc(r.correction.repeatPrompt)+'</p><button onclick="teacherSpeak('+teacherArg(r.correction.repeatPrompt)+')">'+t("Listen and repeat","اسمعي وكرري")+'</button></div><h3>'+t("Pronunciation assessment","تقييم النطق")+'</h3>';
  html+=fallback?'<p class="teacher-note">'+t("Not acoustically assessed. Text recognition cannot measure pronunciation, so no score is shown.","النطق لم يتم تحليله صوتيًا. التعرف على النص لا يقيس النطق، لذلك مش هنعرض درجة مضللة.")+'</p>':'<p>'+t("Acoustic assessment result","نتيجة التحليل الصوتي")+'</p>';
  html+='<div class="teacher-prompt"><small>'+t("Next challenge","التحدي التالي")+'</small><p dir="ltr">'+teacherEsc(r.nextPrompt.text)+'</p><button onclick="teacherDraft='+teacherArg(r.nextPrompt.text)+';render()">'+t("Try this challenge","جربي التحدي")+'</button></div></section>';
 }
 html+='<section class="teacher-card"><h3>'+t("Your C1 preparation","استعدادك لـ C1")+'</h3><p>'+t("Practice history, not an official CEFR result.","سجل تدريب مش نتيجة CEFR رسمية")+'</p><div class="teacher-progress-grid">'+teacherModes.map(x=>'<div><b>'+(p.byMode[x[0]]||0)+'</b><small>'+t(x[1],x[2])+'</small></div>').join("")+'</div>'+(p.weakSkills?.length?'<p>'+t("Skills to revisit","مهارات راجعيها")+': '+p.weakSkills.map(teacherEsc).join(" · ")+'</p>':"")+'</section>';
 html+='<section class="teacher-card"><h3>'+t("A practical 8-month route","خطة عملية على 8 شهور")+'</h3><ol><li>'+t("Months 1–2: strengthen B1/B2 grammar, listening comprehension, and daily speaking fluency.","الشهر 1–2: تقوية القواعد والاستماع والطلاقة اليومية.")+'</li><li>'+t("Months 3–4: practise argument structure, summaries, and precise vocabulary about global issues.","الشهر 3–4: بناء الحجج والتلخيص ومفردات القضايا الدولية.")+'</li><li>'+t("Months 5–6: simulate panels, diplomatic Q&A, negotiation, and spontaneous follow-up questions.","الشهر 5–6: محاكاة الجلسات والأسئلة الدبلوماسية والتفاوض.")+'</li><li>'+t("Months 7–8: timed conference simulations, note-taking, and clear responses under pressure.","الشهر 7–8: محاكاة مؤتمرات بوقت محدد وتدوين ملاحظات والرد بوضوح.")+'</li></ol><p>'+t("C1 in eight months is ambitious and cannot be guaranteed; practise consistently across all four skills.","الوصول لـ C1 خلال 8 شهور هدف طموح ومش مضمون؛ واظبي على المهارات الأربعة.")+'</p></section></section>';
 return html
}
