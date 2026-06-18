import urllib.request
import json
import ssl

token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = 'https://n8n-5s3f.onrender.com/api/v1/executions/4104?includeData=true'
req = urllib.request.Request(url)
req.add_header("X-N8N-API-KEY", token)

try:
    res = urllib.request.urlopen(req, context=ctx)
    data = json.loads(res.read().decode('utf-8'))
    
    # Check data for errors
    data_details = data.get('data', {})
    result_data = data_details.get('resultData', {})
    run_data = result_data.get('runData', {})
    
    # Let's find Get Connect QR Code node and print its full output data keys
    get_qr_node = run_data.get('Get Connect QR Code', [{}])[0]
    output_data = get_qr_node.get('data', {}).get('main', [[]])[0]
    if output_data:
        json_obj = output_data[0].get('json', {})
        print("Keys returned by Get Connect QR Code:")
        for k, v in json_obj.items():
            if isinstance(v, str):
                print(f"  {k} (string, length={len(v)}): {v[:100]}...")
            else:
                print(f"  {k} ({type(v).__name__}): {v}")
        
except Exception as e:
    print('Error:', e)
    if hasattr(e, 'read'): print(e.read().decode('utf-8'))
