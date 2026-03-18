import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle, Mail, AlertCircle, Send } from "lucide-react";
import { toast } from "sonner";

export default function EmailPreferences() {
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("idle"); // idle, loading, success, error
  const [message, setMessage] = useState("");
  const [action, setAction] = useState(""); // unsubscribe or resubscribe
  const [user, setUser] = useState(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [sendingResubscribe, setSendingResubscribe] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const emailParam = params.get("email");
    const actionParam = params.get("action");
    
    if (emailParam) {
      setEmail(emailParam);
    }
    
    if (actionParam === "unsubscribe" || actionParam === "resubscribe") {
      setAction(actionParam);
    }

    // Check if user is admin
    base44.auth.me()
      .then(u => setUser(u))
      .catch(() => {});
  }, [location]);

  const handleSubmit = async (submittedAction) => {
    if (!email) {
      setMessage("Please enter your email address");
      setStatus("error");
      return;
    }

    setStatus("loading");
    
    try {
      // Use service role to allow unauthenticated access
      const response = await base44.functions.invoke('updateEmailPreference', {
        email,
        action: submittedAction
      });
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to update preferences');
      }
      
      if (submittedAction === "unsubscribe") {
        setMessage("You have been successfully unsubscribed from our emails.");
      } else if (submittedAction === "resubscribe") {
        setMessage("You have been successfully resubscribed to our emails.");
      }
      setStatus("success");
    } catch (error) {
      console.error("Error updating email preference:", error);
      setMessage("Failed to update your email preferences. Please try again.");
      setStatus("error");
    }
  };

  const handleSendResubscribe = async () => {
    if (!adminEmail) {
      toast.error("Please enter an email address");
      return;
    }

    setSendingResubscribe(true);
    try {
      const response = await base44.functions.invoke('sendResubscribeEmail', {
        email: adminEmail
      });
      
      if (response.data.success) {
        toast.success(`Resubscribe email sent to ${adminEmail}`);
        setAdminEmail("");
      } else {
        toast.error("Failed to send resubscribe email");
      }
    } catch (error) {
      console.error("Error sending resubscribe email:", error);
      toast.error("Failed to send resubscribe email");
    } finally {
      setSendingResubscribe(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
      <Card className="w-full">
        <CardHeader className="text-center">
          <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-violet-600" />
          </div>
          <CardTitle className="text-2xl">Email Preferences</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {status === "success" ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 text-emerald-600" />
              </div>
              <p className="text-slate-700">{message}</p>
              {action === "unsubscribe" && (
                <Button
                  onClick={() => {
                    setStatus("idle");
                    setAction("resubscribe");
                  }}
                  variant="outline"
                  className="w-full"
                >
                  Changed your mind? Resubscribe
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Email Address</Label>
                  <Input
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                {status === "error" && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800">{message}</p>
                  </div>
                )}

                <div className="space-y-3">
                  <Button
                    onClick={() => handleSubmit("unsubscribe")}
                    disabled={status === "loading"}
                    variant="outline"
                    className="w-full"
                  >
                    {status === "loading" && action === "unsubscribe" ? "Processing..." : "Unsubscribe from emails"}
                  </Button>
                  <Button
                    onClick={() => handleSubmit("resubscribe")}
                    disabled={status === "loading"}
                    className="w-full bg-violet-600 hover:bg-violet-700"
                  >
                    {status === "loading" && action === "resubscribe" ? "Processing..." : "Resubscribe to emails"}
                  </Button>
                </div>
              </div>

              <p className="text-xs text-slate-500 text-center">
                You can change your email preferences at any time. If you unsubscribe, you will stop receiving assessment notifications and other communications.
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {user?.role === 'admin' && (
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Send className="w-5 h-5 text-violet-600" />
              Admin: Send Resubscribe Email
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="user@example.com"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
              />
            </div>
            <Button
              onClick={handleSendResubscribe}
              disabled={sendingResubscribe}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              {sendingResubscribe ? "Sending..." : "Send Resubscribe Email"}
            </Button>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}