const assert=require('node:assert/strict');
const {fft,experiment,N,RATE}=require('../assets/neural.js');
for(const frequency of [6,10,20]){
  const quiet=experiment(frequency,0,false), filteredQuiet=experiment(frequency,0,true);
  assert.equal(quiet.peak,frequency);
  assert.equal(filteredQuiet.peak,frequency);
  assert.equal(quiet.snr,Infinity);
  assert.ok(filteredQuiet.output.every((v,i)=>Math.abs(v-quiet.clean[i])<1e-10));
  const loud=experiment(frequency,1,false), filtered=experiment(frequency,1,true);
  assert.equal(filtered.peak,frequency);
  assert.ok(filtered.snr>loud.snr+8, 'band isolation improves SNR');
  assert.ok(filtered.output.every(Number.isFinite));
  assert.deepEqual(experiment(frequency,1,true),filtered);
}
const real=Float64Array.from({length:N},(_,i)=>Math.sin(i*.21)+Math.cos(i*.27));
const original=real.slice(), imag=new Float64Array(N);
fft(real,imag);fft(real,imag,true);
assert.ok(real.every((v,i)=>Math.abs(v-original[i])<1e-10));
assert.ok(imag.every(v=>Math.abs(v)<1e-10));
console.log('Neural signal: deterministic synthesis, frequency peaks, FFT round-trip, and filtering verified.');
