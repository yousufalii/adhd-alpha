import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "../utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, Loader2, LogIn, LogOut, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SupportContactModal from "@/components/SupportContactModal";

const PLANS = [
  {
    name: "Parent + 1 Child",
    planId: "parent_plus_one",
    price: "$7.99",
    interval: "month",
    priceId: "price_1SiOWxKo1GTLw7J6D8aZpfQl",
    paypalPlanId: "P-1X68902170877101YNFOHURY",
    description: "Parent with 1 child included",
    features: [
      "Track 1 child",
      "Symptom logging",
      "Medication reminders",
      "Basic reports",
      "Assessment forms",
      "Email support"
    ]
  },
  {
    name: "Family Plan",
    planId: "family",
    price: "$14.99",
    interval: "month",
    priceId: "price_1SiOYcKo1GTLw7J6RZuCyHko",
    paypalPlanId: "P-6CU66220JY864263CNFOHT6A",
    description: "Unlimited family users",
    features: [
      "Unlimited family members",
      "Advanced symptom tracking",
      "Assessment forms",
      "Detailed analytics",
      "Priority support",
      "Export reports",
      "Multi-role access",
      "Homework tracking"
    ],
    popular: true
  },
  {
    name: "Clinician",
    planId: "clinician",
    price: "$49.99",
    interval: "month",
    priceId: "price_1SiOZQKo1GTLw7J67vKm8ZHr",
    paypalPlanId: "P-0M078404XT8902004NFOHTIQ",
    description: "Clinician Subscription includes unlimited users",
    features: [
      "Unlimited patients",
      "Full clinical dashboard",
      "Assessment management",
      "Patient reports",
      "Data export",
      "Priority support",
      "HIPAA compliance",
      "Secure data storage"
    ]
  },
  {
    name: "Family Yearly Subscription",
    planId: "family_yearly",
    price: "$149.99",
    interval: "year",
    priceId: "price_1SiObCKo1GTLw7J6sVnW2QBt",
    paypalPlanId: "P-4VC51009FT032193GNFOHSAY",
    description: "Yearly subscription for unlimited family users; pay for 10 months get 2 months free",
    features: [
      "All Family Plan features",
      "2 months free (save $30)",
      "Unlimited family members",
      "Advanced analytics",
      "Priority support",
      "Export reports",
      "Multi-role access",
      "Best value!"
    ],
    badge: "Best Value"
  }
];

