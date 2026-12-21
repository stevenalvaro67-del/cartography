'use strict';
(() => {
  const all = selector => Array.from(document.querySelectorAll(selector));
  const set = (id, text) => {$(id).textContent = text};
  const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
  function options(attr, onChange) {
    const buttons = all('[data-' + attr + ']');
    const key = b => b.getAttribute('data-' + attr);
    buttons.forEach(b => b.onclick = () => onChange(key(b)));
    return value => buttons.forEach(b => pressed(b, key(b) === value));
  }
  const line = (x,y,a,b,cls='wire') =>
    `<path class="${cls}" d="M${x} ${y} L${a} ${b}"/>`;
  const circle = (cx,cy,r,cls) => `<circle cx="${cx}" cy="${cy}" r="${r}" class="${cls}"/>`;
  const photo = (name,x,y,w,h) => `<image href="atlas/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const textAt = (x,y,text,cls='small',anchor='middle') => `<text class="${cls}" text-anchor="${anchor}" x="${x}" y="${y}">${text}</text>`;
  // The enlarged name and the precise reference point act as one target.
  function pin(name, on, x, y, a, b, width, label=name, kind='') {
    const d=on?8:6;
    return `<g class="pin ${kind}" tabindex="0" role="button" aria-label="${name}" aria-pressed="${on}" data-place="${name}">
      ${line(x,y,a,b,'edge')}${line(x,y,a,b)}
      <circle cx="${x}" cy="${y}" r="13" fill="transparent"/>
      <circle class="core" cx="${x}" cy="${y}" r="${d}"/>
      ${on?circle(x,y,d+5,'orbit'):''}
      <rect x="${a-width/2}" y="${b-35}" rx="6" width="${width}" height="70" fill="transparent"/>
      <rect class="pinLabel" x="${a-width/2}" y="${b-18}" rx="5" width="${width}" height="36"/>
      ${textAt(a,b+7,label,'pinText')}</g>`;
  }
  function draw(id,contents,onPick) {
    const el=$(id);
    const focus=el.contains(document.activeElement) ? document.activeElement.getAttribute('data-place') : null;
    el.innerHTML=contents;
    el.querySelectorAll('[data-place]').forEach(g=>{
      const name=g.getAttribute('data-place');
      g.onclick=()=>onPick(name);
      g.onkeydown=e=>{
        if (e.key==='Enter'||e.key===' ') {e.preventDefault();onPick(name)}
      };
      if (focus===name) g.focus({preventScroll:true});
    });
  }
  function bars(id,names,values,max,onPick) {
    const buttons=names.map((name,i)=>{
      const button=document.createElement('button');
      button.className='compare';
      button.innerHTML='<span class="metric"><span></span><b></b></span><span class="meter"><i></i></span>';
      button.querySelector('.metric span').textContent=name;
      button.querySelector('i').style.width=(100*values[i]/max)+'%';
      button.onclick=()=>onPick(name);
      $(id).append(button);return button;
    });
    return (name,format)=>buttons.forEach((b,i)=>{
      pressed(b,names[i]===name);b.querySelector('b').textContent=format(values[i]);
    });
  }

  // Pico de Orizaba. Graphic coordinates are specific to each camera.
  const peaks=Object.keys(geography.summits);
  const heights=peaks.map(p=>geography.summits[p][0]);
  const scenes={
    model:{image:'summits',size:[25,59,670,418],
      points:[[335,61,170,56],[289,234,146,174]],
      caption:'Looking northeast · 2.5× vertical exaggeration'},
    railway:{image:'railway',size:[68,9,584,492.64],
      points:[[219.8,332.99,382,279],[207.85,353.3,363,407]],
      caption:'Veracruz to Mexico City · Eastern part of the sheet'},
    detail:{image:'detail',size:[49,0,622,647],
      points:[[416,174,548,106],[377,246,514,306]],
      caption:'Summit detail · Original Spanish lettering'}
  };
  let peak=peaks[0], scene='model', units='m';
  const choosePeak=name=>{peak=name;renderPeaks()};
  const reflectPeak=options('peak-view',value=>{scene=value;renderPeaks()});
  const reflectUnit=options('unit',value=>{units=value;renderPeaks()});
  const heightsChart=bars('elevations',peaks,heights,6000,choosePeak);
  const alt=v=>fmt(Math.round(units==='m'?v:v/0.3048))+' '+units;
  function dms(n) {
    const seconds=Math.round(Math.abs(n)*3600);
    const two=x=>String(x).padStart(2,'0');
    return Math.floor(seconds/3600)+'°'+two(Math.floor(seconds/60)%60)+'′'+two(seconds%60)+'″';
  }
  function renderPeaks(){
    const frame=scenes[scene], [elev,lat,lon]=geography.summits[peak];
    reflectPeak(scene);reflectUnit(units);
    let art=photo(frame.image,...frame.size);
    if ($('peakLabels').checked) {
      art+=peaks.map((name,i)=>pin(name,name===peak,...frame.points[i],i?156:188)).join('');
    }
    draw('peaks',art,choosePeak);
    set('peakNote',frame.caption);
    set('peakName',peak);
    set('summitQuick',peak+' · '+alt(elev));
    set('peakCoords',dms(lat)+' N   ·   '+dms(lon)+' W');
    const story=peak===peaks[0]?{
      model:'Pico de Orizaba, Mexico’s highest mountain, rises behind Sierra Negra in this northeast-facing view.',
      railway:'A small white summit marks Pico de Orizaba in the lower left of the railway map.',
      detail:'García Cubas placed the name “Pico de Orizaba” immediately to the left of the white summit.'
    }:{
      model:'Sierra Negra forms the distinct peak in the foreground, southwest of Pico de Orizaba.',
      railway:'Sierra Negra appears just below and to the left of Pico de Orizaba’s white summit.',
      detail:'The original lettering places “Sierra Negra” directly below “Pico de Orizaba.”'
    };
    set('peakStory',story[scene]);
    heightsChart(peak,alt);
    set('difference','The summits are about '+(units==='m'?'7.1 km':'4.4 mi')+' apart. '+peak+' stands '+alt(Math.abs(heights[0]-heights[1]))+(elev===heights[0]?' higher.':' lower.'));
  }
  $('peakLabels').onchange=renderPeaks;

  // The island uses artwork locations. The second view uses the actual sites in UTM zone 15N.
  const stories={
    air:{guardian:'Monarch butterfly',domain:'La Sierra de los Caminos del Retorno',english:'Mountains of the Returning Paths',
      lore:'The monarch’s annual return to Mexico inspires the golden trail that guides travelers home through the fog.',
      meaning:'Belonging',stone:'Rock crystal',pin:[238,314,117,363],site:[168,419,164],portrait:[61,38,79]},
    fire:{guardian:'Rooster-phoenix',domain:'La Caldera del Corazón Indomable',english:'Caldera of the Untamed Heart',
      lore:'At the call of the rooster-phoenix, the first flower breaks through the volcanic ash.',
      meaning:'Resilience',stone:'Obsidian',pin:[345,94,205,53],site:[118,57,193],portrait:[68.5,33.5,66]},
    forest:{guardian:'Great ape',domain:'La Selva de los Sueños Vivos',english:'Forest of Living Dreams',
      lore:'The great ape hangs drops of amber from the canopy. A child’s dream grows inside each drop.',
      meaning:'Imagination',stone:'Amber',pin:[562,156,651,76],site:[590,83,167],portrait:[68.5,33.5,66]},
    water:{guardian:'Ahuizotl-inspired wolf',domain:'La Gruta del Paso de las Almas',english:'Cavern of the Passage of Souls',
      lore:'A paw at the tip of the wolf’s tail guides souls across the spring. The design draws on the ahuizotl of Mexica mythology.',
      meaning:'Acceptance',stone:'Jadeite',pin:[523,363,645,414],site:[596,399,312],portrait:[68.5,33.5,66]}
  };
  const names=Object.keys(stories);
  const titleCase=s=>s[0].toUpperCase()+s.slice(1);
  let spirit='air', world='island';
  const decideGuardian=key=>{spirit=key;renderChiapas()};
  const reflectGuardian=options('guardian',decideGuardian);
  const reflectWorld=options('chi-view',v=>{world=v;renderChiapas()});
  function renderChiapas(){
    const island=world==='island', story=stories[spirit], site=geography.sites[spirit][0];
    reflectWorld(world);reflectGuardian(spirit);
    const next=names[(names.indexOf(spirit)+1)%4];
    const scale=geography.scale;
    let drawing='';
    if(island){
      drawing=photo('island',0,-100,780,780);
      if($('trailToggle').checked) drawing+=photo('trail',170.06,117.84,449.73,208);
    }else{
      drawing=`<path d="${geography.chiapas}" fill="#b9caad" fill-rule="evenodd" stroke="#335442" stroke-width="2.4"/>
      ${textAt(386,228,'CHIAPAS','regionName')}
      <path d="M708 65l-12 41 12-9 12 9z" fill="#224338"/>${textAt(708,55,'N')}
      <path d="M495 504v8h${scale}v-8M${495+scale/2} 512v-7" stroke-width="3" stroke="#254337" fill="none"/>
      ${textAt(495,537,'0')}${textAt(495+scale,537,'100 km')}`;
    }
    drawing+=names.map((key,i)=>{
      const [place,x,y]=geography.sites[key];
      const mark=island? [...stories[key].pin, key==='forest'?128:114]:[x,y,...stories[key].site];
      return pin(key,spirit===key,...mark,(i+1)+' · '+(island?titleCase(key):place),key);
    }).join('');
    draw('domains',drawing,decideGuardian);
    $('domains').querySelectorAll('[data-place]').forEach(g=>{
      const key=g.dataset.place;
      g.setAttribute('aria-label',titleCase(key)+' · '+geography.sites[key][0]);
    });
    $('trailControl').hidden=!island;
    set('domainNote',island?titleCase(spirit)+' · '+site+' · Fantasy view':site+' · UTM zone 15N');
    set('guardianName',story.guardian);
    set('domainName',story.domain);
    set('domainEnglish',story.english);
    set('lore',story.lore);
    set('realPlace',site);set('meaning',story.meaning);set('stone',story.stone);
    const pic=$('guardianPic'),[cx,cy,width]=story.portrait;
    pic.src='atlas/'+spirit+'.webp';
    pic.style.width=(10000/width)+'%';
    pic.style.transform='translate(-'+cx+'%,-'+cy+'%)';
    set('nextGuardian',(next==='air'?'Return to ':'Next guardian · ')+titleCase(next)+' →');
    $('nextGuardian').onclick=()=>decideGuardian(next);
  }
  $('trailToggle').onchange=renderChiapas;

  // The polar chart uses eastings and northings from the portfolio's
  // azimuthal equidistant projection, measured in kilometers from Leviathan.
  const locations=geography.places;
  const fields=['Leviathan','Tamar','Aphrodite'];
  const cities=['Beirut','Nablus','Khan Younis'];
  const volume=fields.map(name=>locations[name][5]);
  const total=volume.reduce((sum,x)=>sum+x,0);
  const labelPositions={
    region:{Aphrodite:[217,243,148],Leviathan:[327,381,138],Tamar:[465,266,105],
      Beirut:[553,165,110],Nablus:[544,417,109],'Khan Younis':[467,523,169]},
    fields:{Aphrodite:[203,148,148],Leviathan:[295,376,140],Tamar:[508,389,105]}
  };
  let extent='region', target='Tamar';
  function pickPlace(name) {
    if(cities.includes(name))extent='region';
    target=name;renderSea();
  }
  const reflectExtent=options('sea-view',value=>{
    extent=value;
    if(value==='fields' && cities.includes(target))target='Leviathan';
    renderSea();
  });
  const reserves=bars('reserves',fields,volume,20,pickPlace);
  for(const [label,items] of [['Offshore gas fields',fields],['Cities',cities]]){
    const group=document.createElement('optgroup');
    group.label=label;
    for (const name of items)group.append(new Option(name,name));
    $('destination').append(group);
  }
  $('destination').onchange=()=>pickPlace($('destination').value);
  $('rangeToggle').onchange=renderSea;
  function renderSea(){
    const regional=extent==='region', scale=regional?0.84:5.04, step=regional?50:10;
    const [east,north,km,az,year,gas]=locations[target];
    const endX=360+east*scale,endY=310-north*scale;
    const bearing=az===null?'Origin':az.toFixed(1)+'°';
    const showRings=$('rangeToggle').checked;
    reflectExtent(extent);
    let marks=`<defs><clipPath id="basinEdge"><circle cx="360" cy="310" r="277.2"/></clipPath></defs>
      <circle cx="360" cy="310" r="278" fill="#123b4b" stroke="#ecdbac" stroke-width="2"/>`;
    if (regional){
      marks+=`<g clip-path="url(#basinEdge)">
      <path d="${geography.land}" fill="#eee0bf" stroke="#fbf3d9" fill-rule="evenodd" stroke-width="1.5"/>
      <path d="${geography.gaza}" stroke="#99430b" fill="#ffb849" stroke-width="1.4"/></g>`;
    }
    for(let i=0;i<360;i+=2){
      const angle=i*Math.PI/180;
      const outer=i%30===0?288:i%10===0?284:281;
      marks+=line(360+277*Math.sin(angle),310-277*Math.cos(angle),360+outer*Math.sin(angle),310-outer*Math.cos(angle),i%30===0?'majorTick':'minorTick');
    }
    if (showRings){
      for(let r=step;r<(regional?330:55);r+=step){
        marks+=circle(360,310,r*scale,'range');
        const angle=regional?(r===150?-Math.PI/6:-Math.PI/4):Math.PI/5;
        const lx=360+r*scale*Math.sin(angle),ly=310-r*scale*Math.cos(angle);
        if (regional && [150,250].includes(r) || !regional && [20,40].includes(r))
          marks+=textAt(lx,ly+4,r+' km','rangeLabel');
      }
    }
    marks+=textAt(360,18,'N','axisLabel')+textAt(360,615,'S','axisLabel')+textAt(659,317,'E','axisLabel')+textAt(59,317,'W','axisLabel');
    if (regional) {
      marks+=textAt(345,121,'CYPRUS','country')+textAt(174,349,'Mediterranean','waterName')+textAt(174,372,'Sea','waterName');
      marks+=line(417,456,370,479,'gazaWire')+textAt(364,486,'Gaza Strip','gazaText','end');
    }
    if (az!==null) {
      const angle=az*Math.PI/180;
      marks+=line(360,310,360+277*Math.sin(angle),310-277*Math.cos(angle),'direction');
      marks+=line(360,310,endX,endY,'bearing');
    }
    for(const [name,layout] of Object.entries(labelPositions[extent])){
      const [x,y]=locations[name];
      marks+=pin(name,target===name,360+scale*x,310-scale*y,...layout,name,fields.includes(name)?'offshore':'city');
    }
    draw('sea',marks,pickPlace);
    $('destination').value=target;
    set('placeType',year?'Offshore field · Discovered '+year:'City · '+(target==='Beirut'?'Lebanon':'Palestine'));
    set('placeName',target);
    set('basinQuick',target+' · '+(az===null?'Center of the map':km.toFixed(1)+' km · '+bearing));set('distance',km.toFixed(1)+' km');
    set('bearing',bearing);
    const cityNotes={
      'Beirut':'Beirut is the farthest of the three cities from Leviathan, 4.2 km farther than Khan Younis.',
      'Khan Younis':'Khan Younis lies in the southern Gaza Strip, south-southeast of Leviathan.',
      'Nablus':'Nablus lies inland in the West Bank and is the closest of the three cities to Leviathan.'
    };
    const fieldNotes={
      'Leviathan':'Leviathan marks the center of both views. Ring spacing changes from 50 km in the regional view to 10 km in the close-up.',
      'Aphrodite':'Aphrodite lies northwest of Leviathan, toward Cyprus.',
      'Tamar':'Discovered in 2009, Tamar lies almost due east of Leviathan.'
    };
    const share=year?Math.round(100*gas/total):0;
    set('seaStory',year ? fieldNotes[target]+(target==='Leviathan'?'':' The field accounted for about '+share+'% of the combined 2013 estimate.') : cityNotes[target]);
    set('ringNote',showRings?'Rings every '+step+' km · True north up':'True north up · '+(regional?'330':'55')+' km radius');
    reserves(target,number=>String(number));
  }

  // A stable link to each interactive also selects the matching print above it.
  const ids=prints.map(p=>p.image);
  const render=[renderPeaks,()=>{},renderChiapas,renderSea];
  const tabs=all('[data-panel]');
  let active=0;
  function activate(i) {
    active=i;exhibit(i,false);
    ids.forEach((key,j)=>{$(key).hidden=i!==j;pressed(tabs[j],i===j)});
    $('interactive').dataset.page=ids[i];
    set('nextMap','Next · '+tabs[(i+1)%4].textContent+' →');
    render[i]();
  }
  function navigate(i) {
    activate(i);
    if(location.hash!=='#'+ids[i])history.pushState(null,'','#'+ids[i]);
    $('interactive').scrollIntoView({block:'start'});
  }
  function showPrint(i) {
    activate(i);
    if(location.hash) history.replaceState(null,'','#work');
    $('work').scrollIntoView({block:'start'});
  }
  choices.forEach((button,i)=>button.onclick=()=>showPrint(i));
  tabs.forEach((button,i)=>button.onclick=()=>navigate(i));
  $('nextMap').onclick=()=>navigate((active+1)%4);
  $('printMatch').onclick=()=>showPrint(active);
  for(const button of [$('browse'),$('try')]) button.onclick=e=>{
    if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(active)}
  };
  function followLink() {
    const i=ids.indexOf(location.hash.slice(1));
    if(i>=0){activate(i);$('interactive').scrollIntoView({block:'start'})}
  }
  window.addEventListener('hashchange',followLink);
  if (ids.includes(location.hash.slice(1))) {
    followLink();
    window.addEventListener('load',followLink,{once:true});
  }else activate(0);
})();
