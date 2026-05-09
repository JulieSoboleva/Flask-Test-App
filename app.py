import os
import sys
import platform
from getpass import getuser
from socket import gethostname

from flask import Flask, jsonify

app = Flask(__name__)


@app.route("/")
def index():
    return "Hello from Docker\n"


@app.route("/health")
def health():
    return jsonify(status="ok")


@app.route("/info")
def info():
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
    if b == 0:
        return jsonify(error="Деление на ноль невозможно"), 400
    return jsonify(result=a / b)


@app.route("/subtract/<int:a>/<int:b>")
def subtract(a, b):
    return jsonify(result=a - b)


@app.route("/add/<int:a>/<int:b>")
def add(a, b):
    return jsonify(result=a + b)


@app.route("/multiply/<int:a>/<int:b>")
def multiply(a, b):
    return jsonify(result=a * b)


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
