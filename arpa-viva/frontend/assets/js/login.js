// ========== Arpa Viva · login.js (modo mock o real) ==========

// ---------- helpers ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);

function setError(inputEl, errorEl, msg) {
  inputEl.setAttribute("aria-invalid", "true");
  errorEl.textContent = msg;
}
function clearError(inputEl, errorEl) {
  inputEl.setAttribute("aria-invalid", "false");
  errorEl.textContent = "";
}
function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}
function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.dataset.originalText ??= btn.textContent;
  btn.textContent = loading ? "Entrando…" : btn.dataset.originalText;
}

// ---------- elementos ----------
const form = $("#login-form");
const email = $("#email");
const emailErr = $("#email-error");
const password = $("#password");
const passwordErr = $("#password-error");
const remember = $("#remember");
const banner = form?.querySelector(".form-banner");
const submitBtn = form?.querySelector('button[type="submit"]');

// ---------- validación ----------
function validateEmailField() {
  const v = email.value.trim();
  if (!v) return setError(email, emailErr, "El email es obligatorio");
  if (!isEmail(v)) return setError(email, emailErr, "Formato de email no válido");
  clearError(email, emailErr);
}
function validatePasswordField() {
  const v = password.value;
  if (!v) return setError(password, passwordErr, "La contraseña es obligatoria");
  if (v.length < 8) return setError(password, passwordErr, "Mínimo 8 caracteres");
  clearError(password, passwordErr);
}

email.addEventListener("input", validateEmailField);
password.addEventListener("input", validatePasswordField);

// ---------- submit ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  banner.hidden = true;
  banner.textContent = "";

  validateEmailField();
  validatePasswordField();

  const hasErrors =
    email.getAttribute("aria-invalid") === "true" ||
    password.getAttribute("aria-invalid") === "true";

  if (hasErrors) {
    banner.hidden = false;
    banner.textContent = "Revisa los campos marcados en rojo.";
    return;
  }

  setLoading(submitBtn, true);
  try {
    // En mock-api.js está la función global request()
    await request("/login", {
      method: "POST",
      body: {
        email: email.value.trim(),
        password: password.value,
        remember: !!remember?.checked,
      },
    });

    banner.hidden = false;
    banner.textContent = "✅ Sesión iniciada correctamente. Redirigiendo…";
    window.location.href = "panel.html";
  } catch (err) {
    console.error("Login error:", err.status, err.message, err.raw);

    if (err.errors?.email) setError(email, emailErr, err.errors.email);
    if (err.errors?.password) setError(password, passwordErr, err.errors.password);

    banner.hidden = false;
    if (err.status === 401) banner.textContent = "Credenciales incorrectas.";
    else if (err.status === 400) banner.textContent = err.message || "Datos inválidos.";
    else banner.textContent = "Ha ocurrido un error. Inténtalo de nuevo.";
  } finally {
    setLoading(submitBtn, false);
  }
});
