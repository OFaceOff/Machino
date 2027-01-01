const LOADING=(()=>{
  const KEY="machino-loading",box=document.getElementById("loading"),title=box.querySelector("strong"),note=box.querySelector("p");
  let since=0;

  function show(name,text){
    title.textContent=name;
    note.textContent=text;
    box.classList.remove("out");
    box.hidden=false;
    since=performance.now();
  }

  function afterPaint(fn){
    let done=false;
    const once=()=>{
      if(done)return;
      done=true;
      fn();
    };
    requestAnimationFrame(()=>setTimeout(once,40));
    setTimeout(once,300);
  }

  function hide(){
    box.classList.add("out");
    setTimeout(()=>{box.hidden=true},400);
  }

  function leave(name,text,then){
    show(name,text);
    try{sessionStorage.setItem(KEY,JSON.stringify([name,text]))}catch(e){}
    afterPaint(()=>setTimeout(then,250));
  }

  function arrive(start){
    if(box.hidden)return start();
    afterPaint(()=>{
      start();
      setTimeout(()=>afterPaint(hide),Math.max(0,1100-(performance.now()-since)));
    });
  }

  try{
    const saved=JSON.parse(sessionStorage.getItem(KEY)||"null");
    sessionStorage.removeItem(KEY);
    if(saved)show(saved[0],saved[1]);
  }catch(e){}

  return {leave,arrive};
})();
