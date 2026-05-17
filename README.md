# Flask Test App

Минимальное Flask-приложение для проверки Docker и Docker Compose: JSON API, простой калькулятор по HTTP и веб-панель на Nginx.

## Структура проекта

| Путь | Описание |
|------|----------|
| `app.py` | Приложение Flask |
| `requirements.txt` | Зависимости Python |
| `Dockerfile` | Образ бэкенда |
| `docker-compose.yml` | Бэкенд + фронтенд (Nginx) |
| `frontend/` | Статика, `nginx.conf`, `Dockerfile` фронта |
| `DOCKER.md` | Сборка и запуск только бэкенда в одном контейнере |

## Требования

- [Docker](https://docs.docker.com/get-docker/) (Desktop или Engine) с поддержкой Compose v2

## Запуск через Docker Compose (рекомендуется)

Из корня репозитория:

```bash
docker compose up --build -d
```

- Веб-интерфейс: **http://localhost:8080** — страница ходит к API по префиксу `/api/…`, Nginx проксирует запросы к сервису `backend` внутри сети Compose.
- Порт Flask на хост **не** проброшен; доступ к API снаружи — только через фронт (порт 8080).

Остановка:

```bash
docker compose down
```

## Только бэкенд (один контейнер)

Подробности — в [DOCKER.md](DOCKER.md). Кратко:

```bash
docker build -t flask-test-app .
docker run --rm -p 5000:5000 flask-test-app
```

- Корень: http://localhost:5000/  
- Здоровье: http://localhost:5000/health  

## HTTP API (Flask)

| Метод | Путь | Описание |
|--------|------|----------|
| GET | `/` | Текстовое приветствие |
| GET | `/health` | `{"status":"ok"}` |
| GET | `/info` | Метаданные процесса и окружения (JSON) |
| GET | `/add/<a>/<b>` | Сумма |
| GET | `/subtract/<a>/<b>` | Разность |
| GET | `/multiply/<a>/<b>` | Произведение |
| GET | `/divide/<a>/<b>` | Частное (деление на ноль приведёт к ошибке) |
| POST | `/log` | Приём логов с фронтенда и отправка в Loki (`{"message":"...","level":"INFO"}`) |

Через Compose с фронтом те же пути доступны с префиксом `/api`, например: `http://localhost:8080/api/health`.

## Логи в Grafana (один Dashboard)

Backend и frontend пишут в Loki с общей меткой `service="flask-compose"`:

| source | Откуда |
|--------|--------|
| `backend` | Маршруты Flask |
| `frontend` | События в браузере (через `POST /api/log`) |

Запросы в Grafana Explore:

```logql
{service="flask-compose"}
{service="flask-compose", source="backend"}
{service="flask-compose", source="frontend"}
```

На странице http://localhost:8080 есть панель «Логи» — локальный просмотр событий фронтенда.

Пошаговое создание Dashboard в Grafana: **[GRAFANA_DASHBOARD.md](GRAFANA_DASHBOARD.md)**.

## Образ на Docker Hub

Бэкенд можно тянуть готовым образом (при публикации в вашем аккаунте):

```bash
docker pull [Имя_пользователя]/flask-app-backend:latest
```

## Локальная разработка без Docker

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
set FLASK_APP=app.py
flask run
```

На Linux/macOS вместо `set` используйте `export FLASK_APP=app.py`.
