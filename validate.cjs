const crypto=require('crypto').webcrypto,fs=require('fs'),assert=require('assert'),els={}
global.document={documentElement:{},querySelector:s=>els[s]??={value:''}}
global.window={};global.scrollTo=()=>{}
eval(['web/data.js','web/content.js','web/studio.js','web/check.js','web/evidence.js','web/placement.js','web/solo.js','web/course.js','web/challenges.js','web/account.js','web/coach.js','web/daily.js','web/teacher.js','web/app.js'].map(x=>fs.readFileSync(x,'utf8')).join('\n')+`
assert.equal(new Set(units.map(u=>u.id)).size,32)
assert.equal(new Set(units.map(u=>u.yt)).size,13)
assert.equal(units.filter(u=>u.time!=='-').length,26)
for(let ar of [true,false]){
state.ar=ar
for(let p=0;p<10;p++){state.path=p;for(let l of levels){state.level=l;go('home');assert(!main.innerHTML.includes('undefined'))}}
for(let u of units){assert.equal(u.yt.length,11);openUnit(u.id);answer(order.indexOf('bad'));stage=1;render();finish(false);assert(state.review[u.id]);openUnit(u.id);answer(order.indexOf('good'));finish(true);assert(!state.review[u.id])}
go('search');for(let [s,id] of [['عاوز أشتكي في الفندق','H4'],['وزن الشنطة','P2'],['hotel complaint','H4']]){$('#q').value=s;filter();assert($('#results').innerHTML.indexOf(id)=== $('#results').innerHTML.indexOf("openUnit('")+10)}
beginQuiz();assert.equal(page,'placement')
}
assert.equal(all.length,71)
assert.equal(library.length,100)
assert.equal(clips.length,15)
for(let x of clips)assert(fs.statSync('web/'+x.file).size>500)
for(let ar of [false,true]){
state.ar=ar
for(let k=0;k<10;k++){state.track=k;go('mapview');assert(plan().length)}
for(let u of all){task(u.id);assert(!main.innerHTML.includes('undefined'))}
go('catalog');assert($('#total').textContent.startsWith('100'))
query='';kind='audio';findVideos();assert($('#total').textContent.startsWith('13'));kind=''
go('listening')
for(let j=0;j<15;j++){
let player=$('#listenAudio')
player.dataset={started:'yes'};player.pause=()=>{}
for(let [help,rate,wrong] of [[true,1,false],[false,.75,false],[false,1,true],[false,1,false]]){
listen(j);player.playbackRate=rate;usedHelp=help;scoreEar(wrong?'wrong answer':clips[j].a[0]);assert.equal(!!pending(j),help||rate!==1||wrong)
}}
go('progress');assert.equal(counts()[2],15);assert.equal(counts()[1],0)
}
for(let u of all.filter(x=>by(x.pre))){task(u.id);markTask(false);assert.equal(focusId,u.pre);markTask(true);assert.equal(focusId,u.id)}
for(let ar of [true,false]){
state.ar=ar;state.heard={}
for(let mask=0;mask<64;mask++){
freshCheck();go('diagnose')
let el=$('#probe');el.dataset={};recordCheck(0,1);assert.equal(state.diagnostic.answers.length,0)
for(let i=0;i<6;i++){
assert(clips[probes[i][0]].source.startsWith('https://learningenglish.voanews.com/'));assert(externalProbe(i,'probe','prompt').includes(probes[i][1]))
el.dataset={finished:'1'};recordCheck(i,(mask>>i)&1)
go('home');go('diagnose');assert.equal(state.diagnostic.answers.length,i+1)
assert(!main.innerHTML.includes('undefined'))
}
let scores=bands().map((_,k)=>diagnosticScore(state.diagnostic.answers,k))
assert.equal(practiceQueue()[0].score,Math.min(...scores))
assert.equal(new Set(practiceQueue().map(x=>x.j)).size,15)
let j=suggested();state.heard[j]=[{clear:true}];assert.notEqual(suggested(),j);state.heard={}
}
}
assert.equal(items.length,24)
for(let x of items){assert.equal(x.length,8);assert.equal(new Set(x.slice(1,5)).size,4)}
for(let ar of [true,false])for(let goal=0;goal<4;goal++)for(let mins of [15,30,45,60])for(let weak of [-2,-1,0,1,2,3,4,5]){
state.ar=ar;$('#aim').value=goal;$('#daily').value=mins;launchExam()
let ex=currentTest()
for(let i=0;i<30;i++){
 assert.equal(new Set(ex.orders[i]).size,i<24?4:3)
 if(i===24){$('#examAudio').dataset={};answerFull(i,0);assert.equal(position(),24);$('#examAudio').dataset={finished:1}}
 answerFull(i,weak===-2||Math.floor(i/8)===weak?1:0)
 if(i===8){go('home');beginQuiz();assert.equal(position(),9)}
}
ex.written='I cannot attend tomorrow. Could we meet on Friday?'
for(let i=0;i<4;i++)$('#rub'+i).checked=true
$('#spoke').checked=true;rateFull(30,weak===4||weak===-2);rateFull(31,weak===5||weak===-2)
assert.equal(page,'verificationPage')
for(let j=0;j<8;j++){if(j===4){go('home');beginQuiz();assert(main.innerHTML.includes(verification[j][0]))}verifyOne(j,weak===-2||weak===2?1:0)}
assert.equal(page,'report');assert(fullDone())
assert(!main.innerHTML.includes('pilot'))

assert(!main.innerHTML.includes('undefined'))
if(weak===-1)assert.equal(ex.readingBand,'B2')
if(weak===-2)assert.equal(ex.readingBand,null)
if(weak>=0)assert.equal(ex.ranking[0],weak)
beginQuiz();assert.equal(page,'weekplan')
assert.equal(scheduleFor(ex).length,7);assert.equal(new Set(scheduleFor(ex).flat().map(x=>x.s)).size,6)
assert(!main.innerHTML.includes('undefined'));assert(main.innerHTML.includes(contexts[goal][6]))
toggleDay(0);assert(!ex.done[0])
for(let i=0;i<7;i++){
 scheduleFor(ex)[i].forEach((x,b)=>{
 if(x.s===3){let id=learningItem(ex,x);(state.heard[id]??=[]).push({clear:true})}else answerDrill(i,b,x.s===2?1:0)
 })
 toggleDay(i);assert(ex.done[i])
}
assert(main.innerHTML.includes('rollWeek()'))
rollWeek();assert.equal(weekNo(ex),2);assert.equal(Object.keys(ex.done).length,0)
assert(!main.innerHTML.includes('undefined'))
go('home');assert(main.innerHTML.includes('report'))
go('progress');assert(main.innerHTML.includes('journeyLog')===false)
delete state.exam
}
for(let mask=0;mask<65536;mask++){
 let a=Array.from({length:16},(_,i)=>(mask>>i)&1),r=readEvidence(a)
 assert.equal(r.hits.reduce((x,y)=>x+y),a.filter(x=>x===0).length)
 assert(r.hits.slice(0,r.n).every(x=>x>=3))
 if(r.n<4)assert(r.hits[r.n]<3)
 if(r.gap)assert(r.hits.slice(r.n+1).some(x=>x>=3))
}
let perfect=Array(16).fill(0),mixed=perfect.slice();mixed[0]=mixed[1]=1
state.exam={a:perfect.concat(Array(8).fill(0)),ears:Array(6).fill(0),self:[null,null],goal:0,time:15,done:{},scores:[8,8,8,6,0,0],ranking:[4,5,0,1,2,3]}
go('report');assert(main.innerHTML.includes('beginVerification()'))
go('weekplan');assert(!main.innerHTML.includes('undefined'))
beginVerification();for(let i=0;i<8;i++)verifyOne(i,0)
assert.equal(currentTest().readingBand,'B2')
assert(!main.innerHTML.includes('exportPilot()'))
assert.equal(syllabus.length,16)
assert.deepEqual(syllabus.flatMap(u=>u.ids).sort(),all.map(u=>u.id).sort())
for(let u of all)if(by(u.pre))assert(levels.indexOf(by(u.pre).level)<=levels.indexOf(u.level),u.id)
for(let ar of [true,false]){
 state.ar=ar;state.course={}
 for(let u of syllabus){
  assert(u.model.includes(u.key))
  for(let id of u.ids)assert.equal(by(id).level,levels[u.level])
  openCourse(u.level);beginUnit(u.i);openSourceTask(u.ids[0]);assert(main.innerHTML.includes('beginUnit('))
  beginUnit(u.i);gradePhrase(u.i,'nope');assert(!courseData(u.i).passed)
  gradePhrase(u.i,u.key);assert(courseData(u.i).passed)
  courseData(u.i).draft='My sample <tag>';finishCourseUnit()
  assert.equal(page,'reviewDeck');assert(!main.innerHTML.includes('<tag>'))
  let d=courseData(u.i),dt=d.due
  gradePhrase(u.i,u.key,true,dt-1);assert.equal(d.due,dt)
  gradePhrase(u.i,'nope',true,dt);assert.equal(d.due,dt+600000)
  gradePhrase(u.i,u.key,true,d.due);assert.equal(d.reps,1)
  assert(!main.innerHTML.includes('undefined'))
 }
 assert.equal(completedUnits(),16)
}
assert.equal(inspectEnglish('I am agree.').out,'I agree.')
assert.equal(speechMatch('Can I go home','Can go home').matched,3)
for(let mode=0;mode<3;mode++){coachMode=mode;go('coach');assert(!main.innerHTML.includes('undefined'))}
go('account')
assert.equal(challengesPlus.length,24)
for(let i=0;i<24;i++){assert.equal(challengesPlus[i].length,8);openChallenge(i);scoreTransfer(1);scoreTransfer(0);assert(!main.innerHTML.includes('undefined'));assert(!state.transfer[i].first)}
for(let ar of [true,false]){
 state={ar,path:0,level:'A2',minutes:15,done:{},answers:{},review:{}}
 let clean=()=>{assert(!/undefined|NaN/.test(main.innerHTML),page+' '+main.innerHTML.match(/.{0,40}(undefined|NaN).{0,40}/)?.[0]);for(let m of main.innerHTML.matchAll(/on(?:click|change|input)="([^"]*)"/g))new Function(m[1])}
 for(let view of ['home','learn','practiceHub','setup','myWords','shadow','urgent','progress','picks','mistakes']){go(view);clean()}
 for(let level=0;level<6;level++)for(let interest=0;interest<7;interest++){
 let time=[15,20,30,45,60][interest%5]
 state.personal={level,time,interest,goal:interest%4,focus:level,format:interest%3,until:''}
 let a=makeDaily()
 assert.equal(a.minutes.reduce((a,b)=>a+b),time);assert.equal(Math.floor(a.target/4),level)
 for(let step=0;step<=5;step++){state.daily={...a,step};go('session');clean()}
 go('home');clean()
 }
 for(let i=0;i<library.length;i++){
 playLesson(i);clean();assert(Number.isFinite(videoStart))
 for(let u of library[i].units)for(let w of u.terms)assert(defineWord(w),w)
 }
 for(let k=0;k<scenarios.length;k++){$('#deadline').value='7';$('#situation').value='';quickPlan(k);clean()}
 $('#situation').value='عندي مقابلة بكرة';quickPlan();assert.equal(state.urgent.days,1)
 delete state.daily;startDaily();advanceDaily();advanceDaily();assert.equal(state.daily.step,1)
 let c=state.daily.clip;listen(c);Object.assign($('#listenAudio'),{dataset:{started:true},playbackRate:1,pause(){}});scoreEar(clips[c].a[0]);go('session');advanceDaily();assert.equal(state.daily.step,2)
 advanceDaily();advanceDaily();assert.equal(state.daily.step,3)
 state.daily.response='I can do this';advanceDaily();exitAnswer(2);advanceDaily();assert.equal(state.daily.step,4);assert.equal(openErrors().length,1)
 exitAnswer(0);advanceDaily();assert.equal(state.daily.step,5);assert.equal(openErrors().length,0)
 go('progress');clean();assert.equal(streak(),1)
 logCheck('drill',1,false);go('mistakes');fixErr(0);clean();repairScore(1);assert(!openErrors().length);trackWriting('I am agree');assert.equal(openErrors().length,1);fixErr(0);clean();repairScore(1)
}
console.log('Passed')
`)
