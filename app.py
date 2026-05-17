import json
import os
import sys
import time
import platform
import requests
from getpass import getuser
from socket import gethostname
from datetime import datetime
from flask import Flask, jsonify, request

LOKI_URL = "http://195.24.71.148:3100/loki/api/v1/push"
LOKI_SERVICE = "flask-compose"

app = Flask(__name__)


def send_log_to_loki(message, source="backend", level="INFO"):
    """Отправка лога в Grafana Loki (единый service для одного Dashboard)."""
    timestamp = int(time.time() * 1000000000)
    payload = {
        "streams": [
            {
                "stream": {
                    "service": LOKI_SERVICE,
                    "source": source,
                    "level": level,
                },
                "values": [[str(timestamp), message]],
            }
        ]
    }
    try:
        response = requests.post(LOKI_URL, json=payload, timeout=5)
        if response.status_code == 204:
            print(f"[{source}] {level}: {message}")
            return True
        print(f"Ошибка Loki: {response.status_code} {response.text}")
    except Exception as e:
        print(f"Ошибка Loki: {e}")
    return False


def _parse_json_body():
    """Разбор JSON-тела запроса (в т.ч. если get_json не сработал из-за прокси)."""
    data = request.get_json(silent=True)
    if data:
        return data
    if request.data:
        try:
            return json.loads(request.data)
        except json.JSONDecodeError:
            pass
    return {}


@app.route("/log", methods=["POST"])
def client_log():
    """Приём логов с фронтенда и отправка в Loki."""
    data = _parse_json_body()
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify(error="Поле message обязательно"), 400

    level = (data.get("level") or "INFO").upper()
    if level not in ("DEBUG", "INFO", "WARN", "ERROR"):
        level = "INFO"

    ok = send_log_to_loki(message, source="frontend", level=level)
    return jsonify(ok=ok, message=message, source="frontend", level=level)


@app.route("/")
def index():
    """Главная страница"""
    send_log_to_loki("Была запрошена главная страница", source="backend", level="INFO")
    return jsonify({
        'message': 'Приложение успешно запущено в Docker контейнере',
        'timestamp': datetime.now().isoformat(),
        'hostname': gethostname(),
        'username': getuser(),
        'environment': dict(os.environ),
        'platform': platform.platform(),
        'python_version': platform.python_version()
    })


@app.route("/health")
def health():
    """Проверка здоровья приложения"""
    send_log_to_loki("Был запрошен health", source="backend", level="INFO")
    return jsonify({
        'status': 'ok',
        'timestamp': datetime.now().isoformat()
    })


@app.route("/info")
def info():
    """Информация о системе"""
    send_log_to_loki("Был запрошен info", source="backend", level="INFO")
    return jsonify(
        name="Flask Test App",
        version="1.0.0",
        description="A simple Flask application",
        python_version=platform.python_version(),
        platform=platform.platform(),
        architecture=platform.architecture(),
        processor=platform.processor(),
        hostname=gethostname(),
        working_directory=os.getcwd(),
        environment=dict(os.environ),
        command=sys.argv,
        username=getuser()
    )


@app.route("/divide/<int:a>/<int:b>")
def divide(a, b):
    """Деление двух чисел"""
    send_log_to_loki(f"Деление: {a} / {b}", source="backend", level="INFO")
    if b == 0:
        send_log_to_loki(f"Деление на ноль: {a} / {b}", source="backend", level="WARN")
        return jsonify(error="Деление на ноль невозможно"), 400
    return jsonify(result=a / b)


@app.route("/subtract/<int:a>/<int:b>")
def subtract(a, b):
    """Вычитание двух чисел"""
    send_log_to_loki(f"Вычитание: {a} - {b}", source="backend", level="INFO")
    return jsonify(result=a - b)


@app.route("/add/<int:a>/<int:b>")
def add(a, b):
    """Сложение двух чисел"""
    send_log_to_loki(f"Сложение: {a} + {b}", source="backend", level="INFO")
    return jsonify(result=a + b)


@app.route("/multiply/<int:a>/<int:b>")
def multiply(a, b):
    """Умножение двух чисел"""
    send_log_to_loki(f"Умножение: {a} * {b}", source="backend", level="INFO")
    return jsonify(result=a * b)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
