# Сервіс скорочення посилань

Лабораторна робота № 6 з курсу «Вебпрограмування на Node.js».
Сервіс на Express.js 5 з базою PostgreSQL: створює короткі посилання, перенаправляє за ними і рахує переходи.
API описане у файлі [`openapi.yaml`](openapi.yaml) (OpenAPI 3) за підходом design-first.

## Що потрібно

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (з Docker Compose v2)

Node.js встановлювати не обов'язково: сервер і база працюють у контейнерах.

## Запуск з нуля

1. Клонуйте репозиторій і перейдіть у його теку:

   ```bash
   git clone https://github.com/Stanislave19/backend-course-2026-6.git
   cd backend-course-2026-6
   ```

2. Створіть файл `.env` з шаблону:

   ```bash
   cp .env.sample .env
   ```

   Відкрийте `.env` і впишіть будь-який пароль у `DB_PASSWORD=`.
   Файл `.env` не потрапляє в Git (див. `.gitignore`).

3. Запустіть сервер і базу однією командою:

   ```bash
   docker compose up --build
   ```

   Під час першого запуску PostgreSQL створить таблицю `links` зі скрипта `initdb.sql`.
   Дочекайтеся рядка `Сервер запущено: http://localhost:8080`.

4. Перевірте:

   - документація Swagger UI: <http://localhost:8080/docs>
   - стан сервера і бази: <http://localhost:8080/health> → `{"status":"ok"}`

## Зупинка

- `Ctrl+C` у вікні з `docker compose up`, або `docker compose down` в іншому вікні: контейнери видаляються, **дані зберігаються** в томі `db-data`.
- `docker compose down --volumes`: видаляє також том, тобто **всі посилання**. Під час наступного запуску таблиця створиться заново.

## Змінні оточення (`.env`)

| Змінна | Приклад | Призначення |
|---|---|---|
| `PORT` | `8080` | порт сервера |
| `DB_HOST` | `db` | адреса бази: ім'я сервісу в `compose.yaml` |
| `DB_PORT` | `5432` | порт PostgreSQL |
| `DB_NAME` | `shortener` | назва бази |
| `DB_USER` | `shortener` | користувач бази |
| `DB_PASSWORD` | — | пароль бази (задаєте самі) |

## API

| Метод і шлях | Дія | Коди |
|---|---|---|
| `POST /links` | створити посилання (`url`, необов'язковий `alias`) | 201, 400, 409 |
| `GET /links` | усі посилання | 200 |
| `GET /links/{code}` | одне посилання | 200, 404 |
| `PATCH /links/{code}` | змінити оригінальну адресу (`url`) | 200, 400, 404 |
| `DELETE /links/{code}` | видалити посилання | 204, 404 |
| `GET /{code}` | перейти за коротким посиланням (+1 до `clicks`) | 302, 404 |
| `GET /health` | стан сервера і бази | 200, 503 |

Повний опис — у Swagger UI або у файлі `openapi.yaml`.
Приклади запитів `curl` — у файлі [`test.txt`](test.txt).

## Структура проєкту

```
├── server.js         — налаштування Express, порядок middleware, запуск
├── routes/links.js   — операції з /links
├── db.js             — підключення до PostgreSQL (pg-promise)
├── openapi.yaml      — специфікація API (OpenAPI 3)
├── initdb.sql        — створення таблиці links
├── compose.yaml      — сервіси server і db
├── Dockerfile        — образ сервера
├── .env.sample       — шаблон змінних оточення
└── test.txt          — команди curl зі Swagger UI
```
