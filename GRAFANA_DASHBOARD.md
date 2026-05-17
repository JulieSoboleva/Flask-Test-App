# Инструкция: Dashboard в Grafana для логов frontend и backend

Приложение отправляет логи в **Loki** с общими метками:

| Метка | Значения | Назначение |
|-------|----------|------------|
| `service` | `flask-compose` | Один Dashboard на весь проект |
| `source` | `backend`, `frontend` | Откуда пришло событие |
| `level` | `INFO`, `WARN`, `ERROR` | Уровень |

---

## 1. Подготовка

### 1.1. Запустите приложение и сгенерируйте логи

```powershell
Set-Location "D:\___AI\ZeroCoder\Vibe-coding\_Profession\Docker\flask_app"
docker compose up --build -d
```

Откройте в браузере: **http://localhost:8080**

Для демо выполните:

1. Дождитесь записи «Страница загружена» (frontend).
2. Нажмите **GET /api/health** и **GET /api/info** (frontend + backend).
3. В калькуляторе: **add**, **divide** с `b=0` (backend + WARN).

### 1.2. Источник данных Loki в Grafana

1. Войдите в Grafana.
2. **Connections** → **Data sources** → **Add data source**.
3. Выберите **Loki**.
4. **URL** — адрес вашего Loki (тот же хост, что в `app.py`, например `http://195.24.71.148:3100`).
5. Нажмите **Save & test** — должно быть *«Data source connected»*.

---

## 2. Проверка, что логи попадают в Loki

1. **Explore** (иконка компаса) → источник **Loki**.
2. В поле запроса введите:

```logql
{service="flask-compose"}
```

3. Интервал: **Last 15 minutes** → **Run query**.

Если строк нет — снова откройте http://localhost:8080 и нажмите кнопки на панели. Проверьте логи контейнера:

```powershell
docker logs flask_app_backend
```

Должны быть строки вида `[backend] INFO: ...` или сообщения об ошибке Loki.

---

## 3. Создание Dashboard

1. **Dashboards** → **New** → **New dashboard**.
2. Название: например **Flask Compose — логи**.
3. Сохраните: **Save dashboard** (иконка дискеты).

Далее для каждой панели: **Add** → **Visualization** → источник **Loki** → внизу **Transform data** при необходимости → **Apply**.

---

## 4. Панели для демонстрации

### Панель 1 — Все логи (общий поток)

- **Тип:** Logs
- **Запрос A:**

```logql
{service="flask-compose"}
```

- **Описание:** полная лента backend + frontend.

---

### Панель 2 — Только backend (Flask API)

- **Тип:** Logs
- **Запрос:**

```logql
{service="flask-compose", source="backend"}
```

- **Демо:** нажмите на сайте health, info, операции калькулятора — появятся записи вроде `Был запрошен health`, `Сложение: 12 + 3`.

---

### Панель 3 — Только frontend (браузер)

- **Тип:** Logs
- **Запрос:**

```logql
{service="flask-compose", source="frontend"}
```

- **Демо:** загрузка страницы, «Запрос GET /api/health», «Ответ health: ok».

---

### Панель 4 — Ошибки и предупреждения

- **Тип:** Logs
- **Запрос:**

```logql
{service="flask-compose", level=~"ERROR|WARN"}
```

- **Демо:** деление на ноль (`divide` с `b=0`) даёт `level=WARN` на backend; ошибки API — `ERROR` на frontend.

---

### Панель 5 — Скорость логов по источнику (график)

- **Тип:** Time series
- **Запрос A (backend):**

```logql
sum(count_over_time({service="flask-compose", source="backend"}[1m]))
```

- **Запрос B (frontend):** добавьте второй запрос (**+ Query**):

```logql
sum(count_over_time({service="flask-compose", source="frontend"}[1m]))
```

- **Legend:** `Backend`, `Frontend`.
- **Демо:** при активных кликах на сайте линия frontend растёт; при вызовах API — обе линии.

---

### Панель 6 — Разбивка по level (опционально)

- **Тип:** Pie chart или Bar chart
- **Запрос:**

```logql
sum by (level) (count_over_time({service="flask-compose"}[5m]))
```

---

## 5. Удобная вёрстка Dashboard

Рекомендуемая схема (перетаскиванием панелей):

```
┌─────────────────────────────────────────────────────────┐
│  [График: логи/мин backend vs frontend]                 │
├──────────────────────────┬──────────────────────────────┤
│  Logs: backend           │  Logs: frontend              │
├──────────────────────────┴──────────────────────────────┤
│  Logs: все (flask-compose)                              │
├─────────────────────────────────────────────────────────┤
│  Logs: ERROR | WARN                                     │
└─────────────────────────────────────────────────────────┘
```

В настройках Dashboard (**Settings** → **Variables**) можно добавить переменную:

| Имя | Тип | Запрос |
|-----|-----|--------|
| `source` | Query | `label_values({service="flask-compose"}, source)` |

Тогда в панелях использовать:

```logql
{service="flask-compose", source=~"$source"}
```

и переключать backend / frontend / All вверху Dashboard.

---

## 6. Сценарий демонстрации (5 минут)

