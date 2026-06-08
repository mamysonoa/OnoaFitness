import os, json, urllib.request, ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w"
URL = "https://n8n-5s3f.onrender.com/api/v1/workflows"

req_get = urllib.request.Request(URL, method="GET")
req_get.add_header("X-N8N-API-KEY", API_KEY)

try:
    with urllib.request.urlopen(req_get, context=ctx) as response:
        workflows = json.loads(response.read().decode()).get("data", [])
        
    for wf in workflows:
        wf_id = wf.get("id")
        wf_name = wf.get("name")
        
        # Make it active
        req_act = urllib.request.Request(f"{URL}/{wf_id}/activate", method="POST")
        req_act.add_header("X-N8N-API-KEY", API_KEY)
        req_act.add_header("Content-Type", "application/json")
        try:
            urllib.request.urlopen(req_act, data=b"{}", context=ctx)
            print(f"✅ Activated workflow {wf_name} (ID: {wf_id})")
        except Exception as e:
            print(f"❌ Failed to activate {wf_name}: {e}")
            
except Exception as e:
    print(f"Error fetching workflows: {e}")
