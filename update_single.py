import urllib.request, json, ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w"
URL = "https://n8n-5s3f.onrender.com/api/v1/workflows/R1rnO95rkE0vmE0q"

with open("n8n-workflows/04-cxgenie-unified-events.json", "r") as f:
    data = json.load(f)

req_put = urllib.request.Request(URL, method="PUT")
req_put.add_header("X-N8N-API-KEY", API_KEY)
req_put.add_header("Content-Type", "application/json")

try:
    with urllib.request.urlopen(req_put, data=json.dumps(data).encode('utf-8'), context=ctx) as response:
        result = json.loads(response.read().decode())
        print("Updated workflow:", result.get("id"))
except Exception as e:
    print("Error:", e)
    if hasattr(e, 'read'):
        print(e.read().decode())
