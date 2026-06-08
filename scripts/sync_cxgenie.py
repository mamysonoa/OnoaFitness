import os
import json
import urllib.request
import urllib.error

CXGENIE_API_TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ3b3Jrc3BhY2VfaWQiOiI2YmQ1ODdkMS0xNGNiLTQ3MzQtOTczYy1jOWZhNDc1Y2ViZjYiLCJpYXQiOjE3NDQwODg5MjR9.UW3e1QNNu2_kKrkChUpuinRag441MdtOa_GdBweDj2c"
BASE_URL = "https://portal.cxgenie.ai/api/v1"

def fetch_from_cxgenie(endpoint):
    url = f"{BASE_URL}{endpoint}?workspace_token={CXGENIE_API_TOKEN}"
    try:
        req = urllib.request.Request(url, method="GET")
        req.add_header('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36')
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode())
    except urllib.error.HTTPError as e:
        print(f"Error fetching {endpoint}: {e.code} - {e.read().decode()}")
        return None
    except Exception as e:
        print(f"Error fetching {endpoint}: {e}")
        return None

if __name__ == "__main__":
    print("Fetching Bot Data...")
    bot_data = fetch_from_cxgenie("/bot-data/list")
    print("Bot Data:", json.dumps(bot_data, indent=2) if bot_data else "None")
    
    print("\nFetching Tickets...")
    tickets = fetch_from_cxgenie("/tickets/list")
    print("Tickets:", json.dumps(tickets, indent=2) if tickets else "None")
