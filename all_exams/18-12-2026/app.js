// ===== التطبيق الرئيسي =====

// عناصر DOM
const pages = {
    home: document.getElementById('home-page'),
    quiz: document.getElementById('quiz-page'),
    result: document.getElementById('result-page'),
    attempts: document.getElementById('attempts-page'),
    attemptDetail: document.getElementById('attempt-detail-page')
};

// حالة التطبيق
let state = {
    currentQuestions: [],
    currentIndex: 0,
    answers: {},
    isRandom: false,
    attemptNumber: 1,
    startTime: null,
    lastResults: null
};

// ===== إدارة الصفحات =====
function showPage(pageName) {
    Object.values(pages).forEach(page => page.classList.remove('active'));
    pages[pageName].classList.add('active');
    window.scrollTo(0, 0);
}

// ===== ترتيب عشوائي =====
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// ===== بدء الاختبار =====
function startQuiz(random = false) {
    state.isRandom = random;
    state.currentIndex = 0;
    state.answers = {};
    state.startTime = Date.now();
    
    // جلب عدد الأسئلة المحدد
    const questionCount = parseInt(document.getElementById('question-count').value);
    
    // ترتيب الأسئلة واختيار العدد المطلوب
    let selectedQuestions;
    if (random) {
        selectedQuestions = shuffleArray(questions);
    } else {
        selectedQuestions = [...questions];
    }
    
    // تحديد عدد الأسئلة
    state.currentQuestions = selectedQuestions.slice(0, questionCount);
    
    // تحديد رقم المحاولة
    const attempts = getAttempts();
    state.attemptNumber = attempts.length + 1;
    
    // حفظ معلومات المحاولة الحالية
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({
        questionIds: state.currentQuestions.map(q => q.id),
        attemptNumber: state.attemptNumber,
        startTime: state.startTime,
        isRandom: state.isRandom
    }));
    
    showPage('quiz');
    renderQuestion();
    startTimer();
}

// ===== عرض السؤال الحالي =====
function renderQuestion() {
    const question = state.currentQuestions[state.currentIndex];
    const total = state.currentQuestions.length;
    
    // تحديث العداد
    document.getElementById('question-counter').textContent = `السؤال ${state.currentIndex + 1} من ${total}`;
    document.getElementById('attempt-label').textContent = `المحاولة ${state.attemptNumber}`;
    
    // تحديث شريط التقدم
    const progress = ((state.currentIndex + 1) / total) * 100;
    document.getElementById('progress-fill').style.width = `${progress}%`;
    
    // عرض السؤال مع الترقيم
    document.getElementById('question-text').textContent = `${state.currentIndex + 1}. ${question.question}`;
    
    // عرض الخيارات
    const optionsContainer = document.getElementById('options-container');
    optionsContainer.innerHTML = '';
    
    if (question.type === 'tf') {
        // أسئلة صح/خطأ
        const trueBtn = createOptionButton('صح', true, question.id);
        const falseBtn = createOptionButton('خطأ', false, question.id);
        optionsContainer.appendChild(trueBtn);
        optionsContainer.appendChild(falseBtn);
    } else {
        // أسئلة اختيار من متعدد
        const labels = ['أ', 'ب', 'ج', 'د'];
        question.options.forEach((option, index) => {
            const btn = createOptionButton(`${labels[index]}) ${option}`, index, question.id);
            optionsContainer.appendChild(btn);
        });
    }
    
    // تحديث حالة الأزرار
    updateNavButtons();
}

// ===== إنشاء زرار خيار =====
function createOptionButton(text, value, questionId) {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    
    // استخراج الحرف من النص
    const labelMatch = text.match(/^([أبجد])\)/);
    if (labelMatch) {
        const spanLabel = document.createElement('span');
        spanLabel.className = 'option-label';
        spanLabel.textContent = labelMatch[1];
        btn.appendChild(spanLabel);
        
        const spanText = document.createElement('span');
        spanText.textContent = text.replace(/^[أبجد]\)\s*/, '');
        btn.appendChild(spanText);
    } else {
        // للأسئلة true/false
        const spanLabel = document.createElement('span');
        spanLabel.className = 'option-label';
        spanLabel.textContent = text === 'صح' ? '✓' : '✗';
        btn.appendChild(spanLabel);
        
        const spanText = document.createElement('span');
        spanText.textContent = text;
        btn.appendChild(spanText);
    }
    
    // تحديد إذا كان محدداً مسبقاً
    if (state.answers[questionId] === value) {
        btn.classList.add('selected');
    }
    
    btn.addEventListener('click', () => selectAnswer(questionId, value));
    return btn;
}

