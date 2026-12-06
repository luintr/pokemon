#!/usr/bin/env node
/**
 * Start backend (FastAPI) with venv Python. Cross-platform.
 */
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const root = path.join(__dirname, '..');
const backendDir = path.join(root, 'backend');

const python =
  process.platform === 'win32'
    ? path.join(backendDir, 'venv', 'Scripts', 'python.exe')
    : path.join(backendDir, 'venv', 'bin', 'python');

if (!fs.existsSync(python)) {
  console.error(
    'Backend venv not found. Run: cd backend && python -m venv venv && pip install -r requirements.txt'
  );
  process.exit(1);
}

const proc = spawn(python, ['-m', 'uvicorn', 'main:app', '--reload', '--port', '8000'], {
  cwd: backendDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

proc.on('error', (err) => {
  console.error('Backend failed:', err);
  process.exit(1);
});
proc.on('exit', (code) => process.exit(code ?? 0));
