"""MDD wave and initiative files carry `hash:` = the first 8 hex digits of the sha256 of the file without its hash
line (doc 00). After editing one, rewrite its hash:  cd .mdd && python3 ../dev/mdd-rehash.py waves/<wave>.md ..."""
import hashlib
import re
import sys

for p in sys.argv[1:]:
    s = open(p).read()
    body = re.sub(r'^hash: .*\n', '', s, count=1, flags=re.M)
    h = hashlib.sha256(body.encode()).hexdigest()[:8]
    s = re.sub(r'^hash: .*$', 'hash: ' + h, s, count=1, flags=re.M)
    open(p, 'w').write(s)
    print(p, h)
