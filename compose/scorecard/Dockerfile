FROM alpine:latest

# Install scorecard
RUN apk add --no-cache curl jq && \
    VERSION_TAG=$(curl -s https://api.github.com/repos/ossf/scorecard/releases/latest | jq -r '.tag_name') && \
    VERSION=${VERSION_TAG#v} && \
    OS=$(uname -s | tr '[:upper:]' '[:lower:]') && \
    ARCH=$(uname -m | sed -e 's/x86_64/amd64/' -e 's/aarch64/arm64/') && \
    curl -L "https://github.com/ossf/scorecard/releases/download/${VERSION_TAG}/scorecard_${VERSION}_${OS}_${ARCH}.tar.gz" -o scorecard.tar.gz && \
    tar -xzf scorecard.tar.gz -C /usr/local/bin scorecard && \
    chmod +x /usr/local/bin/scorecard && \
    rm scorecard.tar.gz

WORKDIR /app
# Copy entrypoint script to the container
COPY --chmod=755 ./entrypoint.sh /app/entrypoint.sh

# Set entrypoint
ENTRYPOINT ["/app/entrypoint.sh"]

EXPOSE 8080
