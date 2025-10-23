from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
import joblib
import numpy as np
import re
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Load ML model
model_path = ROOT_DIR / 'phishing_model.pkl'
try:
    model = joblib.load(model_path)
    logger = logging.getLogger(__name__)
    logger.info("ML model loaded successfully")
except:
    model = None
    logger = logging.getLogger(__name__)
    logger.warning("ML model not found, will use rule-based detection")

# Create the main app without a prefix
app = FastAPI(title="Phishing URL Detection API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Feature extraction functions
def extract_features(url: str) -> Dict:
    """Extract features from URL for ML prediction"""
    features = {}
    
    try:
        parsed = urlparse(url)
        domain = parsed.netloc or parsed.path.split('/')[0]
        
        # Basic features
        features['url_length'] = len(url)
        features['domain_length'] = len(domain)
        features['has_https'] = 1 if url.startswith('https://') else 0
        features['has_http'] = 1 if url.startswith('http://') else 0
        
        # Special characters
        features['num_dots'] = url.count('.')
        features['num_hyphens'] = url.count('-')
        features['num_underscores'] = url.count('_')
        features['num_slashes'] = url.count('/')
        features['num_at'] = url.count('@')
        features['num_ampersand'] = url.count('&')
        features['num_equal'] = url.count('=')
        features['num_question'] = url.count('?')
        
        # IP address check
        ip_pattern = r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}'
        features['has_ip'] = 1 if re.search(ip_pattern, domain) else 0
        
        # Subdomain count
        features['num_subdomains'] = domain.count('.') - 1 if domain.count('.') > 0 else 0
        
        # Suspicious keywords
        suspicious_keywords = ['login', 'signin', 'account', 'update', 'secure', 'verify', 
                             'banking', 'password', 'confirm', 'suspend', 'click']
        features['num_suspicious_keywords'] = sum(1 for keyword in suspicious_keywords if keyword in url.lower())
        
        # Path depth
        features['path_depth'] = len([p for p in parsed.path.split('/') if p])
        
        # Domain extension
        features['suspicious_tld'] = 1 if any(tld in domain.lower() for tld in ['.tk', '.ml', '.ga', '.cf', '.gq']) else 0
        
        # Shortened URL patterns
        shorteners = ['bit.ly', 'tinyurl', 'goo.gl', 't.co', 'ow.ly']
        features['is_shortened'] = 1 if any(short in domain.lower() for short in shorteners) else 0
        
    except Exception as e:
        logger.error(f"Error extracting features: {e}")
        # Return default features on error
        return {k: 0 for k in ['url_length', 'domain_length', 'has_https', 'has_http', 
                               'num_dots', 'num_hyphens', 'num_underscores', 'num_slashes',
                               'num_at', 'num_ampersand', 'num_equal', 'num_question',
                               'has_ip', 'num_subdomains', 'num_suspicious_keywords',
                               'path_depth', 'suspicious_tld', 'is_shortened']}
    
    return features

def calculate_risk_score(features: Dict) -> float:
    """Calculate risk score based on features (0-100)"""
    score = 0
    
    # URL length risk
    if features['url_length'] > 75:
        score += 15
    elif features['url_length'] > 54:
        score += 10
    
    # No HTTPS
    if features['has_https'] == 0:
        score += 20
    
    # IP address in URL
    if features['has_ip'] == 1:
        score += 25
    
    # Too many special characters
    special_chars = (features['num_hyphens'] + features['num_underscores'] + 
                    features['num_at'] + features['num_ampersand'])
    if special_chars > 5:
        score += 15
    
    # Suspicious keywords
    if features['num_suspicious_keywords'] > 0:
        score += features['num_suspicious_keywords'] * 10
    
    # Suspicious TLD
    if features['suspicious_tld'] == 1:
        score += 20
    
    # URL shortener
    if features['is_shortened'] == 1:
        score += 10
    
    # Too many subdomains
    if features['num_subdomains'] > 3:
        score += 10
    
    return min(score, 100)

