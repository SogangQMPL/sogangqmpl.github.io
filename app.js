const params=new URLSearchParams(location.search),preview=document.body.dataset.page!=='404'&&params.get('preview')==='1';
const page=preview&&params.get('post')?'post-'+params.get('post'):(document.body.dataset.page || 'index');
const mobileNavigation=matchMedia('(max-width:900px)');
const openedDesktopSubmenu=()=>document.querySelector('#main-nav .nav-submenu-toggle[aria-expanded="true"]');
let hoveredDesktopSubmenu=null;
function setDesktopSubmenu(next=null,hovered=false){
 const current=openedDesktopSubmenu();
 if(current!==next){
  current?.setAttribute('aria-expanded','false');
  next?.setAttribute('aria-expanded','true');
 }
 hoveredDesktopSubmenu=hovered?next:null;
}
function setMenuOpen(open,restoreFocus=false){
 const toggle=document.querySelector('.menu-toggle'),menu=document.getElementById('mobile-navigation');
 if(!toggle||!menu)return;
 if(open&&mobileNavigation.matches){
  if(!menu.open)menu.showModal();
 }else if(menu.open)menu.close();
 const expanded=menu.open;
 toggle.setAttribute('aria-expanded',String(expanded));
 document.documentElement.classList.toggle('menu-open',expanded);
 if(restoreFocus&&mobileNavigation.matches)toggle.focus({preventScroll:true});
}
mobileNavigation.addEventListener('change',()=>{
 const menu=document.getElementById('mobile-navigation'),focusedLink=menu?.contains(document.activeElement)?document.activeElement.closest('a'):null;
 const wasOpen=menu?.open;
 const focusInDesktopNavigation=mobileNavigation.matches&&document.getElementById('main-nav')?.contains(document.activeElement);
 setDesktopSubmenu();
 setMenuOpen(false,focusInDesktopNavigation);
 if(wasOpen&&!mobileNavigation.matches){
  const links=[...document.querySelectorAll('#main-nav a')];
  const focusedHref=focusedLink?.getAttribute('href');
  const destination=links.find(link=>link.getAttribute('href')===focusedHref)||links.find(link=>link.getAttribute('aria-current')==='page'||link.classList.contains('section-current'))||links[0];
  const dropdown=destination?.closest('.nav-dropdown');
  if(dropdown)setDesktopSubmenu(dropdown.previousElementSibling);
  destination?.focus({preventScroll:true});
 }
});
document.addEventListener('close',event=>{
 if(event.target.id!=='mobile-navigation')return;
 const open=event.target.open;
 document.querySelector('.menu-toggle')?.setAttribute('aria-expanded',String(open));
 document.documentElement.classList.toggle('menu-open',open);
},true);

document.addEventListener('pointerover',event=>{
 if(event.pointerType!=='mouse'||mobileNavigation.matches)return;
 const group=event.target.closest('#main-nav .has-submenu');
 if(!group||group.contains(event.relatedTarget))return;
 const toggle=group.querySelector('.nav-submenu-toggle'),current=openedDesktopSubmenu();
 if(toggle===current||current?.nextElementSibling.contains(document.activeElement))return;
 setDesktopSubmenu(toggle,true);
});
document.addEventListener('pointerout',event=>{
 if(event.pointerType!=='mouse')return;
 const group=hoveredDesktopSubmenu?.parentElement;
 if(group?.contains(event.target)&&!group.contains(event.relatedTarget)&&!group.contains(document.activeElement))setDesktopSubmenu();
});
document.addEventListener('focusout',event=>{
 const group=openedDesktopSubmenu()?.parentElement;
 if(group?.contains(event.target)&&!group.contains(event.relatedTarget))setDesktopSubmenu();
});
document.addEventListener('click',event=>{
 const submenuToggle=event.target.closest('#main-nav .nav-submenu-toggle'),current=openedDesktopSubmenu();
 if(submenuToggle){
  setDesktopSubmenu(submenuToggle===current?null:submenuToggle);
  return;
 }
 if(current&&!current.parentElement.contains(event.target))setDesktopSubmenu();
 const toggle=event.target.closest('.menu-toggle');
 if(toggle){setMenuOpen(toggle.getAttribute('aria-expanded')!=='true');return;}
 const menu=document.getElementById('mobile-navigation');
 if(event.target.closest('.mobile-menu-close')){setMenuOpen(false,true);return;}
 if(menu?.open&&event.target.closest('#mobile-navigation a'))setMenuOpen(false);
 if(menu?.open&&event.target===menu){
  const bounds=menu.getBoundingClientRect();
  if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)setMenuOpen(false,true);
 }
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'){
  const toggle=openedDesktopSubmenu();
  if(!toggle||document.querySelector('dialog:modal'))return;
  const restoreFocus=toggle.nextElementSibling.contains(document.activeElement);
  setDesktopSubmenu();
  if(restoreFocus)toggle.focus({preventScroll:true});
  event.preventDefault();
  return;
 }
 if(event.key!=='Tab')return;
 const dialog=document.querySelector('dialog:modal');
 if(!dialog)return;
 const controls=[...dialog.querySelectorAll('a[href],button:not([disabled]),[tabindex="0"]')].filter(control=>control.getClientRects().length);
 const first=controls[0],last=controls.at(-1),outside=!dialog.contains(document.activeElement);
 if(event.shiftKey&&(document.activeElement===first||outside)){event.preventDefault();last?.focus();}
 else if(!event.shiftKey&&(document.activeElement===last||outside)){event.preventDefault();first?.focus();}
});
document.documentElement.classList.add('nav-disclosures-ready');
if(preview) {
 try {
  const {render,pageTitle}=await import('./renderer.js');
  let data;
  try {
   const draft=localStorage.getItem('qmp-site-draft');
   if(draft){data=JSON.parse(draft);document.getElementById('preview-notice').hidden=false;}
  }catch(error){console.warn('The local draft could not be read.',error);}
  if(!data){
   const contentURL=new URL('content/site.json',location.href);
   contentURL.searchParams.set('v',new URL(import.meta.url).searchParams.get('v')||'preview');
   const response=await fetch(contentURL);
   if(!response.ok)throw new Error('Content could not be loaded');
   data=await response.json();
  }
  setMenuOpen(false);document.getElementById('site-shell').innerHTML=render(data,page);
  document.title=pageTitle(data,page);
 }catch(error){console.error(error);}
}

