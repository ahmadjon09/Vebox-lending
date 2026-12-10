# Optional: only needed if you deploy as a Docker Space or run it anywhere else.
FROM python:3.11-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd -m -u 1000 app && chown -R app:app /app
USER app
EXPOSE 7860
CMD ["python", "app.py"]
