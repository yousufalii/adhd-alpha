import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import SupportContactModal from "@/components/SupportContactModal";
import { CreditCard, Calendar, AlertTriangle, CheckCircle2 } from "lucide-react";
import { format, parseISO, differenceInDays } from "date-fns";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function SubscriptionManagement() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: subscriptions = [], isLoading } = useQuery({
    queryKey: ['subscriptions', user?.email],
    queryFn: async () => {
      if (!user || !user.email) {
        return [];
      }
      return base44.entities.Subscription.filter({ 
        user_email: user.email,
        status: { $in: ["active", "trialing"] }
      });
    },
    enabled: !!user?.email
  });

  const cancelMutation = useMutation({
    mutationFn: () => base44.functions.invoke('cancelSubscription'),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      setShowCancelDialog(false);
      
      if (response.data.refunded) {
        toast.success(`Subscription canceled and $${response.data.refundAmount.toFixed(2)} refund issued`);
      } else {
        toast.success('Subscription will be canceled at period end');
      }
    },
    onError: (error) => {
      toast.error('Failed to cancel subscription');
      console.error(error);
      setShowCancelDialog(false);
    }
  });

  const activeSubscription = subscriptions.find(s => s.status === 'active' || s.status === 'trialing');
  
  const isWithin14Days = activeSubscription 
    ? differenceInDays(new Date(), parseISO(activeSubscription.current_period_start)) <= 14
    : false;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-600">Loading subscription...</div>
      </div>
    );
  }

  if (!activeSubscription) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold text-slate-800">Subscription Management</h1>
        
        <Card>
          <CardContent className="p-12 text-center">
            <CreditCard className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <h2 className="text-xl font-semibold text-slate-800 mb-2">
              No Active Subscription
            </h2>
            <p className="text-slate-600 mb-6">
              Subscribe to access all features of ADHD Care
            </p>
            <Button
              onClick={() => navigate(createPageUrl("Pricing"))}
              className="bg-violet-600 hover:bg-violet-700"
            >
              View Plans
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusColors = {
    active: "bg-emerald-100 text-emerald-700",
    past_due: "bg-rose-100 text-rose-700",
    canceled: "bg-slate-100 text-slate-700",
    trialing: "bg-blue-100 text-blue-700"
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-800">Subscription Management</h1>
      </div>

      {activeSubscription.cancel_at_period_end && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            Your subscription will be canceled on{" "}
            {format(parseISO(activeSubscription.current_period_end), "MMMM d, yyyy")}
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Current Plan</CardTitle>
            <Badge className={statusColors[activeSubscription.status]}>
              {activeSubscription.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="font-semibold text-slate-800 capitalize">
                    {activeSubscription.plan_name} Plan
                  </p>
                  <p className="text-sm text-slate-500">Monthly subscription</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <span className="text-sm text-slate-600">Current Period</span>
                </div>
                <p className="text-sm font-medium text-slate-800">
                  {format(parseISO(activeSubscription.current_period_start), "MMM d")} -{" "}
                  {format(parseISO(activeSubscription.current_period_end), "MMM d, yyyy")}
                </p>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CreditCard className="w-4 h-4 text-slate-500" />
                  <span className="text-sm text-slate-600">Next Billing</span>
                </div>
                <p className="text-sm font-medium text-slate-800">
                  {format(parseISO(activeSubscription.current_period_end), "MMMM d, yyyy")}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t space-y-3">
            {!activeSubscription.cancel_at_period_end ? (
              <Button
                variant="destructive"
                onClick={() => setShowCancelDialog(true)}
                className="w-full"
              >
                Cancel Subscription
              </Button>
            ) : (
              <Alert className="border-emerald-200 bg-emerald-50">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <AlertDescription className="text-emerald-800">
                  You'll retain access until {format(parseISO(activeSubscription.current_period_end), "MMMM d, yyyy")}
                </AlertDescription>
              </Alert>
            )}
            
            <Button
              variant="outline"
              onClick={() => navigate(createPageUrl("Pricing"))}
              className="w-full"
            >
              Change Plan
            </Button>
          </div>

          <p className="text-xs text-slate-500 text-center pt-4">
            Cancel anytime. Questions?{" "}
            <button 
              onClick={() => setShowSupportModal(true)}
              className="text-violet-600 hover:underline"
            >
              Contact us
            </button>
          </p>
        </CardContent>
      </Card>

      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              {isWithin14Days ? (
                <>
                  Since you're within the first 14 days of your subscription, you'll receive a <strong>full refund</strong> and your subscription will be canceled immediately.
                </>
              ) : (
                <>
                  Your subscription will be canceled at the end of your current billing period on{" "}
                  <strong>{format(parseISO(activeSubscription.current_period_end), "MMMM d, yyyy")}</strong>.
                  You'll retain access until then.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {cancelMutation.isPending ? 'Processing...' : 'Yes, Cancel'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SupportContactModal 
        open={showSupportModal} 
        onOpenChange={setShowSupportModal}
      />
    </div>
  );
}