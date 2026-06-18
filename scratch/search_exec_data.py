import urllib.request
import json
import ssl

token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NGE4MjIzOS05M2FhLTQwNmItYjFmNi05ZGYxMzI1YjEyNWYiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwianRpIjoiYzI5NWQ2MzktMzFlOS00NWFkLWExNDItM2E2NWQ1MDYwNzFiIiwiaWF0IjoxNzgwNjkxNjY2fQ.gtkbrZKUkN1Z_tEmrmv6j_nccQYOE3h3q46o8DaNn_w'
ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = 'https://n8n-5s3f.onrender.com/api/v1/executions?limit=25'
try:
    req = urllib.request.Request(url)
    req.add_header("X-N8N-API-KEY", token)
    res = urllib.request.urlopen(req, context=ctx)
    executions = json.loads(res.read().decode('utf-8')).get('data', [])
    for exe in executions:
        exe_id = exe.get('id')
        detail_url = f'https://n8n-5s3f.onrender.com/api/v1/executions/{exe_id}?includeData=true'
        req_det = urllib.request.Request(detail_url)
        req_det.add_header("X-N8N-API-KEY", token)
        try:
            res_det = urllib.request.urlopen(req_det, context=ctx)
            data = json.loads(res_det.read().decode('utf-8'))
            serialized = json.dumps(data)
            if "reoVw=" in serialized:
                print(f"Found 'reoVw=' in execution {exe_id}")
                data_details = data.get('data', {})
                result_data = data_details.get('resultData', {})
                run_data = result_data.get('runData', {})
                for node_name, runs in run_data.items():
                    for i, run in enumerate(runs):
                        output_data = run.get('data', {}).get('main', [[]])[0]
                        if output_data:
                            node_out = json.dumps(output_data[0])
                            if "reoVw=" in node_out:
                                print(f"  In node '{node_name}' run {i}")
                                json_obj = output_data[0].get('json', {})
                                for k, v in json_obj.items():
                                    if isinstance(v, str) and "reoVw=" in v:
                                        print(f"    Key '{k}' contains the string. Value length: {len(v)}. Value starts with: {v[:80]}...")
                                        # Print full value if it's short
                                        if len(v) < 500:
                                            print(f"    Full value: {v}")
        except Exception as e_det:
            print(f"Error fetching detail for {exe_id}:", e_det)
except Exception as e:
    print("Error:", e)
