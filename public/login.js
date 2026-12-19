const form = document.querySelector('form');
const email = document.querySelector('#email');
const password = document.querySelector('#password');
const eye = document.querySelector('#eye');
const submit = form.querySelector('[type=submit]');
const loginError = document.querySelector('#login-error');
const statusMessage = document.querySelector('#status');
const success = document.querySelector('#success');

const demo = { email: 'demo@example.com', password: 'demo1234' };
document.querySelector('#credentials').textContent = `${demo.email} \u00a0/\u00a0 ${demo.password}`;

function showPassword(visible) {
  password.type = visible ? 'text' : 'password';
  eye.setAttribute('aria-label', visible ? '隐藏密码' : '显示密码');
}

function setError(input, message) {
  input.setAttribute('aria-invalid', String(Boolean(message)));
  document.getElementById(input.id + '-error').textContent = message;
}

function clearMessages() {
  loginError.textContent = '';
  statusMessage.textContent = '';
}

eye.addEventListener('click', () => showPassword(password.type === 'password'));

form.addEventListener('input', event => {
  setError(event.target, '');
  clearMessages();
});

document.querySelector('#fill').addEventListener('click', () => {
  clearMessages();
  setError(email, '');
  setError(password, '');
  showPassword(false);
  email.value = demo.email;
  password.value = demo.password;
  statusMessage.textContent = '已填入演示账号和密码';
  submit.focus();
});

function validate() {
  email.value = email.value.trim();
  let emailError = '';
  if (!email.value) {
    emailError = '请输入邮箱地址';
  } else if (!email.validity.valid) {
    emailError = '请输入正确的邮箱地址';
  }
  setError(email, emailError);
  setError(password, password.value ? '' : '请输入密码');
  const firstError = form.querySelector('[aria-invalid="true"]');
  firstError?.focus();
  return !firstError;
}

function setBusy(busy) {
  for (const control of form.elements) control.disabled = busy;
  submit.querySelector('span').textContent = busy ? '登录中…' : '登录';
  statusMessage.textContent = busy ? '登录中…' : '';
}

async function login() {
  if (form.dataset.mode === 'demo') {
    return email.value === demo.email && password.value === demo.password;
  }
  if (form.dataset.mode !== 'local') throw new Error('Unknown login mode');

  const response = await fetch(form.action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.value, password: password.value }),
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401) return false;
  if (response.status !== 200 || (await response.json())?.ok !== true) {
    throw new Error('Unexpected login response');
  }
  return true;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  clearMessages();
  if (!validate()) return;

  const previousFocus = document.activeElement;
  setBusy(true);
  try {
    if (await login()) {
      document.querySelector('#account').textContent = email.value;
      form.reset();
      showPassword(false);
      form.hidden = true;
      success.hidden = false;
      success.querySelector('h1').focus();
    } else {
      loginError.textContent = '邮箱或密码不正确';
    }
  } catch {
    loginError.textContent = '暂时无法登录，请稍后重试';
  } finally {
    setBusy(false);
    if (!form.hidden) previousFocus.focus();
  }
});

document.querySelector('#back').addEventListener('click', () => {
  success.hidden = true;
  form.hidden = false;
  email.focus();
});

// The static page starts locked until the submit handler is installed.
if (form.dataset.mode === 'demo') setBusy(false);
