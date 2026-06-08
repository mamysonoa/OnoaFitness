#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import urllib.request
import json
import ssl
import time
import os
import subprocess
import base64

apikey = 'OnoaSecureKey2026!'
base_url = 'https://onoa-whatsapp-api.onrender.com'
instance_name = 'OnoaBot'
qr_filename = 'whatsapp_qr.png'

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

def get_status():
    try:
        req = urllib.request.Request(f"{base_url}/instance/connectionState/{instance_name}", headers={"apikey": apikey})
        res = urllib.request.urlopen(req, context=ctx, timeout=10)
        data = json.loads(res.read().decode('utf-8'))
        return data.get('instance', {}).get('state')
    except Exception:
        return None

def get_qr():
    try:
        req = urllib.request.Request(f"{base_url}/instance/connect/{instance_name}", headers={"apikey": apikey})
        res = urllib.request.urlopen(req, context=ctx, timeout=10)
        data = json.loads(res.read().decode('utf-8'))
        return data.get('base64')
    except Exception as e:
        print("Erreur de récupération du QR Code:", e)
        return None

def main():
    print("=====================================================================")
    print("🟢 ONOA FITNESS - CONNEXION WHATSAPP (EVOLUTION API)")
    print("=====================================================================")
    
    # 1. Vérifier le statut initial
    print("Vérification du statut de l'instance...")
    status = get_status()
    print(f"Statut actuel : {status}")
    
    if status == 'open':
        print("\n✅ WhatsApp est DÉJÀ connecté avec succès !")
        print("Aucune action n'est requise.")
        return
        
    print("\n--- INSTRUCTIONS DE CONNEXION ---")
    print("1. Ouvrez l'application WhatsApp sur votre téléphone.")
    print("2. Allez dans Réglages / Paramètres.")
    print("3. Sélectionnez 'Appareils connectés' (Linked Devices).")
    print("4. Appuyez sur 'Connecter un appareil' (Link a Device).")
    print("5. Scannez le QR Code qui va s'ouvrir sur votre écran.")
    print("---------------------------------")
    
    opened = False
    
    try:
        while True:
            # Re-vérifier l'état
            status = get_status()
            if status == 'open':
                print("\n🎉 Connexion établie avec succès ! Votre bot est en ligne.")
                break
                
            # Récupérer le QR code
            print("Génération/Mise à jour du QR Code...")
            base64_str = get_qr()
            
            if base64_str:
                if base64_str.startswith("data:image/png;base64,"):
                    base64_str = base64_str.split(",")[1]
                
                qr_data = base64.b64decode(base64_str)
                
                # Écrire le fichier localement
                with open(qr_filename, "wb") as f:
                    f.write(qr_data)
                
                # Ouvrir le fichier la première fois
                if not opened:
                    print(f"Overture de l'image '{qr_filename}'...")
                    if os.name == 'posix':  # macOS ou Linux
                        subprocess.run(["open", qr_filename] if os.uname().sysname == 'Darwin' else ["xdg-open", qr_filename], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    opened = True
                else:
                    print("Image mise à jour sur votre disque. Preview la recharge automatiquement.")
            else:
                print("Le serveur génère le QR Code, attente de 5 secondes...")
                
            time.sleep(15)
            
    except KeyboardInterrupt:
        print("\n👋 Processus interrompu par l'utilisateur.")
        
    finally:
        # Nettoyage
        if os.path.exists(qr_filename):
            try:
                os.remove(qr_filename)
                print(f"Nettoyage: Image temporaire '{qr_filename}' supprimée.")
            except Exception:
                pass

if __name__ == '__main__':
    main()
