import os, json

descriptions = {
    "01-admin-qr-generator.json": "Génère le QR Code pour connecter l'instance WhatsApp de l'entreprise via Evolution API.",
    "02-master-whatsapp-router.json": "Reçoit tous les messages WhatsApp. Si c'est un code ONOA-XYZ, il valide le compte. Sinon, il envoie un message d'erreur.",
    "03-cxgenie-auth.json": "Webhook appelé par CxGenie pour vérifier si le client est bien authentifié dans Supabase.",
    "04-cxgenie-lead-sync.json": "Webhook appelé par CxGenie lorsqu'un nouveau prospect laisse son numéro. Enregistre ce lead dans Supabase.",
    "05-cxgenie-escalation.json": "Webhook appelé par CxGenie quand l'IA ne sait pas répondre. Envoie une alerte WhatsApp à l'assistante."
}

dir_path = "n8n-workflows"
for file in os.listdir(dir_path):
    if file.endswith(".json") and file in descriptions:
        filepath = os.path.join(dir_path, file)
        with open(filepath, "r") as f:
            data = json.load(f)
            
        data["nodes"] = [n for n in data["nodes"] if n["type"] != "n8n-nodes-base.stickyNote"]
            
        sticky_note = {
          "parameters": {
            "content": f"## 📝 Rôle de ce Workflow\n\n{descriptions[file]}",
            "height": 200,
            "width": 350,
            "color": 6
          },
          "name": "Sticky Note",
          "type": "n8n-nodes-base.stickyNote",
          "typeVersion": 1,
          "position": [
            0,
            0
          ]
        }
        data["nodes"].append(sticky_note)
        
        if file == "02-master-whatsapp-router.json":
            error_node = {
              "parameters": {
                "method": "POST",
                "url": "https://onoa-whatsapp-api.onrender.com/message/sendText/OnoaBot",
                "sendHeaders": True,
                "headerParameters": {
                  "parameters": [
                    {
                      "name": "apikey",
                      "value": "OnoaSecureKey2026!"
                    }
                  ]
                },
                "sendBody": True,
                "bodyParameters": {
                  "parameters": [
                    {
                      "name": "number",
                      "value": "={{ $json.number }}"
                    },
                    {
                      "name": "text",
                      "value": "⚠️ Code non reconnu. Ce numéro est réservé à la connexion automatique à l'application ONOA.\n\n👉 *Pour vous connecter* : Veuillez retourner sur l'application ONOA et cliquer sur le bouton vert pour m'envoyer le code secret.\n\n💬 *Pour discuter avec nous* : Posez simplement vos questions à notre Assistante Virtuelle sur le site !"
                    }
                  ]
                },
                "options": {}
              },
              "name": "Send Error Reply",
              "type": "n8n-nodes-base.httpRequest",
              "typeVersion": 4.1,
              "position": [
                900,
                400
              ],
              "notes": "Si faux : Prévient l'utilisateur sur WhatsApp",
              "notesInFlow": True
            }
            
            data["nodes"] = [n for n in data["nodes"] if n["name"] != "Send Error Reply"]
            data["nodes"].append(error_node)
            
            if "Is Auth Code ?" in data.get("connections", {}):
                main_conns = data["connections"]["Is Auth Code ?"].get("main", [])
                if len(main_conns) == 2:
                    main_conns[1] = [{"node": "Send Error Reply", "type": "main", "index": 0}]
                data["connections"]["Is Auth Code ?"]["main"] = main_conns
                
        with open(filepath, "w") as f:
            json.dump(data, f, indent=2)

print("Sticky notes and False branch added.")
