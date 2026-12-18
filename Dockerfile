FROM python:3.12-alpine
WORKDIR /app
COPY server.py .
COPY public public
RUN mkdir /data && chown 1000:1000 /data
ENV DATA_DIR=/data
USER 1000:1000
CMD ["python", "-B", "server.py"]