// ===== تحديد الإجابة =====
function selectAnswer(questionId, value) {
    state.answers[questionId] = value;
    
    // حفظ التقدم
    saveProgress();
    
    // تحديث عرض الخيارات
    const question = questions.find(q => q.id === questionId);
    const optionsContainer = document.getElementById('options-container');
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    
    buttons.forEach(btn => btn.classList.remove('selected'));
    
    if (question.type === 'tf') {
        const index = value ? 0 : 1;
        buttons[index].classList.add('selected');
    } else {
        buttons[value].classList.add('selected');
    }
}

// ===== تحديث أزرار التنقل =====
function updateNavButtons() {
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    
    prevBtn.disabled = state.currentIndex === 0;
    nextBtn.disabled = state.currentIndex === state.currentQuestions.length - 1;
}

// ===== الانتقال للسؤال السابق =====
function prevQuestion() {
    if (state.currentIndex > 0) {
        state.currentIndex--;
        renderQuestion();
    }
}

// ===== الانتقال للسؤال التالي =====
function nextQuestion() {
    if (state.currentIndex < state.currentQuestions.length - 1) {
        state.currentIndex++;
        renderQuestion();
    }
}

// ===== إنهاء الاختبار =====
function endQuiz() {
    // حساب عدد الأسئلة التي تم الإجابة عليها
    const answered = state.currentQuestions.filter(q => state.answers[q.id] !== undefined).length;
    const total = state.currentQuestions.length;
    const unanswered = total - answered;
    
    // رسالة تأكيد
    let message = 'هل أنت متأكد من إنهاء الاختبار؟';
    if (unanswered > 0) {
        message = `لديك ${unanswered} سؤال لم تتم الإجابة عليه بعد.\nهل أنت متأكد من إنهاء الاختبار؟`;
    }
    
    showConfirmModal(message, () => {
        stopTimer();
        // حساب النتيجة
        const results = calculateResults();
        
        // حفظ المحاولة
        saveAttempt(results);
        
        // مسح التقدم الحالي
        localStorage.removeItem(PROGRESS_KEY);
        
        // عرض صفحة النتائج
        showResults(results);
    });
}

// ===== مودال التأكيد =====
let confirmCallback = null;

function showConfirmModal(message, onConfirm) {
    document.getElementById('confirm-message').textContent = message;
    document.getElementById('confirm-modal').classList.add('active');
    confirmCallback = onConfirm;
}

function hideConfirmModal() {
    document.getElementById('confirm-modal').classList.remove('active');
    confirmCallback = null;
}

// ===== حساب النتائج =====
function calculateResults() {
    let correct = 0;
    let wrong = 0;
    const details = [];
    
    state.currentQuestions.forEach(question => {
        const userAnswer = state.answers[question.id];
        let isCorrect = false;
        
        if (question.type === 'tf') {
            isCorrect = userAnswer === question.answer;
        } else {
            isCorrect = userAnswer === question.answer;
        }
        
        if (isCorrect) {
            correct++;
        } else {
            wrong++;
        }
        
        details.push({
            question: question,
            userAnswer: userAnswer,
            isCorrect: isCorrect
        });
    });
    
    return {
        correct,
        wrong,
        total: state.currentQuestions.length,
        percentage: Math.round((correct / state.currentQuestions.length) * 100),
        details,
        attemptNumber: state.attemptNumber,
        date: new Date().toLocaleString('ar-EG'),
        isRandom: state.isRandom
    };
}

