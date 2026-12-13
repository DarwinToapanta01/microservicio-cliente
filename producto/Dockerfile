FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir --only-binary :all: -r requirements.txt \
    && useradd --system --uid 10001 --no-create-home appuser \
    && mkdir -p /app/data \
    && chown -R appuser:appuser /app
COPY --chown=appuser:appuser main.py ./
COPY --chown=appuser:appuser config ./config
COPY --chown=appuser:appuser controllers ./controllers
COPY --chown=appuser:appuser models ./models
COPY --chown=appuser:appuser router ./router
COPY --chown=appuser:appuser schemas ./schemas
USER 10001
EXPOSE 3002
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3002"]
