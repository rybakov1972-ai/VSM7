# DEPLOY — как запустить и опубликовать VSM10 beta

Проверено 14.12.2026 на Linux, Node.js v24, Python 3.13, Chrome/Playwright. Публикация на GitHub Pages **не выполнялась** (репозиторий не опубликован); шаги ниже — по устройству приложения и по тестам статической раздачи (в том числе под префиксом пути).

## Коротко: нужен ли сервер?
**Нет, не обязателен.** VSM10 beta (как VSM7) — статическое браузерное приложение без базы данных и бэкенда. Есть два режима хранения:

| Режим | Что нужно | Где данные | Для чего |
|---|---|---|---|
| **Файловый** (локально) | Python 3 (стандартная библиотека), скрипт scripts/vsm7_file_server.py | папка VSM7-Workspaces/ (JSON + Markdown-представления + снимки + вложения) | рабочие воркшопы на своём компьютере, резервное копирование папки |
| **Статический** (любой хостинг) | любой статический веб-сервер | только localStorage браузера (запасной режим) | публикация, демонстрация, личное использование |

Если приложение открыто со статического хостинга, файлового сервиса там нет, и оно само переходит на localStorage (в консоли браузера при этом видны ответы 404 на проверку /api/storage/health — это ожидаемо; проверено). **Данные в статическом режиме живут в браузере** — регулярно выгружайте проект в JSON (Export project).

Аутентификации и многопользовательской работы нет ни в одном режиме. Файловый сервер по умолчанию слушает localhost; в прочитанном коде я не нашёл защиты, поэтому не открывайте его в интернет.

## 1. Локальный запуск (файловый режим)
    cd vsm10
    chmod +x start.sh && ./start.sh          # Linux
    ./start.command                           # macOS
    start.bat                                 # Windows (подробно: INSTALL-GUIDE.md)
    # открыть http://localhost:4173/

Без скрипта запуска:

    VSM7_WORKSPACE_DIR="$HOME/VSM10-Workspaces" python3 scripts/vsm7_file_server.py --host 127.0.0.1 --port 4173

Параметры: VSM7_PORT, VSM7_HOST, VSM7_WORKSPACE_DIR (имена переменных сохранены из VSM7). Остановка — Ctrl+C. Проверка: curl http://localhost:4173/api/storage/health → {"ok": true, "mode": "file", ...}.

## 2. Сборка статической версии
    npm ci
    npm run build            # результат в dist/ (около 3.8 МБ)

Папку dist/ нужно публиковать **целиком** (вложенные редакторы embedded/, design-previews/, vsm.html и др. загружаются во фреймах). Сборка использует относительные пути (base: './'), поэтому работает и в корне домена, и под префиксом, например /vsm10/. Проверка локально:

    python3 -m http.server 8081 --bind 127.0.0.1 -d dist     # http://127.0.0.1:8081/

Браузерные проверки статической раздачи в корне и под префиксом /vsm7/ (исходники и dist): `cd asset-tests && npx playwright test --config=subpath.playwright.config.js` (16 проверок, пройдены).

## 3. GitHub Pages (после публикации репозитория)
Адрес будет вида https://<пользователь>.github.io/<репозиторий>/ (префикс пути поддерживается). GitHub Pages сам перенаправляет /<репозиторий> на /<репозиторий>/, как того требует приложение.

1. Репозиторий → Settings → Pages → **Build and deployment → Source: GitHub Actions**.
2. Добавить файл .github/workflows/pages.yml:

        name: Deploy VSM10 beta to Pages
        on:
          push:
            branches: [main]
          workflow_dispatch:
        permissions:
          contents: read
          pages: write
          id-token: write
        concurrency:
          group: pages
          cancel-in-progress: true
        jobs:
          build:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@v4
              - uses: actions/setup-node@v4
                with:
                  node-version: 20
                  cache: npm
              - run: npm ci
              - run: npm test
              - run: npm run build
              - uses: actions/upload-pages-artifact@v3
                with:
                  path: dist
          deploy:
            needs: build
            runs-on: ubuntu-latest
            environment:
              name: github-pages
              url: ${{ steps.deployment.outputs.page_url }}
            steps:
              - id: deployment
                uses: actions/deploy-pages@v4

3. Запушить в main, дождаться зелёного workflow, открыть адрес из шага deploy.
4. На сайте будет статический режим (localStorage). Файловое хранилище на Pages невозможно — оно требует Python-сервера.

(Версии actions указаны по состоянию на мои знания; перед использованием сверьте актуальные.) Для частного репозитория Pages зависит от тарифа GitHub.

## 4. Другие варианты
- **Netlify / Cloudflare Pages / Vercel:** build command `npm run build`, publish directory `dist`. Редиректы не нужны.
- **Любой nginx/Apache/S3-хостинг:** выложить содержимое dist/. Если приложение лежит в подпапке /vsm10/, настройте редирект /vsm10 → /vsm10/. Не нужно задавать «красивые» псевдонимы без расширения — их проверка в тестах отклоняет.
- **Свой сервер с файловым режимом:** запускать scripts/vsm7_file_server.py за обратным прокси с вашей аутентификацией (приложение её не содержит).

## 5. Если что-то не работает
- Порт 4173 занят — start.sh сообщит и остановится; задайте VSM7_PORT.
- Белый экран или «Startup problem» — открывайте через http://, а не двойным кликом по index.html (сборка dist по замыслу Vite-конфигурации допускает и file://, но это я не проверял; исходники — только через http).
- Данные «пропали» — вы переключились между режимами (файловый ↔ статический): это разные хранилища; экспортируйте/импортируйте JSON.
