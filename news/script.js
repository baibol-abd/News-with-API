// === МОКОВЫЕ ДАННЫЕ (если нет API-ключа) ===
const MOCK_NEWS = [
    {
        id: 1,
        title: "Зачем ИИ переезжает из облака на устройство",
        category: "Технологии",
        source: "Техaдар",
        date: "6 дек 2026",
        readTime: "4 мин чтения",
        image: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=600",
        lead: "Обработка прямо на телефоне или ноутбуке снижает задержку и позволяет некоторым функциям работать без интернета.",
        body: "У локального ИИ есть и ограничения: модель должна помещаться в память устройства и экономно расходовать заряд. Поэтому часть задач приложения по-прежнему отправляют в облако.",
        url: "#"
    },
    {
        id: 2,
        title: "Что делает интерфейс по-настоящему спокойным",
        category: "Дизайн",
        source: "Среда",
        date: "5 дек 2026",
        readTime: "3 мин чтения",
        image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600",
        lead: "Минимализм — это не только про белый фон. Это про снижение когнитивной нагрузки.",
        body: "Спокойные интерфейсы используют мягкие цвета, достаточное количество пустого пространства (whitespace) и понятную типографику. Пользователь должен интуитивно понимать, куда нажать, не напрягая зрение.",
        url: "#"
    },
    {
        id: 3,
        title: "Новый ритм работы маленьких команд",
        category: "Бизнес",
        source: "Деловой обзор",
        date: "4 дек 2026",
        readTime: "5 мин чтения",
        image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=600",
        lead: "Почему асинхронная коммуникация побеждает бесконечные созвоны.",
        body: "Маленькие команды всё чаще отказываются от ежедневных митингов в пользу текстовых апдейтов. Это экономит время и позволяет каждому работать в своём ритме, не теряя при этом контекст проекта.",
        url: "#"
    }
];

// === СОСТОЯНИЕ ===
let articles = [];
let bookmarks = JSON.parse(localStorage.getItem('pulse_bookmarks')) || [];
let activeCategory = 'Все';
let searchQuery = '';
let sortOrder = 'newest';

// === DOM ===
const grid = document.getElementById('news-grid');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const themeToggle = document.getElementById('theme-toggle');
const tabs = document.querySelectorAll('.tab');
const sortSelect = document.getElementById('sort-select');

