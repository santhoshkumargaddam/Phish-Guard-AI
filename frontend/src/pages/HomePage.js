import { useState } from "react";
import { Shield, AlertTriangle, CheckCircle, History, BarChart3, ArrowRight, Lock, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const HomePage = () => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/stats`);
      setStats(response.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  useState(() => {
    fetchStats();
  }, []);

  const handleScan = async (e) => {
    e.preventDefault();
    
    if (!url.trim()) {
      toast.error("Please enter a URL to scan");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(`${API}/scan`, { url });
      setResult(response.data);
      
      if (response.data.is_phishing) {
        toast.error("Phishing URL detected!");
      } else {
        toast.success("URL appears to be safe");
      }
      
      // Refresh stats
      fetchStats();
    } catch (error) {
      console.error("Error scanning URL:", error);
      toast.error("Failed to scan URL. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case "HIGH": return "bg-red-500";
      case "MEDIUM": return "bg-orange-500";
      case "LOW": return "bg-yellow-500";
      default: return "bg-green-500";
    }
  };

  const getRiskTextColor = (level) => {
    switch (level) {
      case "HIGH": return "text-red-400";
      case "MEDIUM": return "text-orange-400";
      case "LOW": return "text-yellow-400";
      default: return "text-green-400";
    }
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      {/* Header */}
      <header className="border-b border-blue-900/30 bg-[#0a0e27]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">PhishGuard AI</h1>
                <p className="text-xs text-blue-300">URL Security Scanner</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate("/history")}
                className="text-blue-300 hover:text-blue-200 hover:bg-blue-900/30"
                data-testid="history-nav-button"
              >
                <History className="w-4 h-4 mr-2" />
                History
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-12 px-4">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <div className="inline-block mb-4">
              <Badge className="bg-blue-600/20 text-blue-300 border-blue-600/30 px-4 py-1">
                <Lock className="w-3 h-3 mr-1 inline" />
                AI-Powered Detection
              </Badge>
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4">
              Protect Yourself from
              <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Phishing Attacks
              </span>
            </h2>
            <p className="text-base sm:text-lg text-blue-200 max-w-2xl mx-auto">
              Advanced machine learning algorithms to detect malicious URLs in real-time.
              Stay safe online with instant threat analysis.
            </p>
          </div>

          {/* Scan Form */}
          <Card className="bg-[#151a35]/80 border-blue-800/30 backdrop-blur-sm shadow-2xl" data-testid="scan-form-card">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-400" />
                Scan URL for Threats
              </CardTitle>
              <CardDescription className="text-blue-300">
                Enter any URL to check if it's safe or potentially malicious
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleScan} className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="flex-1 bg-[#0a0e27] border-blue-800/50 text-white placeholder:text-blue-400/50 focus:border-blue-500 focus:ring-blue-500/20"
                    disabled={loading}
                    data-testid="url-input"
                  />
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6"
                    data-testid="scan-button"
                  >
                    {loading ? (
                      <span>Scanning...</span>
                    ) : (
                      <>
                        Scan <ArrowRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {/* Results */}
              {result && (
                <div className="mt-6 space-y-4" data-testid="scan-results">
                  <div className="flex items-center justify-between p-4 rounded-lg bg-[#0a0e27] border border-blue-800/30">
                    <div className="flex items-center gap-3">
                      {result.is_phishing ? (
                        <AlertTriangle className="w-8 h-8 text-red-400" />
                      ) : (
                        <CheckCircle className="w-8 h-8 text-green-400" />
                      )}
                      <div>
                        <h3 className="font-semibold text-white text-lg">
                          {result.is_phishing ? "Phishing Detected!" : "URL is Safe"}
                        </h3>
                        <p className="text-sm text-blue-300">Risk Level: <span className={`font-bold ${getRiskTextColor(result.risk_level)}`}>{result.risk_level}</span></p>
                      </div>
                    </div>
                    <Badge className={`${getRiskColor(result.risk_level)} text-white border-0 px-4 py-1`}>
                      {result.risk_score}/100
                    </Badge>
                  </div>

                  {/* Risk Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-blue-300">Threat Score</span>
                      <span className="text-white font-semibold">{result.risk_score}%</span>
                    </div>
                    <Progress value={result.risk_score} className="h-3 bg-[#0a0e27]" />
                  </div>

                  {/* Feature Analysis */}
                  <Card className="bg-[#0a0e27]/50 border-blue-800/20">
                    <CardHeader>
                      <CardTitle className="text-white text-sm">Feature Analysis</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-blue-300">URL Length:</span>
                          <span className="text-white font-medium">{result.features.url_length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-300">HTTPS:</span>
                          <span className="text-white font-medium">{result.features.has_https ? "Yes" : "No"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-300">IP Address:</span>
                          <span className="text-white font-medium">{result.features.has_ip ? "Yes" : "No"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-300">Subdomains:</span>
                          <span className="text-white font-medium">{result.features.num_subdomains}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-300">Suspicious Keywords:</span>
                          <span className="text-white font-medium">{result.features.num_suspicious_keywords}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-blue-300">URL Shortener:</span>
                          <span className="text-white font-medium">{result.features.is_shortened ? "Yes" : "No"}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats Section */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8" data-testid="stats-section">
              <Card className="bg-[#151a35]/60 border-blue-800/30">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-600/20 p-3 rounded-lg">
                      <BarChart3 className="w-6 h-6 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-300">Total Scans</p>
                      <p className="text-2xl font-bold text-white">{stats.total_scans}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-[#151a35]/60 border-blue-800/30">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-red-600/20 p-3 rounded-lg">
                      <AlertTriangle className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-300">Phishing Detected</p>
                      <p className="text-2xl font-bold text-white">{stats.phishing_detected}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-[#151a35]/60 border-blue-800/30">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="bg-green-600/20 p-3 rounded-lg">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <p className="text-sm text-blue-300">Safe URLs</p>
                      <p className="text-2xl font-bold text-white">{stats.safe_urls}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-blue-900/30 py-6 mt-12">
        <div className="container mx-auto px-4 text-center text-blue-300 text-sm">
          <p>© 2025 PhishGuard AI - Protecting users from phishing attacks with AI</p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;