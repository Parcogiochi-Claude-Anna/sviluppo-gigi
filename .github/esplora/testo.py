# Prova temporanea: i PDF contengono testo leggibile senza OCR? Salva solo statistiche e un piccolo campione.
import json, re, subprocess, urllib.request

flyers = json.load(open('gigi-spesa-smart/data/flyers-live.json'))
price = re.compile(r'\d{1,3}\s?[,.]\s?\d{2}')
report = []
for flyer in flyers:
    url = flyer['url']
    if '.pdf' not in url:
        continue
    item = {'chain': flyer['chain'], 'format': flyer.get('format')}
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'spesa-smart-esplora'})
        open('/tmp/f.pdf', 'wb').write(urllib.request.urlopen(req, timeout=60).read())
        text = subprocess.run(['pdftotext', '-layout', '/tmp/f.pdf', '-'], capture_output=True, text=True, check=True).stdout
        pages = text.split('\f')[:-1]
        item['pages'] = len(pages)
        item['chars_per_page'] = [len(p.strip()) for p in pages]
        item['prices_per_page'] = [len(price.findall(p)) for p in pages]
        best = max(range(len(pages)), key=lambda i: len(price.findall(pages[i])))
        item['sample_page'] = best + 1
        item['sample'] = [line.rstrip()[:160] for line in pages[best].splitlines() if line.strip()][:30]
    except Exception as error:
        item['error'] = str(error)
    report.append(item)
json.dump(report, open('.github/esplora/testo.json', 'w'), ensure_ascii=False, indent=1)
