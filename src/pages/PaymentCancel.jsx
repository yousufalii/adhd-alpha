import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";

export default function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-12 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
            <XCircle className="w-12 h-12 text-slate-600" />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">
              Payment Canceled
            </h1>
            <p className="text-slate-600">
              Your payment was canceled. No charges were made.
            </p>
          </div>

          <div className="space-y-3 pt-4">
            <Button
              onClick={() => navigate(createPageUrl("Pricing"))}
              className="w-full bg-violet-600 hover:bg-violet-700"
            >
              Try Again
            </Button>
            <Button
              onClick={() => navigate(createPageUrl("Dashboard"))}
              variant="outline"
              className="w-full"
            >
              Back to Dashboard
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}