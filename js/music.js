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
  const hz=note=>440*Math.pow(2,(note-69)/12);
  let session=null,position=0;

  function build(ctx){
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
    echo.delayTime.value=BEAT*.75;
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

  function pump(){
    const {rack}=session,now=rack.ctx.currentTime;
    if(rack.ctx.state!=="running")return;
    if(session.next<now)session.next=now+.05;
    while(session.next<now+AHEAD){
      scheduleBar(rack,position,session.next);
      session.next+=BAR;
      position=(position+1)%SONG.length;
    }
  }

  function start(ctx){
    if(session)return;
    const rack=build(ctx),now=ctx.currentTime;
    rack.out.gain.setValueAtTime(0,now);
    rack.out.gain.linearRampToValueAtTime(LEVEL,now+1.2);
    session={rack,next:now+.08,timer:setInterval(pump,150)};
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

  return {start,stop,build,scheduleBar,bars:SONG.length,seconds:BAR,level:LEVEL,playing:()=>!!session};
})();
