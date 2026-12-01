const sentenceInput = document.querySelector('#sentence');
const practiceInput = document.querySelector('#practice');
const askButton = document.querySelector('#ask-button');
const answer = document.querySelector('#answer');
const status = document.querySelector('#status');
const saveButton = document.querySelector('#save-button');
const saveStatus = document.querySelector('#save-status');
const feedbackButton = document.querySelector('#feedback-button');
const feedback = document.querySelector('#feedback');
const themeButton = document.querySelector('#theme-button');
const languageButtons = { en: document.querySelector('#english-button'), zh: document.querySelector('#chinese-button') };
const translations = {
  en: { label:'Language', eyebrow:'ENGLISH CLASS • KIND PRACTICE', hero:'Understand the exact sentence that is confusing you, then practice the same grammar pattern.', lesson:'Paste a confusing sentence', lessonCopy:'Grammar Helper will explain the rule in simple words.', placeholder:'Example: Although it was raining, we walked to class.', ask:'Explain this sentence', practice:'Practice kindly', practiceCopy:'Try changing or completing a sentence with the same pattern.', practicePlaceholder:'Write your practice answer here...', feedback:'Get kind feedback', save:'Save practice on this computer', samples:'Your sample sentences', samplesCopy:'These stay in this browser only.', footer:'Saves on this computer only for now • Grammar Helper keeps your key on the server.', emptySentence:'Please paste a sentence first.', thinking:'Thinking…', explained:'Here is your explanation.', emptyPractice:'Write a practice answer first.', feedbackReady:'Here is kind feedback.', saved:'Saved in this browser.' },
  zh: { label:'语言', eyebrow:'英语课 • 友善练习', hero:'理解让你困惑的句子，然后练习相同的语法结构。', lesson:'粘贴一个让你困惑的句子', lessonCopy:'Grammar Helper 会用简单的语言解释语法规则。', placeholder:'例子：Although it was raining, we walked to class.', ask:'解释这个句子', practice:'友善地练习', practiceCopy:'用相同的语法结构改写或完成句子。', practicePlaceholder:'在这里写下你的练习答案……', feedback:'获取友善反馈', save:'将练习保存在这台电脑上', samples:'你的例句', samplesCopy:'这些内容只保存在此浏览器中。', footer:'目前只保存在这台电脑上 • Grammar Helper 会把密钥保存在服务器上。', emptySentence:'请先粘贴一个句子。', thinking:'思考中……', explained:'这是你的解释。', emptyPractice:'请先写下练习答案。', feedbackReady:'这是友善的反馈。', saved:'已保存在此浏览器中。' }
};

function setLanguage(language) {
  const t = translations[language];
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.querySelector('#language-label').textContent = t.label;
  document.querySelector('#eyebrow').textContent = t.eyebrow;
  document.querySelector('#hero-copy').textContent = t.hero;
  document.querySelector('#lesson-title').textContent = t.lesson;
  document.querySelector('#lesson-copy').textContent = t.lessonCopy;
  document.querySelector('#sentence').placeholder = t.placeholder;
  document.querySelector('#ask-button').textContent = t.ask;
  document.querySelector('#practice-title').textContent = t.practice;
  document.querySelector('#practice-copy').textContent = t.practiceCopy;
  document.querySelector('#practice').placeholder = t.practicePlaceholder;
  feedbackButton.textContent = t.feedback;
  document.querySelector('#save-button').textContent = t.save;
  document.querySelector('#samples-title').textContent = t.samples;
  document.querySelector('#samples-copy').textContent = t.samplesCopy;
  document.querySelector('#footer-copy').textContent = t.footer;
  Object.entries(languageButtons).forEach(([key, button]) => button.classList.toggle('active', key === language));
  localStorage.setItem('grammar-helper-language', language);
}

languageButtons.en.addEventListener('click', () => setLanguage('en'));
languageButtons.zh.addEventListener('click', () => setLanguage('zh'));
setLanguage(localStorage.getItem('grammar-helper-language') === 'zh' ? 'zh' : 'en');

function setTheme(dark) {
  document.body.classList.toggle('dark-mode', dark);
  themeButton.textContent = dark ? '☀️ Light mode' : '🌙 Dark mode';
  themeButton.setAttribute('aria-pressed', String(dark));
  localStorage.setItem('grammar-helper-theme', dark ? 'dark' : 'light');
}

themeButton.addEventListener('click', () => setTheme(!document.body.classList.contains('dark-mode')));
setTheme(localStorage.getItem('grammar-helper-theme') === 'dark');

function renderSamples() {
  document.querySelector('#samples').innerHTML = GrammarStorage.loadSamples().map(item => `<div class="sample"><strong>${escapeHtml(item.sentence)}</strong><span>${escapeHtml(item.note)}</span></div>`).join('');
}

function escapeHtml(value) { return value.replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;' }[char])); }

askButton.addEventListener('click', async () => {
  const sentence = sentenceInput.value.trim();
  const t = translations[localStorage.getItem('grammar-helper-language') === 'zh' ? 'zh' : 'en'];
  if (!sentence) { status.textContent = t.emptySentence; sentenceInput.focus(); return; }
  askButton.disabled = true; status.textContent = t.thinking; answer.hidden = true;
  try {
    const response = await fetch('/api/grammar', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ sentence }) });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.error === 'object' ? data.error.message : data.error);
    answer.textContent = data.answer; answer.hidden = false; status.textContent = t.explained;
  } catch (error) { status.textContent = error.message || 'I cannot answer right now. Please check the key.'; }
  finally { askButton.disabled = false; }
});

saveButton.addEventListener('click', () => {
  const practice = practiceInput.value.trim();
  const t = translations[localStorage.getItem('grammar-helper-language') === 'zh' ? 'zh' : 'en'];
  if (!practice) { saveStatus.textContent = t.emptyPractice; return; }
  GrammarStorage.saveSample(practice); renderSamples(); practiceInput.value = ''; saveStatus.textContent = t.saved;
});

feedbackButton.addEventListener('click', async () => {
  const practice = practiceInput.value.trim();
  const original = sentenceInput.value.trim();
  const t = translations[localStorage.getItem('grammar-helper-language') === 'zh' ? 'zh' : 'en'];
  if (!practice) { saveStatus.textContent = t.emptyPractice; practiceInput.focus(); return; }
  feedbackButton.disabled = true; saveStatus.textContent = t.thinking; feedback.hidden = true;
  try {
    const prompt = `Original confusing sentence: ${original || '(not provided)'}\nStudent practice answer: ${practice}\nGive kind, specific grammar feedback. Say what works, explain one correction if needed, and show a corrected sentence.`;
    const response = await fetch('/api/grammar', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ sentence: prompt }) });
    const data = await response.json();
    if (!response.ok) throw new Error(typeof data.error === 'object' ? data.error.message : data.error);
    feedback.textContent = data.answer; feedback.hidden = false; saveStatus.textContent = t.feedbackReady;
  } catch (error) { saveStatus.textContent = error.message || 'I cannot answer right now. Please check the key.'; }
  finally { feedbackButton.disabled = false; }
});

renderSamples();
