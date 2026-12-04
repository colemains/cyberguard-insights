(() => {
  'use strict';
  const N=256, RATE=128, TAU=Math.PI*2;
  // In-place radix-2 FFT: inverse normalization follows the forward convention.
  function fft(real, imag, inverse=false) {
    const n=real.length;
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;
      for(;j&bit;bit>>=1) j^=bit;
      j^=bit;
      if(i<j){[real[i],real[j]]=[real[j],real[i]];[imag[i],imag[j]]=[imag[j],imag[i]];}
    }
    for(let len=2;len<=n;len*=2){
      const angle=(inverse?1:-1)*TAU/len, cr=Math.cos(angle), ci=Math.sin(angle);
      for(let i=0;i<n;i+=len){
        let wr=1,wi=0;
        for(let j=0;j<len/2;j++){
          const a=i+j,b=a+len/2, vr=real[b]*wr-imag[b]*wi, vi=real[b]*wi+imag[b]*wr;
          real[b]=real[a]-vr; imag[b]=imag[a]-vi; real[a]+=vr; imag[a]+=vi;
          const next=wr*cr-wi*ci; wi=wr*ci+wi*cr; wr=next;
        }
      }
    }
    if(inverse)for(let i=0;i<n;i++){real[i]/=n;imag[i]/=n;}
  }
  function experiment(freq, noise, filtered){
    const clean=new Float64Array(N), raw=new Float64Array(N);
    let seed=17289;
    for(let i=0;i<N;i++){
      const t=i/RATE;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const random=seed/4294967296*2-1;
      clean[i]=Math.sin(TAU*freq*t);
      raw[i]=clean[i]+noise*(.8*Math.sin(TAU*3*t+.6)+.65*Math.sin(TAU*50*t)+.9*random);
    }
    const re=Float64Array.from(raw), im=new Float64Array(N);
    fft(re,im);
    if(filtered) for(let i=0;i<N;i++){
      const hz=Math.min(i,N-i)*RATE/N;
      if(Math.abs(hz-freq)>2){re[i]=0;im[i]=0;}
    }
    const spectrum=Float64Array.from({length:N/2+1},(_,i)=>Math.hypot(re[i],im[i])*(i===0||i===N/2?1:2)/N);
    let peak=1;
    for(let i=2;i<spectrum.length;i++)if(spectrum[i]>spectrum[peak])peak=i;
    fft(re,im,true);
    const output=filtered?re:Float64Array.from(raw);
    let power=0,error=0;
    for(let i=0;i<N;i++){power+=clean[i]**2;error+=(output[i]-clean[i])**2;}
    return {clean,raw,output,spectrum,peak:peak*RATE/N,snr:error<1e-20?Infinity:10*Math.log10(power/error)};
  }
  if(typeof module!=='undefined' && module.exports) module.exports={fft,experiment,N,RATE};
  if(typeof document==='undefined')return;
  const $=id=>document.getElementById(id);
  const wave=$('signal-wave'), spec=$('signal-spectrum');
  if(!wave||!spec)return;
  let frequency=10, noise=.65, filtered=false, data, frame=0;
  const bands=[...document.querySelectorAll('.band-option')];
  const setup=canvas=>{
    const b=canvas.getBoundingClientRect(), w=b.width,h=b.height;
    if(w<1||h<1)return null;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d'); if(!ctx)return null;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle='rgba(164,177,196,.13)';ctx.lineWidth=1;
    ctx.beginPath();
    for(let i=0;i<=8;i++){const x=i*w/8;ctx.moveTo(x,0);ctx.lineTo(x,h);}
    for(let i=0;i<=4;i++){const y=i*h/4;ctx.moveTo(0,y);ctx.lineTo(w,y);}
    ctx.stroke();
    return {ctx,w,h};
  };
  function trace(ctx,w,h,values,scale,color,width){
    ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.lineJoin='round';
    for(let i=0;i<values.length;i++){
      const x=i*w/(values.length-1),y=h/2-values[i]/scale*h*.44;
      i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  function draw(){
    frame=0;
    if(!data)return;
    const a=setup(wave);
    if(a){
      const scale=Math.max(1.2,...data.raw.map(Math.abs),...data.output.map(Math.abs));
      trace(a.ctx,a.w,a.h,data.raw,scale,'rgba(176,187,201,.65)',1.15);
      trace(a.ctx,a.w,a.h,data.output,scale,'#ff8b3d',1.8);
    }
    const b=setup(spec);
    if(b){
      const {ctx,w,h}=b, max=Math.max(1.05,...data.spectrum), step=w/(data.spectrum.length-1);
      const center=frequency*w/(RATE/2),range=2*w/(RATE/2);
      ctx.fillStyle=filtered?'rgba(255,115,40,.12)':'rgba(255,255,255,.035)';
      ctx.fillRect(center-range,0,range*2,h);
      for(let i=0;i<data.spectrum.length;i++){
        const value=data.spectrum[i], high=Math.abs(i*RATE/N-frequency)<=2;
        ctx.fillStyle=high?'#ff8b3d':'rgba(174,185,198,.55)';
        const bh=value/max*h*.92;
        ctx.fillRect(Math.max(0,i*step-step*.32),h-bh,Math.max(1,step*.64),bh);
      }
      ctx.strokeStyle='rgba(255,139,61,.75)';ctx.setLineDash([3,4]);ctx.beginPath();
      ctx.moveTo(center,0);ctx.lineTo(center,h);ctx.stroke();ctx.setLineDash([]);
    }
  }
  const redraw=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  function update(){
    data=experiment(frequency,noise,filtered);
    bands.forEach(button=>{
      const active=Number(button.dataset.frequency)===frequency;
      button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
    });
    $('signal-noise').value=Math.round(noise*100);
    $('signal-noise-value').textContent=Math.round(noise*100)+'%';
    $('signal-filter').setAttribute('aria-pressed',String(filtered));
    $('signal-frequency').textContent=frequency+' Hz';
    $('signal-peak').textContent=data.peak.toFixed(1)+' Hz';
    $('signal-snr').textContent=Number.isFinite(data.snr)?data.snr.toFixed(1)+' dB':'∞ dB';
    $('signal-mode').textContent=filtered?'BAND ISOLATED':'RAW SIGNAL';
    $('spectrum-label').textContent=filtered?'FILTERED FFT':'RAW FFT MAGNITUDE';
    $('signal-summary').textContent=filtered?'Keeping only frequency bins within ±2 Hz of '+frequency+' Hz. SNR compares output with the known clean signal.':'The synthetic signal mixes '+frequency+' Hz with interference and seeded random noise. Isolate the selected band to compare the result.';
    wave.setAttribute('aria-label','Synthetic input and output traces; '+frequency+' Hz, '+Math.round(noise*100)+'% noise, '+(filtered?'filtered':'unfiltered'));
    spec.setAttribute('aria-label','Output frequency spectrum: dominant peak '+data.peak.toFixed(1)+' Hz');
    redraw();
  }
  bands.forEach(button=>button.addEventListener('click',()=>{frequency=Number(button.dataset.frequency);update();}));
  $('signal-noise').addEventListener('input',e=>{noise=Number(e.target.value)/100;update();});
  $('signal-filter').addEventListener('click',()=>{filtered=!filtered;update();});
  $('signal-reset').addEventListener('click',()=>{frequency=10;noise=.65;filtered=false;update();});
  if('ResizeObserver' in window){const ro=new ResizeObserver(redraw);ro.observe(wave);ro.observe(spec);}
  else addEventListener('resize',redraw,{passive:true});
  update();
})();
