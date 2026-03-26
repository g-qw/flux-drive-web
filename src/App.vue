<template>
    <RouterView />
</template>

<style>
.auth-form { display: flex; flex-direction: column; gap: 20px; }
.form-group { display: flex; flex-direction: column; gap: 8px; }
.form-group label { font-size: 13px; color: #666; font-weight: 600; }
.form-group input {
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  outline: none;
  transition: border-color 0.2s;
}
.form-group input:focus { border-color: #667eea; }

.input-with-btn { display: flex; gap: 10px; }
.input-with-btn input { flex: 1; }

.btn-primary {
  background: #667eea;
  color: white;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}
.btn-primary:hover { background: #5a67d8; }
.btn-primary:disabled { background: #a0aec0; }

.btn-send {
  background: #edf2f7;
  border: none;
  padding: 0 15px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.form-options { text-align: right; font-size: 12px; }
.switch-auth { text-align: center; font-size: 14px; margin-top: 10px; }
.switch-auth a, .form-options a { color: #667eea; text-decoration: none; font-weight: 600; }
</style>