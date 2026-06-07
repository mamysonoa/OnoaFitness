import os, json

supabase_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImloenZncmpxeXl1ZnJqdHNpcHJiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTcwOTEwMCwiZXhwIjoyMDk1Mjg1MTAwfQ.xVlX1xGxvRNi5sYuVK6HZjfzN7_wSdx4G6zdltRN6yQ"
cxgenie_key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ3b3Jrc3BhY2VfaWQiOiI2YmQ1ODdkMS0xNGNiLTQ3MzQtOTczYy1jOWZhNDc1Y2ViZjYiLCJpYXQiOjE3NDQwODg5MjR9.UW3e1QNNu2_kKrkChUpuinRag441MdtOa_GdBweDj2c"

dir_path = "n8n-workflows"
for file in os.listdir(dir_path):
    if file.endswith(".json"):
        filepath = os.path.join(dir_path, file)
        with open(filepath, "r") as f:
            content = f.read()
        
        content = content.replace("VOTRE_SUPABASE_SERVICE_ROLE_KEY", supabase_key)
        content = content.replace("VOTRE_CXGENIE_API_KEY_ICI", cxgenie_key)
        
        data = json.loads(content)
        
        if file == "02-master-whatsapp-router.json":
            data["nodes"] = [n for n in data["nodes"] if n["name"] != "Forward to CxGenie (Make)"]
            if "Is Auth Code ?" in data.get("connections", {}):
                if "main" in data["connections"]["Is Auth Code ?"]:
                    branches = data["connections"]["Is Auth Code ?"]["main"]
                    new_branches = []
                    for branch in branches:
                        new_branch = [conn for conn in branch if conn.get("node") != "Forward to CxGenie (Make)"]
                        new_branches.append(new_branch)
                    data["connections"]["Is Auth Code ?"]["main"] = new_branches
                    
        with open(filepath, "w") as f:
            json.dump(data, f, indent=2)

print("✅ Clés mises à jour et lien Make supprimé")
