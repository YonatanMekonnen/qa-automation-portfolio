#!/usr/bin/env bash
# Runs the Selenium (Python) suite on Chrome in a booted Android emulator through Appium.
# Used by .github/workflows/mobile.yml; also works with a USB-connected phone (set BASE_URL to your computer's IP).
set -euo pipefail

adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb shell am set-debug-app --persistent com.android.chrome || true

# Appium downloads the ChromeDriver that matches the device's Chrome version.
nohup appium --allow-insecure=uiautomator2:chromedriver_autodownload > appium.log 2>&1 &
for _ in $(seq 1 30); do curl -fsS http://127.0.0.1:4723/status >/dev/null && break; sleep 2; done

cd selenium
python -m pytest --target=android \
  --base-url="${BASE_URL:-http://10.0.2.2:3000}" --api-url=http://localhost:3000 \
  --junitxml=../reports/appium-junit.xml \
  --html=../reports/appium/report.html --self-contained-html