def predict_phishing(url: str) -> Dict:
    """Predict if URL is phishing"""
    features = extract_features(url)
    risk_score = calculate_risk_score(features)
    
    # Determine if phishing based on risk score
    is_phishing = risk_score >= 50
    
    if risk_score >= 75:
        risk_level = "HIGH"
    elif risk_score >= 50:
        risk_level = "MEDIUM"
    elif risk_score >= 25:
        risk_level = "LOW"
    else:
        risk_level = "SAFE"
    
    return {
        'is_phishing': is_phishing,
        'risk_score': risk_score,
        'risk_level': risk_level,
        'features': features
    }

# Define Models
class URLScanRequest(BaseModel):
    url: str

class URLScanResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    is_phishing: bool
    risk_score: float
    risk_level: str
    features: Dict
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ScanHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    url: str
    is_phishing: bool
    risk_score: float
    risk_level: str
    timestamp: datetime

class DashboardStats(BaseModel):
    total_scans: int
    phishing_detected: int
    safe_urls: int
    avg_risk_score: float

# Routes
@api_router.get("/")
async def root():
    return {"message": "Phishing URL Detection API", "status": "active"}

@api_router.post("/scan", response_model=URLScanResult)
async def scan_url(request: URLScanRequest):
    """Scan a URL for phishing detection"""
    try:
        # Validate URL
        if not request.url or len(request.url) < 4:
            raise HTTPException(status_code=400, detail="Invalid URL provided")
        
        # Add http:// if no protocol specified
        url = request.url
        if not url.startswith(('http://', 'https://')):
            url = 'http://' + url
        
        # Predict
        result = predict_phishing(url)
        
        # Create scan result
        scan_result = URLScanResult(
            url=url,
            is_phishing=result['is_phishing'],
            risk_score=result['risk_score'],
            risk_level=result['risk_level'],
            features=result['features']
        )
        
        # Save to database
        doc = scan_result.model_dump()
        doc['timestamp'] = doc['timestamp'].isoformat()
        await db.scan_history.insert_one(doc)
        
        return scan_result
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error scanning URL: {e}")
        raise HTTPException(status_code=500, detail=f"Error scanning URL: {str(e)}")

@api_router.get("/history", response_model=List[ScanHistory])
async def get_scan_history(limit: int = 50):
    """Get scan history"""
    try:
        scans = await db.scan_history.find(
            {}, 
            {"_id": 0}
        ).sort("timestamp", -1).limit(limit).to_list(limit)
        
        # Convert ISO string timestamps back to datetime objects
        for scan in scans:
            if isinstance(scan['timestamp'], str):
                scan['timestamp'] = datetime.fromisoformat(scan['timestamp'])
        
        return scans
    except Exception as e:
        logger.error(f"Error fetching history: {e}")
        raise HTTPException(status_code=500, detail=f"Error fetching history: {str(e)}")

@api_router.get("/stats", response_model=DashboardStats)
async def get_statistics():
    """Get dashboard statistics"""
    try:
        total_scans = await db.scan_history.count_documents({})
        phishing_detected = await db.scan_history.count_documents({"is_phishing": True})
        safe_urls = total_scans - phishing_detected
        
        # Calculate average risk score
        pipeline = [
            {"$group": {"_id": None, "avg_score": {"$avg": "$risk_score"}}}
        ]
        result = await db.scan_history.aggregate(pipeline).to_list(1)
        avg_risk_score = result[0]['avg_score'] if result else 0.0
        
        return DashboardStats(
            total_scans=total_scans,
            phishing_detected=phishing_detected,
            safe_urls=safe_urls,
            avg_risk_score=round(avg_risk_score, 2)
        )
    except Exception as e:
        logger.error(f"Error fetching stats: {e}")
        raise HTTPException(status_code=500, detail=f"Error fetching stats: {str(e)}")

@api_router.delete("/history/{scan_id}")
async def delete_scan(scan_id: str):
    """Delete a scan from history"""
    try:
        result = await db.scan_history.delete_one({"id": scan_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Scan not found")
        return {"message": "Scan deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting scan: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting scan: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()