import urllib.request
import json
import ssl

n8n_url = "https://n8n-5s3f.onrender.com/api/v1/workflows"
api_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w"

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request(n8n_url, headers={"X-N8N-API-KEY": api_key})
try:
    res = urllib.request.urlopen(req, context=ctx, timeout=30)
    data = json.loads(res.read().decode('utf-8'))
    print("N8N Active Workflows:")
    for wf in data.get('data', []):
        print(f"- {wf.get('name')} (ID: {wf.get('id')}, Active: {wf.get('active')})")
except Exception as e:
    print("Error querying n8n:", e)
    if hasattr(e, 'read'):
        print(e.read().decode('utf-8'))