// ===== عرض صفحة النتائج =====
function showResults(results) {
    showPage('result');
    
    // ملخص النتائج
    const summaryHtml = `
        <div class="summary-box correct">
            <span class="number">${results.correct}</span>
            <span class="label">صحيح</span>
        </div>
        <div class="summary-box wrong">
            <span class="number">${results.wrong}</span>
            <span class="label">خطأ</span>
        </div>
        <div class="summary-box total">
            <span class="number">${results.percentage}%</span>
            <span class="label">النسبة</span>
        </div>
    `;
    document.getElementById('result-summary').innerHTML = summaryHtml;
    
    // تفاصيل الإجابات
    let detailsHtml = '';
    results.details.forEach((item, index) => {
        const correctAnswer = item.question.type === 'tf' 
            ? (item.question.answer ? 'صح' : 'خطأ')
            : `${['أ', 'ب', 'ج', 'د'][item.question.answer]}) ${item.question.options[item.question.answer]}`;
        
        let userAnswerText = 'لم يجب';
        if (item.userAnswer !== undefined) {
            if (item.question.type === 'tf') {
                userAnswerText = item.userAnswer ? 'صح' : 'خطأ';
            } else {
                userAnswerText = `${['أ', 'ب', 'ج', 'د'][item.userAnswer]}) ${item.question.options[item.userAnswer]}`;
            }
        }
        
        detailsHtml += `
            <div class="result-item ${item.isCorrect ? 'correct' : 'wrong'}">
                <div class="q-number">السؤال ${index + 1} - ${item.question.section}</div>
                <div class="q-text">${item.question.question}</div>
                <div class="q-answer user-answer">إجابتك: ${userAnswerText}</div>
                ${!item.isCorrect ? `<div class="q-answer correct-answer">الإجابة الصحيحة: ${correctAnswer}</div>` : ''}
                ${!item.isCorrect && item.question.correction ? `<div class="q-correction">التصحيح: ${item.question.correction}</div>` : ''}
            </div>
        `;
    });
    
    document.getElementById('result-details').innerHTML = detailsHtml;
    
    // حفظ النتائج للمشاركة
    state.lastResults = results;
}

// ===== مشاركة النتيجة بصورة (Canvas) =====
// ملاحظة: رابط wa.me لا يقبل إرفاق صورة مباشرة من الكود، لذلك نُولّد صورة
// النتيجة ونشاركها كملف عند الإمكان (Web Share API على الموبايل)، وإلا
// ننزّل الصورة ونفتح واتساب بالنص ليُرفقها المستخدم بنفسه.
const SHARE_CONFIG = {
    subject: 'اختبار تصميم المقررات الإلكترونية',
    slug: 'electronic-course-design',
    bg: '#071a18', accent: '#14b8a6', accent2: '#f59e0b',
    text: '#f2f7f5', muted: '#8fb3ab', good: '#4ade80', bad: '#f87171',
    font: "'IBM Plex Sans Arabic', 'Cairo', sans-serif"
};

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

function fitFont(ctx, text, maxWidth, startSize, weight, family) {
    let size = startSize;
    ctx.font = `${weight} ${size}px ${family}`;
    while (ctx.measureText(text).width > maxWidth && size > 18) {
        size -= 4;
        ctx.font = `${weight} ${size}px ${family}`;
    }
    return size;
}

