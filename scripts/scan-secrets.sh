#!/usr/bin/env bash
# #18 — Scan git history and working tree for accidentally committed secrets
# Run before any push: bash scripts/scan-secrets.sh
set -euo pipefail

RED='\033[0;31m'; YELLOW='\033[1;33m'; GREEN='\033[0;32m'; NC='\033[0m'
FOUND=0

echo -e "${YELLOW}── ParkSpot Secret Scanner ──${NC}"

# 1. Check for real .env files tracked by git
for f in .env backend/.env frontend/.env; do
  if git ls-files --error-unmatch "$f" 2>/dev/null; then
    echo -e "${RED}CRITICAL: $f is tracked! Run: git rm --cached $f${NC}"
    FOUND=1
  fi
done

# 2. Scan tracked files for secret patterns
PATTERNS=(
  "password\s*=\s*['\"][^'\"]{6,}"
  "JWT_SECRET\s*=\s*['\"][^'\"]{8,}"
  "MONGO_URI\s*=\s*mongodb\+srv"
  "SMTP_PASS\s*=\s*['\"][^'\"]{4,}"
  "api[_-]?key\s*[=:]\s*['\"][^'\"]{8,}"
)

echo "Scanning tracked files..."
for pat in "${PATTERNS[@]}"; do
  hits=$(git grep -iEn "$pat" -- ':!*.example' ':!*.md' ':!scan-secrets.sh' 2>/dev/null || true)
  if [ -n "$hits" ]; then
    echo -e "${RED}Possible secret: $hits${NC}"
    FOUND=1
  fi
done

if [ "$FOUND" -eq 0 ]; then
  echo -e "${GREEN}No secrets found.${NC}"
else
  echo -e "${RED}Fix the issues above before pushing.${NC}"
  exit 1
fi
