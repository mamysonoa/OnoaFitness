import json
import os

path = "n8n-workflows/01-admin-qr-generator.json"

with open(path, 'r') as f:
    data = json.load(f)

count = 0
for node in data.get('nodes', []):
    if node.get('type') == 'n8n-nodes-base.httpRequest':
        params = node.get('parameters', {})
        if 'options' in params:
            options = params['options']
            if 'neverError' in options:
                del options['neverError']
                options['response'] = {
                    'response': {
                        'neverError': True
                    }
                }
                count += 1

print(f"Updated {count} httpRequest nodes in {path}.")

with open(path, 'w') as f:
    json.dump(data, f, indent=2)
