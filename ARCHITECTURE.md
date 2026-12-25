# Архитектура

React, TypeScript, Vite, React Router. Маршруты определены в src/main.tsx.

| URL | Компонент |
|---|---|
| / | Home |
| /search?q=БРС | Results |
| /guides | Guides + ScreenMap |
| /guides/attendance | Article |
| /faq?item=absence | FAQPage |
| /tour?step=2 | Tour + ScreenMap |
| /questions | Questions |
| /questions/new | Editor |
| /questions/:id | Editor для существующей записи |

src/pages/pulse.ts задаёт ветки карты и тексты экскурсии. src/pages/ScreenMap.tsx рисует граф и выделяет путь до выбранного экрана. Обычная карта сохраняет параметры zoom, x и y в адресе. Экскурсия использует собственное положение для каждого шага. src/pages/useCamera.ts отвечает за жесты, захват указателей и преобразования координат. Проверки жестов находятся в tests/map.spec.js.

src/domain.ts объединяет материалы в поисковый каталог и проверяет формат ответа FAQ. Fuse.js ищет по названию и содержимому. Для небольшого объёма индекс создаётся при поиске.

src/state.tsx содержит общий React Context. useEffect загружает вопросы с тайм-аутом и отменяет устаревшие запросы. Ошибка FAQ не блокирует справки. useStored читает и записывает локальные данные. Вопросы сохраняются только после успешной записи. Синхронизация изменений между одновременно открытыми вкладками пока отсутствует.

src/ui.tsx содержит общие элементы. src/pages хранит страницы. Фильтры и шаги живут в URL, предыдущий контекст перехода хранится в location.state. Маршруты редактирования вопроса работают только в браузере, где создана запись.

scripts/demo.mjs обслуживает готовую сборку на локальном порту 5188 без установленных npm-пакетов. scripts/serve.mjs запускает сервер данных только на loopback и на свободном порту. Прокси Vite направляет запросы клиента к этому серверу. scripts/start.mjs запускает dev или preview, scripts/test-server.mjs поднимает preview на время теста. Проверки находятся в tests/app.spec.js.
## Опубликованная версия

GitHub Pages использует production-сборку с базовым путём /student-qa/ и HashRouter. Внешний источник FAQ задан при сборке через VITE_FAQ_URL: GET к публичному GitHub Contents API, заголовок Accept: application/vnd.github.raw+json. Запрос не передаёт пользовательские вопросы и оценки. Локальная версия сохраняет BrowserRouter и GET /api/faq.
