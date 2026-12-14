# NOTICE

## VSM10 beta — производная работа от VSM7

VSM10 beta является производной работой (Derivative Work в терминах EUPL) от **VSM7**, автор и правообладатель — **Mark Lambertz**.

- Оригинал: https://github.com/MarkLambertz/VSM7 (сайт: https://viablesystemmodel.design/).
- Исходная точка форка: коммит 3671b3394e4fcaadcd405db74a3167d5ed18996b («Fix Step VII dialog viewport scrolling and preserve workshop position», 28.10.2026). История коммитов оригинала сохранена; удалённый репозиторий upstream настроен на адрес оригинала.
- Лицензия оригинала: European Union Public Licence (EUPL); текст лицензии без изменений — в LICENSE.md. Версия в самом файле не указана; по содержанию (приложение совместимости, пункт «EUPL v. 1.2 only») это текст EUPL v. 1.2 — уточнять у автора оригинала.
- В прочитанных файлах оригинала нет отдельной строки об авторских правах (copyright notice); автором коммитов выступает Mark Lambertz (и MarkLambertz), два коммита — arsenykrasikov, один — captador. Все уведомления оригинала сохраняются как есть.

## Изменения относительно VSM7 (на дату этого уведомления, 14.12.2026)

Движок, модель данных, экраны и логика **не изменялись**. Внесено:
1. Название: <title> в index.html — «VSM10 beta · VSM7 Workshop Workspace»; надпись бренда в шапке — «VSM10 beta» (src/presentation/app.js); соответствующая проверка в tests/brandHomeLink.test.js.
2. Оригинальный README перенесён в docs/upstream/VSM7-README.md без изменений; новый README.md, NOTICE.md, CONTRIBUTING.md, DEPLOY.md, AGENTS.md, каталоги docs/ и skills/.
3. Добавлены тест asset-tests/workshop-sct-flow.filemode.js и конфигурация asset-tests/filemode.playwright.config.js: тот же сценарий, что в workshop-sct-flow.spec.js, но против файлового сервера.
4. Добавлен .gitignore.

Это уведомление об изменениях требуется EUPL (раздел «Attribution right»); при новых изменениях обновляйте список выше.

## Обязательства EUPL, которые выполняются
- Сохранены уведомления об авторстве и текст лицензии (LICENSE.md, история Git).
- Производная работа явно названа производной, изменения перечислены.
- Исходный код доступен в репозитории; распространение — под EUPL (или совместимой лицензией из приложения к ней).

## Материалы под другими лицензиями
- **Jon Walker, *The VSM Guide* v3.2** — © 1991 ICOM, CRU, CAG и Jon Walker; © 1998, 2020 Jon Walker; CC BY-NC-SA 4.0. Текст в репозиторий не включён. Материалы, производные от него или на него опирающиеся, — в первую очередь skills/vsm-architect, skills/vsm-rr-architect, docs/parked/ — остаются под CC BY-NC-SA 4.0 (авторство, некоммерческое использование, та же лицензия). Совместимость CC BY-NC-SA с EUPL не предполагается: держите эти материалы отдельно от кода.
- **PptxGenJS** (src/vendor/) — собственная лицензия, см. src/vendor/PPTXGENJS-LICENSE.txt.
- Тексты Игоря Рыбакова (навыки, docs/VSM10-extensions.md) опубликованы по решению автора как открытые в рамках проекта.

Это уведомление не является юридической консультацией.
