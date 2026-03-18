import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { base44 } from "@/api/base44Client";
import SupportContactModal from "@/components/SupportContactModal";
import PrivacyContactModal from "@/components/PrivacyContactModal";
import { 
  Brain, 
  Users, 
  GraduationCap, 
  Stethoscope,
  Check,
  Shield,
  Heart,
  TrendingUp,
  Clock,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  ClipboardList
} from "lucide-react";
import { motion } from "framer-motion";

export default function Home() {
  const navigate = useNavigate();
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let mounted = true;
    const checkAuth = async () => {
      try {
        const u = await base44.auth.me();
        if (!mounted) return;
        setUser(u);
        if (u && !u.data?.user_role && u.role !== 'admin') {
          console.log('Home: Redirecting to RoleSelection - user has no role');
          navigate(createPageUrl("RoleSelection"), { replace: true });
        }
      } catch (error) {
        if (!mounted) return;
        console.log('Home: User not authenticated');
        setUser(null);
      }
    };
    
    checkAuth();
    return () => { mounted = false; };
  }, [navigate]);

  const features = [
    {
      icon: Users,
      title: "Multi-Role Support",
      description: "Designed for children, parents, teachers, and clinicians to collaborate seamlessly"
    },
    {
      icon: TrendingUp,
      title: "Progress Tracking",
      description: "Monitor symptoms, medications, side effects, and behavioral patterns over time"
    },
    {
      icon: ClipboardList,
      title: "Effortless Assessments",
      description: "Send Vanderbilt forms and other assessments electronically and receive results instantly"
    },
    {
      icon: Heart,
      title: "Make It Fun for Kids",
      description: "Gamify the experience with rewards and points that motivate children to engage"
    },
    {
      icon: Clock,
      title: "Real-Time Updates",
      description: "Instant sharing of observations between all care team members"
    },
    {
      icon: Shield,
      title: "HIPAA Compliant",
      description: "Enterprise-grade security protecting sensitive health information"
    }
  ];

  const [expandedRole, setExpandedRole] = useState(null);

  const roles = [
    {
      icon: Brain,
      title: "For Children",
      description: "Interactive tools for mood tracking, task management, and earning rewards",
      color: "violet",
      details: [
        "Fun mood tracking with emoji-based daily check-ins",
        "Gamified reward system with points and achievements",
        "Visual task boards to organize homework and activities",
        "Calming tools and focus timers to support concentration",
        "Progress badges to celebrate accomplishments"
      ]
    },
    {
      icon: Users,
      title: "For Parents",
      description: "Comprehensive dashboards to monitor progress and coordinate care",
      color: "blue",
      details: [
        "Track multiple children's symptoms, medications, and progress",
        "Send assessments electronically to teachers and providers",
        "View detailed analytics and generate progress reports",
        "Manage medication schedules and receive reminders",
        "Access evidence-based strategies and support resources"
      ]
    },
    {
      icon: GraduationCap,
      title: "For Teachers",
      description: "Quick classroom observations and behavior tracking tools",
      color: "emerald",
      details: [
        "Log classroom behaviors and observations in seconds",
        "Complete Vanderbilt and other assessment forms digitally",
        "Track academic performance and intervention effectiveness",
        "Share observations securely with parents and clinicians",
        "Monitor patterns across different times and activities"
      ]
    },
    {
      icon: Stethoscope,
      title: "For Clinicians",
      description: "Professional assessment tools and patient management features",
      color: "rose",
      details: [
        "Manage unlimited patients with full clinical dashboards",
        "Access comprehensive assessment and screening tools",
        "Review aggregated data from parents and teachers",
        "Generate detailed clinical reports and treatment summaries",
        "Track medication effectiveness and side effects over time"
      ]
    }
  ];

  const plans = [
    {
      name: "Parent + 1 Child",
      price: "$7.99/month",
      features: ["Track 1 child", "Symptom logging", "Medication reminders", "Basic reports"]
    },
    {
      name: "Family Plan",
      price: "$14.99/month",
      features: ["Unlimited children", "Advanced analytics", "Priority support", "Export reports"],
      popular: true
    },
    {
      name: "Clinician",
      price: "$49.99/month",
      features: ["Unlimited patients", "Full clinical dashboard", "HIPAA compliance", "Assessment management"]
    },
    {
      name: "Family Yearly",
      price: "$149.99/year",
      features: ["All family features", "Save $30/year", "Best value", "Priority support"],
      badge: "Best Value"
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50">
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] bg-[size:20px_20px]" />
        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <Badge 
              className="mb-6 bg-violet-100 text-violet-700 hover:bg-violet-200 px-4 py-2 cursor-pointer"
              onClick={() => {
                document.getElementById('provider-section').scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Provider-developed for providers and families
            </Badge>
            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 mb-6">
              ADHD Care Management
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-purple-600 mt-2">
                Made Simple
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-600 mb-4 max-w-3xl mx-auto">
              A comprehensive platform connecting children, families, educators, and clinicians 
              to optimize ADHD treatment and support.
              <button 
                onClick={() => navigate(createPageUrl("PlatformInfo"))}
                className="ml-2 text-violet-600 hover:text-violet-700 underline font-medium inline-flex items-center gap-1"
              >
                More Info
                <ExternalLink className="w-4 h-4" />
              </button>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                size="lg" 
                className="bg-violet-600 hover:bg-violet-700 text-lg px-8 py-6"
                onClick={() => navigate(createPageUrl("Pricing"))}
              >
                Get Started Here
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="text-lg px-8 py-6"
                onClick={() => {
                  document.getElementById('pricing').scrollIntoView({ behavior: 'smooth' });
                }}
              >
                View Pricing
              </Button>
              <Button 
                size="lg" 
                variant="ghost"
                className="text-lg px-8 py-6 border border-slate-300"
                onClick={() => base44.auth.redirectToLogin(createPageUrl("Dashboard"))}
              >
                Login
              </Button>
            </div>
            <p className="text-sm text-slate-500 mt-6">
              <CheckCircle2 className="w-4 h-4 inline mr-2 text-emerald-600" />
              Free 14 day trial, cancel at anytime
            </p>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Everything You Need for Effective ADHD Care
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Evidence-based tools designed by healthcare providers who understand the challenges
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card className="h-full border-2 hover:border-violet-200 transition-colors">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center mb-4">
                      <feature.icon className="w-6 h-6 text-violet-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">{feature.title}</h3>
                    <p className="text-slate-600">{feature.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles Section */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Built for Your Entire Care Team
            </h2>
            <p className="text-xl text-slate-600">
              Tailored dashboards and features for every stakeholder
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {roles.map((role, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card 
                  className={`h-full border-2 hover:shadow-lg transition-all cursor-pointer ${
                    expandedRole === idx ? 'ring-2 ring-' + role.color + '-500' : ''
                  }`}
                  onClick={() => setExpandedRole(expandedRole === idx ? null : idx)}
                >
                  <CardContent className="p-8">
                    <div className="flex items-start justify-between">
                      <div className={`w-16 h-16 rounded-xl bg-gradient-to-br from-${role.color}-500 to-${role.color}-600 flex items-center justify-center mb-4`}>
                        <role.icon className="w-8 h-8 text-white" />
                      </div>
                      <motion.div
                        animate={{ rotate: expandedRole === idx ? 180 : 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        <ArrowRight className="w-5 h-5 text-slate-400" />
                      </motion.div>
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-2">{role.title}</h3>
                    <p className="text-slate-600 mb-3">{role.description}</p>

                    <motion.div
                      initial={false}
                      animate={{
                        height: expandedRole === idx ? "auto" : 0,
                        opacity: expandedRole === idx ? 1 : 0
                      }}
                      transition={{ duration: 0.3 }}
                      style={{ overflow: "hidden" }}
                    >
                      <div className="pt-4 border-t border-slate-200 mt-4 space-y-2">
                        {role.details.map((detail, detailIdx) => (
                          <div key={detailIdx} className="flex items-start gap-2">
                            <CheckCircle2 className={`w-4 h-4 text-${role.color}-600 flex-shrink-0 mt-0.5`} />
                            <span className="text-sm text-slate-700">{detail}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Transparent, Affordable Pricing
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Choose the plan that fits your needs. Cancel anytime, no questions asked.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {plans.map((plan, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className="relative"
              >
                {plan.badge && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-emerald-600 text-white">{plan.badge}</Badge>
                  </div>
                )}
                <Card className={`h-full ${plan.popular ? 'ring-2 ring-violet-500 shadow-xl' : 'border-2'}`}>
                  <CardContent className="p-6">
                    <h3 className="text-xl font-bold text-slate-900 mb-2">{plan.name}</h3>
                    <div className="text-3xl font-bold text-violet-600 mb-6">{plan.price}</div>
                    <ul className="space-y-3">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                          <Check className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="text-center">
            <Button 
              size="lg"
              className="bg-violet-600 hover:bg-violet-700 text-lg px-8 py-6"
              onClick={() => navigate(createPageUrl("Pricing"))}
            >
              View All Plans & Subscribe
            </Button>
          </div>
        </div>
      </section>

      {/* About Provider Section */}
      <section id="provider-section" className="py-24 bg-gradient-to-br from-violet-50 to-purple-50">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Heart className="w-16 h-16 mx-auto mb-6 text-violet-600" />
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              Developed by Providers, For Providers & Families
            </h2>
            <p className="text-xl text-slate-600 mb-8">
              ADHD Care was created by Cameron Stephenson, a dedicated healthcare provider 
              and father of children with ADHD who understands the complexities of ADHD management from firsthand clinical and real-world experience.
            </p>
            <a 
              href="https://rm-cap.com/about-us/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-violet-600 hover:text-violet-700 font-semibold text-lg"
            >
              Learn More About Cameron Stephenson
              <ExternalLink className="w-5 h-5" />
            </a>
          </motion.div>
        </div>
      </section>

      {/* Privacy & Security Brief Section */}
      <section className="py-24 bg-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Shield className="w-16 h-16 mx-auto mb-6 text-violet-400" />
            <h2 className="text-4xl font-bold mb-4">Your Privacy & Security</h2>
            <p className="text-xl text-slate-300 mb-8">
              ADHD Care is committed to protecting your health information with enterprise-grade security 
              and full HIPAA compliance.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-slate-800 rounded-lg p-6">
                <Shield className="w-10 h-10 mx-auto mb-3 text-violet-400" />
                <h3 className="font-semibold text-white mb-2">HIPAA Compliant</h3>
                <p className="text-sm text-slate-400">
                  Full compliance with HIPAA Privacy, Security, and Breach Notification Rules
                </p>
              </div>
              <div className="bg-slate-800 rounded-lg p-6">
                <Shield className="w-10 h-10 mx-auto mb-3 text-emerald-400" />
                <h3 className="font-semibold text-white mb-2">Encrypted & Secure</h3>
                <p className="text-sm text-slate-400">
                  AES-256 encryption, MFA, and continuous security monitoring
                </p>
              </div>
              <div className="bg-slate-800 rounded-lg p-6">
                <Shield className="w-10 h-10 mx-auto mb-3 text-blue-400" />
                <h3 className="font-semibold text-white mb-2">Your Data Rights</h3>
                <p className="text-sm text-slate-400">
                  Full control to access, correct, export, or delete your information
                </p>
              </div>
            </div>
            <Button
              size="lg"
              variant="outline"
              className="border-violet-500 text-violet-400 hover:bg-violet-500 hover:text-white"
              onClick={() => navigate(createPageUrl("PrivacyPolicy"))}
            >
              Read Our Full Privacy Policy
            </Button>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-violet-600 to-purple-600 text-white">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Transform ADHD Care?
            </h2>
            <p className="text-xl text-violet-100 mb-8">
              Join families and providers who are already experiencing better outcomes
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-white text-violet-600 hover:bg-violet-50 text-lg px-8 py-6"
                onClick={() => navigate(createPageUrl("Pricing"))}
              >
                Get Started Here
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
            <p className="text-sm text-violet-200 mt-6">
              <CheckCircle2 className="w-4 h-4 inline mr-2" />
              Cancel anytime. Questions?{" "}
              <button 
                onClick={() => setShowContactModal(true)}
                className="text-white hover:underline font-semibold"
              >
                Contact us
              </button>
            </p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">ADHD Care</span>
          </div>
          <p className="text-xs text-slate-500 max-w-4xl mx-auto mb-4">
            <strong>Medical Disclaimer:</strong> ADHD Care is a care management and tracking tool designed to support 
            communication and coordination among patients, families, educators, and healthcare providers. This application 
            is not intended to diagnose, treat, cure, or prevent any medical condition, nor is it a substitute for 
            professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other 
            qualified healthcare provider with any questions you may have regarding a medical condition or treatment. 
            Never disregard professional medical advice or delay seeking it because of information provided through this application.
          </p>
          <p className="text-sm mb-4">
            © 2025 ADHD Care Management. All rights reserved.
          </p>
          <div className="flex justify-center gap-6 text-sm">
            <button 
              onClick={() => setShowSupportModal(true)}
              className="hover:text-white transition-colors"
            >
              Support
            </button>
            <button 
              onClick={() => navigate(createPageUrl("PrivacyPolicy"))}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <a 
              href="https://rm-cap.com/about-us/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              About Us
            </a>
          </div>
        </div>
      </footer>

      <SupportContactModal 
        open={showSupportModal} 
        onOpenChange={setShowSupportModal}
      />
      <PrivacyContactModal 
        open={showContactModal} 
        onOpenChange={setShowContactModal}
      />
      </div>
      );
      }