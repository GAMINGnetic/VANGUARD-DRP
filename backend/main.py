import os
import base64
import requests
import sqlite3
import json
import whois
from urllib.parse import urlparse
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Vanguard DRP API", version="1.4.2")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ScanRequest(BaseModel):
    url: str

VT_API_KEY = "0bd2f746d8d62775404bc7a3c3e658982a6594561c82d4e942ba9347c1744d19"

def init_db():
    conn = sqlite3.connect("vanguard_cache.db")
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS scans (
            url TEXT PRIMARY KEY,
            result_json TEXT,
            timestamp DATETIME
        )
    ''')
    conn.commit()
    conn.close()

init_db()

@app.post("/api/scan")
def execute_scan(request: ScanRequest):
    target_url = request.url.strip()
    
    if not target_url:
        raise HTTPException(status_code=400, detail="URL cannot be empty.")
        
    if not target_url.startswith("http://") and not target_url.startswith("https://"):
        target_url = "https://" + target_url

    # Check local SQLite cache first
    conn = sqlite3.connect("vanguard_cache.db")
    cursor = conn.cursor()
    cursor.execute("SELECT result_json, timestamp FROM scans WHERE url = ?", (target_url,))
    row = cursor.fetchone()

    if row:
        cached_data, cached_time_str = row
        cached_time = datetime.fromisoformat(cached_time_str)
        if datetime.now() - cached_time < timedelta(hours=24):
            conn.close()
            response_data = json.loads(cached_data)
            response_data["cached"] = True 
            return response_data

    # If not cached, proceed to VirusTotal
    url_id = base64.urlsafe_b64encode(target_url.encode()).decode().strip("=")
    headers = {"accept": "application/json", "x-apikey": VT_API_KEY}

    try:
        vt_url = f"https://www.virustotal.com/api/v3/urls/{url_id}"
        response = requests.get(vt_url, headers=headers)
        
        # Handle unmapped URLs by forcing VT to scan them
        if response.status_code == 404:
            post_response = requests.post("https://www.virustotal.com/api/v3/urls", headers=headers, data={"url": target_url})
            if post_response.status_code == 200:
                final_response = {
                    "is_safe": True,
                    "target_url": target_url,
                    "malicious_hits": 0,
                    "risk_score": 0,
                    "raw_stats": {"harmless": 0, "malicious": 0, "suspicious": 0, "undetected": 0},
                    "threat_matrix": {"malware": [], "phishing": [], "tracking": [], "blacklist": []},
                    "whois_data": {"registrar": "Unknown", "country": "Unknown", "creation_date": "Private/Hidden", "days_old": -1},
                    "cached": False
                }
                cursor.execute("INSERT OR REPLACE INTO scans (url, result_json, timestamp) VALUES (?, ?, ?)",
                    (target_url, json.dumps(final_response), datetime.now().isoformat()))
                conn.commit()
                conn.close()
                return final_response
            else:
                raise HTTPException(status_code=400, detail="Failed to submit target signature to VirusTotal.")

        if response.status_code != 200:
            if response.status_code == 429 or response.status_code == 401:
                raise HTTPException(status_code=429, detail="API Rate Limit Exceeded: Vanguard engine cooling down. Wait 60 seconds.")
            raise HTTPException(status_code=response.status_code, detail="Threat engine communication fault.")

        data = response.json()
        attributes = data["data"]["attributes"]
        stats = attributes["last_analysis_stats"]
        results = attributes.get("last_analysis_results", {})
        
        malicious_hits = stats.get("malicious", 0)
        suspicious_hits = stats.get("suspicious", 0)
        harmless_hits = stats.get("harmless", 0)
        
        is_safe = (malicious_hits == 0 and suspicious_hits == 0)
        risk_score = min((malicious_hits * 25) + (suspicious_hits * 10), 100) if not is_safe else 0

        threat_matrix = {"malware": [], "phishing": [], "tracking": [], "blacklist": []}
        
        for engine_name, engine_data in results.items():
            if engine_data.get("category") in ["malicious", "suspicious"]:
                result_text = engine_data.get("result", "unknown").lower()
                engine_upper = engine_name.upper()

                if any(term in result_text for term in ["phish", "social engineering", "credential", "fraud", "scam", "deceptive"]):
                    threat_matrix["phishing"].append(engine_upper)
                elif any(term in result_text for term in ["malware", "virus", "trojan", "ransomware", "exploit", "botnet", "worm", "backdoor", "payload", "downloader", "dropper"]):
                    threat_matrix["malware"].append(engine_upper)
                elif any(term in result_text for term in ["track", "adware", "spyware", "pup", "pua", "riskware"]):
                    threat_matrix["tracking"].append(engine_upper)
                else:
                    threat_matrix["blacklist"].append(engine_upper)

        # --- NEW: UPGRADED DOMAIN WHOIS INTELLIGENCE ---
        parsed_url = urlparse(target_url)
        domain = parsed_url.netloc or parsed_url.path.split('/')[0]
        
        # Strip subdomains
        domain_parts = domain.split('.')
        if len(domain_parts) > 2:
            domain = '.'.join(domain_parts[-2:])

        whois_data = {
            "registrar": "Unknown",
            "country": "Unknown",
            "creation_date": "Private/Hidden",
            "days_old": -1
        }

        try:
            w = whois.whois(domain)
            
            # --- DEBUG BLOCK: Prints to your Python terminal so you can see the raw data! ---
            print(f"\n[VANGUARD DEBUG] Raw WHOIS for {domain}:")
            print(f"Registrar: {w.registrar}")
            print(f"Creation Date: {w.creation_date}")
            print("-" * 40)
            
            # 1. Safely extract Registrar
            if w.registrar:
                whois_data["registrar"] = w.registrar[0] if isinstance(w.registrar, list) else w.registrar
                
            # 2. Safely extract Country
            if w.country:
                whois_data["country"] = w.country
            
            # 3. Aggressive Date Extraction
            raw_date = None
            if hasattr(w, 'creation_date') and w.creation_date:
                raw_date = w.creation_date
            elif hasattr(w, 'updated_date') and w.updated_date:
                raw_date = w.updated_date
                
            if raw_date:
                clean_date = raw_date[0] if isinstance(raw_date, list) else raw_date
                
                # If the library returns a string instead of a datetime, force it!
                if isinstance(clean_date, str):
                    try:
                        # Grab just the YYYY-MM-DD part and convert it
                        clean_date = datetime.strptime(clean_date[:10], "%Y-%m-%d")
                    except Exception:
                        pass # If it still fails, we leave it as a string
                
                if isinstance(clean_date, datetime):
                    # THE FIX: Strip the timezone info so Python can safely do the math!
                    clean_date = clean_date.replace(tzinfo=None)
                    
                    whois_data["creation_date"] = clean_date.strftime("%Y-%m-%d")
                    whois_data["days_old"] = (datetime.now() - clean_date).days
                else:
                    # If it's totally unreadable, show a snippet of it
                    whois_data["creation_date"] = str(clean_date)[:15] + "..."
                    whois_data["days_old"] = -1

        except Exception as e:
            print(f"[VANGUARD DEBUG] WHOIS Failed: {e}")

        final_response = {
            "is_safe": is_safe,
            "target_url": target_url,
            "malicious_hits": malicious_hits,
            "risk_score": risk_score,
            "raw_stats": {
                "harmless": harmless_hits,
                "malicious": malicious_hits,
                "suspicious": suspicious_hits,
                "undetected": stats.get("undetected", 0)
            },
            "threat_matrix": threat_matrix,
            "whois_data": whois_data,
            "cached": False
        }

        cursor.execute(
            "INSERT OR REPLACE INTO scans (url, result_json, timestamp) VALUES (?, ?, ?)",
            (target_url, json.dumps(final_response), datetime.now().isoformat())
        )
        conn.commit()
        conn.close()

        return final_response
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))