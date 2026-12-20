/* Focused shadowing and conference-English lab.
   Speech recognition is a transcript aid, not a phonetic pronunciation score. */
const shadowSets = [
 {level:'B1',topic:'Clear opinions',lines:[
  "I understand the concern, but I would like to look at the wider picture.",
  "From my perspective, education should be treated as a long-term investment.",
  "Could you clarify what you mean by sustainable development?"
 ]},
 {level:'B2',topic:'Policy discussion',lines:[
  "We need to consider both the immediate impact and the long-term consequences.",
  "The evidence suggests that this policy could widen existing inequalities.",
  "I would argue that international cooperation is essential to address this challenge."
 ]},
 {level:'C1',topic:'Diplomatic conference',lines:[
  "While I appreciate the rationale behind this proposal, I remain concerned about its practical implications.",
  "It is worth distinguishing between the commitments states make and the mechanisms available to enforce them.",
  "The question is not whether we can afford to act, but whether we can afford the consequences of inaction.",
  "I would welcome a more nuanced discussion of how these measures might affect vulnerable communities."
 ]},
 {level:'C1',topic:'Q&A and debate',lines:[
  "Thank you for raising that point. I think it deserves a more careful examination.",
  "Could you elaborate on the evidence underpinning that recommendation?",
  "I take your point; however, I would respectfully challenge the assumption on which it rests.",
  "Perhaps we could identify areas of common ground before turning to the points on which we disagree."
 ]}
];
let shadowSet=0,shadowLine=0,shadowAccent='en-US',shadowTranscript='',shadowRec=null;
function shadowCurrent(){return shadowSets[shadowSet].lines[shadowLine]}
function shadowSpeak(rate=1){
 const text=shadowCurrent();
 if(!('speechSynthesis' in window)){alert(t('Speech playback is unavailable in this browser.','تشغيل الصوت مش متاح في المتصفح ده'));return}
 speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);u.lang=shadowAccent;u.rate=rate;
 const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang===shadowAccent)||voices.find(x=>x.lang.startsWith(shadowAccent.slice(0,2)));
 if(v)u.voice=v;speechSynthesis.speak(u);
}
function shadowListen(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){$('#shadowStatus').textContent=t('Speech recognition is not supported here. You can record and compare by listening.','التعرف على الكلام مش مدعوم هنا. تقدري تسجلي وتسمعي وتقارني بنفسك');return}
 if(shadowRec){shadowRec.abort();shadowRec=null}
 const r=shadowRec=new SR();r.lang=shadowAccent;r.interimResults=false;r.maxAlternatives=1;
 $('#shadowStatus').textContent=t('Listening… say the sentence naturally.','بسمعك… قولي الجملة بطبيعتك');
 r.onresult=e=>{if(shadowRec!==r)return;shadowTranscript=e.results[0][0].transcript;shadowRec=null;shadowFeedback();};
 r.onerror=()=>{$('#shadowStatus').textContent=t('Could not recognise the speech. Check microphone permission or try again.','مش قادر أتعرف على الكلام. راجعي إذن الميكروفون أو حاولي تاني');shadowRec=null};
 r.onend=()=>{if(shadowRec===r)shadowRec=null};
 try{r.start()}catch{$('#shadowStatus').textContent=t('Microphone unavailable.','الميكروفون غير متاح');shadowRec=null}
}
function shadowWords(s){return s.toLowerCase().replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean)}
function shadowFeedback(){
 const target=shadowWords(shadowCurrent()),heard=shadowWords(shadowTranscript),n=target.length,m=heard.length;
 const dp=Array.from({length:n+1},()=>Array(m+1).fill(0));
 for(let i=0;i<=n;i++)dp[i][0]=i;for(let j=0;j<=m;j++)dp[0][j]=j;
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(target[i-1]===heard[j-1]?0:1));
 const accuracy=n?Math.max(0,Math.round((1-dp[n][m]/Math.max(n,m,1))*100)):0;
 $('#shadowFeedback').innerHTML='<h3>'+t('Speech-to-text comparison','مقارنة الكلام بالنص')+' · '+accuracy+'%</h3><p dir="ltr">'+shadowEscape(shadowTranscript)+'</p><p>'+t('This checks recognised words only. It cannot judge individual sounds, stress, rhythm or accent accuracy.','دي مقارنة للكلمات اللي اتعرف عليها بس، مش تقييم دقيق للأصوات أو النبر أو الإيقاع أو صحة اللكنة')+'</p><p>'+t('Try again after listening to the model at normal speed.','اسمعي النموذج بالسرعة العادية وحاولي تاني')+'</p>';
}
function shadowEscape(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function shadowMove(delta){shadowLine+=delta;if(shadowLine<0){shadowSet=(shadowSet+shadowSets.length-1)%shadowSets.length;shadowLine=shadowSets[shadowSet].lines.length-1}else if(shadowLine>=shadowSets[shadowSet].lines.length){shadowSet=(shadowSet+1)%shadowSets.length;shadowLine=0}shadowTranscript='';render()}
function shadow(){
 const s=shadowSets[shadowSet],line=shadowCurrent();
 return '<section class="paper stack"><div class="row between"><div><span class="label">SHADOWING LAB · C1 TRACK</span><h2>'+t('Sound natural. Speak with confidence.','اتكلمي بطبيعية وثقة')+'</h2></div><span class="level">'+s.level+'</span></div><p>'+t('Listen → notice the rhythm → repeat aloud → compare → repeat again.','اسمعي ← لاحظي الإيقاع ← كرري بصوت عالي ← قارني ← أعيدي')+'</p><div class="panel stack"><label class="field">'+t('Training focus','موضوع التدريب')+'<select onchange="shadowSet=+this.value;shadowLine=0;shadowTranscript=\'\';render()">'+shadowSets.map((x,i)=>'<option value="'+i+'" '+(i===shadowSet?'selected':'')+'>'+x.level+' · '+x.topic+'</option>').join('')+'</select></label><label class="field">'+t('Accent model','اللكنة المرجعية')+'<select onchange="shadowAccent=this.value;shadowTranscript=\'\';render()"><option value="en-US" '+(shadowAccent==='en-US'?'selected':'')+'>American English</option><option value="en-GB" '+(shadowAccent==='en-GB'?'selected':'')+'>British English</option></select></label><div class="bubble" dir="ltr" style="font-size:22px">'+shadowEscape(line)+'</div><div class="row">'+btn(t('Listen · normal','اسمعي · عادي'),'shadowSpeak(1)','primary')+btn(t('Listen · slow','اسمعي · ببطء'),'shadowSpeak(.78)')+btn(t('Listen · very slow','اسمعي · أبطأ'),'shadowSpeak(.62)')+'</div><p>'+t('First listen without speaking. Then repeat while the audio plays. Finally say it from memory.','اسمعي الأول من غير كلام، بعدين كرري مع الصوت، وفي الآخر قوليها من الذاكرة')+'</p><div class="row">'+btn(t('I am ready — check my speech','جاهزة — قيّمي كلامي'),'shadowListen()','cta')+btn(t('Clear result','امسحي النتيجة'),"shadowTranscript='';$('#shadowFeedback').innerHTML='';$('#shadowStatus').textContent=''")+'</div><small id="shadowStatus" role="status"></small><div id="shadowFeedback"></div><div class="row between">'+btn(t('← Previous','← السابق'),'shadowMove(-1)')+'<small>'+(shadowLine+1)+' / '+s.lines.length+'</small>'+btn(t('Next →','التالي →'),'shadowMove(1)')+'</div></div><div class="panel"><h3>'+t('The 5-step shadowing method','طريقة الشودانج في 5 خطوات')+'</h3><ol><li>'+t('Listen once and understand the meaning.','اسمعي مرة وافهمي المعنى.')+'</li><li>'+t('Listen again and notice linking, stressed words and pauses.','اسمعي تاني ولاحظي ربط الكلمات والنبر والوقفات.')+'</li><li>'+t('Repeat at the same time as the speaker.','كرري في نفس وقت المتحدث.')+'</li><li>'+t('Record yourself and compare the overall rhythm.','سجلي صوتك وقارني الإيقاع العام.')+'</li><li>'+t('Repeat until the sentence feels smooth, not memorised mechanically.','كرري لحد ما الجملة تبقى سلسة مش محفوظة آليًا.')+'</li></ol></div><div class="panel warm"><h3>'+t('Conference English','إنجليزي المؤتمرات')+'</h3><p>'+t('After shadowing, open Speaking & Writing and practise giving a 60-second answer, asking a diplomatic question, and responding to a challenge.','بعد الشودانج افتحي المحادثة والكتابة وتدربي على إجابة دقيقة، وسؤال دبلوماسي، والرد على اعتراض')+'</p>'+btn(t('Open AI speaking coach','افتحي مدرب المحادثة بالذكاء الاصطناعي'),"go('coach')",'cta')+'</div></section>';
}
/* Upgrade the existing in-browser tutor prompt and add realistic conference simulations. */
scenes.push(
 ['Conference panel','جلسة نقاش سياسية','Thank you for the question. How would you assess the impact of this policy on regional stability?','Give a balanced answer, acknowledge uncertainty, and support your view with one reason.','What evidence would change your assessment?','How would you respond to critics who say the proposal is unrealistic?','Which stakeholders should be involved?','What practical step would you recommend first?'],
 ['Diplomatic reception','استقبال دبلوماسي','It is a pleasure to meet you. What brings you to the conference?','Introduce your interest in international affairs and ask a thoughtful follow-up.','Which issue has your delegation been focusing on?','Have you followed the latest discussions on this topic?','What do you think is the main obstacle to progress?','I would be interested to hear your perspective.'],
 ['Policy negotiation','تفاوض حول سياسة','We need to find language that all parties can support.','Disagree respectfully and propose a compromise.','Which part of the draft concerns you most?','Could you suggest alternative wording?','What would make this proposal acceptable?','Let us see whether we can bridge that gap.']
);
async function browserTutor(text,mode){
 if(!window.LanguageModel)return '';
 let model;
 const instruction=mode===0
 ?'You are a rigorous C1 English conversation coach and conference interlocutor. Continue the role-play naturally. After the learner response, briefly show (1) a corrected natural version if needed, (2) one concise explanation of the most important grammar, vocabulary, register or collocation issue, and (3) one challenging follow-up question. Preserve the learner meaning. Use polished but natural international English, not theatrical or overly formal language. Under 100 words.'
 :'You are a rigorous C1 writing and speaking coach. Assess the submitted English for clarity, grammar, idiomatic collocations, register, coherence and precision. Give: corrected version; up to three high-impact corrections with explanations; one more natural C1 alternative; and one rewrite task. Do not invent errors. Be specific and constructive. Under 180 words.';
 try{
  if(await LanguageModel.availability()!=='available')return '';
  model=await LanguageModel.create();
  return await model.prompt(instruction+'\n\nContext and learner response:\n'+text);
 }catch{return ''}finally{model?.destroy?.()}
}