export default function Pricing() {
  const [loading, setLoading] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [paymentMethodDialog, setPaymentMethodDialog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [paypalLoaded, setPaypalLoaded] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [user, setUser] = useState(null);
  const paypalButtonRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
    checkSubscription();
    loadPayPalScript();
  }, []);

  const loadPayPalScript = () => {
    if (window.paypal) {
      setPaypalLoaded(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://www.paypal.com/sdk/js?client-id=AThlppyNpMoOv6uqz4r9-_mvKa3y3atRCyTCSglIf957fRJU8zvty1O-in09pBW5QjliAQjvFX5wcYPz&vault=true&intent=subscription';
    script.onload = () => setPaypalLoaded(true);
    script.onerror = () => {
      console.error('Failed to load PayPal SDK');
      toast.error('Failed to load PayPal');
    };
    document.body.appendChild(script);
  };

  useEffect(() => {
    console.log('PayPal useEffect triggered:', {
      paypalLoaded,
      paymentMethodDialog,
      hasSelectedPlan: !!selectedPlan,
      paypalPlanId: selectedPlan?.paypalPlanId,
      hasRef: !!paypalButtonRef.current
    });
    
    if (paypalLoaded && paymentMethodDialog && selectedPlan?.paypalPlanId) {
      // Add slight delay to ensure ref is mounted
      const timer = setTimeout(() => {
        if (paypalButtonRef.current) {
          console.log('✅ All conditions met - Rendering PayPal button for plan:', selectedPlan.paypalPlanId);
          
          // Clear previous button
          paypalButtonRef.current.innerHTML = '';
          
          try {
            window.paypal.Buttons({
          style: {
            shape: 'rect',
            color: 'gold',
            layout: 'vertical',
            label: 'subscribe'
          },
          createSubscription: function(data, actions) {
            console.log('Creating subscription with plan ID:', selectedPlan.paypalPlanId);
            return actions.subscription.create({
              plan_id: selectedPlan.paypalPlanId
            });
          },
          onApprove: async function(data, actions) {
            console.log('PayPal subscription approved:', data.subscriptionID);
            setPaymentMethodDialog(false);
            setLoading(selectedPlan.planId);
            
            try {
              const response = await base44.functions.invoke('verifyPaypalSubscription', {
                subscriptionId: data.subscriptionID,
                planName: selectedPlan.planId
              });

              if (response.data.success) {
                toast.success('Subscription activated!');
                setTimeout(() => {
                  navigate(createPageUrl("Dashboard"));
                }, 1500);
              } else {
                toast.error('Failed to activate subscription');
              }
            } catch (error) {
              console.error('Error verifying subscription:', error);
              toast.error('Failed to verify subscription');
            } finally {
              setLoading(null);
            }
          },
          onError: function(err) {
            console.error('PayPal button error:', err);
            toast.error('PayPal payment failed');
            setLoading(null);
          },
          onCancel: function(data) {
            console.log('PayPal payment cancelled');
            toast.info('Payment cancelled');
          }
            }).render(paypalButtonRef.current).then(() => {
              console.log('✅ PayPal button rendered successfully');
            }).catch((err) => {
              console.error('❌ Failed to render PayPal button:', err);
              toast.error('Failed to load payment button');
            });
          } catch (error) {
            console.error('❌ Error initializing PayPal button:', error);
            toast.error('Failed to initialize payment');
          }
        } else {
          console.log('⚠️ Ref not available after delay');
        }
      }, 100);
      
      return () => clearTimeout(timer);
    } else {
      console.log('⚠️ Not rendering PayPal button - conditions not met');
    }
  }, [paypalLoaded, paymentMethodDialog, selectedPlan, navigate]);

  const checkAuth = async () => {
    const authenticated = await base44.auth.isAuthenticated();
    setIsAuthenticated(authenticated);
  };

  const checkSubscription = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      const subs = await base44.entities.Subscription.filter({
        user_email: currentUser.email,
        status: { $in: ["active", "trialing"] }
      });
      if (subs.length > 0) {
        setSubscription(subs[0]);
      }
    } catch (error) {
      // User not authenticated - this is fine for public pricing page
      console.log("User not authenticated, showing pricing as guest");
    }
  };

  const handleLogout = () => {
    base44.auth.logout(createPageUrl("Home"));
  };

  const handleManageAccount = () => {
    navigate(createPageUrl("SubscriptionManagement"));
  };

  const handleSubscribe = async (plan) => {
    console.log('Subscribe clicked for plan:', plan.planId);
    console.log('Current subscription:', subscription);
    
    if (subscription && subscription.plan_name === plan.planId) {
      toast.info("You already have this subscription plan");
      return;
    }

    // Check if user is authenticated
    const authenticated = await base44.auth.isAuthenticated();
    console.log('User authenticated:', authenticated);
    
    if (!authenticated) {
      // Redirect to login, then back to checkout
      const checkoutUrl = `${window.location.origin}/pricing?plan=${plan.planId}`;
      base44.auth.redirectToLogin(checkoutUrl);
      return;
    }

    // Show payment method selection dialog
    console.log('Opening payment dialog for:', plan.name);
    console.log('PayPal loaded:', paypalLoaded);
    console.log('PayPal plan ID:', plan.paypalPlanId);
    setSelectedPlan(plan);
    setPaymentMethodDialog(true);
  };





  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50 py-12 px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800 mb-3">
            Choose Your Plan
          </h1>
          <p className="text-lg text-slate-600">
            Select the perfect plan for your ADHD care management needs
          </p>
          {!isAuthenticated && (
            <div className="mt-4 space-y-2">
              <p className="text-sm text-slate-500">
                You'll be asked to sign in after selecting a plan
              </p>
              <div className="flex items-center justify-center gap-2">
                <span className="text-sm text-slate-600">Already have a subscription?</span>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
                  className="text-violet-600 hover:text-violet-700 p-0 h-auto"
                >
                  <LogIn className="w-4 h-4 mr-1" />
                  Login here
                </Button>
              </div>
            </div>
          )}
        </div>

      {subscription && (
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="font-semibold text-emerald-800">Active Subscription</p>
              <p className="text-sm text-emerald-600">
                You're currently on the <span className="font-medium">{subscription.plan_name}</span> plan
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  className="gap-2 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
                >
                  Active
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleManageAccount}>
                  Manage Account
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardContent>
        </Card>
      )}

      {PLANS.length === 0 ? (
        <Card className="col-span-full">
          <CardContent className="p-12 text-center">
            <p className="text-lg text-slate-600">No plans available at this time.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PLANS.map((plan) => (
          <Card 
            key={plan.planId}
            className={`relative ${plan.popular ? 'ring-2 ring-violet-500 shadow-lg' : ''} ${plan.badge ? 'ring-2 ring-emerald-500 shadow-lg' : ''}`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <Badge className="bg-violet-600 text-white">Most Popular</Badge>
              </div>
            )}
            {plan.badge && !plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <Badge className="bg-emerald-600 text-white">{plan.badge}</Badge>
              </div>
            )}

            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl font-bold text-slate-800">
                {plan.name}
              </CardTitle>
              <div className="mt-4">
                <span className="text-4xl font-bold text-slate-800">{plan.price}</span>
                <span className="text-slate-500">/{plan.interval === 'year' ? 'year' : 'month'}</span>
              </div>
              <p className="text-sm text-slate-600 mt-2">{plan.description}</p>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-3">
                {plan.features.map((feature, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-emerald-600" />
                    </div>
                    <span className="text-sm text-slate-700">{feature}</span>
                  </div>
                ))}
              </div>

              <Button
                onClick={() => handleSubscribe(plan)}
                disabled={loading === plan.planId || subscription?.plan_name === plan.planId}
                className={`w-full ${plan.popular ? 'bg-violet-600 hover:bg-violet-700' : ''}`}
              >
                {loading === plan.planId ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : subscription?.plan_name === plan.planId ? (
                  'Current Plan'
                ) : (
                  'Get Started'
                )}
              </Button>
            </CardContent>
            </Card>
            ))}
            </div>
            )}

        <Card className="bg-slate-50">
          <CardContent className="p-6 text-center">
            <p className="text-sm text-slate-600">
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
      </div>

      {/* Payment Method Selection Dialog */}
      <Dialog open={paymentMethodDialog} onOpenChange={setPaymentMethodDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Your Subscription</DialogTitle>
            <DialogDescription>
              Subscribe to {selectedPlan?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {selectedPlan?.paypalPlanId ? (
              paypalLoaded ? (
                <div ref={paypalButtonRef} id="paypal-button-container"></div>
              ) : (
                <div className="text-center py-8">
                  <Loader2 className="w-8 h-8 mx-auto mb-3 animate-spin text-violet-600" />
                  <p className="text-sm text-slate-600">Loading PayPal...</p>
                </div>
              )
            ) : (
              <div className="text-center text-slate-500 py-4">
                <p className="mb-4">Payment not available for this plan</p>
                <Button
                  onClick={() => setPaymentMethodDialog(false)}
                  variant="outline"
                >
                  Close
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <SupportContactModal 
        open={showSupportModal} 
        onOpenChange={setShowSupportModal}
      />
    </div>
  );
}