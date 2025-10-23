import { useState, useEffect } from "react";
import { Shield, ArrowLeft, Trash2, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { API } from "@/App";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

const HistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`);
      setHistory(response.data);
    } catch (error) {
      console.error("Error fetching history:", error);
      toast.error("Failed to load scan history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleDelete = async (scanId) => {
    try {
      await axios.delete(`${API}/history/${scanId}`);
      toast.success("Scan deleted successfully");
      fetchHistory();
    } catch (error) {
      console.error("Error deleting scan:", error);
      toast.error("Failed to delete scan");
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

  return (
    <div className="min-h-screen" data-testid="history-page">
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
                <p className="text-xs text-blue-300">Scan History</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate("/")}
              className="text-blue-300 hover:text-blue-200 hover:bg-blue-900/30"
              data-testid="back-home-button"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <section className="py-8 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-6">
            <h2 className="text-3xl font-bold text-white mb-2">Scan History</h2>
            <p className="text-blue-300">View all your previous URL scans and their results</p>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <p className="text-blue-300 mt-4">Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <Card className="bg-[#151a35]/60 border-blue-800/30">
              <CardContent className="py-12 text-center">
                <Clock className="w-12 h-12 text-blue-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Scan History</h3>
                <p className="text-blue-300 mb-4">You haven't scanned any URLs yet</p>
                <Button 
                  onClick={() => navigate("/")}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Start Scanning
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4" data-testid="history-list">
              {history.map((scan) => (
                <Card key={scan.id} className="bg-[#151a35]/60 border-blue-800/30 hover:border-blue-700/50 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2">
                          {scan.is_phishing ? (
                            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
                          ) : (
                            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                          )}
                          <h3 className="font-semibold text-white truncate" title={scan.url}>
                            {scan.url}
                          </h3>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <Badge className={`${getRiskColor(scan.risk_level)} text-white border-0`}>
                            {scan.risk_level}
                          </Badge>
                          <span className="text-blue-300">
                            Risk Score: <span className="text-white font-medium">{scan.risk_score}/100</span>
                          </span>
                          <span className="text-blue-400 text-xs">
                            {format(new Date(scan.timestamp), "MMM dd, yyyy 'at' hh:mm a")}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(scan.id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20 flex-shrink-0"
                        data-testid={`delete-scan-${scan.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default HistoryPage;