// توليد صورة النتيجة (1200x630) وإرجاعها كـ Blob
function generateResultImage(r) {
    return new Promise((resolve, reject) => {
        const c = SHARE_CONFIG;
        const W = 1200, H = 630;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        // الخلفية وزخارف دائرية خفيفة
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = c.accent;
        ctx.beginPath(); ctx.arc(1080, 30, 190, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(60, 610, 230, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;

        // شريط علوي
        ctx.fillStyle = c.accent;
        ctx.fillRect(0, 0, W, 14);
        ctx.fillStyle = c.accent2;
        ctx.fillRect(0, 14, W * 0.4, 8);

        // إطار البطاقة
        roundRectPath(ctx, 30, 44, W - 60, H - 74, 28);
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.13)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.direction = 'rtl';

        // العنوان
        ctx.fillStyle = c.text;
        fitFont(ctx, c.subject, 1000, 60, 800, c.font);
        ctx.fillText(c.subject, W / 2, 128);

        // تسمية النتيجة
        ctx.fillStyle = c.muted;
        ctx.font = `500 34px ${c.font}`;
        ctx.fillText('نتيجة الاختبار', W / 2, 182);

        // النسبة الكبيرة
        ctx.fillStyle = c.accent2;
        ctx.font = `800 138px ${c.font}`;
        ctx.fillText(`${r.percentage}%`, W / 2, 312);

        // صناديق الإحصاء: صحيح / خطأ / عدد الأسئلة
        const stats = [
            [String(r.correct), 'صحيح', c.good],
            [String(r.wrong), 'خطأ', c.bad],
            [String(r.total), 'عدد الأسئلة', c.accent]
        ];
        const boxW = 300, boxH = 118, gap = 24;
        const startX = (W - (boxW * 3 + gap * 2)) / 2;
        stats.forEach((s, i) => {
            const x = startX + i * (boxW + gap);
            roundRectPath(ctx, x, 345, boxW, boxH, 20);
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.fill();
            ctx.fillStyle = s[2];
            ctx.font = `800 54px ${c.font}`;
            ctx.fillText(s[0], x + boxW / 2, 418);
            ctx.fillStyle = c.muted;
            ctx.font = `500 28px ${c.font}`;
            ctx.fillText(s[1], x + boxW / 2, 450);
        });

        // بيانات المحاولة
        const details = `المحاولة ${r.attemptNumber}  •  ${r.date}`;
        ctx.fillStyle = c.muted;
        fitFont(ctx, details, 1000, 30, 500, c.font);
        ctx.fillText(details, W / 2, 516);

        // التذييل
        ctx.direction = 'ltr';
        ctx.fillStyle = c.muted;
        ctx.font = `500 26px ${c.font}`;
        ctx.fillText('bebonaiem.dpdns.org', W / 2, 562);

        canvas.toBlob(blob => {
            if (blob) resolve(blob);
            else reject(new Error('canvas.toBlob failed'));
        }, 'image/png');
    });
}

async function shareWhatsApp(resultsOverride) {
    const r = resultsOverride || state.lastResults;
    if (!r) return;

    const c = SHARE_CONFIG;
    const plainText =
        `${c.subject}\n` +
        `النتيجة: ${r.correct} صحيح / ${r.wrong} خطأ\n` +
        `النسبة: ${r.percentage}%\n` +
        `عدد الأسئلة: ${r.total}\n\n` +
        `جرب الاختبار بنفسك!`;

    try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const blob = await generateResultImage(r);
        const file = new File([blob], `result-${c.slug}.png`, { type: 'image/png' });

        // موبايل/متصفح يدعم مشاركة الملفات: شارك الصورة مباشرة (تظهر في واتساب)
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: c.subject, text: plainText });
            return;
        }

        // غير ذلك: نزّل الصورة ثم افتح واتساب بالنص لإرفاقها يدويًا
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        window.open(`https://wa.me/?text=${encodeURIComponent(plainText)}`, '_blank');
    } catch (e) {
        if (e && e.name === 'AbortError') return; // المستخدم ألغى نافذة المشاركة
        window.open(`https://wa.me/?text=${encodeURIComponent(plainText)}`, '_blank');
    }
}

// ===== المؤقّت (زمن منقضٍ منذ بدء المحاولة) =====
let timerInterval = null;

