'use strict';
const launch = window.wingiLaunch || {};
const mailchimp = launch.newsletter;
const otp = launch.otp;
const forms = [...document.querySelectorAll('.signup')];
for (const form of forms) {
  const email = form.querySelector('input[type=email]');
  const consent = form.querySelector('input[type=checkbox]');
  const feedback = form.querySelector('.form-status');
  const submit = form.querySelector('button[type=submit]');
  const actions = form.querySelector('.confirm-actions');
  const code = actions.querySelector('.otp-code');
  const confirm = actions.querySelector('.otp-confirm');
  const resend = actions.querySelector('.otp-resend');
  const edit = actions.querySelector('.otp-edit');
  const sandbox = actions.querySelector('.otp-preview');
  const originalFields = [email, consent, submit];
  let generation = 0, busy = false, pending = null, timer;
  if (mailchimp) {
    form.method = 'post';
    form.action = mailchimp.mailchimpAction;
    email.name = 'EMAIL';
    consent.name = mailchimp.consentField;
    consent.value = 'Y';
    const p = new URL(form.action).searchParams;
    const trap = document.createElement('div');
    trap.className = 'signup-trap';
    trap.setAttribute('aria-hidden', 'true');
    const trapInput = document.createElement('input');
    trapInput.type = 'text';
    trapInput.name = `b_${p.get('u')}_${p.get('id')}`;
    trapInput.tabIndex = -1;
    trapInput.autocomplete = 'off';
    trap.append(trapInput);
    form.append(trap);
  }
  function showStatus(message='', state='ok') {
    feedback.textContent = message;
    feedback.dataset.state = state;
  }
  function fail(control, message) {
    showStatus(message, 'error');
    control.setAttribute('aria-invalid', 'true');
    control.focus();
  }
  function controls() {
    originalFields.forEach(el => { el.disabled = busy || Boolean(pending); });
    code.disabled = busy; confirm.disabled = busy;
    resend.disabled = busy || Date.now() < (pending?.resendAt || 0);
  }
  function resetStep() {
    generation++; pending = null; busy = false; clearTimeout(timer);
    actions.hidden = true; sandbox.hidden = true; sandbox.textContent = '';
    code.value = ''; code.removeAttribute('aria-invalid'); showStatus(); controls();
  }
  function countdown() {
    clearTimeout(timer);
    const left = Math.ceil(((pending?.resendAt || 0)-Date.now())/1000);
    resend.textContent = left > 0 ? `Renvoyer dans ${left} s` : 'Renvoyer le code';
    controls();
    if (left > 0) timer = setTimeout(countdown, 250);
  }
  function errorMessage(error) {
    if (error === 'bad_code') return 'Ce code est incorrect. Vérifie les 6 chiffres et réessaie.';
    if (error === 'expired' || error === 'locked') return 'Ce code n’est plus valide. Demande un nouveau code.';
    if (error === 'rate') return 'Trop de demandes. Patiente un moment avant de réessayer.';
    return 'Le service est momentanément indisponible. Réessaie dans quelques instants.';
  }
  async function api(body) {
    const response = await fetch(otp.endpoint, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(body), signal:AbortSignal.timeout(12000)
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'unavailable');
    return data;
  }
  async function start(isResend=false) {
    if (busy || (isResend && (!pending || Date.now() < pending.resendAt))) return;
    const token = ++generation;
    const address = email.value.trim();
    busy = true; controls();
    showStatus(otp.mode === 'preview' ? 'Préparation du code de test…' : 'Envoi du code…');
    try {
      let demoCode = null;
      const interest = form.dataset.interest === 'app';
      if (otp.mode === 'preview') {
        demoCode = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6,'0');
      } else {
        await api({action:'request', email:address, consent:consent.checked, appInterest:interest});
      }
      if (token !== generation) return;
      pending = {address, demoCode, expires:Date.now()+600000, attempts:0, resendAt:Date.now()+(demoCode === null ? 60000 : 5000)};
      actions.hidden = false; code.value = ''; code.removeAttribute('aria-invalid');
      sandbox.hidden = demoCode === null;
      sandbox.textContent = demoCode === null ? '' : `Code de test : ${demoCode}. Aucun e-mail envoyé.`;
      showStatus(demoCode === null ? 'Ouvre ta boîte e-mail, puis saisis ici le code reçu.' : 'Saisis le code de test pour essayer la confirmation.');
    } catch (e) {
      if (token === generation) showStatus(errorMessage(e.message),'error');
    } finally {
      if (token === generation) { busy = false; countdown(); if (pending) code.focus(); }
    }
  }
  async function verify() {
    if (busy || !pending) return;
    if (!/^[0-9]{6}$/.test(code.value)) return fail(code, 'Saisis les 6 chiffres du code.');
    const token = ++generation;
    busy = true; controls();
    try {
      if (otp.mode === 'preview') {
        if (Date.now() >= pending.expires) throw new Error('expired');
        if (pending.attempts >= 5) throw new Error('locked');
        if (pending.demoCode !== code.value) throw new Error(++pending.attempts >= 5 ? 'locked' : 'bad_code');
      } else {
        await api({action:'confirm', email:pending.address, code:code.value});
      }
      if (token !== generation) return;
      const interest = form.dataset.interest === 'app';
      resetStep();
      form.reset();
      if (interest) clearAppInterest(false);
      showStatus(otp.mode === 'preview' ? 'Code validé en mode test. Aucune adresse enregistrée.' :
        interest ? 'Ton inscription et ton intérêt pour l’app sont confirmés.' : 'Ton inscription à la newsletter est confirmée.');
      feedback.setAttribute('tabindex','-1');
      feedback.focus({preventScroll:true});
    } catch (e) {
      if (token === generation) {busy = false; controls(); fail(code, errorMessage(e.message));}
    }
  }
  form.addEventListener('input', e => {
    e.target.removeAttribute('aria-invalid'); showStatus();
  });
  form.addEventListener('wingi:edit', resetStep);
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (pending) { verify(); return; }
    showStatus();
    if (!email.value.trim()) return fail(email,'Entre ton adresse e-mail.');
    if (!email.validity.valid) return fail(email,'Vérifie le format de ton adresse, par exemple nom@exemple.com.');
    if (!consent.checked) return fail(consent,'Coche la case pour recevoir nos e-mails.');
    if (mailchimp) {
      const interest = form.dataset.interest === 'app';
      if (interest && !mailchimp.appInterestField) return showStatus('Retire l’intérêt pour l’app pour t’inscrire à la newsletter seule.','error');
      form.querySelector('.provider-interest')?.remove();
      if (interest) {
        const group = document.createElement('input');
        group.type = 'hidden'; group.className = 'provider-interest';
        group.name = mailchimp.appInterestField; group.value = mailchimp.appInterestValue;
        form.append(group);
      }
      HTMLFormElement.prototype.submit.call(form);
    } else if (otp) start();
    else showStatus('Les inscriptions ne sont pas encore ouvertes.','error');
  });
  edit.addEventListener('click', () => { resetStep(); email.focus(); });
  resend.addEventListener('click', () => start(true));
  confirm.addEventListener('click', verify);
  code.addEventListener('keydown', e => {if (e.key === 'Enter') {e.preventDefault(); verify();}});
  submit.disabled = false;
}
const appBtn = document.querySelector('#app-interest');
function clearAppInterest(refocus){
  document.querySelector('#inscription-rappel').dispatchEvent(new Event('wingi:edit'));
  delete document.querySelector('#inscription-rappel').dataset.interest;
  document.querySelector('#app-note').hidden=true;
  if(refocus) document.querySelector('#mail-footer').focus({preventScroll:true});
}
document.querySelector('#app-clear').addEventListener('click',()=>clearAppInterest(true));
appBtn.addEventListener('click', () => {
  document.querySelector('#inscription-rappel').dispatchEvent(new Event('wingi:edit'));
  document.querySelector('#inscription-rappel').dataset.interest='app';
  document.querySelector('#app-note').hidden=false;
  document.querySelector('#mail-footer').focus({preventScroll:true});
  document.querySelector('#inscription-rappel').scrollIntoView({block:'center'});
}); appBtn.disabled=false;
const allowMotion = matchMedia('(prefers-reduced-motion: no-preference)');
function onMotionChange(query, handler){
  if (query.addEventListener) query.addEventListener('change', handler);
  else if (query.addListener) query.addListener(handler);
}
// Short, silent animations play in view, without needing a hover or a tap.
const motionObjects = document.querySelectorAll('.sound-relief, .format-object');
let motionObserver;
function syncIllustrationMotion(){
  motionObserver?.disconnect();
  motionObjects.forEach(obj => obj.classList.remove('is-in-view'));
  if(!allowMotion.matches) return;
  if(!('IntersectionObserver' in window)){
    motionObjects.forEach(obj => obj.classList.add('is-in-view'));
    return;
  }
  motionObserver = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries){
      if (intersectionRatio >= .28) target.classList.add('is-in-view');
      else if (intersectionRatio <= .08) target.classList.remove('is-in-view');
    }
  }, {threshold:[0,.08,.28]});
  motionObjects.forEach(obj => motionObserver.observe(obj));
}
onMotionChange(allowMotion, syncIllustrationMotion);
syncIllustrationMotion();
