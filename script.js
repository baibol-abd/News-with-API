const API_KEY = 'c17a0a19fe7f3f5937adf15b3edd2cb0';

const FALLBACK_IMAGE =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=600';

const CATEGORY_ENDPOINTS = [
    { name: 'Технологии',  apiCat: 'technology',    rss: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
    { name: 'Бизнес',      apiCat: 'business',      rss: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
    { name: 'Наука',       apiCat: 'science',       rss: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
    { name: 'Здоровье',    apiCat: 'health',        rss: 'https://feeds.bbci.co.uk/news/health/rss.xml' },
    { name: 'Спорт',       apiCat: 'sports',        rss: 'https://feeds.bbci.co.uk/news/sport/rss.xml' },
    { name: 'Развлечения', apiCat: 'entertainment', rss: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml' },
    { name: 'Главное',     apiCat: 'general',       rss: 'https://feeds.bbci.co.uk/news/rss.xml' },
];

const PER_CATEGORY_LIMIT = 15;

const MOCK_NEWS = [
    {
        id: 'mock-1',
        title: 'Зачем ИИ переезжает из облака на устройство',
        category: 'Технологии',
        source: 'Технодар',
        date: '6 дек 2026',
        publishedAt: '2026-12-06T10:00:00Z',
        readTime: '4 мин чтения',
        image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=600',
        lead: 'Обработка прямо на телефоне или ноутбуке снижает задержку и позволяет некоторым функциям работать без интернета.',
        body: 'У локального ИИ есть и ограничения: модель должна помещаться в память устройства и экономно расходовать заряд. Поэтому часть задач приложения по-прежнему отправляют в облако.',
        url: '#',
    },
    {
        id: 'mock-2',
        title: 'Что делает интерфейс по-настоящему спокойным',
        category: 'Наука',
        source: 'Среда',
        date: '5 дек 2026',
        publishedAt: '2026-12-05T10:00:00Z',
        readTime: '3 мин чтения',
        image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600',
        lead: 'Минимализм — это не только про белый фон. Это про снижение когнитивной нагрузки.',
        body: 'Спокойные интерфейсы используют мягкие цвета, достаточное количество пустого пространства (whitespace) и понятную типографику. Пользователь должен интуитивно понимать, куда нажать, не напрягая зрение.',
        url: '#',
    },
    {
        id: 'mock-3',
        title: 'Новый ритм работы маленьких команд',
        category: 'Бизнес',
        source: 'Деловой обзор',
        date: '4 дек 2026',
        publishedAt: '2026-12-04T10:00:00Z',
        readTime: '5 мин чтения',
        image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=600',
        lead: 'Почему асинхронная коммуникация побеждает бесконечные созвоны.',
        body: 'Маленькие команды всё чаще отказываются от ежедневных митингов в пользу текстовых апдейтов. Это экономит время и позволяет каждому работать в своём ритме, не теряя при этом контекст проекта.',
        url: '#',
    },
];

let articles = [];
let bookmarks = JSON.parse(localStorage.getItem('pulse_bookmarks')) || [];
let activeCategory = 'Все';
let searchQuery = '';
let sortOrder = 'newest';

const grid = document.getElementById('news-grid');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const themeToggle = document.getElementById('theme-toggle');
const tabsContainer = document.getElementById('tabs-container');
const sortSelect = document.getElementById('sort-select');

function debounce(fn, delay = 250) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

function formatDate(iso) {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString('ru-RU', {
            day: 'numeric', month: 'short', year: 'numeric',
        });
    } catch {
        return '';
    }
}

function estimateReadTime(text) {
    if (!text) return '3 мин чтения';
    const words = text.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    return `${minutes} мин чтения`;
}

function updateThemeIcon(theme) {
    themeToggle.textContent = theme === 'light' ? '🌙' : '☀️';
}

function showToast(msg, isError = false) {
    document.querySelectorAll('.toast').forEach(t => t.remove());

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    toast.style.cssText = `
        position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
        background: ${isError ? '#EF4444' : '#22C55E'}; color: #fff;
        padding: 12px 24px; border-radius: 8px; z-index: 9999;
        transition: opacity 0.3s; font-family: inherit; font-size: 14px;
        font-weight: 500; max-width: 90vw; text-align: center;
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

async function init() {
    const savedTheme = localStorage.getItem('pulse_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    await fetchNews();
}

async function fetchGNews(ep) {
    const tryFetch = async (lang, country) => {
        const url = `https://gnews.io/api/v4/top-headlines?category=${ep.apiCat}&lang=${lang}&country=${country}&max=${PER_CATEGORY_LIMIT}&apikey=${API_KEY}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data.articles || [];
    };

    let items = await tryFetch('ru', 'ru');
    if (items.length === 0) items = await tryFetch('en', 'us');

    return items.map(item => ({
        id: item.url,
        title: item.title,
        category: ep.name,
        source: item.source?.name || 'GNews',
        date: formatDate(item.publishedAt),
        publishedAt: item.publishedAt,
        readTime: estimateReadTime(item.content || item.description),
        image: item.image || FALLBACK_IMAGE,
        lead: item.description || '',
        body: item.content || item.description || 'Читайте полную статью по ссылке ниже.',
        url: item.url,
    }));
}

async function fetchRSS(ep) {
    const url = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(ep.rss)}&count=${PER_CATEGORY_LIMIT}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok') throw new Error('rss2json error');

    return (data.items || []).map(item => ({
        id: item.link,
        title: item.title,
        category: ep.name,
        source: item.author || 'BBC News',
        date: formatDate(item.pubDate),
        publishedAt: item.pubDate,
        readTime: estimateReadTime(item.description),
        image: item.thumbnail || FALLBACK_IMAGE,
        lead: item.description || '',
        body: item.content || item.description || 'Читайте полную статью по ссылке ниже.',
        url: item.link,
    }));
}

async function fetchNews() {
    grid.innerHTML =
        '<p style="text-align:center; grid-column: 1/-1; color: var(--text-muted);">Загрузка новостей...</p>';
    emptyState.style.display = 'none';

    try {
        const fetchFn = API_KEY ? fetchGNews : fetchRSS;

        const results = await Promise.allSettled(
            CATEGORY_ENDPOINTS.map(ep => fetchFn(ep))
        );

        const succeeded = results.filter(
            r => r.status === 'fulfilled' && r.value.length > 0
        );

        if (succeeded.length === 0) {
            throw new Error('Все источники недоступны');
        }

        const seenUrls = new Set();

        const all = succeeded.flatMap(({ value }) =>
            value.filter(item => {
                if (!item.title || !item.url) return false;
                if (seenUrls.has(item.url)) return false;
                seenUrls.add(item.url);
                return true;
            }).slice(0, PER_CATEGORY_LIMIT)
        );

        if (all.length === 0) throw new Error('Нет статей после фильтрации');

        articles = all;
        renderTabs();
        renderNews();
        showToast(`Загружено ${all.length} новостей`);

    } catch (error) {
        console.error('Ошибка загрузки новостей:', error);
        articles = [...MOCK_NEWS];
        renderTabs();
        renderNews();
        showToast('Не удалось загрузить новости. Показаны тестовые данные.', true);
    }
}

function renderTabs() {
    const categories = ['Все', ...new Set(articles.map(a => a.category))];

    if (!categories.includes(activeCategory)) {
        activeCategory = 'Все';
    }

    tabsContainer.innerHTML = '';

    categories.forEach(cat => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'tab' + (cat === activeCategory ? ' active' : '');
        tab.dataset.cat = cat;
        tab.textContent = cat;

        tab.addEventListener('click', () => {
            activeCategory = cat;
            tabsContainer.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderNews();
        });

        tabsContainer.appendChild(tab);
    });
}

