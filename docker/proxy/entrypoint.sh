#!/bin/sh

set -e

CERT_DIR=/etc/nginx/certs

if [ -f "$CERT_DIR/cert.pem" ] && [ -f "$CERT_DIR/key.pem" ]; then
    echo "Certificates found in $CERT_DIR, enabling SSL..."
    export SSL_CERT=1
else
    echo "No certificates found, generating self-signed certificate..."

    mkdir -p "$CERT_DIR"

    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout "$CERT_DIR/key.pem" \
        -out "$CERT_DIR/cert.pem" \
        -subj "/C=US/ST=State/L=City/O=Acampatopia/CN=localhost" \
        2>/dev/null

    echo "Self-signed certificate generated successfully!"
    export SSL_CERT=1
fi

echo "Starting nginx..."
nginx -g 'daemon off;'
