// Delivery remains disabled until the owner authorises third-party activation.
export const CONTACT_ENABLED = false;
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/y.pototskaya@gmail.com';
export function validateMessage(fields) {
  if (!fields.name || fields.name.trim().length < 2) return 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email || '')) return 'Please enter a valid email address.';
  if (!fields.message || fields.message.trim().length < 10) return 'Please write a message of at least 10 characters.';
  if (fields.name.length > 120 || fields.email.length > 254 || fields.message.length > 5000) return 'Please shorten your message.';
  return '';
}
export async function deliverMessage(fields, {enabled = CONTACT_ENABLED, fetchImpl = globalThis.fetch, endpoint = FORM_ENDPOINT} = {}) {
  const error = validateMessage(fields);
  if (error) return {ok:false, message:error};
  if (!enabled) return {ok:false, pending:true, message:'This contact form is not open yet. You can reach me on LinkedIn in the meantime.'};
  if (fields._honey) return {ok:true, message:'Thank you for your message.'};
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetchImpl(endpoint, {method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json'}, body:JSON.stringify({name:fields.name.trim(),email:fields.email.trim(),message:fields.message.trim(),_subject:'Research website enquiry',_template:'table',_honey:fields._honey || ''}), signal:controller.signal});
    const data = await response.json();
    if (!response.ok || !(data.success === true || data.success === 'true')) throw new Error('Submission rejected');
    if (/activat|confirm.*email/i.test(data.message || '')) return {ok:false,pending:true,message:'The form is awaiting activation. Please use LinkedIn in the meantime.'};
    return {ok:true,message:'Thank you. Your message has been sent.'};
  } catch {
    return {ok:false,message:'Your message could not be sent. Please try again, or contact me on LinkedIn.'};
  } finally {clearTimeout(timeout);}
}
if (typeof document !== 'undefined') {
  const form = document.querySelector('#contact-form');
  if (form) {
    const button = form.querySelector('button[type="submit"]');
    const status = document.querySelector('#contact-status');
    button.disabled = !CONTACT_ENABLED;
    form.dataset.deliveryReady = String(CONTACT_ENABLED);
    if (CONTACT_ENABLED) form.querySelector('.form-note').textContent = 'Your message will be delivered to me through FormSubmit.';
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      button.disabled = true;
      status.textContent = CONTACT_ENABLED ? 'Sending your message…' : '';
      const result = await deliverMessage(Object.fromEntries(new FormData(form)));
      status.textContent = result.message;
      status.dataset.state = result.ok ? 'success' : 'error';
      if (result.ok) form.reset();
      button.disabled = !CONTACT_ENABLED;
    });
  }
}
