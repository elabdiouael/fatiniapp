#!/bin/bash
# construit, pousse sur la branche d'essai, attend les images
cd /home/user/essai && rm -rf dist captures && cp -r /home/user/lab/dist dist && git add -A && git commit -qm "Essai Chrome $(date +%H:%M)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git push -q 2>&1 | grep -v remote; S=$(git rev-parse HEAD)
for i in $(seq 1 70); do sleep 5; s=$(gh api "repos/elabdiouael/fatiniapp/actions/runs?per_page=4&head_sha=$S" --jq '.workflow_runs[0]|.status+" "+(.conclusion//"")' 2>/dev/null); case "$s" in completed*) break;; esac; done; echo "$s"; git pull -q --rebase; cat captures/journal-*.txt
