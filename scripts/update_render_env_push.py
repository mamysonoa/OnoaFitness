import urllib.request
import json
import ssl

token = 'rnd_3Fc8A3SfEj0s7An1T0UtFQb97OrE'
service_id = 'srv-d7vjtknaqgkc739avfp0'
url = f'https://api.render.com/v1/services/{service_id}/env-vars'

ctx = ssl.create_default_context()

req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}'})
try:
    res = urllib.request.urlopen(req, context=ctx)
    data = json.loads(res.read().decode('utf-8'))
except Exception as e:
    print('Error fetching:', e)
    exit(1)

new_vars = []
found_external = False
for item in data:
    env_var = item.get('envVar', {})
    key = env_var.get('key')
    val = env_var.get('value', '')
    
    if not key or str(key).strip() == '':
        continue
        
    if key == 'NODE_FUNCTION_ALLOW_EXTERNAL':
        found_external = True
        if 'web-push' not in val and val != '*':
            val = f"{val},web-push" if val else "web-push"
    
    new_vars.append({"key": key, "value": val})

if not found_external:
    new_vars.append({"key": "NODE_FUNCTION_ALLOW_EXTERNAL", "value": "web-push"})

print(json.dumps(new_vars, indent=2))

put_req = urllib.request.Request(url, data=json.dumps(new_vars).encode('utf-8'), headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json', 'Accept': 'application/json'}, method='PUT')
try:
    put_res = urllib.request.urlopen(put_req, context=ctx)
    print("Success updating env vars:")
    print(put_res.read().decode('utf-8'))
except Exception as e:
    print('Error updating:', e)
    if hasattr(e, 'read'):
        print(e.read().decode('utf-8'))
