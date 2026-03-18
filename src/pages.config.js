/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Assessments from './pages/Assessments';
import ChildDashboard from './pages/ChildDashboard';
import ClinicianDashboard from './pages/ClinicianDashboard';
import Dashboard from './pages/Dashboard';
import EmailPreferences from './pages/EmailPreferences';
import FillAssessment from './pages/FillAssessment';
import Home from './pages/Home';
import Homework from './pages/Homework';
import Index from './pages/Index';
import Medications from './pages/Medications';
import ParentDashboard from './pages/ParentDashboard';
import Patients from './pages/Patients';
import PaymentCancel from './pages/PaymentCancel';
import PaymentSuccess from './pages/PaymentSuccess';
import PlatformInfo from './pages/PlatformInfo';
import Pricing from './pages/Pricing';
import PrivacyPolicy from './pages/PrivacyPolicy';
import RoleSelection from './pages/RoleSelection';
import SideEffects from './pages/SideEffects';
import SubscriptionManagement from './pages/SubscriptionManagement';
import SymptomTracker from './pages/SymptomTracker';
import TeacherDashboard from './pages/TeacherDashboard';
import TeenDashboard from './pages/TeenDashboard';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Assessments": Assessments,
    "ChildDashboard": ChildDashboard,
    "ClinicianDashboard": ClinicianDashboard,
    "Dashboard": Dashboard,
    "EmailPreferences": EmailPreferences,
    "FillAssessment": FillAssessment,
    "Home": Home,
    "Homework": Homework,
    "Index": Index,
    "Medications": Medications,
    "ParentDashboard": ParentDashboard,
    "Patients": Patients,
    "PaymentCancel": PaymentCancel,
    "PaymentSuccess": PaymentSuccess,
    "PlatformInfo": PlatformInfo,
    "Pricing": Pricing,
    "PrivacyPolicy": PrivacyPolicy,
    "RoleSelection": RoleSelection,
    "SideEffects": SideEffects,
    "SubscriptionManagement": SubscriptionManagement,
    "SymptomTracker": SymptomTracker,
    "TeacherDashboard": TeacherDashboard,
    "TeenDashboard": TeenDashboard,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};