// === ИНИЦИАЛИЗАЦИЯ ===
async function init() {
    // Тема
    const savedTheme = localStorage.getItem('pulse_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    // Загрузка данных
    const apiKey = localStorage.getItem('pulse_api_key');
    if (apiKey) {
        await fetchNews(apiKey);
    } else {
        articles = [...MOCK_NEWS]; // Используем моковые данные
        renderNews();
    }
}

// === API ИНТЕГРАЦИЯ ===
async function fetchNews(apiKey) {
    grid.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">Загрузка новостей...</p>';
    try {
        // Пример запроса к NewsAPI (CORS заблокирован в некоторых браузерах, поэтому для теста лучше запускать через Live Server)
        const response = await fetch(`https://newsapi.org/v2/top-headlines?country=us&apiKey=${apiKey}`);
        
        if (!response.ok) throw new Error('Ошибка API');
        
        const data = await response.json();
        
        // Адаптируем данные NewsAPI под наш формат
        articles = data.articles.map((item, index) => ({
            id: index,
            title: item.title,
            category: "Технологии", // Упрощенно
            source: item.source.name,
            date: new Date(item.publishedAt).toLocaleDateString('ru-RU'),
            readTime: "3 мин чтения",
            image: item.urlToImage || "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=600",
            lead: item.description || "",
            body: item.content || "Читайте полную статью по ссылке ниже.",
            url: item.url
        }));
        
        renderNews();
        showToast("Новости успешно загружены из API!");
        
    } catch (error) {
        console.error(error);
        showToast("Ошибка загрузки API. Используются тестовые данные.", true);
        articles = [...MOCK_NEWS];
        renderNews();
    }
}

// === РЕНДЕР ЛЕНТЫ ===
function renderNews() {
    let filtered = articles.filter(article => {
        const matchCat = activeCategory === 'Все' || article.category === activeCategory;
        const matchSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCat && matchSearch;
    });

    // Сортировка
    filtered.sort((a, b) => {
        return sortOrder === 'newest' ? b.id - a.id : a.id - b.id;
    });

    grid.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        
        filtered.forEach(article => {
            const isBookmarked = bookmarks.includes(article.id);
            
            const card = document.createElement('div');
            card.className = 'news-card';
            card.setAttribute('data-cat', article.category);
            card.onclick = () => openArticle(article);
            
            card.innerHTML = `
                <img src="${article.image}" alt="${article.title}" class="news-img">
                <div class="news-content">
                    <span class="badge">${article.category}</span>
                    <h3 class="news-title">${article.title}</h3>
                    <div class="news-footer">
                        <span>${article.source} · ${article.date}</span>
                        <button class="bookmark-btn ${isBookmarked ? 'active' : ''}" onclick="toggleBookmark(event, ${article.id})">
                            🔖
                        </button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
    }
}

// === ВЗАИМОДЕЙСТВИЕ ===
function setSearch(query) {
    searchInput.value = query;
    searchQuery = query;
    renderNews();
}

searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderNews();
});

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeCategory = tab.dataset.cat;
        renderNews();
    });
});

sortSelect.addEventListener('change', (e) => {
    sortOrder = e.target.value;
    renderNews();
});

function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    activeCategory = 'Все';
    tabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.tab[data-cat="Все"]').classList.add('active');
    renderNews();
}

function toggleBookmark(e, id) {
    e.stopPropagation(); // Чтобы не открывалась статья
    if (bookmarks.includes(id)) {
        bookmarks = bookmarks.filter(b => b !== id);
    } else {
        bookmarks.push(id);
    }
    localStorage.setItem('pulse_bookmarks', JSON.stringify(bookmarks));
    renderNews();
}

// === МОДАЛКА СТАТЬИ ===
function openArticle(article) {
    document.getElementById('article-cat').textContent = article.category;
    document.getElementById('article-title').textContent = article.title;
    document.getElementById('article-meta').textContent = `${article.source} · ${article.date} · ${article.readTime}`;
    document.getElementById('article-img').src = article.image;
    document.getElementById('article-lead').textContent = article.lead;
    document.getElementById('article-body').textContent = article.body;
    document.getElementById('article-source').textContent = article.source;
    document.getElementById('article-link').href = article.url;
    
    // Кнопка закладки в статье
    const artBookmark = document.getElementById('article-bookmark');
    const isBookmarked = bookmarks.includes(article.id);
    artBookmark.classList.toggle('active', isBookmarked);
    artBookmark.onclick = () => {
        toggleBookmark({ stopPropagation: () => {} }, article.id);
        artBookmark.classList.toggle('active');
    };

    document.getElementById('article-modal').classList.add('active');
}

// === МОДАЛКА НАСТРОЕК API ===
const apiModal = document.getElementById('settings-modal');
const apiKeyInput = document.getElementById('api-key-input');
const apiStatusBox = document.getElementById('api-status');

document.getElementById('settings-btn').addEventListener('click', () => {
    const key = localStorage.getItem('pulse_api_key') || '';
    apiKeyInput.value = key;
    apiStatusBox.style.display = 'none';
    apiModal.classList.add('active');
});

document.getElementById('toggle-password').addEventListener('click', (e) => {
    if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        e.target.textContent = 'Скрыть';
    } else {
        apiKeyInput.type = 'password';
        e.target.textContent = 'Показать';
    }
});

document.getElementById('save-api-btn').addEventListener('click', async () => {
    const key = apiKeyInput.value.trim();
    
    if (!key) {
        // Удаление ключа
        localStorage.removeItem('pulse_api_key');
        closeModal('settings-modal');
        articles = [...MOCK_NEWS];
        renderNews();
        showToast("Ключ удален. Загружены тестовые данные.");
        return;
    }

    // Показываем статус "Загрузка"
    apiStatusBox.className = 'status-box loading';
    apiStatusBox.innerHTML = '<span>⏳</span> Проверяем ключ...';
    apiStatusBox.style.display = 'flex';

    try {
        // Проверка ключа тестовым запросом
        const res = await fetch(`https://newsapi.org/v2/top-headlines?country=us&pageSize=1&apiKey=${key}`);
        if (!res.ok) throw new Error('Неверный ключ');

        // Успех
        localStorage.setItem('pulse_api_key', key);
        apiStatusBox.className = 'status-box success';
        apiStatusBox.innerHTML = '<span>✓</span> Подключено. Лента готова к обновлению.';
        
        setTimeout(() => {
            closeModal('settings-modal');
            fetchNews(key);
        }, 1500);

    } catch (error) {
        // Ошибка
        apiStatusBox.className = 'status-box error';
        apiStatusBox.innerHTML = '<span>✕</span> Ключ не принят. Проверьте его и повторите попытку.';
    }
});

// === УТИЛИТЫ ===
function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
});

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pulse_theme', next);
    updateThemeIcon(next);
});

function updateThemeIcon(theme) {
    themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
}

function showToast(msg, isError = false) {
    // Простейший тост
    const toast = document.createElement('div');
    toast.textContent = msg;
    toast.style.cssText = `position:fixed; bottom:20px; left:50%; transform:translateX(-50%); background:${isError ? '#EF4444' : '#22C55E'}; color:#fff; padding:12px 24px; border-radius:8px; z-index:9999; transition:opacity 0.3s;`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// Запуск
init();