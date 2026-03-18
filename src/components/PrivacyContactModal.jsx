import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function PrivacyContactModal({ open, onOpenChange }) {
  const [formData, setFormData] = useState({
    subject: "",
    message: ""
  });

  const sendEmailMutation = useMutation({
    mutationFn: (data) => base44.integrations.Core.SendEmail({
      from_name: "ADHD Care - Privacy Request",
      to: "cameron.m.stephenson@gmail.com",
      subject: `Privacy Officer Request: ${data.subject}`,
      body: `Privacy Officer Request\n\nFrom: ${data.userEmail || 'Anonymous'}\n\nSubject: ${data.subject}\n\nMessage:\n${data.message}`
    }),
    onSuccess: () => {
      toast.success('Privacy request sent successfully!');
      setFormData({ subject: "", message: "" });
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error('Failed to send request');
      console.error(error);
    }
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.subject || !formData.message) {
      toast.error('Please fill in all fields');
      return;
    }
    
    try {
      const user = await base44.auth.me();
      sendEmailMutation.mutate({ 
        ...formData, 
        userEmail: user?.email 
      });
    } catch {
      // User not authenticated
      sendEmailMutation.mutate(formData);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-violet-600" />
            Contact Privacy Officer
          </DialogTitle>
          <DialogDescription>
            Send a message regarding privacy concerns, data requests, or HIPAA compliance questions
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              placeholder="Brief description of your request"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              disabled={sendEmailMutation.isPending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              placeholder="Describe your privacy concern or request in detail..."
              rows={6}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              disabled={sendEmailMutation.isPending}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={sendEmailMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-violet-600 hover:bg-violet-700"
              disabled={sendEmailMutation.isPending}
            >
              {sendEmailMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Send Message
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}