// Single source of truth for the department/domain cleanup.
// Used by the safe migration, the legacy upgrader and admin validation.

const REMOVED_DOMAIN_NAMES = ['General Projects', 'Interdisciplinary', 'Management Systems'];

const REMOVED_DEPARTMENT_NAMES = [
  'IT',
  'AI & Data Science',
  'Other Departments',
];

const COMBINED_DEPARTMENT_NAME = 'B.Sc Computer Science / IT';
const AI_DESTINATION_DEPARTMENT = 'Data Science';

// Keyed by the department name recorded before the cleanup transaction.
const DOMAIN_REASSIGNMENTS = {
  'CSE / IT': {
    'AI-Based Crop Advisory Chatbot': 'NLP',
    'Digital Library Search Portal': 'Web Development',
    'Smart Public Transport Information Kiosk': 'Web Development',
    'Solar Plant Performance Dashboard': 'IoT',
    'Smart Irrigation Advisory System': 'IoT',
    'Disaster Relief Resource Coordinator': 'Web Development',
    'Food Supply Chain Traceability Portal': 'Web Development',
    'Financial Fraud Alert Dashboard': 'Machine Learning',
    'Inventory Control Management Portal': 'Web Development',
    'Telemedicine Appointment Management Portal': 'Web Development',
    'Sports Academy Membership Portal': 'Web Development',
    'Waste Collection Route Management Portal': 'Web Development',
  },
  'B.Sc Computer Science': {
    'Digital Notice Board for College Campuses': 'Web Development',
    'Online Quiz and Assessment Portal': 'Web Development',
    'College Event Registration Portal': 'Web Development',
    'Student Attendance Analytics Portal': 'Web Development',
    'Smart Campus Helpdesk Portal': 'Web Development',
    'College Transport Bus Tracking Portal': 'Web Development',
    'Food Court Order and Billing Portal': 'Web Development',
    'Hostel Room Complaint Management System': 'Web Development',
    'Student Record Management System': 'Database Systems',
    'Faculty Workload Management System': 'Database Systems',
    'Library Book Issue-Return Portal': 'Database Systems',
    'Scholarship Application Management Portal': 'Database Systems',
  },
};

function normalizeName(value) {
  return String(value || '').trim().toLowerCase();
}

const removedDomainNameSet = new Set(REMOVED_DOMAIN_NAMES.map(normalizeName));
const removedDepartmentNameSet = new Set(REMOVED_DEPARTMENT_NAMES.map(normalizeName));

function isRemovedDomainName(name) {
  return removedDomainNameSet.has(normalizeName(name));
}

function isRemovedDepartmentName(name) {
  return removedDepartmentNameSet.has(normalizeName(name));
}

module.exports = {
  REMOVED_DOMAIN_NAMES,
  REMOVED_DEPARTMENT_NAMES,
  COMBINED_DEPARTMENT_NAME,
  AI_DESTINATION_DEPARTMENT,
  DOMAIN_REASSIGNMENTS,
  isRemovedDomainName,
  isRemovedDepartmentName,
};
