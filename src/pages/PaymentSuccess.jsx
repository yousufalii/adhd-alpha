import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const paypalOrderId = sessionStorage.getItem('paypal_order_id');
    
    if (sessionId) {
      // Stripe payment
      verifySubscription(sessionId);
    } else if (paypalOrderId) {
      // PayPal payment
      capturePaypalOrder(paypalOrderId);
    } else {
      setError('No payment session found');
      setVerifying(false);
    }
  }, [navigate]);

  const verifySubscription = async (sessionId) => {
    try {
      console.log('Verifying Stripe subscription for session:', sessionId);
      const response = await base44.functions.invoke('verifySubscription', { sessionId });
      
      if (response.data.success) {
        console.log('✅ Subscription verified:', response.data.subscription);
        setVerifying(false);
        setTimeout(() => {
          navigate(createPageUrl("Dashboard"));
        }, 2000);
      } else {
        setError(response.data.error || 'Verification failed');
        setVerifying(false);
      }
    } catch (err) {
      console.error('Error verifying subscription:', err);
      setError('Failed to verify subscription. Please contact support.');
      setVerifying(false);
    }
  };

  const capturePaypalOrder = async (orderId) => {
    try {
      console.log('Capturing PayPal order:', orderId);
      const response = await base44.functions.invoke('capturePaypalOrder', { orderId });
      
      if (response.data.success) {
        console.log('✅ PayPal payment captured:', response.data.subscription);
        sessionStorage.removeItem('paypal_order_id');
        setVerifying(false);
        setTimeout(() => {
          navigate(createPageUrl("Dashboard"));
        }, 2000);
      } else {
        setError(response.data.error || 'Payment capture failed');
        setVerifying(false);
      }
    } catch (err) {
      console.error('Error capturing PayPal payment:', err);
      setError('Failed to capture payment. Please contact support.');
      setVerifying(false);
    }
  };

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-50 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-12 text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-violet-100 flex items-center justify-center mx-auto">
              <Loader2 className="w-12 h-12 text-violet-600 animate-spin" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 mb-2">
                Verifying Payment
              </h1>
              <p className="text-slate-600">
                Please wait while we confirm your subscription...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-rose-50 to-slate-50 p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-12 text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-rose-100 flex items-center justify-center mx-auto">
              <AlertCircle className="w-12 h-12 text-rose-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-800 mb-2">
                Verification Error
              </h1>
              <p className="text-slate-600 mb-4">
                {error}
              </p>
              <p className="text-sm text-slate-500">
                Your payment was processed, but we couldn't verify it automatically. 
                Please contact support with your payment confirmation.
              </p>
            </div>
            <Button
              onClick={() => navigate(createPageUrl("Dashboard"))}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-50 p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-12 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-12 h-12 text-emerald-600" />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">
              Payment Successful!
            </h1>
            <p className="text-slate-600">
              Your subscription is now active. Redirecting to dashboard...
            </p>
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={() => navigate(createPageUrl("Dashboard"))}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              Go to Dashboard
            </Button>
            <Button
              onClick={() => navigate(createPageUrl("SubscriptionManagement"))}
              variant="outline"
              className="w-full"
            >
              Manage Subscription
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}