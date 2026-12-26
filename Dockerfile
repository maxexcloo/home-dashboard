# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM node:26.15.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY casita-night.svg casita.svg index.html ./
COPY src src
RUN npm run build

FROM python:3.15.3-alpine

ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY LICENSE serve.py ./
COPY example/memories memories
COPY --from=build /app/dist dist
USER 568:568
EXPOSE 8080
CMD ["python3", "serve.py"]