function renderNews() {
    const q = searchQuery.toLowerCase().trim();

    const filtered = articles.filter(article => {
        const matchCat = activeCategory === 'Все' || article.category === activeCategory;
        const matchSearch = !q
            || (article.title || '').toLowerCase().includes(q)
            || (article.lead || '').toLowerCase().includes(q)
            || (article.category || '').toLowerCase().includes(q);
        return matchCat && matchSearch;
    });

    filtered.sort((a, b) => {
        const da = new Date(a.publishedAt || a.date).getTime() || 0;
        const db = new Date(b.publishedAt || b.date).getTime() || 0;
        return sortOrder === 'newest' ? db - da : da - db;
    });

    grid.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    filtered.forEach(article => {
        const card = document.createElement('article');
        card.className = 'news-card';
        card.dataset.cat = article.category;

        const img = document.createElement('img');
        img.src = article.image;
        img.alt = article.title;
        img.className = 'news-img';
        img.loading = 'lazy';
        img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; };

        const content = document.createElement('div');
        content.className = 'news-content';

        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = article.category;

        const title = document.createElement('h3');
        title.className = 'news-title';
        title.textContent = article.title;

        const footer = document.createElement('div');
        footer.className = 'news-footer';

        const meta = document.createElement('span');
        meta.textContent = `${article.source} · ${article.date}`;

        const bookmarkBtn = document.createElement('button');
        bookmarkBtn.type = 'button';
        bookmarkBtn.className = 'bookmark-btn' + (bookmarks.includes(article.id) ? ' active' : '');
        bookmarkBtn.textContent = '🔖';
        bookmarkBtn.title = 'В закладки';
        bookmarkBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleBookmark(article.id);
        });

        footer.append(meta, bookmarkBtn);
        content.append(badge, title, footer);
        card.append(img, content);

        card.addEventListener('click', () => openArticle(article));

        grid.appendChild(card);
    });
}

