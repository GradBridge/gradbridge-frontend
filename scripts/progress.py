#!/usr/bin/env python3
"""Usage: progress.py <task> <STATUS> <commit> <notes> [next-task]"""
import re, sys
task, status, commit, notes = sys.argv[1:5]
nxt = sys.argv[5] if len(sys.argv) > 5 else None
p = open('PROGRESS.md').read()
p = re.sub(rf'^\| {re.escape(task)} \| (.*?) \| .*$', lambda m: f'| {task} | {m.group(1)} | {status} | {commit} | {notes} |', p, flags=re.M)
if nxt:
    p = re.sub(r'Next task to start: .*', f'Next task to start: {nxt}', p)
open('PROGRESS.md', 'w').write(p)
