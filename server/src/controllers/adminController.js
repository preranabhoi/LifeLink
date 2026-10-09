import { User } from '../models/User.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * @desc    List all pending doctor verification requests
 * @route   GET /api/admin/doctors/pending
 * @access  Private (Admin only)
 */
export const getPendingDoctors = async (req, res) => {
  try {
    const pendingDoctors = await User.find({
      role: 'doctor',
      doctorVerificationStatus: 'pending',
    }).select('-password');

    return sendSuccess(
      res,
      pendingDoctors,
      `Retrieved ${pendingDoctors.length} pending doctor verification requests.`
    );
  } catch (err) {
    throw err;
  }
};

/**
 * @desc    Approve or reject doctor verification request
 * @route   PUT /api/admin/doctors/:id/verify
 * @access  Private (Admin only)
 */
export const verifyDoctorStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' | 'rejected'

  if (!['approved', 'rejected'].includes(status)) {
    return sendError(
      res,
      'Status must be either "approved" or "rejected".',
      400
    );
  }

  try {
    const doctor = await User.findOne({ _id: id, role: 'doctor' });
    if (!doctor) {
      return sendError(res, 'Doctor account not found.', 404);
    }

    doctor.doctorVerificationStatus = status;
    doctor.verifiedAt = new Date();
    doctor.verifiedBy = req.user._id || req.user.id;
    await doctor.save();

    return sendSuccess(
      res,
      doctor.toSafeObject(),
      `Doctor account status has been updated to "${status}".`
    );
  } catch (err) {
    throw err;
  }
};