searchInput.addEventListener('input', debounce(() => {
    searchQuery = searchInput.value;
    renderNews();
}, 250));

sortSelect.addEventListener('change', (e) => {
    sortOrder = e.target.value;
    renderNews();
});

document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
        const cat = chip.dataset.cat;
        const tab = tabsContainer.querySelector(`.tab[data-cat="${cat}"]`);
        if (tab) tab.click();
    });
});

function resetFilters() {
    searchInput.value = '';
    searchQuery = '';
    activeCategory = 'Все';
    tabsContainer.querySelectorAll('.tab').forEach(t => {
        t.classList.toggle('active', t.dataset.cat === 'Все');
    });
    renderNews();
}

function toggleBookmark(id) {
    if (bookmarks.includes(id)) {
        bookmarks = bookmarks.filter(b => b !== id);
    } else {
        bookmarks.push(id);
    }
    localStorage.setItem('pulse_bookmarks', JSON.stringify(bookmarks));
    renderNews();
}

function openArticle(article) {
    document.getElementById('article-cat').textContent = article.category;
    document.getElementById('article-title').textContent = article.title;
    document.getElementById('article-meta').textContent =
        `${article.source} · ${article.date} · ${article.readTime}`;

    const img = document.getElementById('article-img');
    img.src = article.image;
    img.alt = article.title;
    img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; };

    document.getElementById('article-lead').textContent = article.lead;
    document.getElementById('article-body').textContent = article.body;
    document.getElementById('article-source').textContent = article.source;

    const link = document.getElementById('article-link');
    if (article.url && article.url !== '#') {
        link.href = article.url;
        link.style.display = '';
    } else {
        link.style.display = 'none';
    }

    const artBookmark = document.getElementById('article-bookmark');
    artBookmark.classList.toggle('active', bookmarks.includes(article.id));
    artBookmark.onclick = () => {
        toggleBookmark(article.id);
        artBookmark.classList.toggle('active', bookmarks.includes(article.id));
    };

    document.getElementById('article-modal').classList.add('active');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('active');
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active')
            .forEach(m => m.classList.remove('active'));
    }
});

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('pulse_theme', next);
    updateThemeIcon(next);
});

init();