function formatElapsed(startTime) {
    const totalSeconds = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateTimerDisplay() {
    const timerEl = document.getElementById('quiz-timer');
    if (timerEl && state.startTime) {
        timerEl.textContent = `⏱ ${formatElapsed(state.startTime)}`;
    }
}

function startTimer() {
    stopTimer();
    updateTimerDisplay();
    timerInterval = setInterval(updateTimerDisplay, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

// ===== مفتاح التخزين لهذا الامتحان =====
const STORAGE_KEY = 'quizAttempts_electronic_course_design';
const PROGRESS_KEY = 'currentQuiz_electronic_course_design';

// ===== حفظ المحاولة =====
function saveAttempt(results) {
    const attempts = getAttempts();
    attempts.push({
        attemptNumber: results.attemptNumber,
        date: results.date,
        correct: results.correct,
        wrong: results.wrong,
        total: results.total,
        percentage: results.percentage,
        isRandom: results.isRandom,
        questions: state.currentQuestions.map(q => q.id),
        answers: { ...state.answers }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts));
}

// ===== جلب المحاولات =====
function getAttempts() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

// ===== عرض صفحة المحاولات =====
function showAttempts() {
    showPage('attempts');
    const attempts = getAttempts();
    const container = document.getElementById('attempts-list');
    
    if (attempts.length === 0) {
        container.innerHTML = '<div class="no-attempts">لا توجد محاولات سابقة</div>';
        return;
    }
    
    let html = '';
    attempts.reverse().forEach(attempt => {
        html += `
            <div class="attempt-item" onclick="showAttemptDetail(${attempt.attemptNumber})">
                <div class="attempt-header">
                    <span class="attempt-number">المحاولة ${attempt.attemptNumber}</span>
                    <span class="attempt-date">${attempt.date}</span>
                </div>
                <div class="attempt-stats">
                    <span class="stat-correct">✓ ${attempt.correct} صحيح</span>
                    <span class="stat-wrong">✗ ${attempt.wrong} خطأ</span>
                </div>
                <div class="attempt-score">النسبة: ${attempt.percentage}% ${attempt.isRandom ? '(ترتيب عشوائي)' : ''}</div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ===== عرض تفاصيل محاولة محددة =====
function showAttemptDetail(attemptNumber) {
    const attempts = getAttempts();
    const attempt = attempts.find(a => a.attemptNumber === attemptNumber);
    
    if (!attempt) return;

    // حفظ بيانات هذه المحاولة لمشاركتها (صورة/واتساب) من صفحة التفاصيل
    state.currentAttemptResult = {
        correct: attempt.correct,
        wrong: attempt.wrong,
        total: attempt.total,
        percentage: attempt.percentage,
        attemptNumber: attempt.attemptNumber,
        date: attempt.date,
        isRandom: attempt.isRandom
    };

    showPage('attemptDetail');
    
    document.getElementById('attempt-detail-title').textContent = `تفاصيل المحاولة ${attemptNumber}`;
    
    // ملخص
    const summaryHtml = `
        <div class="summary-box correct">
            <span class="number">${attempt.correct}</span>
            <span class="label">صحيح</span>
        </div>
        <div class="summary-box wrong">
            <span class="number">${attempt.wrong}</span>
            <span class="label">خطأ</span>
        </div>
        <div class="summary-box total">
            <span class="number">${attempt.percentage}%</span>
            <span class="label">النسبة</span>
        </div>
    `;
    document.getElementById('attempt-detail-summary').innerHTML = summaryHtml;
    
    // تفاصيل الإجابات
    let detailsHtml = '';
    attempt.questions.forEach((qId, index) => {
        const question = questions.find(q => q.id === qId);
        // تحويل المفتاح من string إلى number للتوافق
        const userAnswer = attempt.answers[qId] !== undefined ? attempt.answers[qId] : attempt.answers[String(qId)];
        
        let isCorrect = false;
        if (question.type === 'tf') {
            isCorrect = userAnswer === question.answer;
        } else {
            isCorrect = userAnswer === question.answer;
        }
        
        const correctAnswer = question.type === 'tf' 
            ? (question.answer ? 'صح' : 'خطأ')
            : `${['أ', 'ب', 'ج', 'د'][question.answer]}) ${question.options[question.answer]}`;
        
        let userAnswerText = 'لم يجب';
        if (userAnswer !== undefined) {
            if (question.type === 'tf') {
                userAnswerText = userAnswer ? 'صح' : 'خطأ';
            } else {
                userAnswerText = `${['أ', 'ب', 'ج', 'د'][userAnswer]}) ${question.options[userAnswer]}`;
            }
        }
        
        detailsHtml += `
            <div class="result-item ${isCorrect ? 'correct' : 'wrong'}">
                <div class="q-number">السؤال ${index + 1} - ${question.section}</div>
                <div class="q-text">${question.question}</div>
                <div class="q-answer user-answer">إجابتك: ${userAnswerText}</div>
                ${!isCorrect ? `<div class="q-answer correct-answer">الإجابة الصحيحة: ${correctAnswer}</div>` : ''}
                ${!isCorrect && question.correction ? `<div class="q-correction">التصحيح: ${question.correction}</div>` : ''}
            </div>
        `;
    });
    
    document.getElementById('attempt-detail-details').innerHTML = detailsHtml;
}

// ===== حفظ التقدم =====
function saveProgress() {
    // حفظ فقط IDs الأسئلة بدل الكائنات الكاملة
    const questionIds = state.currentQuestions.map(q => q.id);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({
        questionIds: questionIds,
        currentIndex: state.currentIndex,
        answers: state.answers,
        attemptNumber: state.attemptNumber,
        startTime: state.startTime,
        isRandom: state.isRandom
    }));
}

// ===== استعادة التقدم =====
function restoreProgress() {
    const data = localStorage.getItem(PROGRESS_KEY);
    if (!data) return false;
    
    try {
        const saved = JSON.parse(data);
        
        // التحقق من صحة البيانات
        if (!saved.questionIds || !Array.isArray(saved.questionIds)) return false;
        
        // استعادة الأسئلة من المصفوفة الأصلية باستخدام IDs
        state.currentQuestions = saved.questionIds
            .map(id => questions.find(q => q.id === id))
            .filter(q => q !== undefined);
        
        // إذا لم يتم استعادة أي أسئلة، اعتبر التقدم غير صالح
        if (state.currentQuestions.length === 0) return false;
        
        state.currentIndex = saved.currentIndex || 0;
        
        // تحويل مفاتيح الإجابات من string إلى number
        state.answers = {};
        if (saved.answers && typeof saved.answers === 'object') {
            Object.keys(saved.answers).forEach(key => {
                state.answers[Number(key)] = saved.answers[key];
            });
        }
        
        state.attemptNumber = saved.attemptNumber || 1;
        state.startTime = saved.startTime || Date.now();
        state.isRandom = saved.isRandom || false;
        
        // التأكد من أن currentIndex لا يتجاوز عدد الأسئلة
        if (state.currentIndex >= state.currentQuestions.length) {
            state.currentIndex = state.currentQuestions.length - 1;
        }
        
        return true;
    } catch (e) {
        console.error('Error restoring progress:', e);
        return false;
    }
}

// ===== مسح البيانات القديمة من الموقع السابق =====
function clearOldData() {
    localStorage.removeItem('quizAttempts');
    localStorage.removeItem('currentQuiz');
}

// ===== تهيئة التطبيق =====
function init() {
    // مسح البيانات القديمة
    clearOldData();
    // أزرار الصفحة الرئيسية
    document.getElementById('btn-start').addEventListener('click', () => startQuiz(false));
    document.getElementById('btn-random').addEventListener('click', () => startQuiz(true));
    document.getElementById('btn-attempts').addEventListener('click', showAttempts);
    
    // أزرار التنقل في الاختبار
    document.getElementById('btn-prev').addEventListener('click', prevQuestion);
    document.getElementById('btn-next').addEventListener('click', nextQuestion);
    document.getElementById('btn-end').addEventListener('click', endQuiz);
    
    // أزرار العودة
    document.getElementById('btn-back-home').addEventListener('click', () => showPage('home'));
    document.getElementById('btn-back-home2').addEventListener('click', () => showPage('home'));
    document.getElementById('btn-back-home3').addEventListener('click', () => showPage('home'));
    document.getElementById('btn-back-home4').addEventListener('click', () => showPage('home'));
    document.getElementById('btn-back-home5').addEventListener('click', () => showPage('home'));
    document.getElementById('btn-back-attempts').addEventListener('click', showAttempts);
    document.getElementById('btn-back-attempts2').addEventListener('click', showAttempts);
    
    // أزرار المشاركة
    document.getElementById('btn-share-whatsapp').addEventListener('click', shareWhatsApp);
    document.getElementById('btn-share-whatsapp2').addEventListener('click', shareWhatsApp);
    document.getElementById('btn-share-whatsapp3').addEventListener('click', () => shareWhatsApp(state.currentAttemptResult));
    document.getElementById('btn-share-whatsapp4').addEventListener('click', () => shareWhatsApp(state.currentAttemptResult));
    
    // أزرار المودال
    document.getElementById('confirm-ok').addEventListener('click', () => {
        if (confirmCallback) confirmCallback();
        hideConfirmModal();
    });
    document.getElementById('confirm-cancel').addEventListener('click', hideConfirmModal);
    
    // التحقق من وجود تقدم محفوظ
    if (restoreProgress()) {
        // العودة مباشرة للاختبار
        showPage('quiz');
        renderQuestion();
        startTimer();
    }
}

// بدء التطبيق
document.addEventListener('DOMContentLoaded', init);