| Шаг | Действие на http://localhost:8080 | Что видно в Grafana |
|-----|-----------------------------------|---------------------|
| 1 | Обновить страницу | `source=frontend`: «Страница загружена» |
| 2 | **GET /api/health** | frontend: запрос и ответ; backend: «Был запрошен health» |
| 3 | **GET /api/info** | аналогично для info |
| 4 | **add** 10 + 5 | backend: «Сложение: 10 + 5» |
| 5 | **divide** 10 / 0 | backend: WARN «Деление на ноль»; frontend: ошибка |
| 6 | Панель «логи/мин» | всплески на обеих линиях |

Интервал Dashboard: **Last 15 minutes**, автообновление **5s** (иконка обновления → **Refresh**).

---

## 7. Импорт готового JSON (опционально)

Можно импортировать минимальный Dashboard:

1. **Dashboards** → **New** → **Import**.
2. Вставьте JSON ниже (подставьте `uid` источника Loki, если Grafana попросит выбрать datasource).

```json
{
  "title": "Flask Compose Logs",
  "uid": "flask-compose-logs",
  "timezone": "browser",
  "refresh": "5s",
  "time": { "from": "now-15m", "to": "now" },
  "panels": [
    {
      "id": 1,
      "title": "Logs per minute",
      "type": "timeseries",
      "gridPos": { "h": 8, "w": 24, "x": 0, "y": 0 },
      "datasource": { "type": "loki", "uid": "${datasource}" },
      "targets": [
        {
          "expr": "sum(count_over_time({service=\"flask-compose\", source=\"backend\"}[1m]))",
          "legendFormat": "backend"
        },
        {
          "expr": "sum(count_over_time({service=\"flask-compose\", source=\"frontend\"}[1m]))",
          "legendFormat": "frontend"
        }
      ]
    },
    {
      "id": 2,
      "title": "Backend logs",
      "type": "logs",
      "gridPos": { "h": 10, "w": 12, "x": 0, "y": 8 },
      "datasource": { "type": "loki", "uid": "${datasource}" },
      "targets": [{ "expr": "{service=\"flask-compose\", source=\"backend\"}" }]
    },
    {
      "id": 3,
      "title": "Frontend logs",
      "type": "logs",
      "gridPos": { "h": 10, "w": 12, "x": 12, "y": 8 },
      "datasource": { "type": "loki", "uid": "${datasource}" },
      "targets": [{ "expr": "{service=\"flask-compose\", source=\"frontend\"}" }]
    },
    {
      "id": 4,
      "title": "All logs",
      "type": "logs",
      "gridPos": { "h": 10, "w": 24, "x": 0, "y": 18 },
      "datasource": { "type": "loki", "uid": "${datasource}" },
      "targets": [{ "expr": "{service=\"flask-compose\"}" }]
    },
    {
      "id": 5,
      "title": "WARN & ERROR",
      "type": "logs",
      "gridPos": { "h": 8, "w": 24, "x": 0, "y": 28 },
      "datasource": { "type": "loki", "uid": "${datasource}" },
      "targets": [{ "expr": "{service=\"flask-compose\", level=~\"WARN|ERROR\"}" }]
    }
  ],
  "schemaVersion": 39,
  "version": 1
}
```

При импорте Grafana предложит выбрать ваш Loki — после этого панели заработают.

---

## 8. Нет логов frontend

1. **Жёсткое обновление страницы:** `Ctrl+Shift+R` на http://localhost:8080 (иначе браузер держит старый `app.js` без `sendLog`).
2. **Пересборка обоих сервисов:**
   ```powershell
   docker compose up --build -d
   ```
3. **DevTools → Network:** при загрузке страницы должен быть **`POST /api/log`** (статус 200, в ответе `"ok": true`).
4. **Логи backend:**
   ```powershell
   docker logs flask_app_backend --tail 20
   ```
   Должны появляться строки `POST /log HTTP/1.1" 200` и `[frontend] INFO: ...`.
5. **Проверка вручную:**
   ```powershell
   Invoke-RestMethod -Uri "http://localhost:8080/api/log" -Method POST -ContentType "application/json" -Body '{"message":"test","level":"INFO"}'
   ```
6. **Запрос в Grafana:** `{service="flask-compose", source="frontend"}` (не `job=flask-app`).

---

## 9. Частые проблемы

| Симптом | Решение |
|---------|---------|
| Пустой Explore | Сгенерируйте трафик на :8080; расширьте интервал до 1h |
| Только backend, нет frontend | См. раздел «Нет логов frontend» ниже |
| Старые логи с `job=flask-app` | Это прежние метки; новые запросы используют `service="flask-compose"` |
| Loki недоступен из контейнера | `docker logs flask_app_backend` — ошибки сети к `195.24.71.148:3100` |

---

## Справка: LogQL-запросы

```logql
# Все логи проекта
{service="flask-compose"}

# Backend / Frontend
{service="flask-compose", source="backend"}
{service="flask-compose", source="frontend"}

# Только ошибки
{service="flask-compose", level="ERROR"}

# Поиск по тексту
{service="flask-compose"} |= "health"
{service="flask-compose", source="frontend"} |= "Запрос"
```
