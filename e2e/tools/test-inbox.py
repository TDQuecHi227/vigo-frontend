"""Read only messages addressed to a generated ViGo test alias in the configured inbox.

Output is consumed privately by the test process. Do not print it into reports:
verification codes and reset tokens are short-lived credentials.
"""
from email import message_from_bytes
from email.utils import getaddresses
import html
import imaplib
import json
from pathlib import Path
import re
import sys
import time
from urllib.parse import parse_qs, urlparse

cfg = {}
for line in Path(__file__).resolve().parents[4].joinpath('vigo-backend/.env').read_text(encoding='utf-8-sig').splitlines():
    key, sep, value = line.strip().partition('=')
    if sep and not key.startswith('#'):
        cfg[key] = value.strip().strip('"').strip("'")
sender = cfg['MAIL_USERNAME'].lower()
if cfg.get('MAIL_HOST') != 'smtp.gmail.com' or not sender.endswith('@gmail.com'):
    raise SystemExit('Unsupported dedicated test alias provider')

if sys.argv[1] == 'alias':
    suffix = sys.argv[2]
    if not re.fullmatch(r'[a-f0-9]{20,40}', suffix):
        raise SystemExit('Invalid fixture nonce')
    print(json.dumps({'email': sender.split('@')[0] + '+vigo-e2e-' + suffix + '@gmail.com'}))
    raise SystemExit(0)

target, kind = sys.argv[2], sys.argv[3]
if not re.fullmatch(re.escape(sender.split('@')[0]) + r'\+vigo-e2e-[a-f0-9]{20,40}@gmail\.com', target):
    raise SystemExit('Only generated test alias messages may be read')
connection = imaplib.IMAP4_SSL('imap.gmail.com', 993, timeout=15)
try:
    connection.login(sender, cfg['MAIL_PASSWORD'])
    connection.select('INBOX', readonly=True)
    deadline = time.monotonic() + (5 if kind == 'none' else 75)
    while True:
        connection.noop()
        _, matches = connection.search(None, 'TO', '"' + target + '"')
        for number in reversed(matches[0].split()[-15:]):
            _, values = connection.fetch(number, '(BODY.PEEK[])')
            payload = next((part[1] for part in values if isinstance(part, tuple)), None)
            if not payload:
                continue
            message = message_from_bytes(payload)
            if target not in [address.lower() for _, address in getaddresses(message.get_all('To', []))]:
                continue
            text = '\n'.join(part.get_payload(decode=True).decode(part.get_content_charset() or 'utf-8', errors='replace') for part in message.walk() if part.get_content_type() == 'text/plain' and part.get_payload(decode=True))
            if not text:
                text = html.unescape('\n'.join(part.get_payload(decode=True).decode('utf-8', errors='replace') for part in message.walk() if part.get_content_type() == 'text/html' and part.get_payload(decode=True)))
                links = re.findall(r'href=["\']([^"\']+)', text)
                text = re.sub('<[^>]+>', ' ', text) + '\n' + '\n'.join(links)
            codes = re.findall(r'(?<![A-Za-z0-9])\d{6}(?![A-Za-z0-9])', text)
            if kind == 'verify' and codes:
                print(json.dumps({'found': True, 'code': codes[0]}))
                raise SystemExit(0)
            if kind in ('reset', 'invite'):
                for url in re.findall(r'https?://[^\s<>"\']+', html.unescape(text)):
                    parsed = urlparse(url)
                    token = parse_qs(parsed.fragment).get('token') or parse_qs(parsed.query).get('token')
                    if token and 'reset-password' in parsed.path:
                        if kind == 'reset':
                            print(json.dumps({'found': True, 'token': token[0], 'path': parsed.path}))
                            raise SystemExit(0)
                    if kind == 'invite' and token and 'join-trip' in parsed.path:
                        print(json.dumps({'found': True, 'token': token[0], 'path': parsed.path}))
                        raise SystemExit(0)
            if kind == 'none':
                print(json.dumps({'found': True}))
                raise SystemExit(0)
        if time.monotonic() >= deadline:
            print(json.dumps({'found': False}))
            break
        time.sleep(3)
finally:
    try:
        connection.logout()
    except Exception:
        pass
