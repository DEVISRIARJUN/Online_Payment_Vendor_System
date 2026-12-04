#!/usr/bin/env bash
set -o errexit

if command -v npm >/dev/null 2>&1; then
  npm --prefix frontend install --include=dev
  npm --prefix frontend run build
fi

pip install --upgrade pip
pip install -r backend/requirements.txt

cd backend
python manage.py collectstatic --noinput
python manage.py migrate --noinput
python manage.py seed_demo --if-empty
