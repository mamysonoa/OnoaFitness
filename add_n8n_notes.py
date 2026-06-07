import os, json

node_notes = {
    "Evolution API Webhook": "Reçoit les messages entrants depuis WhatsApp",
    "Extract Message Data": "Filtre les appels/statuts et extrait le texte + numéro",
    "Is Auth Code ?": "Vrai si ONOA-XYZ. Faux = Ignorer (Pas de Chatbot WhatsApp)",
    "Validate in Supabase": "Valide le code dans la table whatsapp_verification_codes",
    "Send Welcome Reply": "Envoie le message de succès à l'utilisateur",
    "Webhook": "Reçoit les données",
    "Format Number": "Nettoie le numéro (ajout +225 etc.)",
    "Upsert Profile": "Enregistre ou met à jour le prospect dans la base",
    "Check User Auth": "Cherche si l'utilisateur est déjà inscrit dans Supabase",
    "Send Escalation via Evolution": "Envoie une alerte à l'assistante humaine sur son numéro"
}

dir_path = "n8n-workflows"
for file in os.listdir(dir_path):
    if file.endswith(".json"):
        filepath = os.path.join(dir_path, file)
        with open(filepath, "r") as f:
            data = json.load(f)
            
        for node in data.get("nodes", []):
            if node["name"] in node_notes:
                node["notes"] = node_notes[node["name"]]
                node["notesInFlow"] = True
                
        with open(filepath, "w") as f:
            json.dump(data, f, indent=2)

print("Notes added.")
