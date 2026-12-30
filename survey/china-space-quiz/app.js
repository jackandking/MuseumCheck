/**
 * MuseumCheck Application - China Space Quiz
 * 中国空间站航天冷知识问答（亲子向），机制对齐 archaeology-museum-treasure：
 * 埋点复用 /api/track（带 channel 归因）、投票复用 util.js KV、激励视频回跳 finishedAd 显示结果。
 */

// === 转化漏斗埋点（复用后端现成的 /api/track，带渠道归因）===
const _trackParams = new URLSearchParams(window.location.search);
const TRACK_API = 'https://letmetry.cn/api/track';
const TRACK_BASE = {
    appId: 'pl.museum.space-quiz',
    channel: _trackParams.get('channel') || _trackParams.get('utm_source') || null,
    utm_source: _trackParams.get('utm_source') || null,
    utm_campaign: _trackParams.get('utm_campaign') || null,
    landing_path: window.location.pathname
};
function trackFunnel(event, data) {
    try {
        fetch(TRACK_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(Object.assign({}, TRACK_BASE, { event: event }, data || {})),
            keepalive: true
        }).catch(function () {});
    } catch (e) {}
}

/**
 * Configuration
 */
const surveyConfig = {
    title: "中国空间站冷知识：航天员的尿液最后变成了什么？",
    question: "中国空间站里，航天员的尿液最后变成了什么？",
    storageKey: "chinaSpaceQuiz.data",
    kvStoreEndpoint: "https://rlyhccdr2g.execute-api.us-west-2.amazonaws.com/default/keyValueStore"
};

/**
 * 选项：1 个正确答案 + 3 个干扰项（全部为航天主题，保证题文一致）
 */
const quizOptions = [
    {
        name: "净化成饮用水，接着喝",
        isCorrect: true,
        description: "天宫的空间站环控生保系统会把尿液、汗液、水汽全部回收，净化成达到饮用水标准的再生水——航天员喝的每一口水，可能都『循环』过好几遍。"
    },
    {
        name: "排出舱外变成流星",
        isCorrect: false,
        description: "当然不行！尿液直接排出去会污染舱体和太阳翼，所有废水都要回收再利用。"
    },
    {
        name: "存起来，带回地球",
        isCorrect: false,
        description: "货运飞船运力宝贵，运水上去再运回来都不划算——空间站的答案是『自己循环』。"
    },
    {
        name: "用来浇太空菜园",
        isCorrect: false,
        description: "天宫的植物实验确实种过生菜水稻，但浇灌用的是净化水，不是未处理的尿液哦。"
    }
];

let voteData = {};

/**
 * Initializes the application
 */
async function initializeApp() {
    try {
        checkUrlParameters();
        trackFunnel('page_load');
        setupPageContent();
        handleResultDisplay();
    } catch (error) {
        console.error('Error initializing app:', error);
        showError('加载失败，请刷新页面重试');
    }
}

/**
 * Shows error message to user
 */
function showError(message) {
    const optionsContainer = document.getElementById('optionsContainer');
    if (optionsContainer) {
        optionsContainer.innerHTML = `<p class="error-text">${message}</p>`;
    }
}

/**
 * Checks URL parameters for navigation control
 */
function checkUrlParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('finishedAd') === 'false') {
        if (typeof ks !== 'undefined' && ks.navigateBack) {
            ks.navigateBack();
        }
    }
}

/**
 * Sets up the page content
 */
