import os
import json
import urllib.request

API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w"
URL = "https://n8n-5s3f.onrender.com/api/v1/workflows"

dir_path = "n8n-workflows"
for file in os.listdir(dir_path):
    if file.endswith(".json"):
        filepath = os.path.join(dir_path, file)
        with open(filepath, 'r') as f:
            data = json.load(f)
        
        if "settings" not in data:
            data["settings"] = {}
            
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2)
            
        req = urllib.request.Request(URL, method="POST")
        req.add_header("X-N8N-API-KEY", API_KEY)
        req.add_header("Content-Type", "application/json")
        
        try:
            with urllib.request.urlopen(req, data=json.dumps(data).encode('utf-8')) as response:
                result = json.loads(response.read().decode())
                print(f"✅ Uploaded {file} successfully (ID: {result.get('id')})")
        except Exception as e:
            print(f"❌ Failed to upload {file}: {e}")
