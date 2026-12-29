"""A rough check of the 50-line rule for functions (CLAUDE.md): prints every function or method in the given .ts
files that runs past 50 lines, from its first line to the closing brace at its own indent. Prints nothing when clean.
  python3 dev/fnlen.py $(git diff --name-only origin/main -- '*.ts')"""
import re
import sys

START = re.compile(r'^(\s*)(export )?(async )?(function \w+|(private |public |static )*(get )?\w+\(.*\)(: [^=]+)? \{$'
                   r'|const \w+ = \(.*=> \{$)')
for p in sys.argv[1:]:
    lines = open(p).read().split('\n')
    for i, line in enumerate(lines):
        m = START.match(line)
        if not m:
            continue
        ind = len(m.group(1))
        for j in range(i + 1, len(lines)):
            if lines[j].startswith(' ' * ind + '}') and (len(lines[j]) - len(lines[j].lstrip())) == ind:
                if j - i + 1 > 50:
                    print(p, i + 1, j - i + 1, line.strip()[:60])
                break
