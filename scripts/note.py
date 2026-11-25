#!/usr/bin/env python3
"""Usage: note.py "<Section heading>" "<line>"  -- appends a bullet under a PROGRESS.md section."""
import sys, re
sec, line = sys.argv[1], sys.argv[2]
p = open('PROGRESS.md').read()
m = re.search(rf'^## {re.escape(sec)}.*?\n', p, flags=re.M)
end = re.search(r'^## ', p[m.end():], flags=re.M)
pos = m.end() + (end.start() if end else len(p) - m.end())
block = p[m.end():pos].rstrip('\n')
p = p[:m.end()] + (block + '\n' if block.strip() else '') + f'- {line}\n\n' + p[pos:].lstrip('\n')
open('PROGRESS.md', 'w').write(p)
