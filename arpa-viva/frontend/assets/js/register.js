// ---------- helpers ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
function setError(inputEl, errorEl, msg){ inputEl.setAttribute('aria-invalid','true'); errorEl.textContent = msg; }
function clearError(inputEl, errorEl){ inputEl.setAttribute('aria-invalid','false'); errorEl.textContent = ''; }
function isEmail(v){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
function hasStrongEnoughPassword(v){ return /[A-Za-z]/.test(v) && /\d/.test(v) && v.length >= 8; }
function setLoading(btn, loading){ btn.disabled = loading; btn.dataset.originalText ??= btn.textContent; btn.textContent = loading ? 'Creando cuenta…' : btn.dataset.originalText; }

// ---------- elementos ----------
const form = $('#register-form');
const nameEl = $('#name');               const nameErr = $('#name-error');
const emailEl = $('#reg-email');         const emailErr = $('#reg-email-error');
const passEl = $('#reg-pass');           const passErr = $('#reg-pass-error');
const pass2El = $('#reg-pass2');         const pass2Err = $('#reg-pass2-error');
const levelEl = $('#level');             const levelErr = $('#level-error');
const banner = form?.querySelector('.form-banner');
const submitBtn = form?.querySelector('button[type="submit"]');

// ---------- validación ----------
function validateName(){ const v=nameEl.value.trim(); if(!v) return setError(nameEl,nameErr,'El nombre es obligatorio'); if(v.length<2) return setError(nameEl,nameErr,'Escribe al menos 2 caracteres'); clearError(nameEl,nameErr); }
function validateEmail(){ const v=emailEl.value.trim(); if(!v) return setError(emailEl,emailErr,'El email es obligatorio'); if(!isEmail(v)) return setError(emailEl,emailErr,'Formato de email no válido'); clearError(emailEl,emailErr); }
function validatePass(){ const v=passEl.value; if(!v) return setError(passEl,passErr,'La contraseña es obligatoria'); if(!hasStrongEnoughPassword(v)) return setError(passEl,passErr,'Mín. 8 caracteres, con letras y números'); clearError(passEl,passErr); }
function validatePass2(){ const v1=passEl.value, v2=pass2El.value; if(!v2) return setError(pass2El,pass2Err,'Repite la contraseña'); if(v1!==v2) return setError(pass2El,pass2Err,'Las contraseñas no coinciden'); clearError(pass2El,pass2Err); }
function validateLevel(){ const v=levelEl.value; if(!v) return setError(levelEl,levelErr,'Selecciona tu nivel'); clearError(levelEl,levelErr); }

nameEl.addEventListener('input', validateName);
emailEl.addEventListener('input', validateEmail);
passEl.addEventListener('input', () => { validatePass(); if (pass2El.value) validatePass2(); });
pass2El.addEventListener('input', validatePass2);
levelEl.addEventListener('change', validateLevel);

// ---------- submit (usa MOCK request) ----------
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  banner.hidden = true; banner.textContent = '';

  validateName(); validateEmail(); validatePass(); validatePass2(); validateLevel();
  const hasErrors = [nameEl,emailEl,passEl,pass2El,levelEl].some(el => el.getAttribute('aria-invalid')==='true');
  if (hasErrors){ banner.hidden=false; banner.textContent='Revisa los campos marcados en rojo.'; return; }

  setLoading(submitBtn, true);
  try{
    await request('/register', {
      method:'POST',
      body:{
        name: nameEl.value.trim(),
        email: emailEl.value.trim(),
        password: passEl.value,
        level: levelEl.value
      }
    });
    banner.hidden=false; banner.textContent='✅ Cuenta creada (mock). Te llevamos a iniciar sesión…';
    window.location.href = 'login.html';
  }catch(err){
    if (err.errors?.name) setError(nameEl, nameErr, err.errors.name);
    if (err.errors?.email) setError(emailEl, emailErr, err.errors.email);
    if (err.errors?.password) setError(passEl, passErr, err.errors.password);
    if (err.errors?.level) setError(levelEl, levelErr, err.errors.level);

    banner.hidden=false;
    if (err.status===409) banner.textContent='Este email ya está registrado.';
    else if (err.status===400) banner.textContent= err.message || 'Datos inválidos.';
    else banner.textContent='Ha ocurrido un error. Inténtalo de nuevo.';
    console.error('Register error:', err.status, err.message, err.raw);
  }finally{
    setLoading(submitBtn, false);
  }
});
