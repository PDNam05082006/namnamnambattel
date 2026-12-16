@echo off
cd /d "%~dp0"
echo Starting VocabBattle server on http://localhost:8765 ...
start "" "http://localhost:8765"
python server.py --port 8765
pause
