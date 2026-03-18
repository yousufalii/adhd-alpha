import { useState } from "react";
import { motion } from "framer-motion";
import { Shield, CheckCircle2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "../utils";
import PrivacyContactModal from "@/components/PrivacyContactModal";

export default function PrivacyPolicy() {
  const navigate = useNavigate();
  const [showContactModal, setShowContactModal] = useState(false);

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-5xl mx-auto px-6 py-12">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Home"))}
          className="mb-8 text-violet-400 hover:text-violet-300"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Shield className="w-16 h-16 mx-auto mb-6 text-violet-400" />
          <h1 className="text-4xl font-bold text-center mb-4">Privacy Policy & HIPAA Compliance</h1>
          <p className="text-center text-slate-300 mb-12 max-w-3xl mx-auto">
            ADHD Care is committed to protecting your privacy and maintaining the highest standards 
            of data security in accordance with HIPAA and applicable state and federal laws.
          </p>
          
          <div className="space-y-8 text-slate-300">
            
            {/* 1. Data We Collect */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">1. Information We Collect</h2>
              <p className="text-sm text-slate-400 mb-4">
                We collect information necessary to provide ADHD care management services. All data collection 
                is voluntary and required only to deliver the features you choose to use.
              </p>
              
              <div className="space-y-3">
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Personal Identifiers:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>Name, email address, phone number</li>
                    <li>Account credentials (encrypted passwords)</li>
                    <li>User role (child, parent, teacher, clinician)</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Health Information:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>ADHD symptoms and severity ratings you enter</li>
                    <li>Medication names, dosages, and adherence logs</li>
                    <li>Side effects and mood tracking data</li>
                    <li>Assessment results (Vanderbilt, Conners, SNAP-IV)</li>
                    <li>Homework completion and behavioral observations</li>
                    <li>Clinical notes and care coordination information</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Technical & Usage Data:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>IP address, device type, browser information</li>
                    <li>Login timestamps and session duration</li>
                    <li>Feature usage analytics (what tools you use, when, and how often)</li>
                    <li>Error logs for troubleshooting</li>
                    <li>Cookies for authentication and preferences (no third-party advertising cookies)</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Payment Information:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>Billing name and email (processed securely via Stripe)</li>
                    <li>We do NOT store credit card numbers — all payment processing is handled by our PCI-compliant payment processor</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* 2. HIPAA Applicability */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">2. HIPAA Compliance & Applicability</h2>
              <p>
                <strong className="text-white">ADHD Care operates as a HIPAA-covered entity</strong> when 
                providing services to healthcare providers and clinicians. For individual users (parents and families), 
                we follow HIPAA standards voluntarily to ensure the highest level of protection for all health data.
              </p>
              
              <div className="space-y-3 mt-4">
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Protected Health Information (PHI):</h3>
                  <p>
                    Under HIPAA, PHI includes any individually identifiable health information. In our platform, 
                    this includes symptom logs, medication records, assessment responses, clinical observations, 
                    and any information linked to a specific patient.
                  </p>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Our HIPAA Compliance:</h3>
                  <ul className="space-y-2 list-disc list-inside ml-4">
                    <li><strong>Privacy Rule Compliance:</strong> We implement administrative, physical, and technical 
                    safeguards to protect PHI. Access is restricted based on user roles and need-to-know basis.</li>
                    <li><strong>Security Rule Compliance:</strong> AES-256 encryption for data at rest and in transit, 
                    secure authentication, audit controls, and integrity monitoring.</li>
                    <li><strong>Breach Notification Rule:</strong> We maintain incident response procedures and will 
                    notify affected individuals within 60 days of discovering a breach.</li>
                    <li><strong>Business Associate Agreements:</strong> All third-party vendors who may access PHI 
                    (cloud hosting, email services) have signed HIPAA-compliant BAAs.</li>
                  </ul>
                </div>
              </div>
              
              <p className="text-sm text-slate-400 mt-4 italic">
                Note: State-level consumer health data laws (such as Washington's My Health My Data Act) may also apply. 
                We comply with applicable state privacy laws in addition to HIPAA.
              </p>
            </div>

            {/* 3. Purpose & Use */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">3. How We Use Your Information</h2>
              <p>We collect and use your information for the following purposes:</p>
              
              <div className="space-y-3 mt-4">
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Primary Uses:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li><strong>Treatment & Care Coordination:</strong> Track symptoms, medications, and progress 
                    to support ADHD management across your care team</li>
                    <li><strong>Communication:</strong> Send assessment requests, medication reminders, and system notifications</li>
                    <li><strong>Account Management:</strong> Process subscriptions, handle billing, provide customer support</li>
                    <li><strong>Safety & Security:</strong> Detect and prevent unauthorized access, fraud, or abuse</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Secondary Uses (with consent):</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li><strong>Analytics & Improvement:</strong> Anonymized, aggregate data to improve features and user experience</li>
                    <li><strong>Research:</strong> Only with explicit opt-in consent and after de-identification of data</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white text-lg mb-2">Third-Party Sharing:</h3>
                  <p className="mb-2">We share information ONLY in these limited circumstances:</p>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li><strong>Service Providers:</strong> Cloud hosting (AWS/GCP with BAAs), email delivery (with BAAs), 
                    payment processing (Stripe - PCI compliant)</li>
                    <li><strong>Care Team Members:</strong> With your explicit permission, we share relevant health data 
                    with parents, teachers, or clinicians you designate</li>
                    <li><strong>Legal Requirements:</strong> When required by law, court order, or to prevent imminent harm</li>
                  </ul>
                  <p className="mt-3 text-yellow-400 font-semibold">
                    ⚠️ We NEVER sell your health data to advertisers, marketers, or data brokers.
                  </p>
                </div>
              </div>
            </div>

            {/* 4. Data Security */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">4. How We Protect Your Data</h2>
              <p>We implement industry-leading security measures:</p>
              
              <div className="grid md:grid-cols-2 gap-4 mt-4">
                <div>
                  <h3 className="font-semibold text-white mb-2">Technical Safeguards:</h3>
                  <ul className="space-y-1 list-disc list-inside text-sm">
                    <li>AES-256 encryption at rest</li>
                    <li>TLS 1.3 encryption in transit</li>
                    <li>Multi-factor authentication (MFA)</li>
                    <li>Automatic session timeouts</li>
                    <li>Intrusion detection systems</li>
                    <li>Vulnerability scanning</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">Administrative Safeguards:</h3>
                  <ul className="space-y-1 list-disc list-inside text-sm">
                    <li>Annual HIPAA training for all staff</li>
                    <li>Background checks for employees</li>
                    <li>Role-based access controls</li>
                    <li>Comprehensive audit logging</li>
                    <li>Annual security risk assessments</li>
                    <li>Incident response procedures</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">Physical Safeguards:</h3>
                  <ul className="space-y-1 list-disc list-inside text-sm">
                    <li>SOC 2 Type II certified data centers</li>
                    <li>Redundant backups in multiple regions</li>
                    <li>Disaster recovery plans</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white mb-2">Organizational:</h3>
                  <ul className="space-y-1 list-disc list-inside text-sm">
                    <li>BAAs with all vendors handling PHI</li>
                    <li>Regular compliance audits</li>
                    <li>Privacy impact assessments</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* 5. Your Rights */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">5. Your Privacy Rights</h2>
              <p>Under HIPAA and state privacy laws, you have the following rights:</p>
              
              <div className="space-y-3 mt-4">
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Access</h3>
                  <p className="text-sm">Request a copy of your health records within 30 days. Export available via your dashboard.</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Amend</h3>
                  <p className="text-sm">Request corrections to inaccurate or incomplete health information.</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Accounting of Disclosures</h3>
                  <p className="text-sm">Request a list of certain disclosures we've made of your PHI.</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Request Restrictions</h3>
                  <p className="text-sm">Ask us to limit how we use or share your health information.</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Delete</h3>
                  <p className="text-sm">Request deletion of your account and data (subject to legal retention requirements).</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to Opt-Out</h3>
                  <p className="text-sm">Decline optional data collection like analytics or research participation.</p>
                </div>
                
                <div className="border-l-4 border-violet-500 pl-4">
                  <h3 className="font-semibold text-white">Right to File a Complaint</h3>
                  <p className="text-sm">Contact our Privacy Officer or file with the HHS Office for Civil Rights. We will not retaliate.</p>
                </div>
              </div>
              
              <p className="mt-4 text-sm text-slate-400">
                To exercise any of these rights, email <a href="mailto:privacy@adhdcare.online" 
                className="text-violet-400 hover:text-violet-300 underline">privacy@adhdcare.online</a> with 
                "Privacy Rights Request" in the subject line.
              </p>
            </div>

            {/* 6. Breach Notification */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">6. Data Breach Notification</h2>
              <p>
                In the unlikely event of a data breach affecting your protected health information:
              </p>
              
              <div className="space-y-3 mt-4">
                <div>
                  <h3 className="font-semibold text-white">Our Response Timeline:</h3>
                  <ul className="space-y-2 list-disc list-inside ml-4">
                    <li><strong>Immediate:</strong> Contain the breach and assess the scope of impact</li>
                    <li><strong>Within 60 days:</strong> Notify all affected individuals via email and/or postal mail</li>
                    <li><strong>Within 60 days:</strong> Report to the U.S. Department of Health and Human Services (for breaches affecting 500+ individuals)</li>
                    <li><strong>Without unreasonable delay:</strong> Notify media outlets (for large breaches affecting 500+ individuals in a state or jurisdiction)</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white">What We'll Tell You:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>What happened and when we discovered it</li>
                    <li>What types of information were involved</li>
                    <li>Steps we're taking to investigate and mitigate harm</li>
                    <li>What you can do to protect yourself</li>
                    <li>How to contact us for more information</li>
                  </ul>
                </div>
                
                <div className="bg-slate-700 rounded p-4 mt-4">
                  <p className="text-sm">
                    <strong className="text-white">Prevention is key:</strong> We conduct regular security audits, 
                    penetration testing, and employee training to prevent breaches before they occur.
                  </p>
                </div>
              </div>
            </div>

            {/* 7. Business Associates */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">7. Business Associate Agreements (BAAs)</h2>
              <p>
                We work with carefully vetted third-party service providers. Any vendor that may access or 
                process protected health information has signed a HIPAA-compliant Business Associate Agreement.
              </p>
              
              <div className="space-y-3 mt-4">
                <div>
                  <h3 className="font-semibold text-white">Our Business Associates Include:</h3>
                  <ul className="space-y-2 list-disc list-inside ml-4">
                    <li><strong>Cloud Hosting:</strong> HIPAA-compliant infrastructure providers with signed BAAs</li>
                    <li><strong>Email Services:</strong> Transactional email providers with BAAs for assessment and notification delivery</li>
                    <li><strong>Payment Processing:</strong> Stripe (PCI-DSS compliant; does not access PHI)</li>
                    <li><strong>SMS Services:</strong> Twilio with BAA for medication reminders (opt-in only)</li>
                  </ul>
                </div>
                
                <div>
                  <h3 className="font-semibold text-white">What BAAs Require:</h3>
                  <ul className="space-y-1 list-disc list-inside ml-4">
                    <li>Implement appropriate safeguards to protect PHI</li>
                    <li>Report any security incidents or breaches</li>
                    <li>Ensure subcontractors also agree to HIPAA requirements</li>
                    <li>Return or destroy PHI when services end</li>
                    <li>Make their practices transparent for compliance audits</li>
                  </ul>
                </div>
                
                <p className="mt-4 text-sm text-slate-400">
                  We regularly review our vendors and will not share PHI with any party that has not signed a BAA.
                </p>
              </div>
            </div>

            {/* Data Retention */}
            <div className="space-y-4 bg-slate-800 rounded-lg p-6">
              <h2 className="text-2xl font-semibold text-white">8. Data Retention & Disposal</h2>
              <p>
                Health records are retained for a minimum of 7 years from the date of last service, 
                or longer as required by state and federal law. After the retention period expires, 
                data is securely deleted using certified data destruction methods (cryptographic erasure 
                and multi-pass overwrites) that prevent unauthorized access or reconstruction.
              </p>
            </div>

            {/* Contact */}
            <div className="bg-violet-900 rounded-lg p-6 mt-8">
              <h2 className="text-2xl font-semibold text-white mb-4">Privacy Officer Contact</h2>
              <p className="mb-4">
                For questions about our privacy practices, to exercise your privacy rights, 
                request access to your records, or file a complaint:
              </p>
              <Button
                size="lg"
                onClick={() => setShowContactModal(true)}
                className="bg-white text-violet-600 hover:bg-violet-50 mb-4"
              >
                Contact Privacy Officer
              </Button>
              <p className="text-sm text-slate-300 mt-4">
                You may also file a complaint with the U.S. Department of Health and Human Services 
                Office for Civil Rights if you believe your privacy rights have been violated. 
                <strong> We will not retaliate against you for filing a complaint.</strong>
              </p>
              <p className="text-sm text-slate-400 mt-3">
                OCR Complaint Portal: <a href="https://www.hhs.gov/ocr/complaints/index.html" 
                target="_blank" rel="noopener noreferrer" 
                className="text-violet-300 hover:text-violet-200 underline">
                  https://www.hhs.gov/ocr/complaints/index.html
                </a>
              </p>
            </div>

            <div className="text-center text-sm text-slate-400 mt-8 pt-6 border-t border-slate-700">
              <p>Last Updated: January 2025</p>
              <p className="mt-2">
                This privacy policy may be updated periodically. We will notify users of material changes 
                via email and update the "Last Updated" date.
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <PrivacyContactModal 
        open={showContactModal} 
        onOpenChange={setShowContactModal}
      />
    </div>
  );
}