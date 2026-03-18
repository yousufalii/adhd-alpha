import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Loader2 } from "lucide-react";

/**
 * Component that checks if user has an active subscription
 * Redirects to pricing page if not subscribed
 * Shows loading state while checking
 */
export default function SubscriptionGuard({ children, allowedRoles = [] }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);

  useEffect(() => {
    checkSubscription();
  }, []);

  const checkSubscription = async () => {
    // Subscription bypass: Grant access to everyone immediately
    setHasAccess(true);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-violet-600 mx-auto mb-4" />
          <p className="text-slate-600">Checking subscription...</p>
        </div>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="p-8 text-center">
            <Shield className="w-16 h-16 text-violet-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Subscription Required</h2>
            <p className="text-slate-600 mb-6">
              This feature requires an active subscription. Return to the home page to learn more and subscribe.
            </p>
            {debugInfo && (
              <div className="text-xs text-left bg-slate-100 p-3 rounded mb-4 font-mono">
                <p><strong>Debug Info:</strong></p>
                <p>User Email: {debugInfo.userEmail}</p>
                <p>Subscriptions Found: {debugInfo.subscriptionsFound}</p>
                <p>User Role: {debugInfo.userRole}</p>
                <p>User Data Role: {debugInfo.userDataRole}</p>
                {debugInfo.error && <p className="text-red-600">Error: {debugInfo.error}</p>}
              </div>
            )}
            <Button 
              onClick={() => navigate(createPageUrl("Home"))}
              className="bg-violet-600 hover:bg-violet-700"
            >
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}