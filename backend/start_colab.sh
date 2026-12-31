#!/usr/bin/env bash
set -Eeuo pipefail

# Rainbow AI Colab reboot launcher. Override paths with environment variables if needed.
ROOT="${RAINBOW_ROOT:-/content}"
MODEL="${RAINBOW_MODEL_PATH:-$ROOT/models/Rainbow-AI-12B-Unified.Q4_K_M.gguf}"
LLAMA_BIN="${LLAMA_SERVER_BIN:-$ROOT/llama-prebuilt/cuda-12.8/llama-server}"
LLAMA_LIB="${LLAMA_LIB_DIR:-$ROOT/llama-prebuilt/cuda-12.8}"
REPO_DIR="$ROOT/Rainbow_AI"
if [[ ! -d "$REPO_DIR/.git" ]]; then
  git clone --depth 1 https://github.com/Rainbowlord16/Rainbow_AI.git "$REPO_DIR"
else
  git -C "$REPO_DIR" pull --ff-only
fi
python -m pip install -q -r "$REPO_DIR/backend/requirements.txt"
if ! command -v tesseract >/dev/null 2>&1; then
  apt-get update -qq && apt-get install -y -qq tesseract-ocr
fi
API_FILE="${RAINBOW_API_FILE:-$REPO_DIR/backend/rainbow_fastapi.py}"
API_LOG="$ROOT/rainbow_fastapi.log"
LLAMA_LOG="$ROOT/llama_server.log"
TUNNEL_LOG="$ROOT/cloudflared.log"
PUBLIC_GATEWAY="${RAINBOW_PUBLIC_GATEWAY_URL:-https://holy-mode-e139.herish-kondeti.workers.dev}"
UPDATE_TOKEN="${RAINBOW_BACKEND_UPDATE_TOKEN:-}"
BACKEND_SHARED_SECRET="${RAINBOW_BACKEND_SHARED_SECRET:-}"

if [[ -z "$UPDATE_TOKEN" ]]; then
  echo "ERROR: Set Colab secret RAINBOW_BACKEND_UPDATE_TOKEN before starting the backend."
  exit 6
fi
if [[ "${#BACKEND_SHARED_SECRET}" -lt 32 ]]; then
  echo "ERROR: Set Colab secret RAINBOW_BACKEND_SHARED_SECRET (at least 32 characters) before starting the backend."
  exit 6
fi
export RAINBOW_BACKEND_SHARED_SECRET="$BACKEND_SHARED_SECRET"
unset BACKEND_SHARED_SECRET

if [[ ! -f "$MODEL" ]]; then echo "ERROR: GGUF model not found: $MODEL"; exit 2; fi
if [[ ! -x "$LLAMA_BIN" ]]; then echo "ERROR: llama-server not executable: $LLAMA_BIN"; exit 2; fi
if [[ ! -f "$API_FILE" ]]; then echo "ERROR: FastAPI file not found: $API_FILE"; exit 2; fi

export LD_LIBRARY_PATH="$LLAMA_LIB:/usr/local/cuda/lib64:/usr/local/cuda/compat:${LD_LIBRARY_PATH:-}"
export LLAMA_COMPLETION_URL="http://127.0.0.1:8081/completion"
export RAINBOW_ALLOWED_ORIGINS="${RAINBOW_ALLOWED_ORIGINS:-https://rainbow-ai.pages.dev,https://rainbowlord16.github.io,http://localhost:5500,http://127.0.0.1:5500}"

LLAMA_CONFIG="$MODEL|$LLAMA_BIN|${RAINBOW_GPU_LAYERS:-99}|${RAINBOW_CONTEXT_SIZE:-4096}"
SAVED_LLAMA_CONFIG="$ROOT/llama_server.config"
if ! curl -fsS http://127.0.0.1:8081/health >/dev/null 2>&1 || [[ ! -f "$SAVED_LLAMA_CONFIG" ]] || [[ "$(cat "$SAVED_LLAMA_CONFIG")" != "$LLAMA_CONFIG" ]]; then
  pkill -f "$LLAMA_BIN" 2>/dev/null || true
  nohup "$LLAMA_BIN" -m "$MODEL" -ngl "${RAINBOW_GPU_LAYERS:-99}" --host 127.0.0.1 --port 8081 -c "${RAINBOW_CONTEXT_SIZE:-4096}" >"$LLAMA_LOG" 2>&1 &
  echo $! > "$ROOT/llama_server.pid"
  echo "Waiting for llama.cpp..."
  for i in $(seq 1 180); do
    if curl -fsS http://127.0.0.1:8081/health >/dev/null 2>&1; then break; fi
    sleep 2
  done
  curl -fsS http://127.0.0.1:8081/health >/dev/null || { echo "ERROR: llama-server did not become healthy. See $LLAMA_LOG"; exit 3; }
  printf '%s' "$LLAMA_CONFIG" > "$SAVED_LLAMA_CONFIG"
fi

pkill -f "uvicorn rainbow_fastapi:app" 2>/dev/null || true
cd "$(dirname "$API_FILE")"
nohup python -m uvicorn rainbow_fastapi:app --host 0.0.0.0 --port 8000 >"$API_LOG" 2>&1 &
echo $! > "$ROOT/rainbow_fastapi.pid"
for i in $(seq 1 40); do
  if curl -fsS http://127.0.0.1:8000/health >/dev/null 2>&1; then break; fi
  sleep 1
done
curl -fsS http://127.0.0.1:8000/health | python -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if d.get("status")=="ok" and d.get("model_server") is True else 1)' || { echo "ERROR: FastAPI or llama.cpp is degraded. See $API_LOG and $LLAMA_LOG"; exit 4; }

if ! command -v cloudflared >/dev/null 2>&1; then
  curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o "$ROOT/cloudflared"
  chmod +x "$ROOT/cloudflared"
  export PATH="$ROOT:$PATH"
fi
pkill -f "cloudflared tunnel --url http://127.0.0.1:8000" 2>/dev/null || true
nohup cloudflared tunnel --url http://127.0.0.1:8000 --no-autoupdate >"$TUNNEL_LOG" 2>&1 &
echo $! > "$ROOT/cloudflared.pid"

echo "Waiting for Cloudflare quick tunnel URL..."
URL=""
for i in $(seq 1 60); do
  URL="$(grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$TUNNEL_LOG" | head -n1 || true)"
  [[ -n "$URL" ]] && break
  sleep 1
done
if [[ -z "$URL" ]]; then echo "ERROR: Tunnel URL not detected. See $TUNNEL_LOG"; exit 5; fi
echo "$URL" > "$ROOT/rainbow_gateway_url.txt"

echo "Updating stable Rainbow AI gateway..."
curl -fsS -X PUT "$PUBLIC_GATEWAY/_admin/backend-url" \
  -H "Authorization: Bearer $UPDATE_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary "{\"url\":\"$URL\"}" \
  || { echo "ERROR: Stable gateway update failed. Check RAINBOW_BACKEND_UPDATE_TOKEN and Worker KV binding."; exit 7; }
echo
echo "RAINBOW_GATEWAY_URL=$PUBLIC_GATEWAY"
echo "COLAB_QUICK_TUNNEL_URL=$URL"
echo "HEALTH_URL=$URL/health"
echo "FASTAPI_URL=$URL/call/predict"
echo "Gateway URL is written to $ROOT/rainbow_gateway_url.txt"
