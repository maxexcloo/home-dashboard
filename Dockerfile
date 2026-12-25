# syntax=docker/dockerfile:1
FROM python:3.15.3-alpine

ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY LICENSE casita-night.svg casita.svg index.html serve.py ./
COPY example/memories memories
COPY src src
USER 568:568
EXPOSE 8080
CMD ["python3", "serve.py"]
