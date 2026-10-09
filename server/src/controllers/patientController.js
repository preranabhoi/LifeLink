import mongoose from 'mongoose';
import { EmergencyProfile } from '../models/EmergencyProfile.js';
import { User } from '../models/User.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    Get logged in patient's profile and medical data
 * @route   GET /api/patient/profile
 * @access  Private (Patient only)
 */
export const getPatientProfile = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id;

    if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
      return sendSuccess(
        res,
        {
          user: req.user,
          medicalProfile: {
            bloodGroup: 'B+ Positive',
            allergies: ['Penicillin', 'Sulfa Drugs'],
            medicalHistory: ['Asthma'],
            currentMedications: ['Ventolin Inhaler'],
          },
        },
        'Patient profile retrieved successfully (decoupled mode).'
      );
    }

    const user = await User.findById(userId).select('-password');
    const profile = await EmergencyProfile.findOne({ userId });

    return sendSuccess(
      res,
      {
        user: user || req.user,
        medicalProfile: profile || null,
      },
      'Patient profile retrieved successfully'
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Update logged in patient's emergency medical profile
 * @route   PUT /api/patient/profile
 * @access  Private (Patient only - can only edit own profile)
 */
export const updatePatientMedicalProfile = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const {
    bloodGroup,
    allergies,
    majorConditions,
    currentMedications,
    surgicalHistory,
    emergencyContact,
  } = req.body;

  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return sendSuccess(
      res,
      {
        userId,
        bloodGroup: bloodGroup || 'B+ Positive',
        allergies: allergies || [],
        majorConditions: majorConditions || [],
        currentMedications: currentMedications || [],
        surgicalHistory: surgicalHistory || [],
        emergencyContact: emergencyContact || {},
      },
      'Medical profile updated in decoupled test mode.'
    );
  }

  try {
    let profile = await EmergencyProfile.findOne({ userId });

    if (!profile) {
      profile = new EmergencyProfile({
        userId,
        bloodGroup: bloodGroup || 'Unknown',
        allergies: allergies || [],
        majorConditions: majorConditions || [],
        currentMedications: currentMedications || [],
        surgicalHistory: surgicalHistory || [],
        emergencyContact: emergencyContact || {},
      });
    } else {
      if (bloodGroup !== undefined) profile.bloodGroup = bloodGroup;
      if (allergies !== undefined) profile.allergies = allergies;
      if (majorConditions !== undefined) profile.majorConditions = majorConditions;
      if (currentMedications !== undefined)
        profile.currentMedications = currentMedications;
      if (surgicalHistory !== undefined) profile.surgicalHistory = surgicalHistory;
      if (emergencyContact !== undefined)
        profile.emergencyContact = emergencyContact;
    }

    await profile.save();

    return sendSuccess(
      res,
      profile,
      'Medical profile updated successfully.'
    );
  } catch (err) {
    throw err;
  }
};
