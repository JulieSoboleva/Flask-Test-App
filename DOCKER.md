# Сборка и запуск образа

## Требования

- Установленный [Docker](https://docs.docker.com/get-docker/) (Desktop или Engine).

## Сборка образа

В каталоге с `Dockerfile` выполните:

```bash
docker build -t flask-test-app .
```

Имя тега `flask-test-app` можно заменить на любое удобное.

## Запуск контейнера

```bash
docker run --rm -p 5000:5000 flask-test-app
```

- Порт **5000** на хосте пробрасывается в контейнер.
- Флаг `--rm` удаляет контейнер после остановки.

## Проверка

1. В браузере откройте: `http://localhost:5000` — должна отобразиться строка `Hello from Docker`.
2. Проверка здоровья: `http://localhost:5000/health` — ответ JSON: `{"status":"ok"}`.

Остановка: в терминале, где запущен контейнер, нажмите `Ctrl+C`.