function setupPageContent() {
    const titleElement = document.getElementById('pageTitle');
    if (titleElement) {
        titleElement.textContent = surveyConfig.title;
    }
    const questionElement = document.getElementById('questionText');
    if (questionElement) {
        questionElement.textContent = surveyConfig.question;
    }
    shuffleArray(quizOptions);
    initializeVoteData();
    const optionsContainer = document.getElementById('optionsContainer');
    if (optionsContainer) {
        generateOptions(optionsContainer);
    }
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function initializeVoteData() {
    quizOptions.forEach(option => {
        voteData[option.name] = 0;
    });
}

/**
 * Generates text option cards
 */
function generateOptions(container) {
    container.innerHTML = '';
    quizOptions.forEach((option, index) => {
        const optionCard = document.createElement('div');
        optionCard.className = 'treasure-option space-option';
        optionCard.onclick = () => selectOption(index);

        const nameLabel = document.createElement('p');
        nameLabel.className = 'treasure-name';
        nameLabel.textContent = option.name;

        optionCard.appendChild(nameLabel);
        container.appendChild(optionCard);
    });
}

/**
 * Handles option selection
 */
function selectOption(index) {
    const selected = quizOptions[index];
    if (!selected) {
        console.error('Invalid option selection');
        return;
    }
    try {
        processVote(selected.name, selected.isCorrect);
        trackFunnel('quiz_start', { choice: selected.name, correct: selected.isCorrect });

        const currentQuestionElement = document.getElementById('question1');
        if (currentQuestionElement) currentQuestionElement.style.display = 'none';
        const museumSection = document.getElementById('museumSection');
        if (museumSection) museumSection.style.display = 'none';

        showAd();
    } catch (error) {
        console.error('Error processing selection:', error);
    }
}

/**
 * Processes the user's vote (KV via util.js)
 */
function processVote(selectedName, isCorrect) {
    getConfig(surveyConfig.storageKey, (data) => {
        try {
            if (data !== null && typeof data === 'object') {
                voteData = { ...data };
            }
            quizOptions.forEach(option => {
                if (!(option.name in voteData)) {
                    voteData[option.name] = 0;
                }
            });
            voteData[selectedName] = (voteData[selectedName] || 0) + 1;
            updateConfig(surveyConfig.storageKey, voteData);
            console.log('Vote recorded:', selectedName, 'Correct:', isCorrect, voteData);
        } catch (error) {
            console.error('Error processing vote:', error);
        }
    });
}

document.addEventListener('DOMContentLoaded', initializeApp);

/**
 * Navigation Functions
 */
function showAd() {
    trackFunnel('quiz_complete');
            if (typeof window.ksAdConfirm === 'function') {
              window.ksAdConfirm('接下来将播放一段广告，结束后即可查看测试结果，是否继续？', function () {
if (typeof ks !== 'undefined' && ks.navigateTo) {
        ks.navigateTo({
            url: "/pages/rewardedWebview/rewardedWebview?target=survey/china-space-quiz&flow=rewarded",
        });
    } else {
        console.warn('Mini-program navigation not available, showing results directly');
        showResultsDirectly();
    }
              });
              return;
            }
            if (!confirm('接下来将播放一段广告，结束后即可查看测试结果，是否继续？')) return;
}

function showResultsDirectly() {
    const questionnaire = document.getElementById('questionnaire');
    const museumSection = document.getElementById('museumSection');
    const result = document.getElementById('result');
    const showResultBtn = document.getElementById('showResultBtn');

    if (questionnaire) questionnaire.style.display = 'none';
    if (museumSection) museumSection.style.display = 'none';
    if (showResultBtn) showResultBtn.style.display = 'none';
    if (result) result.style.display = 'block';

    getConfig(surveyConfig.storageKey, (data) => {
        if (data) {
            showResult(data);
        } else {
            showResult(voteData);
        }
    });
}

function jumpToIndex() {
    if (typeof ks !== 'undefined' && ks.navigateTo) {
        ks.navigateTo({
            url: "/pages/index/index",
        });
    } else {
        window.location.href = '/';
    }
}

/**
 * Results Display
 */
function showResult(voteData) {
    if (!voteData || typeof voteData !== 'object') {
        console.error('Invalid vote data provided');
        return;
    }
    const resultDiv = document.getElementById("result");
    if (!resultDiv) {
        console.error('Result div not found');
        return;
    }
    resultDiv.innerHTML = "";

    const header = document.createElement('div');
    header.className = 'result-header';
    header.innerHTML = `
        <h2>🎯 全网用户统计结果</h2>
        <p class="result-subtitle">以下是所有参与用户的选择分布</p>
    `;
    resultDiv.appendChild(header);

    resultDiv.appendChild(createChart(voteData));
    resultDiv.appendChild(createAnswerSection());

    // 亲子冷知识小卡
    const correct = quizOptions.find(o => o.isCorrect);
    const funFact = document.createElement('div');
    funFact.className = 'answer-section fun-fact-card';
    funFact.innerHTML = `
        <div class="answer-card">
            <h3>💧 更多太空冷知识</h3>
            <p class="answer-desc">空间站的再生水系统回收率超过 90%，连呼吸出的水汽都不会浪费。下次去中国科技馆看『天宫』模型时，可以考考爸爸妈妈：航天员为什么要把水『喝回去』？</p>
        </div>
    `;
    resultDiv.appendChild(funFact);

    addStatistics(resultDiv, voteData);
}

function createChart(voteData) {
    const chartContainer = document.createElement("div");
    chartContainer.className = "chart-container";

    const total = Object.values(voteData).reduce((a, b) => a + b, 0);
    const maxCount = Math.max(...Object.values(voteData), 1);

    const barChart = document.createElement("div");
    barChart.className = "horizontal-bar-chart";

    for (const [name, count] of Object.entries(voteData)) {
        const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
        const barWidth = total > 0 ? (count / maxCount) * 100 : 0;
        const info = quizOptions.find(o => o.name === name) || {};
        const isCorrect = info.isCorrect || false;

        const barRow = document.createElement("div");
        barRow.className = `bar-row ${isCorrect ? 'correct-answer' : ''}`;

        const nameCell = document.createElement("div");
        nameCell.className = "treasure-cell";
        const nameSpan = document.createElement("span");
        nameSpan.className = "result-treasure-name";
        nameSpan.textContent = name;
        if (isCorrect) {
            nameSpan.innerHTML += ' <span class="correct-badge">✓ 正确答案</span>';
        }
        nameCell.appendChild(nameSpan);

        const barCell = document.createElement("div");
        barCell.className = "bar-cell";
        const barWrapper = document.createElement("div");
        barWrapper.className = "bar-wrapper";
        const bar = document.createElement("div");
        bar.className = `horizontal-bar ${isCorrect ? 'correct-bar' : ''}`;
        bar.style.width = `${barWidth}%`;
        const barLabel = document.createElement("span");
        barLabel.className = "bar-stats";
        barLabel.textContent = `${count}人 (${percentage}%)`;
        barWrapper.appendChild(bar);
        barWrapper.appendChild(barLabel);
        barCell.appendChild(barWrapper);

        barRow.appendChild(nameCell);
        barRow.appendChild(barCell);
        barChart.appendChild(barRow);
    }

    chartContainer.appendChild(barChart);
    return chartContainer;
}

function createAnswerSection() {
    const correct = quizOptions.find(o => o.isCorrect);
    const answerSection = document.createElement("div");
    answerSection.className = "answer-section";
    if (correct) {
        answerSection.innerHTML = `
            <div class="answer-card">
                <h3>🏆 正确答案</h3>
                <div class="answer-content">
                    <div class="answer-emoji">💧</div>
                    <div class="answer-info">
                        <p class="answer-name">${correct.name}</p>
                        <p class="answer-desc">${correct.description || ''}</p>
                    </div>
                </div>
            </div>
        `;
    }
    return answerSection;
}

function addStatistics(container, voteData) {
    const total = Object.values(voteData).reduce((a, b) => a + b, 0);
    const correct = quizOptions.find(o => o.isCorrect);
    const correctCount = correct ? (voteData[correct.name] || 0) : 0;
    const correctPercentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const statsSection = document.createElement("div");
    statsSection.className = "stats-section";
    statsSection.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <span class="stat-number">${total}</span>
                <span class="stat-label">总参与人数</span>
            </div>
            <div class="stat-card highlight">
                <span class="stat-number">${correctPercentage}%</span>
                <span class="stat-label">答对率</span>
            </div>
        </div>
        <p class="stats-timestamp">统计时间: ${new Date().toLocaleString('zh-CN')}</p>
    `;
    container.appendChild(statsSection);
}

/**
 * Handles URL parameters for result display (激励视频看完回跳 finishedAd=true)
 */
function handleResultDisplay() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('finishedAd') !== null) {
        const finishedAd = urlParams.get('finishedAd') === 'true';
        if (finishedAd) {
            const questionnaire = document.getElementById('questionnaire');
            const museumSection = document.getElementById('museumSection');
            const result = document.getElementById('result');
            if (questionnaire) questionnaire.style.display = 'none';
            if (museumSection) museumSection.style.display = 'none';
            if (result) result.style.display = 'block';
            getConfig(surveyConfig.storageKey, (data) => {
                if (data) {
                    showResult(data);
                } else {
                    console.warn('No vote data available for results');
                }
            });
        }
    }
}
