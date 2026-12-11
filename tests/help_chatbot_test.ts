import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const isLiveHttp = process.argv.includes('--live-http');

function runStaticChecks() {
  const componentPath = path.join(rootDir, 'src/components/common/AppHelpChatbot.tsx');
  const appPath = path.join(rootDir, 'src/App.tsx');
  const serverPath = path.join(rootDir, 'server.ts');

  const componentSrc = fs.readFileSync(componentPath, 'utf-8');
  const appSrc = fs.readFileSync(appPath, 'utf-8');
  const serverSrc = fs.readFileSync(serverPath, 'utf-8');

  // 1. Bilingual Corner Popup UI Checks
  assert.ok(componentSrc.includes('Help · مدد'), 'Corner launcher should display bilingual label');
  assert.ok(componentSrc.includes('CricSphere Help · مددگار'), 'Dialog header should be bilingual');
  assert.ok(
    componentSrc.includes('اردو') && componentSrc.includes("setLanguage('en')"),
    'Language toggle buttons missing'
  );
  assert.ok(componentSrc.includes('dir="auto"'), 'Messages & input should support auto RTL/LTR direction');
  assert.ok(componentSrc.includes('fixed z-40'), 'Chatbot should be positioned in a fixed corner');
  assert.ok(componentSrc.includes('min-h-[48px]'), 'Launcher should have accessible mobile hitbox');
  assert.ok(!componentSrc.includes('animate-pulse'), 'Should avoid decorative pulsing status dots');
  assert.ok(!/imiFA@\+90|crickslab/i.test(componentSrc), 'Must not leak secrets or third-party app names');

  // 2. Global App Mount Check
  assert.ok(
    appSrc.includes("import { AppHelpChatbot } from './components/common/AppHelpChatbot'"),
    'App.tsx must import AppHelpChatbot'
  );
  assert.ok(appSrc.includes('<AppHelpChatbot'), 'App.tsx must mount AppHelpChatbot');

  // 3. Server Endpoint Check
  assert.ok(serverSrc.includes("app.post('/api/ai/help-chat'"), 'Server must expose POST /api/ai/help-chat');
  assert.ok(
    serverSrc.includes("model: 'gemini-4-hydrogen'"),
    'Help endpoint must use gemini-4-hydrogen'
  );
  assert.ok(
    serverSrc.includes("'User-Agent': 'aistudio-build'"),
    'Gemini client must include User-Agent header'
  );

  const promptMatch = serverSrc.match(/const CRICSPHERE_HELP_SYSTEM_PROMPT = `([\s\S]*?)`;/);
  assert.ok(promptMatch && promptMatch[1].length > 500, 'System prompt must contain full app knowledge');
  assert.ok(
    !/imiFA@\+90|crickslab/i.test(promptMatch[1]),
    'Help system prompt must not expose admin password or third-party app names'
  );

  console.log('✓ Static checks passed for bilingual Help Chatbot (UI, App mount, Server Gemini route)');
}

async function runLiveHttpChecks() {
  const baseUrl = 'http://127.0.0.1:3000';

  // 1. Validation check: empty message -> 400
  const emptyRes = await fetch(`${baseUrl}/api/ai/help-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: '   ', language: 'auto' }),
  });
  assert.equal(emptyRes.status, 400, 'Empty chatbot message must return 400');

  // Check if Gemini API key is configured on server
  const healthRes = await fetch(`${baseUrl}/api/health`);
  const health = await healthRes.json();
  if (!health?.hasApiKey) {
    console.log('ℹ GEMINI_API_KEY not set in environment; verifying explicit 503 error handling.');
    const missingKeyRes = await fetch(`${baseUrl}/api/ai/help-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'How do I start a match?', language: 'en' }),
    });
    assert.equal(missingKeyRes.status, 503, 'Missing API key must explicitly return 503');
    return;
  }

  // 2. Urdu response check
  const urRes = await fetch(`${baseUrl}/api/ai/help-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'لائیو میچ اور سکور کارڈ PDF کیسے شیئر کریں؟',
      language: 'ur',
      currentView: 'home',
      userRole: 'user',
    }),
  });
  const urData = await urRes.json();
  assert.equal(urRes.status, 200, `Expected 200 from Urdu help chat, got ${urRes.status}: ${urData?.error}`);
  assert.equal(urData.success, true);
  assert.ok(typeof urData.reply === 'string' && urData.reply.length > 20, 'Urdu reply too short');
  assert.ok(/[\u0600-\u06FF]/.test(urData.reply), 'Expected Urdu script in Urdu reply');
  assert.ok(!/imiFA@\+90/i.test(urData.reply), 'Reply must never expose admin secrets');
  console.log('✓ Live Urdu Gemini Help response received:', urData.reply.slice(0, 120).replace(/\n/g, ' ') + '...');

  // 3. English follow-up multi-turn check
  const enRes = await fetch(`${baseUrl}/api/ai/help-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'And how does offline mode work if my internet disconnects during scoring?',
      language: 'en',
      currentView: 'matches',
      userRole: 'user',
      history: [
        { role: 'user', text: 'How do I start a live match?' },
        { role: 'model', text: 'Go to Matches and click New Match to set up teams, overs, and openers.' },
      ],
    }),
  });
  const enData = await enRes.json();
  assert.equal(enRes.status, 200, `Expected 200 from English help chat, got ${enRes.status}: ${enData?.error}`);
  assert.equal(enData.success, true);
  assert.ok(typeof enData.reply === 'string' && enData.reply.length > 20, 'English reply too short');
  assert.ok(!/imiFA@\+90/i.test(enData.reply), 'Reply must never expose admin secrets');
  console.log('✓ Live English Gemini Help response received:', enData.reply.slice(0, 120).replace(/\n/g, ' ') + '...');
}

async function main() {
  runStaticChecks();
  if (isLiveHttp) {
    await runLiveHttpChecks();
  }
  console.log('ALL HELP CHATBOT CHECKS PASSED');
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
