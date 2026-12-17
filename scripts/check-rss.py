"""Validate the public RSS contract in CI and after deployment."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET


def validate(source):
    root = ET.parse(source).getroot()
    if root.tag != 'rss' or root.get('version') != '2.0' or len(root.findall('channel')) != 1:
        raise ValueError('Expected RSS 2.0 with one channel')
    channel = root.find('channel')
    for element in [channel, *channel.findall('item')]:
        for field in ('title', 'description', 'link'):
            if not element.findtext(field, '').strip():
                raise ValueError(f'Missing {element.tag}/{field}')
    seen = set()
    for item in channel.findall('item'):
        link = item.findtext('link')
        if link in seen or item.findtext('guid') != link:
            raise ValueError(f'Invalid or repeated item identifier {link}')
        seen.add(link)
    print(f'Valid RSS with {len(seen)} items')


if __name__ == '__main__':
    validate(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('apps/archive/dist/rss.xml'))