function setPostCategory(link,category){
 const url=new URL(link.href);
 url.searchParams.set('category',category);
 link.href=url.href;
}
function connectArchiveReturn(){
 if(page==='activities')document.querySelectorAll('.highlight-link').forEach(link=>setPostCategory(link,'all'));
 const post=document.querySelector('.post-page[data-post-category]');
 if(!post)return;
 const category=params.get('category');
 const filtered=post.dataset.postCategory===category&&(category==='Awards'||category==='Conferences');
 if(!filtered&&category!=='all')return;
 post.querySelectorAll('.post-back').forEach(link=>{
  const url=new URL(link.href);
  url.hash=page.slice(5);
  if(filtered){
   url.searchParams.set('category',category);
   link.textContent=link.classList.contains('post-back-bottom')?'Back to '+category.toLowerCase():'← '+category;
  }
  link.href=url.href;
 });
 post.querySelectorAll('.post-navigation').forEach(nav=>{
  nav.hidden=filtered!==nav.hasAttribute('data-filtered-posts');
  if(!nav.hidden)nav.querySelectorAll('a').forEach(link=>setPostCategory(link,category));
 });
}
function connectPhoton(){
 const template=document.getElementById('photon-template');
 if(!template)return;
 const parade=template.parentElement;
 const track=template.content.firstElementChild;
 const route=track.querySelector('.photon-route');
 const sprite=track.querySelector('.photon-sprite');
 const art=sprite.querySelector('.photon-art');
 const toy=track.querySelector('.photon-toy');
 const footerInner=parade.nextElementSibling?.querySelector('.footer-inner');
 if(Math.random()>=0.5||typeof art?.animate!=='function'){
  template.remove();
  return;
 }
 parade.querySelector('.photon-house').alt="Photon's cat house.";
 template.replaceWith(track);

 // Sprite-sheet rows are registered to the same baseline in both directions.
 function frame(column,row,offset,lastRow=3){
  return {backgroundPosition:`${column/7*100}% ${row/lastRow*100}%`,offset,easing:'steps(1, end)'};
 }
 const runningFrames=row=>Array.from({length:9},(_,i)=>frame(i%8,row,i/8));
 const rightFrames=runningFrames(1),leftFrames=runningFrames(2);
 const jumpFrames=[0,1,2,3,4,4].map((col,i)=>frame(col,3,i===5?1:i/6));
 const behaviors=['sit','look','groom','wash','stretch','loaf','nap','dream','wake','stalk','bat','pounce'];
 const reactions=['rub-eyes','knead','listen','sniff','glance-back','shake','tail-wrap','search','tilt','hug','nudge','chin-watch'];
 function sheetFrames(names){
  return Object.fromEntries(names.map((name,row)=>[name,Array.from({length:9},(_,i)=>frame(Math.min(i,7),row,i/8,11))]));
 }
 const behaviorFrames=sheetFrames(behaviors),reactionFrames=sheetFrames(reactions);
 const originalSheet=art.style.backgroundImage;
 let behaviorSheet,reactionSheet,behaviorsReady=false,reactionsReady=false;
 function loadBehaviors(){
  if(!behaviorSheet){
   behaviorSheet=new Image();
   behaviorSheet.onload=()=>{
    behaviorsReady=true;
    if(visible&&!document.hidden)loadBehaviors();
   };
   behaviorSheet.src=sprite.dataset.behaviors;
  }else if(behaviorsReady&&!reactionSheet){
   reactionSheet=new Image();
   reactionSheet.onload=()=>{reactionsReady=true;};
   reactionSheet.src=sprite.dataset.reactions;
  }
 }
 const between=(low,high)=>low+Math.random()*(high-low);
 function shuffledChoice(names){
  let remaining=[],last='';
  return ()=>{
   if(!remaining.length)remaining=[...names];
   const available=remaining.filter(name=>name!==last);
   last=available[Math.floor(Math.random()*available.length)];
   remaining.splice(remaining.indexOf(last),1);
   return last;
  };
 }
 const chooseActivity=shuffledChoice(['observe','groom','stretch','nest','relocate']);
 const chooseToy=shuffledChoice(['catch','miss','nudge']);
 let untilToy=Math.random()<.45?0:1;

 let width=0,patrolWidth=0,direction=1,start=4,end=4;
 let movement,pose,toyMotion,legType;
 let pointer=null,pointerFrame=0,armed=true,nextDodge=0,lastThreat=null;
 let escapeDirection=0,nextTurn=0;
 let waitingAtEdge=false,homeSpot=null,parkedPointer=null;
 let visible=typeof IntersectionObserver!=='function';
 function watchPointer(){
  if(!pointerFrame&&pointer&&visible&&!document.hidden)pointerFrame=requestAnimationFrame(samplePointer);
 }
 function syncPlayback(){
  if(!movement)return;
  const playing=visible&&!document.hidden;
  for(const animation of [movement,pose,toyMotion].filter(Boolean)){
   if(playing)animation.play();
   else animation.pause();
  }
  if(playing){loadBehaviors();watchPointer();}
  else{
   cancelAnimationFrame(pointerFrame);
   pointerFrame=0;
  }
 }
 function leapFrames(from,to,initialLift=0){
  const height=Math.max(88,sprite.clientHeight+32);
  return Array.from({length:13},(_,i)=>{
   const t=i/12;
   // Rise before crossing the pointer and land beyond it.
   const across=Math.max(0,Math.min(1,(t-.18)/.68));
   const x=from+(to-from)*across;
   const lift=Math.sin(Math.PI*t)*height+initialLift*(1-t);
   return {offset:t,transform:`translate(${x}%, ${-lift}px)`};
  });
 }
 const translation=(x,lift=0)=>`translate(${x}%, ${-lift}px)`;
 function playSegment(action,from,to,duration,options,onfinish){
  if(movement){
   movement.onfinish=null;
   movement.cancel();
   pose.cancel();
   toyMotion?.cancel();
  }
  start=from;
  end=to;
  legType=action;
  parade.dataset.action=action;
  const reaction=Object.hasOwn(reactionFrames,action);
  const custom=!options.base&&(reaction||Object.hasOwn(behaviorFrames,action));
  sprite.classList.toggle('photon-acting',custom);
  sprite.classList.toggle('photon-facing-left',custom&&direction<0);
  art.style.backgroundImage=custom?`url("${(reaction?reactionSheet:behaviorSheet).src}")`:originalSheet;
  const path=options.path||[{transform:translation(from)},{transform:translation(to)}];
  movement=route.animate(path,{duration,fill:'both'});
  pose=art.animate(options.frames||reactionFrames[action]||behaviorFrames[action],{duration:options.cycle||duration,iterations:options.loops||1,fill:'both'});
  toy.hidden=!options.ball;
  toyMotion=options.ball?toy.animate(options.ball,{duration,fill:'both'}):null;
  movement.onfinish=onfinish;
  syncPlayback();
 }
 function playSequence(position,stages,onfinish){
  function advance(from){
   if(!stages.length){onfinish(from);return;}
   const [action,to,duration,options]=stages.shift();
   playSegment(action,from,to,duration,options,()=>advance(to));
  }
  advance(position);
 }
 function playPoses(position,poses,onfinish){
  const available=poses.filter(([name])=>reactionsReady||!Object.hasOwn(reactionFrames,name));
  const stages=available.map(([name,cycle,loops=1])=>[name,position,cycle*loops,{cycle,loops}]);
  playSequence(position,stages,onfinish);
 }
 function trackEnd(side,escaping=false){
  // The 144px art cell extends a quarter of the 96px hitbox on each side.
  const artInset=sprite.clientWidth/4;
  const margin=escaping?artInset:(width-patrolWidth)/2+Math.max(patrolWidth*.04,artInset);
  const inset=Math.min(49,margin/width*100);
  return side>0?100-inset:inset;
 }
 function restAt(position,action,duration,onfinish){
  // Long holds share one native timeline with a few short blinks or breaths. No idle JavaScript clock is needed.
  const base=!behaviorsReady;
  if(base)action='sit';
  const row=base?0:behaviors.indexOf(action),rows=base?3:11;
  const columns=base?[0,1,2,3,4,5,0]:[0,1,2,3,4,5,6,7,0];
  const frames=[frame(0,row,0,rows)];
  const gesture=action==='nap'?1500:action==='loaf'?900:650;
  for(let at=between(6000,10000);at+gesture<duration;at+=gesture+between(10000,18000)){
   columns.forEach((column,i)=>frames.push(frame(column,row,(at+gesture*i/(columns.length-1))/duration,rows)));
  }
  frames.push(frame(0,row,1,rows));
  playSegment(action,position,position,duration,{frames,base},()=>onfinish(position));
 }
 function settle(position,preferred){
  const action=preferred||(Math.random()<.56?'loaf':'sit'),asleep=action==='nap';
  restAt(position,action,asleep?between(52000,95000):between(24000,49000),()=>{
   if(!behaviorsReady){settle(position);return;}
   if(asleep){
    const waking=[['wake',1500],['rub-eyes',1250]];
    if(Math.random()<.45)waking.unshift(['dream',1200]);
    playPoses(position,waking,beginActivity);
   }else beginActivity(position);
  });
 }
 function activityEnd(side){
  if(homeSpot===null)return trackEnd(side,true);
  const reach=Math.min(17,sprite.clientWidth*2.5/width*100);
  return Math.max(27,Math.min(73,homeSpot+side*reach));
 }
 function faceOpenSpace(position,needed){
  const ahead=Math.abs(activityEnd(direction)-position),behind=Math.abs(activityEnd(-direction)-position);
  if(ahead*width/100<needed&&behind>ahead)direction*=-1;
 }
 function playToy(position){
  const outcome=reactionsReady?chooseToy():'classic';
  faceOpenSpace(position,Math.min(width*.46,sprite.clientWidth*3.4));
  const edge=activityEnd(direction);
  const span=direction*Math.min(Math.abs(edge-position)*.74,sprite.clientWidth*between(2.5,3.6)/width*100);
  // Contact points use the original 96×104 drawing coordinates. The toy's CSS center is 7px above the floor.
  const body=direction*sprite.clientWidth/width*100;
  const offsetAt=x=>body*(x-48)/96;
  const liftAt=y=>sprite.clientWidth*(101-y)/96-7;
  const paw=offsetAt(100.5),pawLift=liftAt(61.8),floorLift=liftAt(94);
  const waiting=position+paw,landing=position+span,catchAt=landing+offsetAt(97);
  const chaseFrom=waiting+(catchAt-waiting)*.56,chaseTo=position+span*.58;
  // The toy lane starts at the cat's center. Keep the entire 13px orbit inside the track, including at phone widths.
  const ballMargin=(8-sprite.clientWidth/2)/width*100;
  const ball=(x,offset,lift=floorLift,opacity=1)=>({transform:translation(Math.max(ballMargin,Math.min(100-ballMargin,x)),lift),offset,opacity});
  const hold=x=>[ball(x,0),ball(x,1)];
  if(outcome==='nudge'){
   // Watch from x142 to x114, then take a short step so the nose meets the stationary orb in column 4.
   const nose=position+offsetAt(114),nudgeAt=nose-offsetAt(105.5);
   const rolling=nudgeAt+offsetAt(120),stopped=nudgeAt+offsetAt(142);
   const stages=[
    ['chin-watch',position,2400,{ball:[ball(position+offsetAt(142),0,floorLift,0),ball(position+offsetAt(137),.16),ball(nose,.75),ball(nose,1)]}],
    ['tilt',position,1700,{ball:hold(nose)}],
    ['nudge',nudgeAt,1450,{path:[{transform:translation(position),offset:0},{transform:translation(nudgeAt),offset:.5},{transform:translation(nudgeAt),offset:1}],ball:[ball(nose,0),ball(nose,.5),ball(rolling,1)]}],
    ['chin-watch',nudgeAt,2450,{ball:[ball(rolling,0),ball(stopped,.65),ball(stopped,.84),ball(stopped,1,floorLift,0)]}],
   ];
   playSequence(position,stages,settle);
   return;
  }
  const chaseTime=Math.max(560,Math.abs(chaseTo-position)/100*width/125*1000);
  const reach=(x,offset,lift=0)=>({transform:translation(x,lift),offset});
  const missed=catchAt+body*.8;
  let finishBall=hold(catchAt);
  if(outcome==='miss')finishBall=[ball(catchAt,0),ball(catchAt,.36),ball(missed,.76),ball(missed,1,floorLift-9,0)];
  else if(outcome==='classic')finishBall=[ball(catchAt,0),ball(catchAt,.75),ball(catchAt,1,floorLift,0)];
  // Batting contact is at column 4. On a miss the ball is already out of reach at landing (column 6).
  const stages=[
   ['stalk',position,between(1550,2050),{ball:[ball(waiting+paw*.75,0,floorLift,0),ball(waiting+paw*.6,.15),ball(waiting,.7),ball(waiting,1)]}],
   ['bat',position,970,{ball:[ball(waiting,0),ball(waiting,.18),ball(waiting,.5,pawLift),ball(waiting+(chaseFrom-waiting)*.45,.68,pawLift+3),ball(chaseFrom,1)]}],
   ['chase',chaseTo,chaseTime,{frames:direction>0?rightFrames:leftFrames,cycle:800,loops:Infinity,ball:[ball(chaseFrom,0),ball(catchAt,.85),ball(catchAt,1)]}],
   ['pounce',landing,900,{path:[reach(chaseTo,0),reach(chaseTo,.125),reach(chaseTo+(landing-chaseTo)*.52,.42,22),reach(landing,.75),reach(landing,1)],ball:finishBall}],
  ];
  if(outcome==='catch'){
   const chest=landing+offsetAt(87),lift=liftAt(83);
   stages.push(['hug',landing,2600,{ball:[ball(catchAt,0),ball(chest,.24,lift),ball(chest,.84,lift),ball(chest,1,lift,0)]}]);
  }else if(outcome==='miss')stages.push(['search',landing,1850,{}]);
  playSequence(position,stages,settle);
 }
 function beginActivity(position){
  if(untilToy===0){
   untilToy=Math.random()<.65?1:2;
   playToy(position);
   return;
  }
  untilToy--;
  const name=chooseActivity();
  if(name==='relocate'){
   faceOpenSpace(position,sprite.clientWidth*1.5);
   const edge=activityEnd(direction);
   const step=Math.min(Math.abs(edge-position),sprite.clientWidth*between(.7,1.45)/width*100);
   const target=position+direction*step;
   playPoses(position,[['sniff',1250]],()=>{
    const duration=Math.max(1,step*width/100/58*1000);
    playSegment('walk',position,target,duration,{frames:direction>0?rightFrames:leftFrames,cycle:1220,loops:Infinity},()=>settle(target));
   });
  }else if(name==='nest')playPoses(position,[['knead',1650]],from=>settle(from,'nap'));
  else{
   const activities={observe:[['listen',1200],['look',1500],['tail-wrap',1300]],groom:[['groom',1200,2],['wash',1300]],stretch:[['stretch',1750]]};
   playPoses(position,activities[name],settle);
  }
 }
 function walkHome(position){
  const target=homeSpot;
  direction=target>=position?1:-1;
  const speed=Math.max(36,Math.min(80,width*.085));
  const duration=Math.max(1,Math.abs(target-position)*width/100/speed*1000);
  playSegment('walk-home',position,target,duration,{frames:direction>0?rightFrames:leftFrames,cycle:1200,loops:Infinity},()=>{
   restAt(target,'loaf',between(4500,8000),()=>{
    untilToy=0;
    if(behaviorsReady)beginActivity(target);
    else settle(target);
   });
  });
 }
 function waitAtEdge(position){
  waitingAtEdge=true;
  restAt(position,'sit',between(4500,7000),()=>{
   waitingAtEdge=false;
   armed=true;
   lastThreat=null;
   // A cat coming back of its own accord can pass a still cursor. A fresh approach can startle it again.
   parkedPointer=pointer;
   let target=between(44,56);
   if(pointer){
    const box=sprite.getBoundingClientRect();
    if(Math.abs(pointer.y-box.top-box.height/2)<box.height/2+24){
     const cursor=(pointer.x-parade.getBoundingClientRect().left-box.width/2)/width*100;
     const clearance=(box.width/2+44)/width*100;
     if(Math.abs(cursor-target)<clearance)target=cursor+(position<50?-clearance:clearance);
    }
   }
   homeSpot=Math.max(34,Math.min(66,target));
   walkHome(position);
  });
 }
 function escapeLeg(position,action,landing,initialLift=0){
  const leaping=action==='leap';
  direction=escapeDirection;
  const target=leaping?landing:trackEnd(direction,true);
  const distance=Math.abs(target-position)/100*width;
  const duration=leaping?600:Math.max(1,distance/280*1000);
  let path;
  if(leaping)path=leapFrames(position,target,initialLift);
  else if(initialLift>1){
   const landAt=Math.min(.8,130/duration);
   path=[{transform:translation(position,initialLift),offset:0},{transform:translation(position+(target-position)*landAt),offset:landAt},{transform:translation(target),offset:1}];
  }
  const frames=leaping?jumpFrames:direction>0?rightFrames:leftFrames;
  playSegment(action,position,target,duration,{path,frames,cycle:leaping?duration:480,loops:leaping?1:Infinity},()=>{
   if(leaping){escapeLeg(target,'sprint');return;}
   escapeDirection=0;
   if(fleeIfUnsafe())return;
   const recovery=[['glance-back',1200]];
   if(Math.random()<.36)recovery.push(['shake',900]);
   playPoses(target,recovery,from=>{if(!fleeIfUnsafe())waitAtEdge(from);});
  });
 }
 function currentLocation(){
  const floor=parade.getBoundingClientRect(),cat=route.getBoundingClientRect();
  return {position:Math.max(0,Math.min(100,(cat.left-floor.left)/route.clientWidth*100)),lift:Math.max(0,floor.bottom-cat.bottom)};
 }
 const lookingBack=()=>legType==='glance-back'||legType==='shake';
 function resizeRoute(){
  const nextWidth=route.clientWidth;
  const nextPatrolWidth=footerInner?Math.min(nextWidth,Math.max(1,footerInner.clientWidth-sprite.clientWidth)):nextWidth;
  if(!nextWidth||(nextWidth===width&&nextPatrolWidth===patrolWidth))return;
  width=nextWidth;
  patrolWidth=nextPatrolWidth;
  if(!movement){
   const left=trackEnd(-1),right=trackEnd(1);
   const position=left+(right-left)*between(.12,.88);
   direction=position<50?1:-1;
   settle(position);
  }else{
   const {position,lift}=currentLocation();
   const fitted=Math.max(trackEnd(-1,true),Math.min(trackEnd(1,true),position));
   if(legType==='sprint')escapeLeg(fitted,'sprint',undefined,lift);
   else if(legType==='walk-home')walkHome(fitted);
   else if((waitingAtEdge||lookingBack())&&Math.abs(fitted-position)>.001)waitAtEdge(fitted);
   else if(legType!=='leap'&&(toyMotion||legType==='walk'||Math.abs(fitted-position)>.001))settle(fitted);
  }
  watchPointer();
 }
 function safeToRest(){
  const threat=pointer||lastThreat;
  if(!threat)return true;
  const box=sprite.getBoundingClientRect();
  const dx=threat.x-box.left-box.width/2,dy=threat.y-box.top-box.height/2;
  const safeX=Math.min(box.width+60,width*.42);
  return (dx/safeX)**2+(dy/(box.height+36))**2>1;
 }
 function fleeIfUnsafe(){
  const threat=pointer||lastThreat;
  if(!threat||safeToRest())return false;
  const box=sprite.getBoundingClientRect();
  return dodge(threat.x-box.left-box.width/2,threat);
 }
 function dodge(pointerOffset,point=null,time=performance.now()){
  if(!movement||legType==='leap')return false;
  const {position,lift}=currentLocation();
  const threatX=position*width/100+pointerOffset;
  const leftDistance=Math.abs(threatX-trackEnd(-1,true)*width/100);
  const rightDistance=Math.abs(threatX-trackEnd(1,true)*width/100);
  const advantage=rightDistance-leftDistance;
  let farSide=Math.abs(advantage)<1?(pointerOffset<0?1:-1):Math.sign(advantage);
  if(escapeDirection&&farSide!==escapeDirection){
   // Commit across the centre line. Turn early only if the current destination is already blocked.
   const blocked=(escapeDirection>0?rightDistance:leftDistance)<sprite.clientWidth;
   if(Math.abs(advantage)<Math.min(132,Math.max(46,width*.12))||(!blocked&&time<nextTurn))farSide=escapeDirection;
  }
  const newCourse=escapeDirection!==farSide;
  const ahead=farSide*pointerOffset;
  const movedAhead=point&&lastThreat&&Math.abs(point.x-lastThreat.x)>sprite.clientWidth*.65;
  const mustLeap=ahead>2&&(newCourse||armed||movedAhead);
  if(!newCourse&&!mustLeap)return false;
  waitingAtEdge=false;
  homeSpot=null;
  parkedPointer=null;
  if(newCourse)nextTurn=time+760;
  escapeDirection=farSide;
  lastThreat=point;
  nextDodge=time+320;
  const runway=Math.abs(trackEnd(farSide,true)-position)*width/100;
  if(mustLeap&&runway>ahead+sprite.clientWidth*.35){
   const distance=Math.min(runway*.88,Math.max(sprite.clientWidth*2.2,ahead+sprite.clientWidth/2+35));
   const landing=position+farSide*distance/width*100;
   escapeLeg(position,'leap',landing,lift);
  }else escapeLeg(position,'sprint',undefined,lift);
  return true;
 }
 function checkProximity(point,time,touch=false){
  if(!movement)return false;
  if(!touch&&parkedPointer){
   if(Math.hypot(point.x-parkedPointer.x,point.y-parkedPointer.y)<4)return false;
   parkedPointer=null;
  }
  if(legType==='leap')return false;
  const box=sprite.getBoundingClientRect();
  const dx=point.x-box.left-box.width/2,dy=point.y-box.top-box.height/2;
  const rx=box.width/2+30,ry=box.height/2+18;
  const distance=(dx/rx)**2+(dy/ry)**2;
  if(distance>1.65)armed=true;
  if(distance<=1&&(armed||touch||escapeDirection)&&time>=nextDodge){
   if(dodge(dx,point,time))armed=false;
  }else if(lookingBack()&&distance<=4&&!safeToRest()){
   dodge(dx,point,time);
  }
  if(start===end||Math.abs(dy)>ry+16)return false;
  const relativeX=point.x-parade.getBoundingClientRect().left-box.width/2;
  return relativeX>=Math.min(start,end)*width/100-rx&&relativeX<=Math.max(start,end)*width/100+rx;
 }
 function samplePointer(time){
  pointerFrame=0;
  if(!pointer||!visible||document.hidden)return;
  if(checkProximity(pointer,time))watchPointer();
 }
 document.addEventListener('pointermove',event=>{
  if(event.pointerType==='touch')return;
  if(waitingAtEdge&&visible&&!document.hidden&&(!pointer||event.clientX!==pointer.x||event.clientY!==pointer.y)){
   movement.currentTime=0;
   pose.currentTime=0;
  }
  pointer={x:event.clientX,y:event.clientY};
  watchPointer();
 },{passive:true});
 window.addEventListener('scroll',watchPointer,{passive:true});
 document.addEventListener('pointerout',event=>{
  if(!event.relatedTarget){pointer=null;parkedPointer=null;lastThreat=null;armed=true;}
 },{passive:true});
 document.addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch'&&visible&&!document.hidden){
   pointer=null;
   checkProximity({x:event.clientX,y:event.clientY},performance.now(),true);
  }
 },{passive:true});
 sprite.addEventListener('click',event=>{
  if(event.detail===0)dodge(direction);
 });
 resizeRoute();
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(resizeRoute);
  observer.observe(route);
  if(footerInner)observer.observe(footerInner);
 }
 else window.addEventListener('resize',resizeRoute);
 document.addEventListener('visibilitychange',syncPlayback);
 if(typeof IntersectionObserver==='function'){
  const observer=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   syncPlayback();
  });
  observer.observe(parade);
 }
}

