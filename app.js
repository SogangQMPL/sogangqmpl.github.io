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
 const outdoorLabel=sprite.ariaLabel||'Make Photon run away';
 const art=sprite.querySelector('.photon-art');
 const toy=track.querySelector('.photon-toy');
 const angerMark=parade.querySelector('.photon-anger');
 const visiting=Math.random()<.5;
 const house=parade.querySelector('.photon-house');
 const houseFloor=house.closest('.photon-house-floor');
 parade.style.setProperty('--house-position',String(.06+Math.random()*.88));
 if(!visiting||typeof art?.animate!=='function'){
  template.remove();
  return;
 }
 house.alt="Photon’s soft cat cave with a teal cushion and violet perch.";
 template.replaceWith(track);

 // Sprite-sheet rows are registered to the same baseline in both directions.
 function frame(column,row,offset,lastRow=3){
  return {backgroundPosition:`${column/7*100}% ${row/lastRow*100}%`,offset,easing:'steps(1, end)'};
 }
 const runningFrames=row=>Array.from({length:9},(_,i)=>frame(i%8,row,i/8));
 const rightFrames=runningFrames(1),leftFrames=runningFrames(2);
 // Row 3 jumps toward the viewer. For a sideways bound, column 2 of each running row has all four paws in the air.
 const boundFrames=row=>[[0,0],[1,.12],[2,.26],[3,.84],[0,.96],[0,1]].map(([col,at])=>frame(col,row,at));
 const rightBound=boundFrames(1),leftBound=boundFrames(2);
 function travelFrames(gait){
  if(gait==='bound')return direction>0?rightBound:leftBound;
  return direction>0?rightFrames:leftFrames;
 }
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
 function shuffledChoice(names,historyKey){
  let seen=[];
  return ()=>{
   if(historyKey){
    try{seen=(localStorage.getItem(historyKey)||'').split(',').filter(name=>names.includes(name));}
    catch{/* Storage is optional for the mascot. */}
   }
   let available=names.filter(name=>!seen.includes(name));
   if(!available.length){
    available=names.filter(name=>name!==seen.at(-1));
    seen=[];
   }
   const choice=available[Math.floor(Math.random()*available.length)];
   seen.push(choice);
   if(historyKey){
    try{localStorage.setItem(historyKey,seen.join(','));}
    catch{/* Keep using the in-memory shuffle when storage is unavailable. */}
   }
   return choice;
  };
 }
 const chooseOpening=shuffledChoice(['stretch','groom','observe','nest','perch','toy'],'qmpl-photon-openings');
 let opening;
 const chooseToy=shuffledChoice(['catch','miss','nudge']);
 const choosePerchRest=shuffledChoice(['sit','loaf','nap','groom','wash']);
 const activityWeights={observe:5,groom:4,stretch:4,nest:2,relocate:1,perch:3,house:3,toy:3};
 let lastActivity='';
 let previousActivity='';

 let width=0,houseFloorWidth=0,direction=1,start=4,end=4;
 let movement,pose,toyMotion,houseDepth,houseMask,legType;
 let nativeGait=null;
 let houseVisit=null;
 let perchVisit=null;
 let pointer=null,pointerFrame=0,armed=true,nextDodge=0,lastThreat=null;
 let angerMotion=null,chaseCount=0,lastChaseAt=-Infinity,lastChasePoint=null,movedAway=true;
 let calmClock=null;
 let refuge=null;
 let doorHover=false,mergeDoorPress=false,previousDoorGesture=-Infinity,nextSwipe=0;
 let swipeClock=null,afterSwipe=null;
 let escapeDirection=0,nextTurn=0;
 let waitingAtEdge=false,afterWalkHome=null,parkedPointer=null;
 let visible=typeof IntersectionObserver!=='function';
 function watchPointer(){
  if(refuge){releaseRefugeWhenSafe();return;}
  if(parade.dataset.houseStage==='inside')return;
  if(!pointerFrame&&pointer&&visible&&!document.hidden)pointerFrame=requestAnimationFrame(samplePointer);
 }
 function syncPlayback(){
  const playing=visible&&!document.hidden;
  if(!movement){
   if(playing)resizeRoute();
   return;
  }
  if(!playing)resetDoorGestures();
  if(calmClock){if(playing)calmClock.play();else calmClock.pause();}
  if(angerMotion){if(playing)angerMotion.play();else angerMotion.pause();}
  parade.toggleAttribute('data-playing',playing);
  for(const animation of [movement,pose,toyMotion,houseDepth,houseMask].filter(Boolean)){
   if(playing&&!refuge?.exit)animation.play();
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
   houseDepth?.cancel();
   houseMask?.cancel();
  }
  start=from;
  end=to;
  if(to!==from)direction=Math.sign(to-from);
  legType=action;
  parade.dataset.action=action;
  const row=options.row||action;
  const reaction=Object.hasOwn(reactionFrames,row);
  const custom=!options.base&&(reaction||Object.hasOwn(behaviorFrames,row));
  nativeGait=custom?null:options.travel;
  sprite.classList.toggle('photon-acting',custom);
  sprite.classList.toggle('photon-facing-left',custom&&direction<0);
  art.style.backgroundImage=custom?`url("${(reaction?reactionSheet:behaviorSheet).src}")`:originalSheet;
  const path=options.path||[{transform:translation(from)},{transform:translation(to)}];
  movement=route.animate(path,{duration,fill:'both'});
  const frames=nativeGait?travelFrames(nativeGait):options.frames||reactionFrames[row]||behaviorFrames[row];
  pose=art.animate(frames,{duration:options.cycle||duration,iterations:options.loops||1,fill:'both'});
  toy.hidden=!options.ball;
  toyMotion=options.ball?toy.animate(options.ball,{duration,fill:'both'}):null;
  houseDepth=options.depth?art.animate(options.depth,{duration,fill:'both'}):null;
  houseMask=options.mask?track.animate(options.mask,{duration,fill:'both'}):null;
  movement.onfinish=onfinish;
  syncPlayback();
 }
 function refreshFacing(){
  sprite.classList.toggle('photon-facing-left',sprite.classList.contains('photon-acting')&&direction<0);
  if(nativeGait)pose.effect.setKeyframes(travelFrames(nativeGait));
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
 // Threshold beats give time, distance toward the door, and optional jump height in house heights.
 const entrances={
  sniff:{pose:'sniff',fallback:'look',pause:1250,gait:'stalk',duration:1550,beats:[[0,0],[.32,.28],[.52,.32],[.76,.72],[1,1]]},
  listen:{pose:'listen',fallback:'sit',pause:1450,gait:'walk',duration:1220,beats:[[0,0],[.24,.08],[.42,.08],[.73,.62],[1,1]]},
  stretch:{pose:'stretch',pause:1620,gait:'walk',duration:1650,beats:[[0,0],[.25,.12],[.66,.74],[1,1]]},
  crouch:{pose:'loaf',pause:980,gait:'stalk',duration:1870,beats:[[0,0],[.22,.21],[.41,.22],[.68,.57],[.79,.58],[1,1]]},
  hop:{pose:'stalk',pause:790,gait:'pounce',duration:900,beats:[[0,0],[.14,.05],[.40,.36,.22],[.57,.72,.18],[.78,.94,.03],[1,1]]},
  peek:{pose:'tilt',fallback:'look',pause:1150,gait:'stalk',duration:1780,beats:[[0,0],[.30,.48],[.55,.48],[.69,.56],[.76,.56],[1,1]]},
  'look-back':{pose:'glance-back',fallback:'groom',pause:1350,gait:'walk',duration:1040,beats:[[0,0],[.26,.10],[.47,.42],[.68,.73],[1,1]]},
  knead:{pose:'knead',fallback:'wash',pause:1750,gait:'walk',duration:1510,beats:[[0,0],[.26,.28,.035],[.4,.36],[.67,.67,.04],[.8,.78],[1,1]]},
 };
 const chooseEntrance=shuffledChoice(Object.keys(entrances));
 // Trace the dark opening in the 504 × 291 illustration, returning along the top of the cushion.
 const doorCenter=155/504;
 const doorway=[[53,201],[57,170],[65,154],[75,136],[86,123],[97,113],[107,106],[123,99],[137,95],[158,93],[176,94],[191,96],[205,101],[220,112],[235,130],[249,155],[256,176],[258,200],[247,194],[231,191],[217,190],[194,190],[177,191],[159,192],[147,191],[125,190],[106,188],[95,188],[81,190],[66,194]];
 function houseGeometry(visit){
  const stage=parade.dataset.houseStage;
  const inside=stage==='inside',exiting=stage==='exit';
  const from=inside||exiting?visit.door:visit.porch;
  const to=stage==='enter'||inside?visit.door:visit.porch;
  if(stage==='approach')return {from,to,path:[{transform:translation(from)},{transform:translation(to)}]};
  const illustration=house.getBoundingClientRect(),lane=track.getBoundingClientRect();
  const localX=x=>illustration.left-lane.left+illustration.width*x;
  const localY=y=>illustration.top-lane.top+illustration.height*y;
  const point=(x,y)=>`${x.toFixed(2)}px ${y.toFixed(2)}px`;
  const arch=doorway.map(([x,y])=>point(localX(x/504),localY(y/291)));
  const doorX=localX(doorCenter);
  function clip(depth){
   // Join the open porch to the fixed doorway. Only the part crossing the fabric rim is occluded.
   const nearRim=localX((visit.side<0?53:259)/504);
   const openPorch=doorX-visit.side*sprite.clientWidth*.8;
   const edge=openPorch+(nearRim-openPorch)*depth;
   const left=visit.side<0?-sprite.clientWidth:edge,right=visit.side<0?edge:lane.width+sprite.clientWidth;
   const bottom=lane.height;
   const porch=[point(left,0),point(right,0),point(right,bottom),point(left,bottom)];
   return `polygon(${[...arch,arch[0],...porch,porch[0],arch[0]].join(',')})`;
  }
  const beats=inside?[[0,1],[1,1]]:exiting?[[0,1],[.18,.91],[.45,.62],[.76,.26],[1,0]]:visit.shelterEntry?[[0,0],[.47,.47],[1,1]]:visit.entry.beats;
  const path=[],depth=[],mask=[];
  for(const [offset,towardDoor,hop=0] of beats){
   const indoors=Math.max(0,Math.min(1,(towardDoor-.22)/.78));
   const x=visit.porch+(visit.door-visit.porch)*towardDoor;
   path.push({offset,transform:translation(x,hop*illustration.height)});
   // Walk behind the far side of the opening at floor level. The cushion stays in front of the paws.
   const tuck=Math.max(0,(towardDoor-.47)/.53);
   const sideways=-visit.side*(illustration.width*.21+sprite.clientWidth*.75)*tuck;
   depth.push({offset,transform:`translateX(calc(var(--photon-facing,1) * ${sideways}px))`,filter:`brightness(${1-.24*indoors})`});
   mask.push({offset,clipPath:clip(indoors)});
  }
  return {from,to,path,depth,mask};
 }
 function leaveHouseVisit(){
  if(!houseVisit)return false;
  afterSwipe=null;
  resetDoorGestures();
  sprite.ariaLabel=outdoorLabel;
  houseVisit=null;
  delete parade.dataset.houseStage;
  delete parade.dataset.houseGaze;
  delete parade.dataset.houseEntrance;
  movement.onfinish=null;
  houseDepth?.cancel();
  houseMask?.cancel();
  houseDepth=null;
  houseMask=null;
  return true;
 }
 function resizeHouseVisit(){
  if(!houseVisit)return false;
  const visit=houseVisit;
  visit.door=doorSpot();
  visit.porch=visit.shelterEntry&&parade.dataset.houseStage==='enter'
   ?onTrack(visit.door+visit.porchOffset*sprite.clientWidth/width*100):yardSpot();
  visit.side=Math.sign(visit.porch-visit.door)||visit.side;
  direction=parade.dataset.houseStage==='exit'?visit.side:-visit.side;
  const layout=houseGeometry(visit);
  start=layout.from;
  end=layout.to;
  if(start!==end)direction=Math.sign(end-start);
  refreshFacing();
  movement.effect.setKeyframes(layout.path);
  houseDepth?.effect.setKeyframes(layout.depth);
  houseMask?.effect.setKeyframes(layout.mask);
  return true;
 }
 function visitHouse(position,onexit,startInside=false,sheltering=false){
  if(houseVisit)leaveHouseVisit();
  const name=startInside||sheltering?null:chooseEntrance(),entry=entrances[name],door=doorSpot();
  const side=Math.sign(position-door)||(door<50?1:-1);
  const visit={entry,door,porch:position,side,shelterEntry:sheltering,hide};
  visit.porchOffset=(position-door)*width/(100*sprite.clientWidth);
  houseVisit=visit;
  if(name)parade.dataset.houseEntrance=name;
  function phase(stage){
   if(stage!=='inside'||refuge)delete parade.dataset.houseGaze;
   if(stage==='inside'&&parade.dataset.houseStage!=='inside'){
    // Arriving under a parked cursor is not a fresh approach.
    sprite.ariaLabel="Knock twice on Photon's door for a paw swipe";
    doorHover=Boolean(pointer&&atDoorOpening(pointer));
    mergeDoorPress=false;
   }
   if(stage!=='inside'&&parade.dataset.houseStage==='inside'){
    sprite.ariaLabel=outdoorLabel;
    resetDoorGestures();
   }
   parade.dataset.houseStage=stage;
   return houseGeometry(visit);
  }
  function cross(stage){
   const exiting=stage==='exit';
   if(exiting&&swipeClock){afterSwipe=()=>cross(stage);return;}
   if(refuge)parade.dataset.refuge=stage;
   direction=exiting?visit.side:-visit.side;
   const layout=phase(stage);
   const gait=exiting||visit.shelterEntry||!behaviorsReady?'walk':entry.gait;
   const walking=gait==='walk';
   const duration=exiting?1350:visit.shelterEntry?510:entry.duration;
   const cycle=walking?(visit.shelterEntry&&!exiting?460:960):duration;
   playSegment(gait,layout.from,layout.to,duration,{...layout,travel:walking?'stride':null,cycle,loops:walking?Infinity:1},()=>{
    if(exiting){
     const porch=visit.porch;
     leaveHouseVisit();
     if(refuge){
      refuge=null;
      delete parade.dataset.refuge;
      chaseCount=0;
      parkedPointer=pointer;
      armed=true;
      settle(porch);
     }else onexit(porch);
    }else restInside();
   });
  }
  function restInside(){
   visit.porch=yardSpot();
   visit.side=Math.sign(visit.porch-visit.door)||visit.side;
   const bed=phase('inside');
   if(refuge){
    parade.dataset.refuge='inside';
    if(!refuge.announced){refuge.announced=true;showAnger();}
    refuge.rest=()=>{
     refuge.exit=null;
     restAt(visit.door,'loaf',18000,()=>{
      refuge.exit=()=>{refuge.rest=null;cross('exit');};
      releaseRefugeWhenSafe();
     },houseGeometry(visit));
    };
    refuge.rest();
    return;
   }
   const sleepy=startInside?(opening==='stretch'||opening==='nest'):Math.random()<.7;
   let duration;
   if(startInside){
    duration=sleepy?between(2900,4900):between(1700,3400);
    if(!sleepy)parade.dataset.houseGaze=opening==='perch'||opening==='groom'?'right':'left';
   }else duration=quietPause(sleepy);
   restAt(visit.door,sleepy?'nap':'loaf',duration,()=>{
    if(sleepy&&behaviorsReady){
     playSegment('wake',visit.door,visit.door,1250,houseGeometry(visit),()=>cross('exit'));
    }else cross('exit');
   },bed);
  }
  function hide(at){
   const stage=parade.dataset.houseStage;
   if(stage==='inside'){restInside();return;}
   if(stage==='enter'){parade.dataset.refuge='enter';return;}
   // Re-enter from the exact point reached while emerging, with the same doorway mask.
   const span=visit.door-visit.porch;
   const progress=stage==='exit'&&span?Math.max(0,Math.min(1,(at-visit.porch)/span)):0;
   visit.shelterEntry=true;
   visit.porchOffset=(visit.porch-visit.door)*width/(100*sprite.clientWidth);
   cross('enter');
   if(progress){
    const elapsed=progress*510;
    for(const animation of [movement,pose,houseDepth,houseMask])animation.currentTime=elapsed;
   }
  }
  if(startInside){restInside();return;}
  if(sheltering){cross('enter');return;}
  direction=-side;
  const porch=phase('approach');
  const preparation=!behaviorsReady?'sit':!reactionsReady&&entry.fallback?entry.fallback:entry.pose;
  const options=behaviorsReady?porch:{...porch,base:true,frames:[frame(0,0,0),frame(0,0,1)]};
  playSegment(preparation,position,position,entry.pause,options,()=>cross('enter'));
 }
 function perchLayout(visit){
  const perch=perchSpot(),stage=parade.dataset.perchStage;
  if(stage==='rest'){
   const transform=translation(perch.position,perch.lift);
   return {from:perch.position,to:perch.position,path:[{transform},{transform}]};
  }
  const ascending=stage==='up';
  const ground=ascending?visit.ground:yardSpot();
  const from=ascending?ground:perch.position,to=ascending?perch.position:ground;
  const distance=Math.abs(to-from)*width/100;
  // Clear the roof between the left yard and the top of the perch.
  const arch=house.clientHeight*.84;
  const path=[{offset:0,transform:translation(from,ascending?0:perch.lift)}];
  // The pounce sheet loads the hind legs in frame 0 and plants the front paws in frame 6.
  for(let step=0;step<=12;step++){
   const t=step/12;
   const height=(ascending?t:1-t)*perch.lift+4*arch*t*(1-t);
   path.push({offset:.125+.625*t,transform:translation(from+(to-from)*t,height)});
  }
  path.push({offset:1,transform:translation(to,ascending?perch.lift:0)});
  return {from,to,path,duration:Math.min(1000,Math.max(620,500+distance*1.5+perch.lift))};
 }
 function leavePerchVisit(){
  if(!perchVisit)return false;
  perchVisit=null;
  delete parade.dataset.perchStage;
  movement.onfinish=null;
  return true;
 }
 function resizePerchVisit(){
  if(!perchVisit)return false;
  perchVisit.ground=yardSpot();
  const layout=perchLayout(perchVisit);
  start=layout.from;
  end=layout.to;
  if(start!==end){
   direction=Math.sign(end-start);
   refreshFacing();
  }
  movement.effect.setKeyframes(layout.path);
  return true;
 }
 function visitPerch(position,onexit){
  if(perchVisit)leavePerchVisit();
  const visit={ground:position};
  perchVisit=visit;
  function jump(stage,onland){
   parade.dataset.perchStage=stage;
   const layout=perchLayout(visit);
   direction=Math.sign(layout.to-layout.from)||direction;
   const options={path:layout.path,row:'pounce',travel:'bound',base:!behaviorsReady};
   playSegment('perch-jump',layout.from,layout.to,layout.duration,options,onland);
  }
  function climbDown(){
   jump('down',()=>{
    const landing=end;
    leavePerchVisit();
    onexit(landing);
   });
  }
  jump('up',()=>{
   parade.dataset.perchStage='rest';
   const activity=behaviorsReady?choosePerchRest():'sit';
   function rest(posture){
    const layout=perchLayout(visit);
    restAt(layout.from,posture,quietPause(posture==='nap'),climbDown,{path:layout.path});
   }
   if(activity==='groom'||activity==='wash'){
    const layout=perchLayout(visit),cycle=between(1250,1650);
    playSegment(activity,layout.from,layout.to,cycle*2,{path:layout.path,cycle,loops:2},()=>rest('loaf'));
   }else rest(activity);
  });
 }
 function trackEnd(side){
  // The 144px art cell extends a quarter of the 96px hitbox on each side.
  const inset=Math.min(49,sprite.clientWidth/4/width*100);
  return side>0?100-inset:inset;
 }
 function onTrack(position){
  return Math.max(trackEnd(-1),Math.min(trackEnd(1),position));
 }
 function housePosition(at){
  const box=house.getBoundingClientRect();
  const x=box.left-parade.getBoundingClientRect().left+box.width*at;
  return onTrack((x-sprite.clientWidth/2)*100/width);
 }
 function doorSpot(){return housePosition(doorCenter);}
 function perchSpot(){
  const box=house.getBoundingClientRect();
  return {position:housePosition(.845),lift:box.height*(1-.23)};
 }
 // Leave room for the tail and the widest playing pose between Photon and the house.
 function yardSpot(bodyWidthsFromHouse=1.2){
  return onTrack(housePosition(0)-bodyWidthsFromHouse*sprite.clientWidth*100/width);
 }
 function outsideRestArea(position){
  return position<yardSpot(2.65)-.001||position>yardSpot(.84)+.001;
 }
 function restAt(position,action,duration,onfinish,options={}){
  // Long holds share one native timeline with a few short blinks or breaths. No idle JavaScript clock is needed.
  const base=!behaviorsReady;
  // In the cave the eyes and sleep marks depict the posture while the sprite sheets load.
  if(base&&parade.dataset.houseStage!=='inside')action='sit';
  const row=base?0:behaviors.indexOf(action),rows=base?3:11;
  const columns=base?[0,1,2,3,4,5,0]:[0,1,2,3,4,5,6,7,0];
  const frames=[frame(0,row,0,rows)];
  const gesture=action==='nap'?1500:action==='loaf'?900:650;
  for(let at=between(6000,10000);at+gesture<duration;at+=gesture+between(10000,18000)){
   columns.forEach((column,i)=>frames.push(frame(column,row,(at+gesture*i/(columns.length-1))/duration,rows)));
  }
  frames.push(frame(0,row,1,rows));
  playSegment(action,position,position,duration,{...options,frames,base},()=>onfinish(position));
 }
 function quietPause(asleep){
  const roll=Math.random();
  if(asleep)return roll<.25?between(18,32)*1000:between(34,80)*1000;
  if(roll<.22)return between(3,8)*1000;
  if(roll<.67)return between(11,24)*1000;
  return between(27,52)*1000;
 }
 function settle(position,preferred){
  if(outsideRestArea(position)&&Math.abs(yardSpot()-position)*width/100>2){
   walkHome(position,porch=>settle(porch,preferred));
   return;
  }
  const action=preferred||(Math.random()<.56?'loaf':'sit'),asleep=action==='nap';
  restAt(position,action,quietPause(asleep),()=>{
   if(!behaviorsReady){settle(position);return;}
   if(asleep){
    const waking=[['wake',1500],['rub-eyes',1250]];
    if(Math.random()<.45)waking.unshift(['dream',1200]);
    playPoses(position,waking,beginActivity);
   }else beginActivity(position);
  });
 }
 function activityEnd(side){
  return yardSpot(side>0?.98:2.55);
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
  const left=ballMargin,right=Math.min(100-ballMargin,housePosition(0)-8*100/width);
  const ball=(x,offset,lift=floorLift,opacity=1)=>({transform:translation(Math.max(left,Math.min(right,x)),lift),offset,opacity});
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
   ['chase',chaseTo,chaseTime,{travel:'stride',cycle:800,loops:Infinity,ball:[ball(chaseFrom,0),ball(catchAt,.85),ball(catchAt,1)]}],
   ['pounce',landing,900,{path:[reach(chaseTo,0),reach(chaseTo,.125),reach(chaseTo+(landing-chaseTo)*.52,.42,22),reach(landing,.75),reach(landing,1)],ball:finishBall}],
  ];
  if(outcome==='catch'){
   const chest=landing+offsetAt(87),lift=liftAt(83);
   stages.push(['hug',landing,2600,{ball:[ball(catchAt,0),ball(chest,.24,lift),ball(chest,.84,lift),ball(chest,1,lift,0)]}]);
  }else if(outcome==='miss')stages.push(['search',landing,1850,{}]);
  playSequence(position,stages,settle);
 }
 function beginActivity(position){
  const choices=Object.entries(activityWeights).filter(([name])=>name!==lastActivity&&name!==previousActivity);
  let draw=Math.random()*choices.reduce((total,[,weight])=>total+weight,0);
  const [name]=choices.find(([,weight])=>(draw-=weight)<0);
  runActivity(position,name);
 }
 function runActivity(position,name){
  previousActivity=lastActivity;
  lastActivity=name;
  if(name==='perch')walkHome(position,porch=>visitPerch(porch,settle));
  else if(name==='house')walkHome(position,porch=>visitHouse(porch,settle));
  else if(name==='toy')playToy(position);
  else playYardActivity(position,name);
 }
 function playYardActivity(position,name){
  if(name==='relocate'){
   const target=yardSpot(between(3.2,5));
   const step=Math.abs(target-position);
   if(step*width/100<8){settle(position);return;}
   direction=target>position?1:-1;
   playPoses(position,[['sniff',1250]],()=>{
    const duration=Math.max(1,step*width/100/58*1000);
    playSegment('walk',position,target,duration,{travel:'stride',cycle:1220,loops:Infinity},()=>{
     restAt(target,'sit',between(3500,7000),()=>walkHome(target,settle));
    });
   });
  }else if(name==='nest')playPoses(position,[['knead',1650]],from=>settle(from,'nap'));
  else{
   const activities={
    observe:Math.random()<.5?[['listen',1200],['look',1500]]:[['look',1250],['tail-wrap',1300]],
    groom:Math.random()<.5?[['groom',1200,2],['wash',1300]]:[['wash',1300],['groom',1200]],
    stretch:[['stretch',between(1500,2100)]],
   };
   playPoses(position,activities[name],settle);
  }
 }
 function walkHome(position,onArrival){
  const target=yardSpot();
  afterWalkHome=onArrival;
  if(Math.abs(target-position)*width/100<1){onArrival(target);return;}
  direction=target>=position?1:-1;
  const speed=Math.max(36,Math.min(80,width*.085));
  const duration=Math.max(1,Math.abs(target-position)*width/100/speed*1000);
  playSegment('walk-home',position,target,duration,{travel:'stride',cycle:1200,loops:Infinity},()=>onArrival(target));
 }
 function playOnPorch(position){
  restAt(position,Math.random()<.6?'loaf':'sit',between(4500,8000),()=>{
   if(behaviorsReady)beginActivity(position);
   else settle(position);
  });
 }
 function startOuting(position){
  if(behaviorsReady||opening==='perch')runActivity(position,opening);
  else settle(position);
 }
 function waitAtEdge(position){
  waitingAtEdge=true;
  restAt(position,'sit',between(4500,7000),()=>{
   waitingAtEdge=false;
   armed=true;
   lastThreat=null;
   // A cat coming back of its own accord can pass a still cursor. A fresh approach can startle it again.
   parkedPointer=pointer;
   walkHome(position,playOnPorch);
  });
 }
 function fallTime(lift){
  return Math.min(400,Math.max(130,Math.sqrt(2*lift/1800)*1000));
 }
 function descentPath(from,to,lift,duration){
  if(lift<=1)return;
  const landAt=Math.min(.94,fallTime(lift)/duration);
  const frames=[0,.25,.5,.75,1].map(t=>({
   offset:landAt*t,transform:translation(from+(to-from)*landAt*t,lift*(1-t*t)),
  }));
  frames.push({offset:1,transform:translation(to)});
  return frames;
 }
 function rushToDoor(position,lift){
  const door=doorSpot(),delta=position-door;
  // Start the doorway occlusion on the side Photon is approaching. Never run past the door to reach the usual yard.
  const threshold=door+Math.sign(delta)*Math.min(Math.abs(delta),sprite.clientWidth*.55*100/width);
  const distance=Math.abs(position-threshold)*width/100;
  if(distance<.6&&lift<1){
   visitHouse(position,settle,false,true);
   return;
  }
  const duration=Math.max(1,distance/300*1000,lift>1?fallTime(lift):0);
  const path=descentPath(position,threshold,lift,duration);
  direction=Math.sign(door-position)||direction;
  playSegment('refuge-run',position,threshold,duration,{travel:'stride',path,cycle:460,loops:Infinity},()=>{
   visitHouse(threshold,settle,false,true);
  });
 }
 function takeRefuge(position,lift){
  refuge={announced:false,exit:null,rest:null};
  parade.dataset.refuge='return';
  escapeDirection=0;
  waitingAtEdge=false;
  parkedPointer=null;
  lastThreat=null;
  if(calmClock){calmClock.onfinish=null;calmClock.cancel();calmClock=null;}
  if(houseVisit){houseVisit.hide(position);return;}
  leavePerchVisit();
  rushToDoor(position,lift);
 }
 function nearDoor(point){
  if(!point)return false;
  const box=house.getBoundingClientRect();
  const dx=(point.x-box.left-box.width*doorCenter)/(sprite.clientWidth*.86);
  const dy=(point.y-box.top-box.height*.64)/(sprite.clientHeight*.77);
  return dx*dx+dy*dy<=1;
 }
 function atDoorOpening(point,margin=0){
  const box=house.getBoundingClientRect();
  const dx=(point.x-box.left-box.width*doorCenter)/(Math.max(19,box.width*.21)+margin);
  const dy=(point.y-box.top-box.height*.52)/(Math.max(17,box.height*.19)+margin);
  return dx*dx+dy*dy<=1;
 }
 function finishSwipe(){
  if(!swipeClock)return;
  swipeClock.onfinish=null;
  swipeClock.cancel();
  swipeClock=null;
  delete parade.dataset.houseSwipe;
  const resume=afterSwipe;
  afterSwipe=null;
  if(resume)resume();
 }
 function resetDoorGestures(){
  doorHover=false;
  mergeDoorPress=false;
  previousDoorGesture=-Infinity;
  nextSwipe=0;
  finishSwipe();
 }
 function doorGesture(point,time){
  if(time<nextSwipe)return;
  if(time-previousDoorGesture>5000){previousDoorGesture=time;return;}
  previousDoorGesture=-Infinity;
  nextSwipe=time+1400;
  const box=house.getBoundingClientRect();
  parade.dataset.houseSwipe=point&&point.x<box.left+box.width*doorCenter?'left':'right';
  // Keep the marks visible briefly after the paw tucks back inside.
  swipeClock=house.animate([{},{}],{duration:820});
  swipeClock.onfinish=finishSwipe;
 }
 function moveAtDoor(point,previous){
  if(!visible||document.hidden||parade.dataset.houseStage!=='inside')return;
  if(doorHover){
   if(!atDoorOpening(point,10)){doorHover=false;mergeDoorPress=false;}
  }else if(atDoorOpening(point)){
   doorHover=true;
   if(previous&&atDoorOpening(previous))return;
   mergeDoorPress=true;
   doorGesture(point,point.movedAt);
  }
 }
 function releaseRefugeWhenSafe(){
  if(!visible||document.hidden)return;
  if(parade.dataset.refuge==='exit'&&nearDoor(pointer)){
   houseVisit.hide(currentLocation().position);
   return;
  }
  if(!refuge?.exit||nearDoor(pointer))return;
  const leave=refuge.exit;
  refuge.exit=null;
  leave();
 }
 function escapeLeg(position,action,landing,initialLift=0){
  const leaping=action==='leap';
  direction=escapeDirection;
  const target=leaping?landing:trackEnd(direction);
  const distance=Math.abs(target-position)/100*width;
  const duration=leaping?600:Math.max(1,distance/280*1000);
  const path=leaping?leapFrames(position,target,initialLift):descentPath(position,target,initialLift,duration);
  const gait=leaping?{row:'pounce',travel:'bound',base:!behaviorsReady}:{travel:'stride'};
  playSegment(action,position,target,duration,{path,...gait,cycle:leaping?duration:480,loops:leaping?1:Infinity},()=>{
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
  // A page opened in the background should not use up a routine no one has seen.
  if(!movement&&(!visible||document.hidden))return;
  const nextWidth=route.clientWidth;
  const nextFloorWidth=houseFloor.clientWidth;
  if(!nextWidth||(nextWidth===width&&nextFloorWidth===houseFloorWidth))return;
  width=nextWidth;
  houseFloorWidth=nextFloorWidth;
  if(!movement){
   opening=chooseOpening();
   visitHouse(yardSpot(),startOuting,true);
  }else{
   const {position,lift}=currentLocation();
   const fitted=onTrack(position);
   if(resizeHouseVisit()||resizePerchVisit()){if(refuge)releaseRefugeWhenSafe();return;}
   if(refuge){rushToDoor(fitted,lift);return;}
   if(legType==='sprint')escapeLeg(fitted,'sprint',undefined,lift);
   else if(legType==='walk-home')walkHome(fitted,afterWalkHome);
   else if((waitingAtEdge||lookingBack())&&Math.abs(fitted-position)>.001)waitAtEdge(fitted);
   else if(!waitingAtEdge&&!lookingBack()&&legType!=='leap'&&(toyMotion||legType==='walk'||Math.abs(fitted-position)>.001||outsideRestArea(fitted)))settle(fitted);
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
 function hideAnger(){
  angerMotion.onfinish=null;
  angerMotion.cancel();
  angerMotion=null;
  angerMark.hidden=true;
 }
 function showAnger(){
  angerMark.hidden=false;
  angerMotion=angerMark.animate([{opacity:0},{opacity:1,offset:.045},{opacity:1,offset:.9},{opacity:0}],{duration:2900,fill:'both'});
  angerMotion.onfinish=hideAnger;
 }
 function restartCalmClock(){
  if(calmClock){
   calmClock.currentTime=0;
   calmClock.play();
   return;
  }
  // No visual effect; this quiet interval pauses with the mascot when the footer is out of view.
  calmClock=parade.animate([{},{}],{duration:18000});
  calmClock.onfinish=()=>{
   calmClock.cancel();
   calmClock=null;
   chaseCount=0;
  };
 }
 function countChase(input,point,time){
  if((input!=='mouse'&&input!=='touch')||time-lastChaseAt<900)return false;
  // A stationary cursor can still trigger a safety dodge as Photon walks past it.
  if(input==='mouse'&&(!movedAway||time-point.movedAt>700))return false;
  lastChaseAt=time;
  lastChasePoint=point;
  movedAway=input!=='mouse';
  chaseCount++;
  if(chaseCount<3)restartCalmClock();
  return true;
 }
 function dodge(pointerOffset,point=null,time=performance.now(),input){
  if(!movement||refuge||parade.dataset.houseStage==='inside')return false;
  const {position,lift}=currentLocation();
  if(chaseCount===2&&countChase(input,point,time)){
   takeRefuge(position,lift);
   return true;
  }
  if((input==='mouse'||input==='touch')&&time<nextDodge)return false;
  if(legType==='leap')return false;
  const threatX=position*width/100+pointerOffset;
  const leftDistance=Math.abs(threatX-trackEnd(-1)*width/100);
  const rightDistance=Math.abs(threatX-trackEnd(1)*width/100);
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
  if(chaseCount<2)countChase(input,point,time);
  waitingAtEdge=false;
  leaveHouseVisit();
  leavePerchVisit();
  parkedPointer=null;
  if(newCourse)nextTurn=time+760;
  escapeDirection=farSide;
  lastThreat=point;
  nextDodge=time+320;
  const runway=Math.abs(trackEnd(farSide)-position)*width/100;
  if(mustLeap&&runway>ahead+sprite.clientWidth*.35){
   const distance=Math.min(runway*.88,Math.max(sprite.clientWidth*2.2,ahead+sprite.clientWidth/2+35));
   const landing=position+farSide*distance/width*100;
   escapeLeg(position,'leap',landing,lift);
  }else escapeLeg(position,'sprint',undefined,lift);
  return true;
 }
 function checkProximity(point,time,touch=false){
  if(!movement||refuge||parade.dataset.houseStage==='inside')return false;
  if(!touch&&parkedPointer){
   if(Math.hypot(point.x-parkedPointer.x,point.y-parkedPointer.y)<4)return false;
   parkedPointer=null;
  }
  if(legType==='leap'&&chaseCount<2)return false;
  const box=sprite.getBoundingClientRect();
  const dx=point.x-box.left-box.width/2,dy=point.y-box.top-box.height/2;
  const rx=box.width/2+30,ry=box.height/2+18;
  const distance=(dx/rx)**2+(dy/ry)**2;
  if(distance>1.65)armed=true;
  if(distance<=1&&(armed||touch||escapeDirection)&&(time>=nextDodge||chaseCount===2)){
   if(dodge(dx,point,time,touch?'touch':'mouse'))armed=false;
  }else if(lookingBack()&&distance<=4&&!safeToRest()){
   dodge(dx,point,time);
  }
  if(legType==='perch-jump'){
   const floor=parade.getBoundingClientRect().bottom;
   if(point.y<floor-perchSpot().lift-46-sprite.clientHeight-18||point.y>floor+18)return false;
  }else if(start===end||Math.abs(dy)>ry+16)return false;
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
  if(!pointer||event.clientX!==pointer.x||event.clientY!==pointer.y){
   const previous=pointer;
   pointer={x:event.clientX,y:event.clientY,movedAt:performance.now()};
   moveAtDoor(pointer,previous);
   if(!movedAway&&lastChasePoint&&Math.hypot(pointer.x-lastChasePoint.x,pointer.y-lastChasePoint.y)>sprite.clientWidth*.75)movedAway=true;
  }
  watchPointer();
 },{passive:true});
 window.addEventListener('scroll',watchPointer,{passive:true});
 document.addEventListener('pointerout',event=>{
  // Lifting a finger ends its pointer, even when the next tap will land on the same doorway.
  if(event.pointerType==='touch')return;
  if(!event.relatedTarget){
   resetDoorGestures();
   pointer=null;parkedPointer=null;lastThreat=null;armed=true;
   if(refuge)releaseRefugeWhenSafe();
  }
 },{passive:true});
 document.addEventListener('pointerdown',event=>{
  if(!visible||document.hidden||event.isPrimary===false||(event.button!==undefined&&event.button!==0))return;
  const point={x:event.clientX,y:event.clientY};
  const touch=event.pointerType==='touch';
  if(touch)pointer=null;
  if(parade.dataset.houseStage==='inside'){
   if(atDoorOpening(point)){
    const time=performance.now();
    if(!touch)doorHover=true;
    if(!touch&&mergeDoorPress){
     mergeDoorPress=false;
     if(time>=nextSwipe)previousDoorGesture=time;
    }else doorGesture(point,time);
   }
   if(touch&&refuge?.rest&&nearDoor(point)){afterSwipe=null;refuge.rest();}
   return;
  }
  if(touch){
   if(refuge&&parade.dataset.refuge==='exit'&&nearDoor(point)){houseVisit.hide(currentLocation().position);return;}
   checkProximity(point,performance.now(),true);
  }
 },{passive:true});
 sprite.addEventListener('keydown',event=>{
  if(event.repeat&&parade.dataset.houseStage==='inside'&&(event.key==='Enter'||event.key===' '))event.preventDefault();
 });
 sprite.addEventListener('click',event=>{
  if(event.detail!==0||!visible||document.hidden)return;
  if(parade.dataset.houseStage==='inside')doorGesture(null,performance.now());
  else dodge(direction,null,performance.now(),'key');
 });
 resizeRoute();
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(resizeRoute);
  observer.observe(route);
  observer.observe(houseFloor);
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
