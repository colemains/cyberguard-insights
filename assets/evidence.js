'use strict';
// Educational cryptography harness. No network, persistent keys, or real custody claims.
(function () {
  const enc = new TextEncoder();
  const zero = '0'.repeat(64);
  const fromHex = value => Uint8Array.from(value.match(/.{2}/g) || [], byte => parseInt(byte, 16));
  const toHex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  const canonical = record => enc.encode(JSON.stringify([record.index, record.document, record.action, record.actor, record.previous]));
  const hexDigest = async (subtle, record) => toHex(await subtle.digest('SHA-256', canonical(record)));
  const signatureAlgorithm = {name:'ECDSA', hash:'SHA-256'};
  const expected = Object.freeze({count:3, document:'DEMO-DOCUMENT-01'});
  async function generate(subtle) {
    const keyPair = await subtle.generateKey({name:'ECDSA', namedCurve:'P-256'}, false, ['sign','verify']);
    const plans = [['IDENTITY_ASSIGNED','origin-lab'],['CUSTODY_TRANSFERRED','transit-lab'],['RECEIPT_RECORDED','recipient-lab']];
    const records = [];
    let previous = zero;
    for (let i=0; i<plans.length; i++) {
      const record = {index:i+1, document:expected.document, action:plans[i][0], actor:plans[i][1], previous};
      record.digest = await hexDigest(subtle, record);
      record.signature = toHex(await subtle.sign(signatureAlgorithm, keyPair.privateKey, canonical(record)));
      records.push(record);
      previous = record.digest;
    }
    return {records, publicKey:keyPair.publicKey, checkpoint:{...expected, head:previous}};
  }
  function scenario(records, type) {
    const sample = records.map(record => ({...record}));
    if (type === 'tampered') sample[1].actor = 'unknown-party';
    if (type === 'missing') sample.splice(1, 1);
    if (!['intact','tampered','missing'].includes(type)) throw Error('Unknown experiment');
    return sample;
  }
  async function verify(subtle, records, publicKey, checkpoint) {
    let previous = zero;
    let prefixValid = true;
    const checks = [];
    for (let i=0; i<records.length; i++) {
      const record = records[i];
      const digest = await hexDigest(subtle, record);
      const digestValid = digest === record.digest;
      const signatureValid = await subtle.verify(signatureAlgorithm, publicKey, fromHex(record.signature), canonical(record)).catch(() => false);
      const linkValid = record.previous === previous;
      const orderValid = record.index === i+1;
      const documentValid = record.document === checkpoint.document;
      const chainValid = prefixValid && digestValid && signatureValid && linkValid && orderValid && documentValid;
      checks.push({index:record.index, action:record.action, actor:record.actor, digest, digestValid, signatureValid, linkValid, orderValid, documentValid, chainValid});
      previous = digest;
      prefixValid = chainValid;
    }
    const countValid = records.length === checkpoint.count;
    const headValid = previous === checkpoint.head;
    return {valid:prefixValid && countValid && headValid, countValid, headValid, verified:checks.filter(check => check.chainValid).length, expectedCount:checkpoint.count, checks};
  }
  async function runExperiment(subtle, type) {
    const {records, publicKey, checkpoint} = await generate(subtle);
    const sample = scenario(records, type);
    const verification = await verify(subtle, sample, publicKey, checkpoint);
    const exportedKey = await subtle.exportKey('jwk', publicKey);
    return {scenario:type, algorithm:'ECDSA P-256 / SHA-256', sampleOnly:true, checkpoint, publicKey:exportedKey, records:sample, verification};
  }
  const api = {generate, scenario, verify, runExperiment};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;
  const lab = document.querySelector('#evidence-lab');
  if (!lab) return;
  const buttons = [...lab.querySelectorAll('[data-experiment]')];
  const status = lab.querySelector('#evidence-status');
  const result = lab.querySelector('#evidence-result');
  const score = lab.querySelector('#evidence-score');
  const explanation = lab.querySelector('#evidence-explanation');
  const records = lab.querySelector('#proof-records');
  const download = lab.querySelector('#evidence-download');
  let report = null;
  const make = (tag, className, text) => {const element = document.createElement(tag); if (className) element.className=className; element.textContent=text;return element;};
  function render(data) {
    const v = data.verification;
    status.textContent = v.valid ? 'PASS' : 'FAIL CLOSED';
    status.dataset.state = v.valid ? 'valid' : 'invalid';
    result.textContent = v.valid ? 'Chain integrity verified' : 'Chain verification failed';
    score.textContent = v.verified + ' / ' + v.expectedCount;
    score.style.color = v.valid ? 'var(--accent)' : '#ff8990';
    explanation.textContent = data.scenario === 'intact' ? 'Every digest, signature and ordered link matches the expected checkpoint. The sample chain passes.' : data.scenario === 'tampered' ? 'The altered claim no longer matches its signed digest or signature. Its successor cannot establish a verified chain.' : 'An expected record is missing. Even valid signatures on the surviving records do not restore chain continuity.';
    records.replaceChildren();
    for (const check of v.checks) {
      const row = make('div','proof-record'+(check.chainValid?'':' invalid'),'');
      const main = make('div','','');
      main.append(make('strong','',String(check.index).padStart(2,'0')+' / '+check.action.replaceAll('_',' ')));
      main.append(make('small','',check.digest.slice(0,24)+'…'));
      row.append(main,make('span','proof-status',check.chainValid?'VERIFIED':'UNVERIFIED'));
      const chips = make('div','proof-checks','');
      const tests = [['Digest',check.digestValid],['Signature',check.signatureValid],['Link',check.linkValid],['Sequence',check.orderValid],['Document',check.documentValid]];
      for (const [label,pass] of tests) chips.append(make('span',pass?'':'failed',label + ': ' + (pass?'OK':'FAIL')));
      row.append(chips);
      records.append(row);
    }
    const summary = make('div','proof-checks','');
    summary.append(make('span',v.countValid?'':'failed','Expected count: '+(v.countValid?'OK':'FAIL')),make('span',v.headValid?'':'failed','Head checkpoint: '+(v.headValid?'OK':'FAIL')));
    records.append(summary);
  }
  async function select(type) {
    buttons.forEach(button=>{const active=button.dataset.experiment===type;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));button.disabled=true;});
    download.disabled=true;status.textContent='VERIFYING';status.dataset.state='';report=null;
    try {
      if (!window.crypto?.subtle) throw Error('Web Crypto unavailable; open in an HTTPS secure context.');
      report = await runExperiment(window.crypto.subtle,type);
      render(report);
      download.disabled=false;
    } catch (error) {
      status.textContent='UNAVAILABLE';status.dataset.state='invalid';result.textContent='Experiment unavailable';score.textContent='— / 3';explanation.textContent=error.message;records.replaceChildren();
    } finally {buttons.forEach(button=>button.disabled=false);}
  }
  buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.experiment)));
  download.addEventListener('click',()=> {
    if (!report) return;
    const blob = new Blob([JSON.stringify({...report,notice:'Fictional browser demonstration, not production PDTP evidence. Private key is not exported.'},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='cyberguard-proof-'+report.scenario+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
})();
