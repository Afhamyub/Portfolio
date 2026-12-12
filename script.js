const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const mix = (a, b, t) => a + (b - a) * t;
const smoothstep = value => value * value * (3 - 2 * value);
const body = document.body;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
body.classList.add('js');
body.classList.toggle('motion-enabled', !reduced);

const intro = $('.intro');
let introExiting = false;
let introReleased = false;
const introAnimations = [];
const introExitAnimations = [];
let introTimer;
function releaseIntro() {
  if (introReleased) return;
  introReleased = true;
  clearTimeout(introTimer);
  intro.remove();
  introAnimations.concat(introExitAnimations).forEach(animation=>animation.cancel());
  body.classList.remove('intro-active');
  $('.site-header').inert = false;
  $('main').inert = false;
  startHeroGlitch();
}
function buildIntroSlices() {
  const host = $('.intro-slices');
  const lockup = $('.intro-lockup');
  const frame = intro.getBoundingClientRect();
  const rect = lockup.getBoundingClientRect();
  const groups = $$('.intro-mark g',lockup).map(group=>{
    const style = getComputedStyle(group);
    return {transform:style.transform,opacity:style.opacity};
  });
  const labelStyle = getComputedStyle($('.intro-label',lockup));
  const labelOpacity = labelStyle.opacity;
  const labelTransform = labelStyle.transform;
  const count = 12;
  for (let index = 0; index < count; index++) {
    const slice = document.createElement('div');
    slice.className = 'intro-slice';
    slice.style.left = `${index * 100 / count}%`;
    slice.style.width = `calc(${100 / count}% + 1px)`;
    slice.style.willChange = 'transform';
    const columnLeft = frame.left + index * frame.width / count;
    if (columnLeft < rect.right && columnLeft + frame.width / count + 1 > rect.left) {
      const copy = lockup.cloneNode(true);
      copy.classList.add('intro-slice-lockup');
      copy.style.left = `${rect.left - columnLeft}px`;
      copy.style.top = `${rect.top - frame.top}px`;
      copy.style.width = `${rect.width}px`;
      $$('.intro-mark path',copy).forEach(path=>{ path.style.strokeDashoffset = '0'; });
      $$('.intro-mark g',copy).forEach((group,part)=>{
        group.style.transform = groups[part].transform;
        group.style.opacity = groups[part].opacity;
      });
      const label = $('.intro-label',copy);
      label.style.opacity = labelOpacity;
      label.style.transform = labelTransform;
      slice.append(copy);
    }
    host.append(slice);
  }
  lockup.style.visibility = 'hidden';
  return $$('.intro-slice',host);
}
function finishIntro(immediate=false) {
  if (introReleased) return;
  if (immediate || reduced) { releaseIntro(); return; }
  if (introExiting) return;
  introExiting = true;
  clearTimeout(introTimer);
  const slices = buildIntroSlices();
  intro.style.pointerEvents = 'none';
  slices.forEach((slice,index)=>{
    introExitAnimations.push(slice.animate(
      [{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,-103%,0)'}],
      {duration:756,delay:60 + index * 35,easing:'cubic-bezier(.76,0,.24,1)',fill:'forwards'}
    ));
  });
  introExitAnimations.push(
    $('.intro-veil').animate([{opacity:1},{opacity:0}],{duration:800,delay:80,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'}),
    $('.intro-skip').animate([{opacity:1},{opacity:0}],{duration:160,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'})
  );
  // Only a recovery path: never cut a slow compositor's curtain in mid-flight.
  introTimer = setTimeout(releaseIntro, 5000);
  Promise.allSettled(introExitAnimations.map(animation=>animation.finished)).then(releaseIntro);
}
if (reduced) {
  finishIntro(true);
} else {
  body.classList.add('intro-active');
  $('.site-header').inert=true;
  $('main').inert=true;
  $$('.intro-mark path').forEach((path,index)=>{
    const length=path.getTotalLength();
    path.style.strokeDasharray=String(length);
    path.style.strokeDashoffset=String(length);
    introAnimations.push(path.animate(
      [{strokeDashoffset:length},{strokeDashoffset:0}],
      {duration:900,delay:index*150,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'}
    ));
  });
  introAnimations.push($('.intro-label').animate(
    [{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:280,delay:940,easing:'cubic-bezier(.23,1,.32,1)',fill:'both'}
  ));
  $$('.intro-mark g').forEach((half,index)=>{
    introAnimations.push(half.animate(
      [{opacity:1,transform:'translateX(0)'},{opacity:.4,transform:`translateX(${index?-12:12}px)`}],
      {duration:360,delay:1260,easing:'cubic-bezier(.77,0,.175,1)',fill:'both'}
    ));
  });
  // The exit follows the actual animation completion, even when frames are slow.
  introTimer = setTimeout(finishIntro, 8000);
  Promise.allSettled([...introAnimations.map(animation=>animation.finished),document.fonts?.ready || Promise.resolve()]).then(()=>{
    if (introExiting || introReleased) return;
    clearTimeout(introTimer);
    introTimer = setTimeout(finishIntro, 320);
  });
}
$('.intro-skip')?.addEventListener('click', ()=>finishIntro(true));

const hero = $('.hero');
const heroStage = $('.hero-stage');
const portraitRails = $('.portrait-rails');
const railA = $('.rail-a');
const railB = $('.rail-b');
const heroCopy = $('.hero-copy');
const heroTitle = $('.hero h1');
const glitchCharacters = '!@#$%^&*<>{}[]|/\\~';
const glitchLines = [...heroTitle.children].map(line=>{
  const text = line.textContent.trim();
  const measure = document.createElement('span');
  measure.className = 'hero-glitch-measure';
  measure.textContent = text;
  const layers = ['hero-glitch-face','hero-glitch-slice hero-glitch-slice-a','hero-glitch-slice hero-glitch-slice-b'].map(className=>{
    const layer = document.createElement('span');
    layer.className = className;
    layer.textContent = text;
    return layer;
  });
  line.classList.add('hero-glitch-line');
  line.setAttribute('aria-hidden','true');
  line.replaceChildren(measure,...layers);
  return {line,text,layers};
});
heroTitle.setAttribute('aria-label',glitchLines.map(({text})=>text).join(' '));
let glitchReady = false, glitchInView = false, glitchTimer = 0;
let glitchSteps = [];
function setGlitchText(item,text) {
  item.layers.forEach(layer=>{ layer.textContent = text; });
}
function restoreGlitchText() {
  glitchLines.forEach(item=>setGlitchText(item,item.text));
}
function restoreHeroGlitch() {
  glitchSteps.forEach(clearTimeout);
  glitchSteps = [];
  restoreGlitchText();
  glitchLines.forEach(item=>item.line.classList.remove('is-glitching'));
}
function queueHeroGlitch(delay=5200) {
  clearTimeout(glitchTimer);
  if (!glitchReady || !glitchInView || reduced || document.hidden) return;
  glitchTimer = setTimeout(pulseHeroGlitch,delay);
}
function scrambleHeroGlitch() {
  glitchLines.forEach(item=>{
    const chars = [...item.text];
    const index = Math.floor(Math.random() * chars.length);
    chars[index] = glitchCharacters[Math.floor(Math.random() * glitchCharacters.length)];
    setGlitchText(item,chars.join(''));
  });
}
function pulseHeroGlitch() {
  if (!glitchReady || !glitchInView || reduced || document.hidden) return;
  glitchLines.forEach(item=>item.line.classList.add('is-glitching'));
  scrambleHeroGlitch();
  glitchSteps = [
    setTimeout(restoreGlitchText,120),
    setTimeout(scrambleHeroGlitch,800),
    setTimeout(restoreGlitchText,920),
    setTimeout(scrambleHeroGlitch,1600),
    setTimeout(restoreGlitchText,1720),
    setTimeout(()=>{
      restoreHeroGlitch();
      queueHeroGlitch();
    },2800)
  ];
}
function startHeroGlitch() {
  if (reduced) return;
  glitchReady = true;
  queueHeroGlitch(800);
}
new IntersectionObserver(([entry])=>{
  glitchInView = entry.isIntersecting;
  if (glitchInView) queueHeroGlitch(800);
  else { clearTimeout(glitchTimer); restoreHeroGlitch(); }
},{threshold:.25}).observe(heroTitle);
const about = $('.about-story');
const aboutContent = $('.about-content');
const portalCover = $('.portal-cover');
const portalGlyph = $('#portal-glyph');
const portalText = $('#portal-mask-text');
const portalOutline = $('.portal-title-outline');
const portalCaption = $('.portal-caption');
const portalSkip = $('.portal-skip');
aboutContent.id = 'about-content';
const work = $('.work');
const workWindow = $('.work-window');
const workTrack = $('.project-list');
const workCounter = $('.work-counter');
const workProgress = $('.work-progress span');
const workPrev = $('.work-prev');
const workNext = $('.work-next');
const projectCards = $$('.project-card');
const timeline = $('.timeline');
const timelineNodes = $$('.timeline-node');
const journeyCanvas = $('.journey-energy');
const journeyEnergy = window.createJourneyEnergy(journeyCanvas);
const portraitStage = $('.portrait-stage');
const charmRig = $('.charm-rig');
const profileCharm = $('.profile-charm');
const magicText = $('[data-magic-text]');
const magicSource = magicText.textContent.trim().replace(/\s+/g,' ');
magicText.textContent='';
magicText.setAttribute('aria-label',magicSource);
const magicInks = magicSource.split(' ').map(word=>{
  const wrapper=document.createElement('span');
  wrapper.className='magic-word';wrapper.setAttribute('aria-hidden','true');
  const ghost=document.createElement('span');
  ghost.className='magic-word-ghost';ghost.textContent=word;
  const ink=document.createElement('span');
  ink.className='magic-word-ink';ink.textContent=word;
  wrapper.append(ghost,ink);magicText.append(wrapper);
  return ink;
});
const starfields = [
  {section:heroStage, canvas:$('.starfield-hero'), seed:197, desktopCount:130, mobileCount:68},
  {section:$('.contact'), canvas:$('.starfield-contact'), seed:503, desktopCount:90, mobileCount:46}
].map(field => ({
  ...field, context:field.canvas.getContext('2d'), stars:[], visible:false,
  width:0, height:0, pointerX:.5, pointerY:.5, pointerActive:false,
  impulses:[], meteor:null, nextMeteor:performance.now()+2500+field.seed*2,lastDraw:0
}));
const header = $('.site-header');
const progressBar = $('.scroll-progress');
let geometry = {};
let frame = 0, resizeFrame = 0, animationTimer = 0;
let lastScrollPosition = -1, scenePainted = false;
let state = {hero:0, portal:0, work:0, journey:0};
let lastCounter = -1;
let horizontal = false;
let dragging = null;
// Where the page's chain meets the charm, as a fraction of its box. The charm
// paints over the chain, so the chain's end is hidden wherever the artwork is
// opaque — but the keyring's hole is transparent, and an end left inside it
// hangs in mid-air. Measured off the asset: the ring's wire runs from 0.2% to
// 1.8% down and its hole starts there, so the end goes just under the wire.
// The box matches the asset's aspect ratio exactly, so object-fit leaves no
// letterboxing to correct for. Keep these in step with .profile-charm's
// transform-origin, which must pivot on the same point or the charm swings
// away from the chain.
const CHARM_LOOP_X = .5, CHARM_LOOP_Y = .010;
const charm = {
  x:0,y:0,restX:0,restY:0,anchorX:0,anchorY:0,size:0,
  vx:0,vy:0,tilt:0,dragging:false,pointerId:null,
  offsetX:0,offsetY:0,lastMove:0,frame:0,ready:false
};
const absoluteTop = element => element.getBoundingClientRect().top + scrollY;

function seedRandom(seed) {
  let value=seed;
  return () => {
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    return value/4294967296;
  };
}
function sizeStarfields() {
  const ink=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  for (const field of starfields) {
    if (!field.context) continue;
    field.enabled=getComputedStyle(field.canvas).display!=='none';
    if (!field.enabled) {field.visible=false;continue}
    const bounds=field.section.getBoundingClientRect();
    const width=Math.max(1,bounds.width), height=Math.max(1,bounds.height);
    const ratio=Math.min(devicePixelRatio||1,2);
    if (field.width===width && field.height===height && field.ratio===ratio) continue;
    field.width=width;field.height=height;field.ratio=ratio;field.ink=ink;
    field.canvas.width=Math.round(width*ratio);
    field.canvas.height=Math.round(height*ratio);
    field.context.setTransform(ratio,0,0,ratio,0,0);
    const random=seedRandom(field.seed);
    const count=innerWidth<=820 ? field.mobileCount : field.desktopCount;
    field.stars=Array.from({length:count},()=>({
      x:random()*width, y:random()*height,
      radius:.65+random()*1.05, alpha:.5+random()*.4,
      phase:random()*Math.PI*2, speed:.0003+random()*.00055,
      depth:.35+random()*.65, glint:random()<.12
    }));
    if (reduced) drawStarfield(field,0);
  }
}
function drawStarfield(field,time) {
  const ctx=field.context;
  if (!ctx) return;
  ctx.clearRect(0,0,field.width,field.height);
  const moving=!reduced;
  const pointerX=(field.pointerX-.5)*8, pointerY=(field.pointerY-.5)*8;
  if (moving) field.impulses=field.impulses.filter(impulse=>time-impulse.time<1250);
  ctx.fillStyle=field.ink;
  for (const star of field.stars) {
    let x=star.x+(moving&&field.pointerActive?pointerX*star.depth:0);
    let y=star.y+(moving&&field.pointerActive?pointerY*star.depth:0);
    if (moving) for (const impulse of field.impulses) {
      const age=clamp((time-impulse.time)/1250);
      const dx=impulse.x-x, dy=impulse.y-y;
      const influence=Math.exp(-(dx*dx+dy*dy)/(field.width*field.width*.09));
      const pull=Math.sin(Math.PI*age)*influence*.12;
      x+=dx*pull;y+=dy*pull;
    }
    ctx.globalAlpha=star.alpha*(moving?.84+.16*Math.sin(time*star.speed+star.phase):.84);
    ctx.beginPath();ctx.arc(x,y,star.radius,0,Math.PI*2);ctx.fill();
    if (star.glint) {
      ctx.globalAlpha*=.32;
      ctx.strokeStyle=field.ink;ctx.lineWidth=.7;
      ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);
      ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();
    }
  }
  if (moving) {
    for (const impulse of field.impulses) {
      const age=clamp((time-impulse.time)/1250);
      ctx.globalAlpha=(1-age)*.5;
      ctx.strokeStyle=field.ink;ctx.lineWidth=1.25;
      ctx.beginPath();ctx.arc(impulse.x,impulse.y,16+age*90,0,Math.PI*2);ctx.stroke();
    }
    if (time>=field.nextMeteor) {
      const random=seedRandom(field.seed+Math.floor(time/1000));
      field.meteor={time,x:field.width*(.18+random()*.6),y:field.height*(.12+random()*.35)};
      field.nextMeteor=time+10000+random()*5000;
    }
    if (field.meteor) {
      const age=(time-field.meteor.time)/900;
      if (age>=1) field.meteor=null;
      else {
        const headX=field.meteor.x+age*135, headY=field.meteor.y+age*62;
        const tailX=headX-75, tailY=headY-34;
        const trail=ctx.createLinearGradient(tailX,tailY,headX,headY);
        trail.addColorStop(0,'rgba(161,174,192,0)');
        trail.addColorStop(1,'rgba(229,231,235,.9)');
        ctx.globalAlpha=Math.sin(Math.PI*age)*.65;
        ctx.strokeStyle=trail;ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(tailX,tailY);ctx.lineTo(headX,headY);ctx.stroke();
      }
    }
  }
  ctx.globalAlpha=1;
}
function drawVisibleStarfields(time) {
  let animated=false;
  for (const field of starfields) {
    if (!field.enabled || !field.visible || !field.context) continue;
    if (reduced || time-field.lastDraw>=50) {
      drawStarfield(field,time);
      field.lastDraw=time;
    }
    if (!reduced) animated=true;
  }
  return animated;
}
const starfieldObserver=new IntersectionObserver(entries=>{
  for(const entry of entries) {
    const field=starfields.find(item=>item.section===entry.target);
    field.visible=entry.isIntersecting && field.enabled;
  }
  requestRender();
},{threshold:0});
for(const field of starfields) {
  starfieldObserver.observe(field.section);
  field.section.addEventListener('pointermove',event=>{
    if (reduced || event.pointerType!=='mouse') return;
    const bounds=field.section.getBoundingClientRect();
    field.pointerX=clamp((event.clientX-bounds.left)/bounds.width);
    field.pointerY=clamp((event.clientY-bounds.top)/bounds.height);
    field.pointerActive=true;
  },{passive:true});
  field.section.addEventListener('pointerleave',()=>{field.pointerActive=false},{passive:true});
  field.section.addEventListener('click',event=>{
    if (reduced || !field.visible || event.target.closest('a,button,[role="button"]')) return;
    const bounds=field.section.getBoundingClientRect();
    field.impulses.push({x:event.clientX-bounds.left,y:event.clientY-bounds.top,time:performance.now()});
    if(field.impulses.length>2)field.impulses.shift();
    requestRender();
  });
}

let pageScrollFrame=0;
let wheelFrame=0, wheelTarget=0, wheelTime=0, wheelLastPosition=0;
let aboutRestUntil=0, aboutRestUsed=false;
function stopPageScroll() {
  aboutRestUntil=0;
  if (pageScrollFrame) cancelAnimationFrame(pageScrollFrame);
  pageScrollFrame=0;
}
function stopWheelScroll() {
  if (wheelFrame) cancelAnimationFrame(wheelFrame);
  wheelFrame=0;
  wheelTime=0;
  wheelTarget=wheelLastPosition=scrollY;
}
function movePage(top, behavior = reduced ? 'instant' : 'smooth', durationOverride) {
  stopPageScroll();
  stopWheelScroll();
  const destination=Math.max(0,Math.min(top,document.documentElement.scrollHeight-innerHeight));
  const start=scrollY, distance=destination-start;
  if (behavior!=='smooth' || reduced || Math.abs(distance)<2) {
    window.scrollTo({top:destination,behavior:'instant'});
    return;
  }
  // Cap long section jumps so they move continuously without a multi-second wait.
  const duration=durationOverride ?? Math.min(700,300+Math.abs(distance)*.06);
  let started=0;
  function tick(time) {
    if (!started) started=time;
    const progress=Math.min(1,(time-started)/duration);
    const eased=1-Math.pow(1-progress,3);
    window.scrollTo({top:start+distance*eased,behavior:'instant'});
    pageScrollFrame=progress<1 ? requestAnimationFrame(tick) : 0;
  }
  pageScrollFrame=requestAnimationFrame(tick);
}
const finePointer=matchMedia('(pointer:fine)');
const wheelScale=.5;
// One brief magnetic catch per visit, only when the complete profile fits.
// Reverse input, navigation, touch and keyboard all interrupt via stopPageScroll.
function captureAboutRest(destination) {
  if (reduced || !geometry.aboutHold || !finePointer.matches) return false;
  const start=geometry.aboutTop, end=start+geometry.travel;
  if (scrollY<start+geometry.travel*.3 || scrollY>end+geometry.aboutHold+innerHeight*.5) aboutRestUsed=false;
  if (aboutRestUsed || destination<=scrollY || scrollY<start+geometry.travel*.6 || scrollY>end+geometry.aboutHold*.1 || destination<start+geometry.travel*.9) return false;
  aboutRestUsed=true;
  movePage(end+geometry.aboutHold*.2,'smooth',450);
  // Includes the 450ms approach and a 250ms reading beat; wheel momentum is discarded.
  aboutRestUntil=performance.now()+700;
  return true;
}
function smoothWheel(time) {
  if (wheelTime && Math.abs(scrollY-wheelLastPosition)>2) {stopWheelScroll();return}
  if (captureAboutRest(wheelTarget)) return;
  const delta=Math.min(50,wheelTime ? time-wheelTime : 16.7);
  wheelTime=time;
  const next=wheelTarget+(scrollY-wheelTarget)*Math.exp(-delta/90);
  const settled=Math.abs(wheelTarget-next)<.5;
  window.scrollTo({top:settled?wheelTarget:next,behavior:'instant'});
  wheelLastPosition=scrollY;
  wheelFrame=settled ? 0 : requestAnimationFrame(smoothWheel);
}
addEventListener('wheel',event=>{
  if (document.querySelector('dialog[open]') || document.body.classList.contains('menu-open')) {stopWheelScroll();return}
  if (reduced || event.defaultPrevented || event.ctrlKey || event.shiftKey ||
      event.deltaMode!==0 || Math.abs(event.deltaY)<1 || Math.abs(event.deltaX)>Math.abs(event.deltaY) ||
      event.target.closest('.menu-panel,textarea,select') ||
      (!horizontal && event.target.closest('.work-window'))) {stopWheelScroll();return}
  const max=Math.max(0,document.documentElement.scrollHeight-innerHeight);
  if ((scrollY<=0 && event.deltaY<0) || (scrollY>=max && event.deltaY>0)) {stopWheelScroll();return}
  event.preventDefault();
  if (event.deltaY>0 && performance.now()<aboutRestUntil) return;
  if (captureAboutRest((wheelFrame?wheelTarget:scrollY)+event.deltaY*wheelScale)) return;
  stopPageScroll();
  if (Math.abs(event.deltaY)<80) {
    stopWheelScroll();
    window.scrollTo({top:Math.max(0,Math.min(max,scrollY+event.deltaY*wheelScale)),behavior:'instant'});
    return;
  }
  if (!wheelFrame) wheelTarget=scrollY;
  const wheelStep=event.deltaY*wheelScale;
  wheelTarget=Math.max(0,Math.min(max,Math.max(scrollY-innerHeight,Math.min(scrollY+innerHeight,wheelTarget+wheelStep))));
  if (!wheelFrame) wheelFrame=requestAnimationFrame(smoothWheel);
},{passive:false});
for (const event of ['touchstart','pointerdown'])
  addEventListener(event,()=>{stopPageScroll();stopWheelScroll()},{passive:true});
addEventListener('keydown',event=>{
  if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) {
    stopPageScroll();stopWheelScroll();
  }
});

function measure() {
  resizeFrame = 0;
  scenePainted = false;
  if (aboutRestUntil) stopPageScroll();
  aboutRestUsed=false;
  const viewport = document.documentElement.clientWidth;
  const height = innerHeight;
  // Keep scroll travel even when the hero's content is taller than the viewport.
  hero.style.setProperty('--hero-height', heroStage.offsetHeight + 'px');
  hero.style.setProperty('--hero-pin-top', Math.min(0,height-heroStage.offsetHeight) + 'px');
  journeyEnergy.resize();
  const travel = reduced ? 0 : height * (viewport<=820 ? 1.25 : .9);
  const aboutHold = !reduced && viewport>820 && aboutContent.offsetHeight<=height+2 ? height*.45 : 0;
  about.style.setProperty('--about-height', aboutContent.offsetHeight + 'px');
  about.style.setProperty('--portal-travel', travel + 'px');
  about.style.setProperty('--portal-hold', aboutHold + 'px');
  // Pin the complete scene. Very short windows use the unclipped native gallery.
  horizontal = !reduced && viewport > 820 && height >= 520;
  work.classList.toggle('is-horizontal', horizontal);
  const pinHeight = height;
  const pinTop = 0;
  work.style.setProperty('--work-pin-height', pinHeight + 'px');
  work.style.setProperty('--work-pin-top', pinTop + 'px');
  const range = Math.max(0, workTrack.scrollWidth - workWindow.clientWidth);
  const distance = Math.max(range, height*.55);
  work.style.setProperty('--work-distance', distance + 'px');
  if (!horizontal) workTrack.style.transform = '';
  if (horizontal) workWindow.scrollLeft = 0;
  const portalHeight = $('.portal-svg').clientHeight || height;
  const cx = viewport / 2, cy = portalHeight * .47;
  const fontSize = Math.min(240, viewport * .19);
  [portalText, portalOutline].forEach(text => {
    text.setAttribute('x', cx);
    text.setAttribute('y', cy+fontSize*.34);
    text.style.fontSize = fontSize + 'px';
  });
  // Sample the rendered font so the zoom lands inside ink, not in a counter
  // or the font's side bearing. SVG character bounds include that empty space.
  let stemX=cx, stemY=cy;
  if (!reduced && portalText.getNumberOfChars()>1) {
    const start=portalText.getStartPositionOfChar(1);
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(fontSize*2);canvas.height=Math.ceil(fontSize*2);
    const context=canvas.getContext('2d',{willReadFrequently:true});
    context.font='700 '+fontSize+'px '+getComputedStyle(portalText).fontFamily;
    const metrics=context.measureText('B');
    const sampleY=Math.round(fontSize-metrics.actualBoundingBoxAscent*.5);
    context.fillText('B',16,fontSize);
    const pixels=context.getImageData(0,sampleY,canvas.width,1).data;
    let runStart=-1, runEnd=-1;
    for(let x=16;x<16+metrics.width*.55;x++){
      if(pixels[x*4+3]>220){if(runStart<0)runStart=x;runEnd=x}
      else if(runStart>=0)break;
    }
    stemX=start.x+(runStart>=0?(runStart+runEnd)/2-16:metrics.width*.3);
    stemY=start.y-metrics.actualBoundingBoxAscent*.5;
  }
  geometry = {
    viewport, height, cx, cy, stemX, stemY, travel, aboutHold,
    heroTop:absoluteTop(hero), heroRange:Math.max(1,hero.offsetHeight-height),
    railARange:Math.max(0,railA.offsetHeight-height+90),
    railBRange:Math.max(0,railB.offsetHeight-height+90),
    aboutTop:absoluteTop(about), workTop:absoluteTop(work)-pinTop, range, distance,
    journeyTop:absoluteTop(timeline), journeyHeight:timeline.offsetHeight,
    maxScroll:Math.max(1,document.documentElement.scrollHeight-height)
  };
  sizeStarfields();
  layoutCharm();
  state = targets();
  if (!reduced) {
    railA.style.transform = 'translate3d(0,' + mix(-geometry.railARange,-25,state.hero) + 'px,0)';
    railB.style.transform = 'translate3d(0,' + mix(-25,-geometry.railBRange,state.hero) + 'px,0)';
  }
  portraitRails.classList.add('is-ready');
  requestRender();
}
function targets() {
  const y = scrollY;
  return {
    hero:clamp((y-geometry.heroTop)/geometry.heroRange),
    portal:reduced ? 1 : clamp((y-geometry.aboutTop)/Math.max(1,geometry.travel)),
    work:horizontal ? clamp((y-geometry.workTop)/geometry.distance) : clamp(workWindow.scrollLeft/Math.max(1,geometry.range)),
    journey:reduced ? 1 : clamp((y+geometry.height*.7-geometry.journeyTop)/geometry.journeyHeight)
  };
}
function requestRender() {
  if (animationTimer) {clearTimeout(animationTimer);animationTimer=0}
  if (!frame && !document.hidden) frame = requestAnimationFrame(render);
}
function scheduleAnimatedRender(delay) {
  if (!animationTimer && !document.hidden) animationTimer=setTimeout(()=>{animationTimer=0;requestRender()},delay);
}
function updateWorkUI(progress) {
  const index = Math.round(progress*(projectCards.length-1));
  if (lastCounter !== index) {
    lastCounter = index;
    workCounter.textContent = String(index+1).padStart(2,'0') + ' / ' + String(projectCards.length).padStart(2,'0');
  }
  workPrev.disabled = progress < .005;
  workNext.disabled = progress > .995;
  workProgress.style.transform = 'scaleX(' + mix(.04,1,progress) + ')';
}
function render(time) {
  frame = 0;
  const target = targets();
  const scrollPosition=scrollY;
  let sceneChanged=!scenePainted || scrollPosition!==lastScrollPosition;
  lastScrollPosition=scrollPosition;
  for (const key of Object.keys(state)) {
    // Scroll-linked layers must meet the native document at the same position.
    if (state[key]!==target[key]) sceneChanged=true;
    state[key]=target[key];
  }
  if (sceneChanged) {
    progressBar.style.transform = 'scaleX(' + clamp(scrollPosition/geometry.maxScroll) + ')';
    header.classList.toggle('scrolled',scrollPosition>32);
    if (!reduced) {
      railA.style.transform = 'translate3d(0,' + mix(-geometry.railARange,-25,state.hero) + 'px,0)';
      railB.style.transform = 'translate3d(0,' + mix(-25,-geometry.railBRange,state.hero) + 'px,0)';
      heroCopy.style.transform = 'translate3d(0,' + (-state.hero*38) + 'px,0)';
      const p = state.portal;
      const t = smoothstep(clamp((p-.04)/.77));
      // A bounded zoom avoids oversized glyph textures on mobile GPUs.
      // The final dissolve completes the opening into normal document flow.
      const scale = Math.exp(t*Math.log(22));
      const aim = smoothstep(clamp(p/.55));
      const x = mix(geometry.cx,geometry.stemX,aim);
      const y = mix(geometry.cy,geometry.stemY,aim);
      const transform = 'translate(' + geometry.cx + ' ' + geometry.cy + ') scale(' + scale + ') translate(' + (-x) + ' ' + (-y) + ')';
      portalGlyph.setAttribute('transform',transform);
      portalOutline.setAttribute('transform',transform);
      // Start with solid ink, then dissolve it into the live section as we enter.
      portalOutline.style.opacity = String(1-smoothstep(clamp((p-.08)/.36)));
      aboutContent.style.opacity = String(mix(.3,1,smoothstep(clamp(p/.68))));
      const captionOpacity = String(1-clamp(p/.18));
      portalCaption.style.opacity = captionOpacity;
      portalSkip.style.opacity = captionOpacity;
      portalSkip.tabIndex = p < .18 ? 0 : -1;
      portalCover.style.opacity = String(1-smoothstep(clamp((p-.65)/.25)));
      portalCover.classList.toggle('is-finished',p>=.9);
      aboutContent.inert = p < .9;
    } else {
      aboutContent.inert = false;
      aboutContent.style.opacity = '1';
      heroCopy.style.transform = '';
    }
    const magicProgress=reduced?1:smoothstep(clamp((state.portal-.56)/.33));
    const wordRange=1/Math.max(1,magicInks.length);
    magicInks.forEach((ink,index)=>{
      const progress=smoothstep(clamp((magicProgress-index*wordRange)/wordRange));
      ink.style.opacity=String(progress);
    });
    if (horizontal) workTrack.style.transform = 'translate3d(' + (-state.work*geometry.range) + 'px,0,0)';
    updateWorkUI(horizontal ? state.work : target.work);
    timelineNodes.forEach((node,index)=>node.classList.toggle('is-lit',reduced || state.journey >= (index+.45)/timelineNodes.length));
    scenePainted=true;
  }
  // From cached geometry: reading layout here, after this frame's style writes,
  // would force a synchronous layout on every frame.
  const journeyTopInView=geometry.journeyTop-scrollPosition;
  const journeyBounds={top:journeyTopInView,bottom:journeyTopInView+geometry.journeyHeight};
  const journeyActive=!reduced && journeyBounds.bottom>0 && journeyBounds.top<innerHeight;
  if(journeyActive || (reduced && sceneChanged)) journeyEnergy.draw(reduced?0:time,reduced?1:state.journey);
  const starsActive=drawVisibleStarfields(time);
  if (journeyActive) scheduleAnimatedRender(16);
  else if (starsActive) scheduleAnimatedRender(50);
}

addEventListener('scroll',requestRender,{passive:true});
workWindow.addEventListener('scroll', requestRender, {passive:true});
function scheduleMeasure() {
  if (!resizeFrame) resizeFrame = requestAnimationFrame(measure);
}
addEventListener('resize', scheduleMeasure, {passive:true});
new ResizeObserver(scheduleMeasure).observe(aboutContent);
addEventListener('load', measure, {once:true});
document.fonts.ready.then(measure);
motionPreference.addEventListener('change',event => {
  reduced = event.matches;
  if (reduced) {stopPageScroll();stopWheelScroll()}
  body.classList.toggle('motion-enabled',!reduced);
  if (reduced) finishIntro(true);
  if (reduced) stopCharm();
  if (reduced) { clearTimeout(glitchTimer); restoreHeroGlitch(); }
  else if (introReleased) startHeroGlitch();
  measure();
});
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) {
    stopPageScroll();stopWheelScroll();
    clearTimeout(glitchTimer);restoreHeroGlitch();
  } else {
    requestRender();
    queueHeroGlitch();
  }
});
measure();

function navigateHash(hash, behavior = reduced ? 'instant' : 'smooth') {
  const id = decodeURIComponent(hash.slice(1));
  if (id==='about-content') {
    movePage(geometry.aboutTop+geometry.travel,behavior);
    return;
  }
  const target = document.getElementById(id);
  if (target) {
    movePage(absoluteTop(target)-(id==='about'||id==='home'?0:document.querySelector('.site-header').offsetHeight+16),behavior);
    if (id==='main') target.focus({preventScroll:true});
  }
}
$$('a[href^="#"]').forEach(link => link.addEventListener('click',event => {
  const hash = link.getAttribute('href');
  if (!document.getElementById(hash.slice(1))) return;
  event.preventDefault();
  setMenu(false);
  finishIntro(true);
  history.pushState(null,'',hash);
  navigateHash(hash);
}));
if (location.hash) requestAnimationFrame(()=>navigateHash(location.hash,'instant'));
addEventListener('hashchange',()=>navigateHash(location.hash));

function moveProject(direction) {
  const actual = horizontal ? clamp((scrollY-geometry.workTop)/geometry.distance) : clamp(workWindow.scrollLeft/Math.max(1,geometry.range));
  const index = clamp(Math.round(actual*(projectCards.length-1))+direction,0,projectCards.length-1);
  const progress = index/(projectCards.length-1);
  if (horizontal) movePage(geometry.workTop+geometry.distance*progress,reduced?'instant':'smooth');
  else workWindow.scrollTo({left:progress*geometry.range,behavior:reduced?'instant':'smooth'});
}
workPrev.addEventListener('click',()=>moveProject(-1));
workNext.addEventListener('click',()=>moveProject(1));
workWindow.addEventListener('keydown',event=>{
  if (event.target !== workWindow) return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
    event.preventDefault();
    moveProject(event.key==='ArrowRight'?1:-1);
  }
});
workWindow.addEventListener('pointerdown',event=>{
  if(!horizontal||event.pointerType!=='mouse'||event.button!==0||event.target.closest('button,a'))return;
  dragging={x:event.clientX,scroll:scrollY,id:event.pointerId};
  workWindow.setPointerCapture(event.pointerId);
  workWindow.classList.add('is-dragging');
});
workWindow.addEventListener('pointermove',event=>{
  if(!dragging)return;
  const offset=(dragging.x-event.clientX)*geometry.distance/Math.max(1,geometry.range);
  window.scrollTo(0,clamp(dragging.scroll+offset,geometry.workTop,geometry.workTop+geometry.distance));
});
function releaseDrag(){dragging=null;workWindow.classList.remove('is-dragging')}
workWindow.addEventListener('pointerup',releaseDrag);
workWindow.addEventListener('pointercancel',releaseDrag);
workWindow.addEventListener('lostpointercapture',releaseDrag);

const revealObserver = new IntersectionObserver(entries=>{
  for (const entry of entries) if(entry.isIntersecting){
    entry.target.classList.add('is-visible');
    revealObserver.unobserve(entry.target);
  }
},{threshold:.08,rootMargin:'0px 0px -25px 0px'});
$$('.reveal').forEach(element=>revealObserver.observe(element));

const menuButton=$('.menu-toggle');
const menuPanel=$('.menu-panel');
menuPanel.inert=true;
function setMenu(open){
  const wasOpen=body.classList.contains('menu-open');
  body.classList.toggle('menu-open',open);
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
  menuPanel.setAttribute('aria-hidden',String(!open));
  menuPanel.inert=!open;
  $('main').inert=open;
  if(open) $('a',menuPanel).focus({preventScroll:true});
  else if(wasOpen) menuButton.focus({preventScroll:true});
}
menuButton.addEventListener('click',()=>setMenu(!body.classList.contains('menu-open')));
addEventListener('keydown',event=>{
  if(event.key==='Escape'){setMenu(false);finishIntro(true)}
  if(event.key==='Tab'&&body.classList.contains('menu-open')){
    const items=[menuButton,...$$('a',menuPanel)];
    const index=items.indexOf(document.activeElement);
    if(event.shiftKey&&index===0){event.preventDefault();items.at(-1).focus()}
    else if(!event.shiftKey&&index===items.length-1){event.preventDefault();menuButton.focus()}
  }
});
$('.portrait-card').addEventListener('pointerdown',event=>{
  if(event.pointerType==='touch') event.currentTarget.classList.toggle('is-squished');
});

function drawCharm() {
  const loopX = charm.x+charm.size*CHARM_LOOP_X;
  const loopY = charm.y+charm.height*CHARM_LOOP_Y;
  const dx = loopX-charm.anchorX;
  const dy = loopY-charm.anchorY;
  charmRig.style.setProperty('--anchor-x',charm.anchorX+'px');
  charmRig.style.setProperty('--anchor-y',charm.anchorY+'px');
  charmRig.style.setProperty('--chain-length',Math.max(18,Math.hypot(dx,dy))+'px');
  charmRig.style.setProperty('--chain-angle',(Math.atan2(dy,dx)-Math.PI/2)+'rad');
  charmRig.style.setProperty('--charm-x',charm.x+'px');
  charmRig.style.setProperty('--charm-y',charm.y+'px');
  charmRig.style.setProperty('--charm-tilt',charm.tilt+'deg');
}
function layoutCharm() {
  if (!portraitStage || !charmRig || !profileCharm) return;
  const rigRect = charmRig.getBoundingClientRect();
  const stageRect = portraitStage.getBoundingClientRect();
  charm.size = profileCharm.offsetWidth || 80;
  charm.height = profileCharm.offsetHeight || 198;
  charm.anchorX = stageRect.right-rigRect.left-(charm.size*.6+12);
  charm.anchorY = stageRect.top-rigRect.top+(innerWidth<=580?22:30);
  charm.restX = charm.anchorX-charm.size*CHARM_LOOP_X+(innerWidth<=580?-6:8);
  charm.restY = charm.anchorY+clamp(charm.size*.85,36,52);
  if (!charm.dragging && !charm.frame) {
    charm.x = charm.restX;
    charm.y = charm.restY;
    charm.tilt = -4;
  }
  drawCharm();
  if (!charm.ready) {
    charm.ready = true;
    requestAnimationFrame(()=>charmRig.classList.add('is-ready'));
  }
}
function stopCharm() {
  cancelAnimationFrame(charm.frame);
  charm.frame = 0;
  charm.dragging = false;
  charmRig?.classList.remove('is-dragging');
}
function settleCharm() {
  charm.frame = 0;
  charm.vx = (charm.vx+(charm.restX-charm.x)*.055)*.82;
  charm.vy = (charm.vy+(charm.restY-charm.y)*.055)*.82;
  charm.x += charm.vx;
  charm.y += charm.vy;
  charm.tilt = mix(charm.tilt,clamp(charm.vx*1.4,-18,18),.22);
  drawCharm();
  const settled = Math.abs(charm.restX-charm.x)+Math.abs(charm.restY-charm.y)+Math.abs(charm.vx)+Math.abs(charm.vy)<.35;
  if (!settled) charm.frame = requestAnimationFrame(settleCharm);
  else {
    charm.x=charm.restX;charm.y=charm.restY;charm.vx=0;charm.vy=0;charm.tilt=-4;drawCharm();
  }
}
function releaseCharm(event) {
  if (!charm.dragging || (event && event.pointerId!==charm.pointerId)) return;
  charm.dragging = false;
  charmRig.classList.remove('is-dragging');
  if (event && profileCharm.hasPointerCapture?.(event.pointerId)) profileCharm.releasePointerCapture(event.pointerId);
  if (!reduced) charm.frame=requestAnimationFrame(settleCharm);
}
profileCharm?.addEventListener('pointerdown',event=>{
  if (reduced || event.button!==0) return;
  event.preventDefault();
  stopCharm();
  const rect=charmRig.getBoundingClientRect();
  charm.dragging=true;charm.pointerId=event.pointerId;
  charm.offsetX=event.clientX-rect.left-charm.x;
  charm.offsetY=event.clientY-rect.top-charm.y;
  charm.lastMove=performance.now();
  charm.vx=0;charm.vy=0;
  charmRig.classList.add('is-dragging');
  profileCharm.setPointerCapture(event.pointerId);
});
profileCharm?.addEventListener('pointermove',event=>{
  if (!charm.dragging || event.pointerId!==charm.pointerId) return;
  const rect=charmRig.getBoundingClientRect();
  const now=performance.now();
  const elapsed=Math.max(8,now-charm.lastMove);
  const nextX=clamp(event.clientX-rect.left-charm.offsetX,-charm.size*.25,rect.width-charm.size*.75);
  const nextY=clamp(event.clientY-rect.top-charm.offsetY,-charm.size*.15,rect.height-charm.size*.45);
  charm.vx=clamp((nextX-charm.x)*16/elapsed,-18,18);
  charm.vy=clamp((nextY-charm.y)*16/elapsed,-18,18);
  charm.tilt=clamp(charm.vx*1.6,-22,22);
  charm.x=nextX;charm.y=nextY;charm.lastMove=now;
  drawCharm();
});
profileCharm?.addEventListener('pointerup',releaseCharm);
profileCharm?.addEventListener('pointercancel',releaseCharm);
profileCharm?.addEventListener('lostpointercapture',releaseCharm);
profileCharm?.addEventListener('keydown',event=>{
  if (reduced || !['Enter',' '].includes(event.key)) return;
  event.preventDefault();
  stopCharm();
  charm.x-=28;charm.y+=18;charm.vx=7;charm.vy=-2;charm.tilt=-18;drawCharm();
  charm.frame=requestAnimationFrame(settleCharm);
});

// A small playable study, not a claim that this is the original game's UI.
const knightBoard=$('.knight-board');
const knightStatus=$('.knight-status');
let knightPosition=35; // d4: row 4, column 3, with rank 8 at the top.
let knightFocus=35;
let knightMoves=0;
const squareName=index=>'abcdefgh'[index%8]+(8-Math.floor(index/8));
const legalKnightMove=(from,to)=>{
  const dx=Math.abs(from%8-to%8);
  const dy=Math.abs(Math.floor(from/8)-Math.floor(to/8));
  return dx*dy===2;
};
const knightSquares=Array.from({length:64},(_,index)=>{
  const square=document.createElement('button');
  square.type='button';
  square.className='knight-square'+((Math.floor(index/8)+index%8)%2?' is-dark':'');
  square.addEventListener('click',()=>{
    if(!legalKnightMove(knightPosition,index)) return;
    knightPosition=index;knightFocus=index;knightMoves++;
    paintKnight();
  });
  square.addEventListener('keydown',event=>{
    const steps={ArrowRight:1,ArrowLeft:-1,ArrowDown:8,ArrowUp:-8};
    if(!(event.key in steps))return;
    event.preventDefault();event.stopPropagation();
    const next=clamp(index+steps[event.key],0,63);
    if(Math.abs(steps[event.key])===1&&Math.floor(next/8)!==Math.floor(index/8))return;
    knightFocus=next;paintKnight();knightSquares[next].focus({preventScroll:true});
  });
  knightBoard.append(square);
  return square;
});
function paintKnight(){
  knightSquares.forEach((square,index)=>{
    const current=index===knightPosition;
    const legal=legalKnightMove(knightPosition,index);
    square.textContent=current?'♞':'';
    square.classList.toggle('is-current',current);
    square.classList.toggle('is-legal',legal);
    square.setAttribute('aria-label',squareName(index)+(current?', knight':legal?', move knight here':', unavailable'));
    square.setAttribute('aria-disabled',String(!legal));
    square.tabIndex=index===knightFocus?0:-1;
  });
  knightStatus.textContent='Knight on '+squareName(knightPosition)+(knightMoves?' · '+knightMoves+(knightMoves===1?' move':' moves'):'');
}
$('.knight-reset').addEventListener('click',()=>{knightPosition=35;knightFocus=35;knightMoves=0;paintKnight()});
paintKnight();
for(let index=0;index<36;index++){
  const piece=document.createElement('span');
  piece.className='candy-piece'+([14,20,26].includes(index)?' is-match':'');
  $('.candy-board').append(piece);
}
// Cursor animation sleeps once it catches up, rather than running continuously.
const cursor=$('.cursor');
const cursorLabel=$('.cursor span');
let mouse={x:0,y:0,cx:0,cy:0},cursorFrame=0;
function chaseCursor(){
  cursorFrame=0;
  mouse.cx=mix(mouse.cx,mouse.x,.22); mouse.cy=mix(mouse.cy,mouse.y,.22);
  cursor.style.transform='translate3d('+mouse.cx+'px,'+mouse.cy+'px,0) translate(-50%,-50%)';
  if(Math.abs(mouse.x-mouse.cx)+Math.abs(mouse.y-mouse.cy)>.2)cursorFrame=requestAnimationFrame(chaseCursor);
}
addEventListener('pointermove',event=>{
  if(reduced||event.pointerType!=='mouse'||innerWidth<=1100)return;
  mouse.x=event.clientX;mouse.y=event.clientY;
  if(!cursor.style.opacity){mouse.cx=mouse.x;mouse.cy=mouse.y}
  cursor.style.opacity='1';
  if(!cursorFrame)cursorFrame=requestAnimationFrame(chaseCursor);
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>cursor.style.opacity='0');
$$('a,button,.portrait-card').forEach(item=>{
  item.addEventListener('pointerenter',()=>{cursor.classList.add('is-active');cursorLabel.textContent=item.dataset.cursor||'View'});
  item.addEventListener('pointerleave',()=>cursor.classList.remove('is-active'));
});
$('#year').textContent=new Date().getFullYear();

/* The contact form. There is no server of our own behind this page, so a valid
   message is POSTed straight to FormSubmit, which relays it to the mailbox
   named in index.html's hidden fields — no account, no key visible in the
   page beyond the address itself. The _honey field is a spam trap: a real
   visitor never sees or fills it, so anything that does is dropped silently,
   as if it had sent fine. If the request itself fails — offline, FormSubmit
   down, or the very first submission ever (FormSubmit holds that one back and
   emails a confirmation link to the mailbox instead of relaying it) — we fall
   back to handing the visitor's own mail app the same message, so nothing is
   ever silently lost.
   Validation is ours rather than the browser's (the form is novalidate) so the
   errors read in the page's own voice and sit in the layout instead of in a
   bubble that disappears. */
const contactForm = $('#contact-form');
if (contactForm) {
  const MAIL_TO = 'afhamayub.001@gmail.com';
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/' + MAIL_TO;
  const status = $('.form-status', contactForm);
  const sendButton = $('.contact-send', contactForm);
  const fields = ['name','email','message'].map(name=>({
    name,
    input: contactForm.elements[name],
    error: $('#cf-'+name+'-error', contactForm)
  }));

  function setError(field, message) {
    const box = field.input.closest('.field');
    box.classList.toggle('is-bad', !!message);
    field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (message) {
      field.error.textContent = message;
      field.error.hidden = false;
      field.input.setAttribute('aria-describedby', field.error.id);
    } else {
      field.error.hidden = true;
      field.input.removeAttribute('aria-describedby');
    }
  }

  function check(field) {
    const value = field.input.value.trim();
    if (!value) return field.name==='message' ? 'Write a line or two first.' : 'This one is needed.';
    /* Deliberately loose: something, an @, something with a dot. Anything
       stricter rejects addresses that are perfectly real. */
    if (field.name==='email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'That address looks off.';
    return '';
  }

  fields.forEach(field=>{
    field.input.addEventListener('input',()=>{ if(field.input.closest('.field').classList.contains('is-bad')) setError(field, check(field)); });
    field.input.addEventListener('blur',()=>{ if(field.input.value.trim()) setError(field, check(field)); });
  });

  function mailtoFallback() {
    const value = name => (contactForm.elements[name].value || '').trim();
    const body = [
      value('name') + ' <' + value('email') + '>',
      value('phone') ? 'Phone: ' + value('phone') : '',
      '',
      value('message')
    ].filter((line,i)=>line!=='' || i===2).join('\r\n');
    location.href = 'mailto:' + MAIL_TO +
      '?subject=' + encodeURIComponent('Portfolio — message from ' + value('name')) +
      '&body=' + encodeURIComponent(body);
  }

  contactForm.addEventListener('submit', event=>{
    event.preventDefault();
    let firstBad = null;
    fields.forEach(field=>{
      const message = check(field);
      setError(field, message);
      if (message && !firstBad) firstBad = field;
    });
    status.classList.remove('is-bad','is-good');
    if (firstBad) {
      status.classList.add('is-bad');
      status.textContent = 'Check the fields marked above.';
      firstBad.input.focus();
      return;
    }

    /* A filled honeypot means a bot, not a visitor: pretend it went through
       and do nothing — no request, no clue to whatever filled it in that it
       was caught. */
    const honey = contactForm.elements['_honey'];
    if (honey && honey.value) {
      status.classList.add('is-good');
      status.textContent = 'Message sent — thank you! I’ll get back to you soon.';
      contactForm.reset();
      return;
    }

    sendButton.disabled = true;
    status.textContent = 'Sending…';

    /* A plain fetch has no deadline of its own — if the relay or the network
       stalls rather than failing outright, nothing would ever run and the
       button would stay ‘Sending…’ forever. Give it one. */
    const deadline = new AbortController();
    const timeout = setTimeout(() => deadline.abort(), 10000);

    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(contactForm),
      signal: deadline.signal
    }).then(response => {
      clearTimeout(timeout);
      if (!response.ok) throw new Error('FormSubmit responded ' + response.status);
      status.classList.add('is-good');
      status.textContent = 'Message sent — thank you! I’ll get back to you soon.';
      contactForm.reset();
    }).catch(() => {
      clearTimeout(timeout);
      status.classList.add('is-bad');
      status.textContent = 'Couldn’t reach the mail relay — opening your mail app instead.';
      mailtoFallback();
    }).finally(() => {
      sendButton.disabled = false;
    });
  });
}
