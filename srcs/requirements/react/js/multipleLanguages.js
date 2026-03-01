(function(){
  // Multiple languages + login handling
  document.addEventListener('DOMContentLoaded', function(){
    // Pages must provide translations in window.I18N before including this script.
    // If missing, we warn and translations won't be applied (page text stays as-is).
    const i18n = window.I18N;
    if (!i18n) {
    }

    function applyTranslations(lang){
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        // If this element contains descendant elements that also have data-i18n,
        // skip it to avoid overwriting child elements (e.g., an <a> inside a <p>).
        if (el.querySelector('[data-i18n]')) {
          // If there is a descendant with data-i18n, don't replace parent's content.
          return;
        }
        if(i18n && i18n[lang] && i18n[lang][key]) el.textContent = i18n[lang][key];
      });
      // Update document title if provided in translations
      if(i18n && i18n[lang] && i18n[lang].title){
        document.title = i18n[lang].title;
      }
    }

    // Init language from localStorage or browser
    const savedLang = localStorage.getItem('lang') || (navigator.language || 'es').slice(0,2);
    const lang = ['es','en','fr'].includes(savedLang) ? savedLang : 'es';

    const langSelect = document.getElementById('lang-select');
    if(langSelect) langSelect.value = lang;
    applyTranslations(lang);
    if(langSelect){
      langSelect.addEventListener('change', (e) =>{
        const newLang = e.target.value;
        localStorage.setItem('lang', newLang);
        applyTranslations(newLang);
      });
    }

    // Flags click handling
    const flagButtons = document.querySelectorAll('#flag-container button');
    flagButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const newLang = btn.getAttribute('data-lang');
        if(langSelect) langSelect.value = newLang;
        localStorage.setItem('lang', newLang);
        applyTranslations(newLang);
        // visual: highlight
        document.querySelectorAll('#flag-container .flag-btn').forEach(b=>b.classList.remove('ring-2','ring-blue-500'));
        btn.classList.add('ring-2','ring-blue-500');
      });
    });

    // Helper to show inline messages and alert
    function showMessage(containerId, text, isError){
      const el = document.getElementById(containerId);
      if(el){
        el.textContent = text;
        el.classList.remove('text-red-600','text-green-600');
        el.classList.add(isError ? 'text-red-600' : 'text-green-600');
      }
      // also show an alert to match previous UX request
      try { window.alert(text); } catch(e) { /* ignore if alerts disabled */ }
    }

    // Generic form submit handler for register and login
    function attachFormHandler(formId, messageId, defaultPath, successKey, errorKey){
      const form = document.getElementById(formId);
      if(!form) return;
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const fd = new FormData(form);
        const body = {};
        for(const [k,v] of fd.entries()) body[k] = v;

        const endpoint = window.TEST_REGISTER_ENDPOINT && formId === 'register-form'
          ? window.TEST_REGISTER_ENDPOINT
          : (window.TEST_LOGIN_ENDPOINT && formId === 'login-form')
            ? window.TEST_LOGIN_ENDPOINT
            : defaultPath;

        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          let payload;
          try { payload = await res.json(); } catch(e){ payload = null; }

          if(res.ok && payload && (payload.status === 'ok' || payload.success === true)){
            const msg = (i18n && i18n[localStorage.getItem('lang')] && i18n[localStorage.getItem('lang')][successKey]) || 'OK';
            showMessage(messageId, msg, false);
            form.reset();
          } else {
            const msg = (i18n && i18n[localStorage.getItem('lang')] && i18n[localStorage.getItem('lang')][errorKey]) || 'Error';
            showMessage(messageId, msg, true);
          }
        } catch(err){
          const msg = (i18n && i18n[localStorage.getItem('lang')] && i18n[localStorage.getItem('lang')][errorKey]) || 'Network error';
          showMessage(messageId, msg, true);
        }
      });
    }

  // Attach handlers (register uses TEST_REGISTER_ENDPOINT if set)
  attachFormHandler('register-form','register-message','/api/register','registerSuccess','registerError');
  attachFormHandler('login-form','login-message','/api/login','loginSuccess','loginError');

  });
})();
