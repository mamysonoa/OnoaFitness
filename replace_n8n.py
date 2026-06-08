import os, json, urllib.request, ssl

# Allow unverified HTTPS if needed
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w"
URL = "https://n8n-5s3f.onrender.com/api/v1/workflows"

# 1. Fetch all current workflows
req_get = urllib.request.Request(URL, method="GET")
req_get.add_header("X-N8N-API-KEY", API_KEY)

try:
    with urllib.request.urlopen(req_get, timeout=30, context=ctx) as response:
        workflows = json.loads(response.read().decode()).get("data", [])
        
    # 2. Delete them all
    for wf in workflows:
        wf_id = wf.get("id")
        req_del = urllib.request.Request(f"{URL}/{wf_id}", method="DELETE")
        req_del.add_header("X-N8N-API-KEY", API_KEY)
        urllib.request.urlopen(req_del, timeout=30, context=ctx)
        print(f"Deleted old workflow {wf_id}")
except Exception as e:
    print(f"Error listing/deleting: {e}")

# 3. Push new ones
dir_path = "n8n-workflows"
for file in os.listdir(dir_path):
    if file.endswith(".json"):
        filepath = os.path.join(dir_path, file)
        with open(filepath, 'r') as f:
            data = json.load(f)
            
        req_post = urllib.request.Request(URL, method="POST")
        req_post.add_header("X-N8N-API-KEY", API_KEY)
        req_post.add_header("Content-Type", "application/json")
        
        try:
            with urllib.request.urlopen(req_post, data=json.dumps(data).encode('utf-8'), timeout=30, context=ctx) as response:
                result = json.loads(response.read().decode())
                print(f"✅ Uploaded {file} successfully (ID: {result.get('id')})")
        except Exception as e:
            print(f"❌ Failed to upload {file}: {e}")
