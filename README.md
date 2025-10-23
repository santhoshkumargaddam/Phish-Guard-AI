# PhishGuard AI - Phishing URL Detection System

An AI-powered web application that detects phishing URLs using machine learning algorithms and feature extraction techniques.

## Features

### Core Functionality
- **Real-time URL Scanning**: Instant analysis of URLs for phishing threats
- **Risk Assessment**: 0-100 risk score with categorization (SAFE, LOW, MEDIUM, HIGH)
- **Feature Analysis**: Detailed breakdown of URL characteristics
- **Scan History**: Track and review all previous URL scans
- **Statistics Dashboard**: Overview of total scans, threats detected, and safe URLs

### Detection Criteria
The system analyzes multiple URL features:
- URL length and domain characteristics
- HTTPS/HTTP protocol usage
- IP address detection in URLs
- Suspicious keywords (login, verify, account, etc.)
- Special character patterns
- Subdomain analysis
- Suspicious TLD detection (.tk, .ml, .ga, etc.)
- URL shortener identification

## Technology Stack

### Backend
- **FastAPI**: High-performance Python web framework
- **MongoDB**: NoSQL database for scan history
- **Scikit-learn**: Machine learning library
- **Python 3.11**: Core programming language

### Frontend
- **React 19**: Modern UI library
- **Tailwind CSS**: Utility-first CSS framework
- **Shadcn UI**: High-quality component library
- **Axios**: HTTP client for API calls
- **React Router**: Client-side routing
- **Sonner**: Toast notifications

## API Endpoints

### Scan URL
```
POST /api/scan
Body: { "url": "https://example.com" }
```

### Get Scan History
```
GET /api/history?limit=50
```

### Get Statistics
```
GET /api/stats
```

### Delete Scan
```
DELETE /api/history/{scan_id}
```

## Testing Examples

### Phishing URL Examples:
- `http://secure-login-verify.tk/account/update`
- `http://192.168.1.1/banking/signin`
- `http://paypal-verify-account.com/login`

### Safe URL Examples:
- `https://www.google.com`
- `https://github.com`
- `https://www.wikipedia.org`

## Risk Scoring Algorithm

Risk score is calculated based on weighted factors:
- No HTTPS: +20 points
- IP address in URL: +25 points
- Suspicious TLD: +20 points
- URL length > 75 chars: +15 points
- Suspicious keywords: +10 points each
- Excessive special characters: +15 points
- Multiple subdomains: +10 points
- URL shortener: +10 points

**Risk Levels:**
- SAFE: 0-24 points
- LOW: 25-49 points
- MEDIUM: 50-74 points
- HIGH: 75-100 points

## Future Enhancements

1. Browser Extension for real-time URL scanning
2. Deep Learning Models (LSTM/CNN) for improved accuracy
3. Live Threat Intelligence API integration
4. Domain Age Verification
5. SSL Certificate Analysis

---

Built with FastAPI, React, and Machine Learning
