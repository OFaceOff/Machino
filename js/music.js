"use strict";
const MUSIC=(()=>{
  const BEAT=60/92,BAR=BEAT*4,AHEAD=1.2,LEVEL=1;
  const CHORDS={
    D:{notes:[54,57,61,62],bass:38},
    Bm:{notes:[54,57,59,62],bass:35},
    G:{notes:[54,55,59,62],bass:43},
    A:{notes:[55,57,61,64],bass:45},
    As:{notes:[55,57,62,64],bass:45},
    Fm:{notes:[54,57,61,64],bass:42},
    Em:{notes:[55,59,62,64],bass:40}
  };
  const INTRO=[["D",[]],["Bm",[]],["G",[]],["A",[]]];
  const VERSE=[
    ["D",[[0,69,1],[1,73,.5],[1.5,74,.5],[2,78,2]]],
    ["Bm",[[0,76,1],[1,74,1],[2,71,1.5]]],
    ["G",[[0,74,1],[1,71,.5],[1.5,74,.5],[2,78,1],[3,76,1]]],
    ["As",[[0,76,2.5]]],
    ["D",[[0,69,1],[1,73,.5],[1.5,74,.5],[2,81,1.5],[3.5,78,.5]]],
    ["Fm",[[0,81,1],[1,78,1],[2,73,1.5]]],
    ["G",[[0,74,.75],[.75,76,.75],[1.5,78,.5],[2,74,1],[3,71,1]]],
    ["A",[[0,73,1],[1,76,1],[2,69,2]]]
  ];
  const BRIDGE=[
    ["G",[[0,79,1.5],[1.5,78,.5],[2,74,2]]],
    ["A",[[0,76,1.5],[1.5,74,.5],[2,73,2]]],
    ["Fm",[[0,78,1],[1,81,1],[2,73,1],[3,76,1]]],
    ["Bm",[[0,74,2],[2,71,1]]],
    ["Em",[[0,71,.5],[.5,74,.5],[1,76,1],[2,79,2]]],
    ["A",[[0,81,1.5],[1.5,79,.5],[2,76,2]]],
    ["D",[[0,78,1],[1,74,1],[2,69,2]]],
    ["D",[[0,74,3]]]
  ];
  const SONG=[...INTRO,...VERSE,...VERSE,...BRIDGE];
  const BRIDGE_START=SONG.length-BRIDGE.length;
  const RIDE_BEAT=60/104,RIDE_BAR=RIDE_BEAT*4;
  const RIDE_CHORDS={
    G:{notes:[55,59,62,67],bass:43},
    D:{notes:[54,57,62,66],bass:38},
    Em:{notes:[55,59,64,67],bass:40},
    C:{notes:[55,60,64,67],bass:36},
    Am:{notes:[57,60,64,69],bass:45},
    Bm:{notes:[54,59,62,66],bass:47}
  };
  const DEPART=[["G",[]],["G",[]],["C",[]],["D",[]]];
  const ROLL=[
    ["G",[[0,74,1],[1.5,71,.5],[2,74,1],[3,76,1]]],
    ["D",[[0,78,2],[2.5,74,1]]],
    ["Em",[[0,76,1],[1.5,79,.5],[2,76,1],[3,71,1]]],
    ["C",[[0,72,2.5]]],
    ["G",[[0,74,1],[1.5,71,.5],[2,74,1],[3,79,1]]],
    ["D",[[0,81,1.5],[1.5,78,.5],[2,74,2]]],
    ["C",[[0,76,1],[1,79,1],[2,76,1],[3,72,1]]],
    ["D",[[0,74,3]]]
  ];
  const HILLS=[
    ["Em",[[0,79,1.5],[2,83,1.5]]],
    ["C",[[0,81,1],[1,79,1],[2,76,2]]],
    ["G",[[0,74,1.5],[2,71,1],[3,74,1]]],
    ["D",[[0,78,3]]],
    ["Em",[[.5,79,.5],[1,81,.5],[1.5,83,1],[3,79,1]]],
    ["C",[[0,84,1.5],[1.5,83,.5],[2,79,2]]],
    ["Am",[[0,81,1],[1,76,1],[2,72,1],[3,76,1]]],
    ["D",[[0,74,2],[2.5,78,1]]]
  ];
  const TUNNEL=[["G",[]],["Bm",[]],["C",[]],["D",[]]];
  const VALLEY=[
    ["Am",[[0,69,2],[2,72,2]]],
    ["D",[[0,74,3],[3,76,1]]],
    ["G",[[0,79,2],[2,74,2]]],
    ["Em",[[0,76,3]]],
    ["C",[[0,72,2],[2,76,2]]],
    ["D",[[0,78,2],[2,81,2]]],
    ["G",[[0,79,3]]],
    ["D",[]]
  ];
  const RIDE=[...DEPART,...ROLL,...HILLS,...TUNNEL,...ROLL,...VALLEY];
  const hz=note=>440*Math.pow(2,(note-69)/12);
  const position={menu:0,ride:0};
  let session=null;

  function build(ctx,beat=BEAT){
    const out=ctx.createGain(),glue=ctx.createDynamicsCompressor();
    glue.threshold.value=-18;
    glue.ratio.value=3;
    out.connect(glue).connect(ctx.destination);

    const room=ctx.createConvolver(),wet=ctx.createGain();
    const size=Math.floor(ctx.sampleRate*2.4),impulse=ctx.createBuffer(2,size,ctx.sampleRate);
    for(let c=0;c<2;c++){
      const data=impulse.getChannelData(c);
      for(let i=0;i<size;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/size,3);
    }
    room.buffer=impulse;
    wet.gain.value=.22;
    room.connect(wet).connect(out);

    const echo=ctx.createDelay(1),feedback=ctx.createGain(),damp=ctx.createBiquadFilter();
    echo.delayTime.value=beat*.75;
    feedback.gain.value=.28;
    damp.frequency.value=2600;
    echo.connect(damp).connect(feedback).connect(echo);
    damp.connect(out);

    const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),grain=noise.getChannelData(0);
    for(let i=0;i<grain.length;i++)grain[i]=Math.random()*2-1;

    return {ctx,out,room,echo,noise};
  }

  function voice(rack,o){
    const ctx=rack.ctx,osc=ctx.createOscillator(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
    osc.type=o.type;
    osc.frequency.value=o.freq;
    osc.detune.value=o.detune||0;
    amp.gain.setValueAtTime(0,o.at);
    amp.gain.linearRampToValueAtTime(o.peak,o.at+o.attack);
    if(o.hold)amp.gain.setValueAtTime(o.peak,o.at+o.attack+o.hold);
    amp.gain.setTargetAtTime(0,o.at+o.attack+(o.hold||0),o.release/4);
    pan.pan.value=o.pan||0;
    let head=osc;
    if(o.cut){
      const filter=ctx.createBiquadFilter();
      filter.frequency.value=o.cut;
      head=osc.connect(filter);
    }
    head.connect(amp).connect(pan).connect(rack.out);
    if(o.room)pan.connect(rack.room);
    if(o.echo)pan.connect(rack.echo);
    osc.start(o.at);
    osc.stop(o.at+o.attack+(o.hold||0)+o.release*1.6);
    return osc;
  }

  function hit(rack,at,type,freq,q,peak,decay,pan){
    const ctx=rack.ctx,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),side=ctx.createStereoPanner();
    src.buffer=rack.noise;
    filter.type=type;
    filter.frequency.value=freq;
    filter.Q.value=q;
    amp.gain.setValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(peak,at+.006);
    amp.gain.exponentialRampToValueAtTime(.0001,at+decay);
    side.pan.value=pan;
    src.connect(filter).connect(amp).connect(side).connect(rack.out);
    side.connect(rack.room);
    src.start(at,Math.random()*.5);
    src.stop(at+decay+.02);
  }

  function whistle(rack,at){
    const wobble=rack.ctx.createOscillator(),depth=rack.ctx.createGain();
    wobble.frequency.value=5.5;
    depth.gain.value=7;
    wobble.connect(depth);
    for(const note of [69,73,76]){
      const tone=voice(rack,{type:"triangle",freq:hz(note),at,attack:.18,hold:.9,release:.5,peak:.016,cut:1800,pan:-.35,room:true,echo:true});
      depth.connect(tone.detune);
    }
    wobble.start(at);
    wobble.stop(at+2.4);
  }

  function scheduleBar(rack,index,at){
    const [name,tune]=SONG[index],chord=CHORDS[name],time=beat=>at+beat*BEAT;
    chord.notes.forEach((note,i)=>{
      for(const detune of [-7,7])
        voice(rack,{type:"sawtooth",freq:hz(note),detune,at,attack:.5,hold:BAR-.55,release:.7,peak:.011,cut:950,pan:(i-1.5)*.22+detune*.02,room:true});
    });
    for(const [beat,note,length] of [[0,chord.bass,1.6],[2,chord.bass,.9],[3,chord.bass+7,.7]]){
      voice(rack,{type:"sine",freq:hz(note),at:time(beat),attack:.012,hold:length*BEAT*.5,release:.3,peak:.09});
      voice(rack,{type:"triangle",freq:hz(note+12),at:time(beat),attack:.012,hold:length*BEAT*.3,release:.2,peak:.03,cut:700});
    }
    for(const [beat,note,length] of tune){
      voice(rack,{type:"sine",freq:hz(note),at:time(beat),attack:.006,release:length*BEAT+.9,peak:.11,pan:.18,room:true,echo:true});
      voice(rack,{type:"sine",freq:hz(note)*4,at:time(beat),attack:.003,release:.16,peak:.022,pan:.18,room:true});
      voice(rack,{type:"triangle",freq:hz(note-12),at:time(beat),attack:.02,release:length*BEAT*.7,peak:.028,pan:.1});
    }
    if(index>=BRIDGE_START){
      for(let step=0;step<8;step++)
        voice(rack,{type:"triangle",freq:hz(chord.notes[[0,2,3,1,2,3,1,2][step]]+12),at:time(step/2),attack:.005,release:.28,peak:.024,cut:2400,pan:step%2?-.45:-.2,echo:true});
    }
    for(let beat=0;beat<4;beat++){
      hit(rack,time(beat),"bandpass",520,.9,beat%2?.045:.07,.2,0);
      hit(rack,time(beat+.5),"highpass",6500,.7,.012,.06,.3);
    }
    for(const beat of [1.5,1.75,3.5,3.75])hit(rack,time(beat),"bandpass",2100,4,beat%.5?.045:.065,.05,beat<2?-.3:.3);
    if(index===0)whistle(rack,time(1));
  }

  function scheduleRide(rack,index,at){
    const [name,tune]=RIDE[index],chord=RIDE_CHORDS[name],time=beat=>at+beat*RIDE_BEAT;
    chord.notes.forEach((note,i)=>{
      voice(rack,{type:"triangle",freq:hz(note),at,attack:.3,hold:RIDE_BAR-.4,release:.6,peak:.016,cut:1300,pan:(i-1.5)*.25,room:true});
      for(const beat of [0,2.5])voice(rack,{type:"sine",freq:hz(note+12),at:time(beat),attack:.006,release:.45,peak:.018,pan:(i-1.5)*-.18,room:true});
    });
    for(const [beat,note,length] of [[0,chord.bass,1.4],[2,chord.bass,.4],[2.5,chord.bass+7,1]]){
      voice(rack,{type:"sine",freq:hz(note),at:time(beat),attack:.012,hold:length*RIDE_BEAT*.5,release:.22,peak:.085});
      voice(rack,{type:"triangle",freq:hz(note+12),at:time(beat),attack:.012,release:length*RIDE_BEAT*.6,peak:.028,cut:600});
    }
    for(const beat of [0,2]){
      const kick=voice(rack,{type:"sine",freq:110,at:time(beat),attack:.004,release:.22,peak:.11});
      kick.frequency.setValueAtTime(110,time(beat));
      kick.frequency.exponentialRampToValueAtTime(45,time(beat)+.12);
    }
    for(let beat=0;beat<4;beat++){
      const low=beat%2;
      hit(rack,time(beat),"bandpass",low?1150:1700,3,low?.03:.045,.05,low?.35:-.35);
      hit(rack,time(beat+.25),"bandpass",low?1150:1700,3,low?.022:.032,.05,low?.35:-.35);
      hit(rack,time(beat+.5),"highpass",7000,.7,.01,.05,.15);
      if(low)hit(rack,time(beat),"bandpass",1900,.8,.028,.13,0);
    }
    for(const [beat,note,length] of tune){
      voice(rack,{type:"triangle",freq:hz(note),at:time(beat),attack:.008,release:length*RIDE_BEAT+.5,peak:.062,pan:.22,cut:2600,room:true,echo:true});
      voice(rack,{type:"sine",freq:hz(note)*2,at:time(beat),attack:.004,release:.2,peak:.012,pan:.22,room:true});
    }
    if(!tune.length){
      for(let step=0;step<8;step++)
        voice(rack,{type:"triangle",freq:hz(chord.notes[[0,1,2,3,2,1,2,3][step]]+12),at:time(step/2),attack:.005,release:.3,peak:.022,cut:2200,pan:step%2?.4:-.4,echo:true});
    }
  }

  const TRACKS={
    menu:{beat:BEAT,bar:BAR,level:LEVEL,bars:SONG.length,schedule:scheduleBar},
    ride:{beat:RIDE_BEAT,bar:RIDE_BAR,level:.6,bars:RIDE.length,schedule:scheduleRide}
  };

  function pump(){
    const {rack,name}=session,track=TRACKS[name],now=rack.ctx.currentTime;
    if(rack.ctx.state!=="running")return;
    if(session.next<now)session.next=now+.05;
    while(session.next<now+AHEAD){
      track.schedule(rack,position[name],session.next);
      session.next+=track.bar;
      position[name]=(position[name]+1)%track.bars;
    }
  }

  function start(ctx,name="menu"){
    if(session){
      if(session.name===name)return;
      stop();
    }
    const track=TRACKS[name],rack=build(ctx,track.beat),now=ctx.currentTime;
    rack.out.gain.setValueAtTime(0,now);
    rack.out.gain.linearRampToValueAtTime(track.level,now+1.2);
    session={rack,name,next:now+.08,timer:setInterval(pump,150)};
    pump();
  }

  function stop(){
    if(!session)return;
    const {rack,timer}=session,now=rack.ctx.currentTime;
    session=null;
    clearInterval(timer);
    rack.out.gain.cancelScheduledValues(now);
    rack.out.gain.setValueAtTime(rack.out.gain.value,now);
    rack.out.gain.linearRampToValueAtTime(0,now+.5);
    setTimeout(()=>rack.out.disconnect(),700);
  }

  return {start,stop,build,tracks:TRACKS,playing:()=>session?session.name:""};
})();
