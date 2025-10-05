FROM alpine:latest

# Install Cosign and jq
RUN apk add --no-cache curl jq && \
    ARCH=$(uname -m | sed -e 's/aarch64/arm64/' -e 's/x86_64/amd64/') && \
    curl -L "https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-${ARCH}" -o /usr/local/bin/cosign && \
    chmod +x /usr/local/bin/cosign

WORKDIR /app
COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
