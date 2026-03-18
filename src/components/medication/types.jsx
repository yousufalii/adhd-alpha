/**
 * @typedef {Object} MedicationEvent
 * @property {string} date - ISO date string
 * @property {string} name - Medication name
 * @property {string} dose - Medication dose
 * @property {'started' | 'increased' | 'decreased' | 'stopped'} action - Action taken
 */

/**
 * Creates a new medication event
 * @param {string} date - ISO date string
 * @param {string} name - Medication name
 * @param {string} dose - Medication dose
 * @param {'started' | 'increased' | 'decreased' | 'stopped'} action - Action taken
 * @returns {MedicationEvent}
 */
export function createMedicationEvent(date, name, dose, action) {
  return { date, name, dose, action };
}

/**
 * Validates if an action is valid
 * @param {string} action
 * @returns {boolean}
 */
export function isValidAction(action) {
  return ['started', 'increased', 'decreased', 'stopped'].includes(action);
}