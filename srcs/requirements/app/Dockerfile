FROM python:3.11-slim

EXPOSE 80

WORKDIR /app

COPY src/ ./
RUN pip install --no-cache-dir -r requirements.txt

# Certs
COPY certs/app.crt /etc/ssl/app.crt
COPY certs/app.key /etc/ssl/app.key
COPY certs/caPapata.crt /etc/ssl/certs/caPapata.crt
RUN update-ca-certificates
RUN cat /etc/ssl/certs/caPapata.crt >> /usr/local/lib/python3.11/site-packages/certifi/cacert.pem

CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "443", "--ssl-keyfile", "/etc/ssl/app.key", "--ssl-certfile", "/etc/ssl/app.crt"]