function connect() {
 if(preview) for(const link of document.querySelectorAll('a[href]')) {
   const href=link.getAttribute('href');
   if(/^post-[a-z0-9_-]+\.html$/i.test(href)) {const url=new URL('news.html',location.href);url.searchParams.set('preview','1');url.searchParams.set('post',href.slice(5,-5));link.href=url.pathname+url.search;}
   else if(/^(index|research|people|students|publications|news|activities|join)\.html/.test(href)) {const url=new URL(href,location.href);url.searchParams.set('preview','1');link.href=url.pathname+url.search+url.hash;}
 }
 const search=document.getElementById('publication-search'), year=document.getElementById('publication-year');
 const publicationSearchText=value=>String(value).normalize('NFKD').replace(/\p{M}/gu,'').replace(/[‐‑‒–—−]/g,'-').toLowerCase();
 const copiedForms=value=>{
  const cleaned=value.replace(/^(?:doi:\s*)?[\s“‘"'(<\[]*/i,'');
  return [...new Set([cleaned,cleaned.replace(/[.,;:!?\])>”’"']+$/u,'')])].filter(Boolean);
 };
 const publicationURL=value=>{
  if(!/^(?:https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\/)[^\s]+$/i.test(value||''))return null;
  try{
   const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
   const host=url.hostname.replace(/^www\./i,'');
   const path=publicationSearchText(decodeURIComponent(url.pathname).replace(/\/+$/,''));
   const articlePath=path.replace(/(\/articles\/[^/]+)\/(?:figures|tables)\/\d+$/,'$1').replace(/\.pdf$|\/(?:full|abstract|epdf|pdf)$/,'');
   return {source:host+path+url.search+url.hash,article:host+articlePath,doi:path.match(/\/(10\.\d{4,9}\/.+)$/)?.[1]||''};
  }catch{return null;}
 };
 function filterPublications(){
  if(!search||!year)return;
  if(!year.value)year.value='all';
  const raw=search.value.trim(), selected=year.value, copied=copiedForms(raw);
  const pastedURLs=copied.map(publicationURL).filter(Boolean);
  const pastedDOIs=copied.filter(value=>/^10\.\d{4,9}\/\S+$/i.test(value)).map(publicationSearchText);
  const terms=publicationSearchText(raw.replace(/^doi:\s*/i,'')).split(/\s+/).filter(Boolean);
  const articles=[...document.querySelectorAll('#publication-results .publication')];
  let count=0;
  articles.forEach(article=>{
   const text=publicationSearchText(article.dataset.search||article.textContent);
   const group=article.closest('.publication-year-group')?.dataset.publicationYear||article.dataset.year;
   const doi=publicationSearchText(article.dataset.publicationDoi||'');
   const matches=pastedURLs.length
    ?pastedURLs.some(url=>url.article===publicationURL(article.dataset.publicationUrl)?.article||url.source===publicationURL(article.dataset.publicationFigureSource)?.source||(doi&&url.doi&&(url.doi===doi||url.doi.replace(/\.pdf$/,'')===doi)))
    :pastedDOIs.includes(doi)||terms.every(term=>text.includes(term));
   const visible=matches&&(selected==='all'||group===selected);
   article.hidden=!visible;if(visible) count++;
  });
  document.querySelectorAll('#publication-results .publication-year-group').forEach(group=>{
   group.hidden=!group.querySelector('.publication:not([hidden])');
  });
  document.getElementById('result-count').textContent=`${count} publication${count===1?'':'s'}`;
  document.getElementById('no-results').hidden=count!==0;
  const active=!!raw||selected!=='all';
  search.closest('details').toggleAttribute('data-active',active);
  document.getElementById('publication-filter-state').hidden=!active;
  const queryLabel=document.getElementById('publication-filter-query');
  queryLabel.hidden=!raw;
  queryLabel.textContent=raw?`“${raw}”`:'';
  document.getElementById('publication-filter-count').textContent=`${count} result${count===1?'':'s'}${selected==='all'?'':' · '+year.selectedOptions[0].textContent}`;
  document.getElementById('publication-filter-reset').hidden=!active;
  document.getElementById('publication-filter-clear').hidden=!active;
 }
 if(search&&year){
  search.addEventListener('input',filterPublications);year.addEventListener('change',filterPublications);
  document.querySelectorAll('[data-clear-publication-filters]').forEach(button=>button.addEventListener('click',()=>{
   search.value='';year.value='all';filterPublications();
   const details=search.closest('details'),target=details&&!details.open?details.querySelector('summary'):search;
   target?.focus({preventScroll:true});
  }));
  filterPublications();
  window.addEventListener('pageshow',filterPublications);
 }
 const viewer=document.getElementById('image-viewer');
 if(viewer&&typeof viewer.showModal==='function') {
  let figureTrigger,crop,mode,fitWidth=0;
  const close=viewer.querySelector('.figure-viewer-close'),image=viewer.querySelector('img');
  const source=viewer.querySelector('.figure-viewer-source'),original=viewer.querySelector('.figure-viewer-original');
  const label=viewer.querySelector('.figure-viewer-label'),modes=viewer.querySelector('.figure-viewer-modes');
  const viewport=viewer.querySelector('.figure-viewer-viewport'),frame=viewer.querySelector('.figure-viewer-frame');
  const zoom=viewer.querySelector('.figure-viewer-zoom'),fit=viewer.querySelector('.figure-viewer-fit');
  const setFrame=()=>{
   const {figureWidth,figureHeight}=figureTrigger.dataset;
   const width=image.naturalWidth||Number(figureWidth),height=image.naturalHeight||Number(figureHeight);
   frame.hidden=!(width&&height);
   if(frame.hidden)return;
   const panel=mode==='panel'?crop:null;
   const visibleWidth=width*(panel?.width||1),visibleHeight=height*(panel?.height||1);
   frame.style.setProperty('--figure-ratio',visibleWidth/visibleHeight);
   frame.style.setProperty('--figure-natural-width',`${visibleWidth}px`);
   frame.style.setProperty('--figure-image-width',panel?`${100/panel.width}%`:'100%');
   frame.style.setProperty('--figure-image-left',panel?`${-100*panel.x/panel.width}%`:'0');
   frame.style.setProperty('--figure-image-top',panel?`${-100*panel.y/panel.height}%`:'0');
  };
  const resetZoom=()=>{
   fitWidth=0;
   frame.style.removeProperty('--figure-zoom-width');
   viewport.removeAttribute('tabindex');
   viewport.scrollTo(0,0);
   zoom.setAttribute('aria-disabled',String(frame.hidden));
  };
  const setMode=value=>{
   mode=value;
   const {figureTitle,figureLabel,figureOriginalAlt}=figureTrigger.dataset;
   const thumbnailAlt=figureTrigger.querySelector('img').alt;
   label.textContent=mode==='panel'?(crop.label||'Selected panel'):figureLabel;
   label.hidden=!label.textContent;
   image.alt=mode==='panel'?(thumbnailAlt||`Selected panel from ${figureTitle}`):(figureOriginalAlt||thumbnailAlt||figureTitle);
   modes.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.figureMode===mode)));
   setFrame();
   resetZoom();
  };
  modes.addEventListener('click',event=>{
   const value=event.target.dataset.figureMode;
   if(value&&value!==mode)setMode(value);
  });
  zoom.addEventListener('click',()=>{
   if(zoom.getAttribute('aria-disabled')==='true')return;
   const current=frame.getBoundingClientRect();
   fitWidth||=current.width;
   if(!fitWidth)return;
   const width=Math.min(current.width*1.5,fitWidth*6);
   const centerX=(viewport.scrollLeft+viewport.clientWidth/2-frame.offsetLeft)/current.width;
   const centerY=(viewport.scrollTop+viewport.clientHeight/2-frame.offsetTop)/current.height;
   frame.style.setProperty('--figure-zoom-width',`${width}px`);
   viewport.tabIndex=0;
   viewport.scrollTo(frame.offsetLeft+centerX*width-viewport.clientWidth/2,frame.offsetTop+centerY*frame.offsetHeight-viewport.clientHeight/2);
   zoom.setAttribute('aria-disabled',String(width>=fitWidth*6));
  });
  fit.addEventListener('click',resetZoom);
  image.addEventListener('load',()=>{
   if(!viewer.open)return;
   setFrame();
   if(!fitWidth)resetZoom();
  });
  document.querySelectorAll('[data-figure-image]').forEach(link=>link.addEventListener('click',event=>{
   if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();figureTrigger=link;
   viewer.querySelector('h2').textContent=link.dataset.figureTitle;
   const {figureSource,figureImage,figureCrop}=link.dataset;
   crop=JSON.parse(figureCrop||'null');
   const thumbnail=link.querySelector('img');
   const imageURL=link.href.startsWith('blob:')?link.href:thumbnail.src.startsWith('blob:')?thumbnail.src:figureImage;
   image.src=imageURL;
   original.href=imageURL;
   source.hidden=!figureSource;
   if(figureSource)source.href=figureSource;
   else source.removeAttribute('href');
   modes.hidden=!crop;
   setMode(crop?'panel':'full');
   viewer.showModal();viewer.scrollTop=0;close.focus({preventScroll:true});
  }));
  close.addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',event=>{
   if(event.target!==viewer)return;
   const bounds=viewer.getBoundingClientRect();
   if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)viewer.close();
  });
  viewer.addEventListener('close',()=>{
   image.removeAttribute('src');
   figureTrigger?.focus({preventScroll:true});
  });
 }
 const categoryLinks=[...document.querySelectorAll('.news-categories [data-category]')];
 if(categoryLinks.length){
  const filterNews=category=>{
   const selected=categoryLinks.find(link=>link.dataset.category===category)||categoryLinks[0];
   let count=0;
   categoryLinks.forEach(link=>{if(link===selected)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');});
   document.querySelectorAll('#news-results .news-entry').forEach(article=>{
    const visible=selected.dataset.category==='all'||article.dataset.category===selected.dataset.category;
    article.hidden=!visible;
    if(visible){count++;setPostCategory(article.querySelector('.highlight-link'),selected.dataset.category);}
   });
   document.getElementById('news-count').textContent=`${count} news item${count===1?'':'s'}`;
  };
  const categoryFromURL=()=>new URLSearchParams(location.search).get('category')||'all';
  filterNews(categoryFromURL());
  const returnEntry=document.getElementById(location.hash.slice(1));
  if(returnEntry?.matches('.highlight-entry:not([hidden])'))returnEntry.scrollIntoView();
  categoryLinks.forEach(link=>link.addEventListener('click',event=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   const url=new URL(link.href);
   if(url.href!==location.href)history.pushState(null,'',url);
   filterNews(categoryFromURL());
  }));
  window.addEventListener('popstate',()=>filterNews(categoryFromURL()));
  window.addEventListener('pageshow',()=>filterNews(categoryFromURL()));
 }
 connectArchiveReturn();
 connectPhoton();
}
connect();
document.body.dataset.ready='true';
