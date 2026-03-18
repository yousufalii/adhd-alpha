import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Shield, 
  Award, 
  Search, 
  FileText, 
  Users,
  ExternalLink,
  CheckCircle2
} from "lucide-react";
import { motion } from "framer-motion";

export default function PlatformInfo() {
  const navigate = useNavigate();

  const eatPrinciples = [
    {
      title: "Expert Leadership",
      icon: Award,
      description: "ADHD Care is developed by licensed healthcare providers with extensive clinical experience in ADHD management in the care of children and adults with ADHD."
    },
    {
      title: "Clinical Authority",
      icon: Users,
      description: "Our platform is built on evidence-based practices and clinical guidelines from leading healthcare organizations including the CDC, NIH, and American Academy of Pediatrics."
    },
    {
      title: "Transparency & Trust",
      icon: Shield,
      description: "We maintain full transparency about our team, credentials, and methods. All content is reviewed for accuracy and clinical appropriateness."
    }
  ];

  const complianceItems = [
    "HIPAA-compliant data handling and storage",
    "Comprehensive Privacy Policy",
    "Clear Terms of Service",
    "Medical disclaimers on all clinical content",
    "Enterprise-grade security (AES-256 encryption)",
    "Regular security audits and monitoring"
  ];

  const targetKeywords = [
    "ADHD support tools online",
    "ADHD resources for families",
    "ADHD symptom tracking",
    "ADHD assessment tools",
    "ADHD medication tracking",
    "ADHD care coordination",
    "ADHD parent resources",
    "ADHD teacher tools"
  ];

  const reputableSources = [
    { 
      name: "CDC - ADHD Information", 
      url: "https://www.cdc.gov/ncbddd/adhd/index.html",
      articles: [
        { title: "ADHD Data and Statistics", url: "https://www.cdc.gov/adhd/data/?CDC_AAref_Val=https://www.cdc.gov/ncbddd/adhd/data.html" },
        { title: "Treatment for ADHD", url: "https://www.cdc.gov/adhd/treatment/?CDC_AAref_Val=https://www.cdc.gov/ncbddd/adhd/treatment.html" },
        { title: "Behavior Therapy for Young Children with ADHD", url: "https://www.cdc.gov/adhd/treatment/behavior-therapy.html?CDC_AAref_Val=https://www.cdc.gov/ncbddd/adhd/behavior-therapy.html" }
      ]
    },
    { 
      name: "NIH - National Institute of Mental Health", 
      url: "https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd",
      articles: [
        { title: "ADHD Signs and Symptoms", url: "https://www.nimh.nih.gov/health/topics/attention-deficit-hyperactivity-disorder-adhd" },
        { title: "ADHD Treatment and Therapies", url: "https://www.nimh.nih.gov/health/publications/attention-deficit-hyperactivity-disorder-in-children-and-teens-what-you-need-to-know" },
        { title: "Clinical Trials for ADHD", url: "https://www.nimh.nih.gov/health/trials/index.shtml" }
      ]
    },
    { 
      name: "American Academy of Pediatrics", 
      url: "https://www.aap.org/en/patient-care/attention-deficit-hyperactivity-disorder-adhd/",
      articles: [
        { title: "Clinical Practice Guideline for ADHD", url: "https://publications.aap.org/pediatrics/article/144/4/e20192528/81590/Clinical-Practice-Guideline-for-the-Diagnosis" },
        { title: "ADHD: What Every Parent Needs to Know", url: "https://www.healthychildren.org/English/health-issues/conditions/adhd/Pages/default.aspx" },
        { title: "Supporting Students with ADHD in Schools", url: "https://www.aap.org/en/patient-care/school-health/mental-health-in-schools/supporting-students-with-attention-deficithyperactivity-disorder-adhd-in-schools/" }
      ]
    },
    { 
      name: "CHADD - Children and Adults with ADHD", 
      url: "https://chadd.org/",
      articles: [
        { title: "Evidence-Based Treatment for ADHD", url: "https://chadd.org/about-adhd/overview/" },
        { title: "Medication Management", url: "https://chadd.org/adhd-news/adhd-news-caregivers/benefits-and-risks-of-medication-treatment/" },
        { title: "ADHD Advocacy", url: "https://chadd.org/adhd-advocacy/" }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-violet-50/30 to-slate-50 py-12 px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Home"))}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            About ADHD Care Platform
          </h1>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Comprehensive ADHD support tools built on clinical expertise, 
            transparency, and evidence-based practices
          </p>
        </motion.div>

        {/* What We Provide */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <FileText className="w-6 h-6 text-violet-600" />
              What We Provide
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <p className="text-slate-600 leading-relaxed">
                ADHD Care is a comprehensive digital platform designed to support individuals with ADHD, 
                their families, educators, and healthcare providers. We offer:
              </p>
              
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                  ADHD support tools online
                </Badge>
                <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                  ADHD resources for families
                </Badge>
              </div>
            </div>

            <ul className="space-y-3">
              {[
                "Evidence-based symptom tracking and monitoring tools",
                "Validated assessment forms (Vanderbilt, Conners, SNAP-IV)",
                "Medication management and adherence tracking",
                "Side effect monitoring and reporting"
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-slate-700">{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD symptom tracking
              </Badge>
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD assessment tools
              </Badge>
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD medication tracking
              </Badge>
            </div>

            <ul className="space-y-3">
              {[
                "Homework and task organization tools",
                "Multi-role dashboards for comprehensive care coordination",
                "Secure communication between care team members",
                "Progress reports and data visualization"
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-slate-700">{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD care coordination
              </Badge>
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD parent resources
              </Badge>
              <Badge variant="secondary" className="bg-violet-100 text-violet-700">
                ADHD teacher tools
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* E-E-A-T: Expertise, Authority & Trust */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Award className="w-6 h-6 text-violet-600" />
              Expertise, Authority & Trust
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-slate-600 leading-relaxed">
              As a healthcare platform focused on ADHD management, we meet the highest standards 
              of expertise and trustworthiness.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {eatPrinciples.map((principle, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <div className="p-6 bg-slate-50 rounded-xl h-full">
                    <div className="w-12 h-12 rounded-lg bg-violet-100 flex items-center justify-center mb-4">
                      <principle.icon className="w-6 h-6 text-violet-600" />
                    </div>
                    <h3 className="font-semibold text-slate-800 mb-2">{principle.title}</h3>
                    <p className="text-sm text-slate-600">{principle.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="bg-violet-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-violet-600" />
                Evidence-Based Resources
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                Our platform is built on clinical guidelines and research from leading healthcare organizations:
              </p>
              <div className="space-y-4">
                {reputableSources.map((source, idx) => (
                  <div key={idx} className="space-y-2">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-violet-600 hover:text-violet-700 font-medium text-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                      {source.name}
                    </a>
                    <div className="ml-6 space-y-1">
                      {source.articles.map((article, articleIdx) => (
                        <a
                          key={articleIdx}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs text-slate-600 hover:text-violet-600 hover:underline"
                        >
                          • {article.title}
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-6">
              <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                About Our Founder
              </h3>
              <p className="text-sm text-slate-600 mb-3">
                Cameron Stephenson is a dedicated healthcare provider with firsthand clinical and 
                real-world experience in ADHD management. As both a licensed professional and a 
                father of children with ADHD, he understands the complexities of ADHD care from 
                multiple perspectives.
              </p>
              <a 
                href="https://rm-cap.com/about-us/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                Learn more about Cameron Stephenson
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Compliance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <Shield className="w-6 h-6 text-violet-600" />
              Privacy & Compliance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {complianceItems.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-slate-700">{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-4 pt-4">
              <Button
                variant="outline"
                onClick={() => navigate(createPageUrl("PrivacyPolicy"))}
                className="flex-1"
              >
                <FileText className="w-4 h-4 mr-2" />
                Read Privacy Policy
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open('mailto:support@adhdcare.online')}
                className="flex-1"
              >
                Contact Privacy Officer
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Medical Disclaimer */}
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-6">
            <h3 className="font-semibold text-amber-900 mb-3 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Medical Disclaimer
            </h3>
            <p className="text-sm text-amber-800 leading-relaxed">
              ADHD Care is a care management and tracking tool designed to support 
              communication and coordination among patients, families, educators, and healthcare providers. 
              This application is not intended to diagnose, treat, cure, or prevent any medical condition, 
              nor is it a substitute for professional medical advice, diagnosis, or treatment. 
              Always seek the advice of your physician or other qualified healthcare provider with any 
              questions you may have regarding a medical condition or treatment.
            </p>
          </CardContent>
        </Card>

        {/* CTA */}
        <div className="text-center pt-8">
          <Button
            size="lg"
            onClick={() => navigate(createPageUrl("Home"))}
            className="bg-violet-600 hover:bg-violet-700"
          >
            Get Started with ADHD Care
          </Button>
        </div>
      </div>
    </div>
  );
}